import zlib from 'node:zlib'
import { promisify } from 'node:util'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { buildSync } from 'esbuild'
import pp from 'puppeteer-core'

/** The engine alone in headless Chrome, without the site around it: `window.S` is { e: Engine, get, set }. */
export const ROOT = path.resolve(import.meta.dirname, '../..')
export const CHROME = process.env.CHROME_PATH ?? (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome')
const TYPE = { '.glb': 'model/gltf-binary', '.json': 'application/json', '.webp': 'image/webp', '.svg': 'image/svg+xml' }
const ENTRY = `import { Engine } from './src/stone/engine/engine.ts'
import { PIECES } from './src/stone/world/collection.ts'
import { ZONES } from './src/stone/world/plan.ts'
${fs.existsSync(path.join(ROOT, 'src/stone/i18n/more/house.ts')) ? "import { house } from './src/stone/i18n/more/house.ts'" : 'const house = {}' /* the museum that is live has none yet */}
import { set, get } from './src/stone/engine/state.ts'
import { quickLookFile } from './src/stone/xr/ar.ts'
import { MAKERS } from './src/stone/making/index.ts'
import * as SHADERS from './src/stone/engine/shaders.ts'
const tier = new URLSearchParams(location.search).get('tier') ?? 'medium'
window.SHADERS = SHADERS; window.quickLook = async (id) => { const f = await quickLookFile(PIECES.find((p) => p.id === id)), b = new Uint8Array(await (await fetch(f)).arrayBuffer()); return { size: b.length, zip: b[0] === 80 && b[1] === 75 } }
if (tier !== 'none') { const e = new Engine(document.querySelector('canvas'), tier); e.fixedScale = true; e.makers = MAKERS; window.S = { e, set, get, ready: false }
  e.load(PIECES, () => {}).then(() => { e.signs?.write((z) => ZONES.find((q) => q.id === z)?.name ?? z, 'Georgia, serif'); e.panels?.write?.({ lang: 'en', t: (k) => house[k], by: 'Presented by' }); /* the site writes them in the visitor's language */ set({ phase: 'walk' }); window.S.ready = true }).catch((x) => { window.S.err = String(x.stack) }) }`

/** A program that does not compile makes the run red, whatever a script says at its end. */
let red = false
const broken = () => { if (!red) process.on('exit', () => { process.exitCode = 1 }); red = true }

/** Nothing is drawn or timed with a table of another stone: the museum would run without it and say nothing. A tree with no such check (the museum that is live) is let through; ANY_TABLE=1 lets all through, and says so. */
const fits = async () => { const f = path.join(ROOT, 'scripts/deploy/tables.ts'); if (!fs.existsSync(f)) return; const bad = await (await import(pathToFileURL(f).href)).strange(path.join(ROOT, 'public/world')); if (!bad.length) return; if (!process.env.ANY_TABLE) throw new Error(bad.join('\n')); console.log('WITHOUT ITS TABLES: ' + bad.join('\n')) }

/** `before` runs in the page before anything else; `got` is filled with what was fetched; `slow`: a line of so many megabits; `page`: with what the page asks of the engine (session.ts), as S.page; `helpers`: with the helpers off the page's thread, as in the served museum (without it the page does their work); `real`: built as the served museum is, for timings: else the page asks for each new program's log and stands still for it, but only then a broken program is reported. CHROME_SAYS=1 prints what the browser itself says. */
export async function open(tier = 'medium', { before = null, got = null, slow = 0, page = false, helpers = false, real = false } = {}) {
  await fits(); const define = real ? { 'process.env.NODE_ENV': '"production"' } : {}
  const js = buildSync({ define, stdin: { contents: page ? `import * as PAGE from './src/stone/ui/session.ts'\n${ENTRY.replace('window.S = { e,', 'window.S = { page: PAGE, e,').replace("set({ phase: 'walk' });", "set({ phase: 'walk' }); PAGE.attach(e); e.start();")}` : ENTRY, resolveDir: ROOT, loader: 'ts' }, bundle: true, write: false, format: 'esm', logLevel: 'error' }).outputFiles[0].text
  const pub = path.join(ROOT, 'public') + path.sep
  const hands = new Map(), hand = (u) => { const f = path.join(ROOT, 'src/stone/engine', path.basename(u)); if (!hands.has(u)) hands.set(u, fs.existsSync(f) ? buildSync({ define, entryPoints: [f], bundle: true, write: false, format: 'esm', logLevel: 'error' }).outputFiles[0].text : ''); return hands.get(u) }
  const packed = new Map(), squeeze = promisify(zlib.brotliCompress), srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0])
    if (u === '/') { r.setHeader('content-type', 'text/html'); return r.end('<body style="margin:0"><div style="width:100vw;height:100vh"><canvas style="width:100%;height:100%"></canvas></div><script type=module src=/main.js></script>') }
    if (u === '/main.js') { r.setHeader('content-type', 'text/javascript'); return r.end(js) }
    if (helpers && /^\/[a-z]+\.worker\.ts$/.test(u) && hand(u)) { r.setHeader('content-type', 'text/javascript'); return r.end(hand(u)) }
    const f = path.join(pub, u); if (!f.startsWith(pub) || !fs.existsSync(f)) { r.statusCode = 404; return r.end() }
    if (got) { const n = fs.statSync(f).size; got.bytes = (got.bytes ?? 0) + n; (got.files ??= {})[u] = n; (got.at ??= {})[u] ??= Date.now() }
    r.setHeader('content-type', TYPE[path.extname(f)] ?? 'application/octet-stream')
    if (slow && /\.(glb|bin|json)$/.test(f)) { r.setHeader('content-encoding', 'br'); let z = packed.get(f); if (!z) packed.set(f, (z = squeeze(fs.readFileSync(f), { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } }))); return z.then((b) => { r.setHeader('content-length', b.length); r.end(b) }) } // as the net sends them
    fs.createReadStream(f).pipe(r)
  })
  await new Promise((k) => srv.listen(0, '127.0.0.1', k))
  const win = process.platform === 'win32', b = await pp.launch({ executablePath: CHROME, headless: true, dumpio: !!process.env.CHROME_SAYS, protocolTimeout: Number(process.env.LOAD_MS ?? 300000), args: [...(process.env.CHROME_SAYS ? ['--enable-logging=stderr'] : []), ...(win ? ['--use-angle=d3d11'] : []), ...(process.env.SOFT ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] : []), '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-shader-disk-cache', ...(process.env.CHROME_ARGS ?? '').split(' ').filter(Boolean)], defaultViewport: { width: 1440, height: 810 } })
  const p = await b.newPage(), close = async () => { await b.close(); srv.close() }
  p.on('console', (m) => { if (/Shader Error|not compiled|the graphics are lost/.test(m.text())) { console.log(m.text().slice(0, 900)); broken() } }); p.on('pageerror', (x) => console.log('page error', x.message.slice(0, 400)))
  await p.evaluateOnNewDocument(() => addEventListener('webglcontextlost', (x) => { if (x.target.isConnected) console.error('the graphics are lost: every picture after this one is black, and two black ones are alike') }, true)) // such a run is red, whatever it compared
  if (before) await p.evaluateOnNewDocument(before)
  if (slow) await p.emulateNetworkConditions({ download: (slow * 1e6) / 8, upload: 1e6, latency: 30 })
  await p.goto(`http://127.0.0.1:${srv.address().port}/?tier=${tier}`)
  if (tier !== 'none') { await p.waitForFunction('window.S&&(S.ready||S.err)', { timeout: Number(process.env.LOAD_MS ?? 120000), polling: 100 }); const err = await p.evaluate('S.err'); if (err) { await close(); throw new Error(err) } }
  return { page: p, close }
}
/** Stand somewhere, let everything in sight finish loading, and hand back a JPEG. */
export const stand = (p, hour, pos, look, air = '') => p.evaluate(async (hour, pos, look, air) => {
  const { e, set } = window.S; await e.kindle?.(); e.film.playing = pos[1] > 14; set({ rain: air === 'rain', torch: air === 'torch' }); e.rain.now = air === 'rain' ? 1 : 0; e.u.uRain.value = e.rain.now; e.setHour(hour); e.mix = 0.999; e.frame(0.1); e.visitor.update = () => {}; e.film.update = () => {}
  e.camera.position.set(...pos); e.camera.up.set(0, 1, 0); e.camera.lookAt(...look); e.camera.updateMatrixWorld()
  const up = () => ![...(e.placed?.values() ?? [])].some((q) => !q.far && !(performance.now() - q.lost < 15000) && e.near?.(q) && e.off(q) < 95) // a visitor is held until the works stand; this goes round that, so it has to wait itself, or a stand is empty in the picture
  for (let k = 0; k < 6000; k++) { e.stream(); e.frame(0); await new Promise((r) => setTimeout(r, 12)); if (k > 25 && (k > 2500 || up()) && !e.busy && !e.cubeJobs.length && !e.lacking?.(window.S.get().zone)) break } // and every room in sight stands
  e.frame(0); for (let k = 0; k < 40; k++) { if (k % 8 === 7) await new Promise((r) => setTimeout(r)); e.frame(1 / 60) } // the picture is gathered over many frames
  return e.canvas.toDataURL('image/jpeg', 0.9)
}, hour, pos, look, air)
export const jpeg = (url) => Buffer.from(url.split(',')[1], 'base64')
