/**
 * Opens a game in headless Chrome inside the museum's own station dialog, without the museum behind it, to play and look at it.
 *   import { play } from './play.mjs'; const { page, close, shot } = await play('game-carve', { width, height, touch, still })
 * `world: true` puts the real museum behind it (window.S.e is the engine).
 * window.K is the shared kit (K.last is the running stage), window.S the store, the pieces and the hunt.
 */
import os from 'node:os'
import path from 'node:path'
import { build } from 'esbuild'
import { chrome, ROOT, serve } from './page.mjs'
const ENTRY = `import { createRoot } from 'react-dom/client'
import { StrictMode, createElement as h, useSyncExternalStore } from 'react'
import '@fontsource/marcellus/latin-400.css'; import '@fontsource/inter/latin-400.css'; import '@fontsource/inter/latin-500.css'; import '@fontsource/cormorant-garamond/latin-500.css'
import './src/stone/ui/stone-ui.css'
import { StationPanel } from './src/stone/ui/StationPanel.tsx'
import { Hud } from './src/stone/ui/Hud.tsx'
import { HuntWatch } from './src/stone/games/hunt/HuntSection.tsx'
import { HuntDrawer } from './src/stone/ui/Panel.tsx'
import * as hunt from './src/stone/games/hunt/store.ts'
import * as passport from './src/stone/ui/passport.ts'
import * as session from './src/stone/ui/session.ts'
import { get, set, subscribe } from './src/stone/engine/state.ts'
import { PIECES } from './src/stone/world/collection.ts'
import * as kit from './src/stone/games/kit.ts'
const world = new URLSearchParams(location.search).get('world')
set({ pieces: PIECES, phase: world ? 'loading' : 'walk', tier: new URLSearchParams(location.search).get('tier') ?? 'medium' }); window.K = kit; window.S = { get, set, hunt, passport, session }
function App() { const phase = useSyncExternalStore(subscribe, () => get().phase), p = useSyncExternalStore(session.onPage, session.getPage, session.getPage); return h('main', { className: 'st', 'data-phase': 'walk' }, world && phase === 'walk' ? h(Hud, { hush: false }) : null, h(HuntWatch), p.sheet === 'hunt' ? h('div', { className: 'ui-root' }, h(HuntDrawer)) : null, p.station ? h(StationPanel, { id: p.station }) : null) }
if (world) { const c = document.createElement('canvas'); const box = document.createElement('div'); c.id = 'world'; box.style.cssText = 'position:fixed;inset:0'; c.style.cssText = 'width:100%;height:100%'; box.append(c); document.body.prepend(box); import('./src/stone/engine/engine.ts').then(async ({ Engine }) => { const e = new Engine(c, 'medium'); session.attach(e); await e.load(PIECES, () => {}); set({ phase: 'walk' }); e.start(); window.S.e = e; const st = document.createElement('style'); st.textContent = '.st { background: none !important }'; document.head.append(st) }).catch((x) => { window.S.err = String(x.stack) }) }
createRoot(document.getElementById('app')).render(h(StrictMode, null, h(App))); const id = new URLSearchParams(location.search).get('game'); if (id) setTimeout(() => session.setPage({ station: id }), 0)`
/** Panels that belong to other parts of the museum are left out. */
const others = { name: 'others', setup: (b) => b.onResolve({ filter: /\.\.\/(making|market)\/Panel$/ }, (a) => ({ path: a.path, external: true })) }
export async function bundle(entry = ENTRY) {
  const dir = path.join(os.tmpdir(), 'stone-games-play'), r = await build({ stdin: { contents: entry, resolveDir: ROOT, loader: 'tsx' }, bundle: true, write: false, splitting: true, format: 'esm', outdir: dir, jsx: 'automatic', logLevel: 'error', define: { 'process.env.NODE_ENV': '"development"', 'process.env.NEXT_PUBLIC_SITE_URL': '""' }, loader: { '.woff2': 'dataurl', '.woff': 'dataurl' }, external: ['/brand/*'], plugins: [others] })
  return Object.fromEntries(r.outputFiles.map((f) => ['/' + path.relative(dir, f.path).replaceAll('\\', '/'), f.text]))
}
export async function play(id, { width = 1440, height = 810, touch = false, still = false, tier = 'medium', args = [], world = false } = {}) {
  const files = await bundle(), css = Object.keys(files).filter((f) => f.endsWith('.css')).map((f) => `<link rel=stylesheet href="${f}">`).join('')
  const s = await serve({ '/': `<!doctype html><meta name=viewport content="width=device-width">${css}<body style="margin:0;background:#2a231c"><div id=app></div><script type=module src=/stdin.js></script>`, ...files })
  const b = await chrome({ width, height, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 }, args), page = await b.newPage(), errors = []
  page.on('pageerror', (x) => { errors.push(x.message); console.log('page error', x.message.slice(0, 600)) }); page.on('console', (m) => { if (m.type() === 'error' || /THREE|Warning/.test(m.text())) { errors.push(m.text()); console.log(m.type(), m.text().slice(0, 900)) } })
  if (still) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }])
  await page.goto(`${s.url}/?game=${id ?? ''}&tier=${tier}${world ? '&world=1' : ''}`)
  if (world) { await page.waitForFunction('window.S && (S.e || S.err)', { timeout: 100000, polling: 200 }); const err = await page.evaluate('S.err'); if (err) { await b.close(); s.stop(); throw new Error(err) } }
  return { page, errors, shot: async (f) => { await page.screenshot({ path: f, type: 'jpeg', quality: 88 }) }, close: async () => { await b.close(); s.stop() } }
}
/** Milliseconds a frame takes when drawing cannot be skipped, with something changing in each. */
export const timing = (page, each = '() => {}', n = 30) => page.evaluate((each, n) => { const s = window.K.last(), f = eval(each), g = s.renderer.getContext(), b = new Uint8Array(4), t = []; for (let i = 0; i < n; i++) { const a = performance.now(); f(i); s.tick(1 / 60); s.draw(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); t.push(performance.now() - a) } t.sort((x, y) => x - y); return { median: +t[n >> 1].toFixed(1), worst: +t[n - 1].toFixed(1), canvas: [s.canvas.width, s.canvas.height], calls: s.renderer.info.render.calls, triangles: s.renderer.info.render.triangles } }, each, n)
if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) { const { page, shot, close } = await play(process.argv[2]); await new Promise((r) => setTimeout(r, 3500)); await shot(process.argv[3] ?? path.join(os.tmpdir(), 'game.jpg')); void page; await close() }
