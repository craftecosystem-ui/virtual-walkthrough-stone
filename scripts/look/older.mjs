/**
 * What a change to the stone's shader saves, against the shader of an older commit: both by turns in one browser, and whether one point of the picture is another.
 *   npx tsx scripts/look/older.mjs <file> <tier> <commit> [room:degrees,…] [turns]
 * Ends with 1 if a point differs that does not change by itself.
 */
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { buildSync } from 'esbuild'
import * as P from '../../src/stone/world/plan.ts'
import { open, ROOT, stand } from './browser.mjs'
const [file = 'older.json', tier = 'low', old, some = 'nave:90,nave:300,court:0,hall:0,marble:90,workshop:60', turns = '9'] = process.argv.slice(2)
const src = execFileSync('git', ['show', `${old}:src/stone/engine/shaders.ts`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 }), at = path.join(ROOT, 'src/stone/engine/shaders-was.ts'); fs.writeFileSync(at, src); let WAS; try { const js = buildSync({ entryPoints: [at], bundle: true, write: false, format: 'esm', logLevel: 'error' }).outputFiles[0].text, m = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64')); WAS = { fs: m.STONE_FS, vs: m.STONE_VS } } finally { fs.unlinkSync(at) }
const { page, close } = await open(tier), all = {}; let bad = 0
try {
  await page.evaluate((WAS) => { const { e } = S, g = e.gl.getContext(), X = g.drawingBufferWidth, Y = g.drawingBufferHeight, one = new Uint8Array(4), made = new Map()
    const stones = () => { const l = []; for (const c of [...e.chunks.map((q) => q.mesh), ...[...e.lits.values()].map((q) => q.group)]) c.traverse((m) => { if (m.isMesh && m.material.fragmentShader?.includes('void main(){int M=vM;')) l.push(m) }); return l }
    // the older words with what this room has switched on (LITE, MAPPED, SHEETS)
    const same = (was, now) => ['LITE', 'PHOTO', 'MAPPED', 'SHEETS'].reduce((s, k) => { const v = now.match(new RegExp(`#define ${k} (\\d)`))?.[1]; return v === undefined ? s : s.replace(new RegExp(`#define ${k} \\d`), `#define ${k} ${v}`) }, was)
    const older = () => { const l = stones().map((m) => { const now = m.material; let x = made.get(now.uuid); if (!x) { x = now.clone(); x.uniforms = now.uniforms; x.vertexShader = same(WAS.vs, now.vertexShader); x.fragmentShader = same(WAS.fs, now.fragmentShader); made.set(now.uuid, x) } m.material = x; return [m, now] }); return () => { for (const [m, now] of l) m.material = now } }
    const frame = () => { e.mirrored = null; e.frame(0) }, done = () => { g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, one) }, time = () => { frame(); done(); const t = []; for (let k = 0; k < 3; k++) { const a = performance.now(); frame(); done(); t.push(performance.now() - a) } return t.sort((a, b) => a - b)[1] }
    const take = () => { frame(); const p = new Uint8Array(X * Y * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X, Y, g.RGBA, g.UNSIGNED_BYTE, p); return p }, q = (l, k) => +[...l].sort((a, b) => a - b)[Math.floor(k * (l.length - 1))].toFixed(2)
    window.go = async (turns) => { const now = take(), own = new Set(); for (let k = 0; k < 2; k++) { const p = take(); for (let i = 0; i < p.length; i++) if (p[i] !== now[i]) own.add(i >> 2) } const back = older(); frame(); const was = take(); back(); let seen = 0, most = 0; for (let i = 0; i < was.length; i += 4) { if (own.has(i >> 2)) continue; const d = Math.max(Math.abs(was[i] - now[i]), Math.abs(was[i + 1] - now[i + 1]), Math.abs(was[i + 2] - now[i + 2])); if (d) { seen++; most = Math.max(most, d) } }
      const l = [], ms = []; for (let r = 0; r < turns; r++) { const a = time(), b = older(), t = time(); b(); const c = time(); ms.push(t); l.push(t - (a + c) / 2); await new Promise((k) => setTimeout(k)) } return { older: q(ms, 0.5), saves: [q(l, 0.25), q(l, 0.5), q(l, 0.75)], seen, most, own: own.size, programs: made.size } } }, WAS)
  for (const s of some.split(',')) { const [id, deg] = s.split(':'), z = P.ZONES.find((v) => v.id === id), a = (Number(deg) * Math.PI) / 180, [x, w] = z.arrive, y = (z.floor ?? 0) + P.EYE; await stand(page, 'day', [x, y, w], [x + Math.sin(a) * 10, y, w - Math.cos(a) * 10])
    const r = (all[s] = await page.evaluate((n) => { S.e.film.playing = false; return go(n) }, Number(turns))); if (r.seen) bad++; console.log(`${tier} ${s.padEnd(12)} older ${r.older} ms, the new one saves ${r.saves.join(' / ')} ms; ${r.seen} points differ, by ${r.most} at most (${r.own} change by themselves; ${r.programs} programs)`) }
  if (bad) process.exitCode = 1
} finally { fs.writeFileSync(file, JSON.stringify(all, null, 1)); await close() }
