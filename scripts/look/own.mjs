/**
 * What a room's own program saves (src/stone/engine/parts.ts) and what the grain read at the level that fits a point saves (FITS in shaders.ts), each switched off by turns in one browser;
 * and how the picture changes: not at all by the first, and by the second only as much as finer grain than a point can show.
 *   npx tsx scripts/look/own.mjs <out folder> <tier> [room:degrees,…] [turns] [commit whose shader is to be compared besides]
 * Ends with 1 if a program of its own changes more than 40 points by more than 2 of 255, or the grain more than one point in a thousand.
 */
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { buildSync } from 'esbuild'
import * as P from '../../src/stone/world/plan.ts'
import { jpeg, open, ROOT, stand } from './browser.mjs'
const [out = 'own', tier = 'low', some = 'nave:90,nave:300,court:0,court:180,hall:0,marble:90', turns = '7', old = ''] = process.argv.slice(2), all = {}; let WAS = null, bad = 0; fs.mkdirSync(out, { recursive: true })
if (old) { const src = execFileSync('git', ['show', `${old}:src/stone/engine/shaders.ts`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 }), at = path.join(ROOT, 'src/stone/engine/shaders-was.ts'); fs.writeFileSync(at, src); try { const js = buildSync({ entryPoints: [at], bundle: true, write: false, format: 'esm', logLevel: 'error' }).outputFiles[0].text, m = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64')); WAS = { fs: m.STONE_FS, vs: m.STONE_VS } } finally { fs.unlinkSync(at) } }
const { page, close } = await open(tier)
try {
  await page.evaluate((WAS) => { const { e } = S, g = e.gl.getContext(), X = g.drawingBufferWidth, Y = g.drawingBufferHeight, one = new Uint8Array(4), made = new Map(), names = new Set()
    const stones = () => { const l = []; for (const c of [...e.chunks.map((q) => q.mesh), ...[...e.lits.values()].map((q) => q.group)]) c.traverse((m) => { if (m.isMesh && m.material.fragmentShader?.includes('void main(){int M=vM;')) l.push(m) }); return l }
    const same = (was, now) => ['LITE', 'PHOTO', 'MAPPED', 'SHEETS'].reduce((s, k) => { const v = now.match(new RegExp(`#define ${k} (\\d)`))?.[1]; return v === undefined ? s : s.replace(new RegExp(`#define ${k} \\d`), `#define ${k} ${v}`) }, was)
    const every = (s) => s.replace(/#define KINDS \d+/, '#define KINDS 8191').replace(/#define CUTS \d+/, '#define CUTS 7').replace(/#define RIND \d+/, '#define RIND 1').replace(/#define PLACES \d+/, '#define PLACES 4095'), finest = (s) => s.replace('#define FITS 1', '#define FITS 0')
    const HOW = { 'a program of its own': (m) => ({ f: every(m.fragmentShader), v: m.vertexShader }), 'grain that fits a point': (m) => ({ f: finest(m.fragmentShader), v: m.vertexShader }), ...(WAS ? { 'all of it, against before': (m) => ({ f: same(WAS.fs, m.fragmentShader), v: same(WAS.vs, m.vertexShader) }) } : {}) }
    const swap = (n) => { const l = stones().map((m) => { const now = m.material; names.add(now.fragmentShader); const k = n + now.uuid; let x = made.get(k); if (!x) { x = now.clone(); x.uniforms = now.uniforms; const w = HOW[n](now); x.fragmentShader = w.f; x.vertexShader = w.v; made.set(k, x) } m.material = x; return [m, now] }); return () => { for (const [m, now] of l) m.material = now } }
    const frame = () => { e.mirrored = null; e.frame(0) }, done = () => { g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, one) }, time = () => { frame(); done(); const t = []; for (let k = 0; k < 3; k++) { const a = performance.now(); frame(); done(); t.push(performance.now() - a) } return t.sort((a, b) => a - b)[1] }
    const take = () => { frame(); const p = new Uint8Array(X * Y * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X, Y, g.RGBA, g.UNSIGNED_BYTE, p); return p }, q = (l, k) => +[...l].sort((a, b) => a - b)[Math.floor(k * (l.length - 1))].toFixed(2)
    const shot = (p) => { const c = document.createElement('canvas'); c.width = X; c.height = Y; const x = c.getContext('2d'), m = x.createImageData(X, Y); for (let j = 0; j < Y; j++) m.data.set(p.subarray((Y - 1 - j) * X * 4, (Y - j) * X * 4), j * X * 4); for (let i = 3; i < m.data.length; i += 4) m.data[i] = 255; x.putImageData(m, 0, 0); return c.toDataURL('image/jpeg', 0.94) }
    window.go = async (turns) => { const now = take(), own = new Set(); for (let k = 0; k < 2; k++) { const p = take(); for (let i = 0; i < p.length; i++) if (p[i] !== now[i]) own.add(i >> 2) } const r = { how: {}, pics: { now: shot(now) }, points: X * Y, programs: 0 }, base = [], ls = {}
      for (const n of Object.keys(HOW)) { const back = swap(n); frame(); const was = take(); back(); const by = [0, 0, 0, 0]; let most = 0, w = null; for (let i = 0; i < was.length; i += 4) { if (own.has(i >> 2)) continue; const d = Math.max(Math.abs(was[i] - now[i]), Math.abs(was[i + 1] - now[i + 1]), Math.abs(was[i + 2] - now[i + 2])); if (d) { by[0]++; if (d > 2) by[1]++; if (d > 8) by[2]++; if (d > 24) by[3]++; if (d > most) { most = d; w = [(i >> 2) % X, Y - 1 - Math.floor((i >> 2) / X)] } } } r.how[n] = { changed: by[0], over2: by[1], over8: by[2], over24: by[3], most, at: w }; r.pics[n] = shot(was); ls[n] = []; await new Promise((k) => setTimeout(k)) }
      for (let t = 0; t < turns; t++) for (const n of t & 1 ? Object.keys(HOW).reverse() : Object.keys(HOW)) { const a = time(), back = swap(n), b = time(); back(); const c = time(); base.push(a); ls[n].push(b - (a + c) / 2); await new Promise((k) => setTimeout(k)) }
      for (const n in HOW) r.how[n].saves = [q(ls[n], 0.25), q(ls[n], 0.5), q(ls[n], 0.75)]; r.ms = q(base, 0.5); r.programs = names.size; const err = [...(e.gl.info.programs ?? [])].filter((p) => p.diagnostics && !p.diagnostics.runnable).length; r.broken = err; return r } }, WAS)
  for (const s of some.split(',')) { const [id, deg] = s.split(':'), z = P.ZONES.find((v) => v.id === id); if (!z) { console.log(`no room ${id}`); continue }
    const a = (Number(deg) * Math.PI) / 180, [x, w] = z.arrive, y = (z.floor ?? 0) + P.EYE; await stand(page, 'day', [x, y, w], [x + Math.sin(a) * 10, y, w - Math.cos(a) * 10])
    const { pics, ...r } = await page.evaluate((n) => { S.e.film.playing = false; return go(n) }, Number(turns)); all[s] = r; for (const [n, p] of Object.entries(pics)) fs.writeFileSync(path.join(out, `${tier}-${s.replace(':', '-')}-${n === 'now' ? 'now' : n.startsWith('a ') ? 'one-program' : n.startsWith('grain') ? 'finest' : 'before'}.jpg`), jpeg(p))
    console.log(`${tier} ${s}: ${r.ms} ms; ${r.programs} programs of stone so far${r.broken ? `; ${r.broken} DO NOT COMPILE` : ''}`); if (r.broken) bad++
    for (const [n, o] of Object.entries(r.how)) { console.log(`${tier} ${s.padEnd(10)} ${n.padEnd(26)} saves ${o.saves.join(' / ')} ms; points changed ${o.changed}, by more than 2: ${o.over2}, than 8: ${o.over8}, than 24: ${o.over24}; ${o.most} at most, at ${o.at}`); if (n.startsWith('a ') ? o.over2 > 40 : n.startsWith('grain') && o.over2 > r.points / 1000) bad++ } }
  if (bad) process.exitCode = 1
} finally { fs.writeFileSync(path.join(out, `own-${tier}.json`), JSON.stringify(all, null, 1)); await close() }
