/**
 * Whether a room's own program (src/stone/engine/parts.ts) leaves out anything the room does have. What was found out for the room is given to the one general program as numbers while it runs, instead of
 * being cut from its words: worked out by the same instructions, the picture must then be the same to the last bit. Where it is not, a stone, a sheet or a place is missing in parts.ts.
 * Beside it, how many points the cut program changes: with nothing missing, those are the last digits of another way of reckoning, along edges.
 *   npx tsx scripts/look/missing.mjs <file> <tier> [spots in a room] [turns at each]
 * Ends with 1 if one point of one view is missing something.
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [file = 'missing.json', tier = 'low', spots = '5', turns = '4'] = process.argv.slice(2), { page, close } = await open(tier), all = []; let bad = 0, cut = 0, most = 0, onEdge = 0
/** Places in a room, as far from one another as may be, beginning where one arrives. */
const places = (z) => { const floor = z.floor ?? 0, l = [], own = [[z.arrive[0], z.arrive[1], floor]]; for (let x = P.REACH.x0; x < P.REACH.x1; x += 1.7) for (let w = P.REACH.z0; w < P.REACH.z1; w += 1.7) for (const y of P.floorsAt(x, w)) if (P.walkable(x, w, y) && P.zoneIn(x, y + P.EYE, w) === z.id) l.push([x, w, y])
  while (own.length < Number(spots) && l.length) { let best = null, far = 0; for (const q of l) { const d = Math.min(...own.map((o) => Math.hypot(o[0] - q[0], o[1] - q[1], 2 * (o[2] - q[2])))); if (d > far) { far = d; best = q } } if (!best || far < 2) break; own.push(best) } return own }
try {
  await page.evaluate(() => { const { e } = S, g = e.gl.getContext(), X = g.drawingBufferWidth, Y = g.drawingBufferHeight, made = new Map()
    const stones = () => { const l = []; for (const c of [...e.chunks.map((q) => q.mesh), ...[...e.lits.values()].map((q) => q.group)]) c.traverse((m) => { if (m.isMesh && m.material.fragmentShader?.includes('void main(){int M=vM;')) l.push(m) }); return l }, num = (s, k) => Number(s.match(new RegExp(`#define ${k} (\\d+)`))[1])
    const every = (s) => s.replace(/#define KINDS \d+/, '#define KINDS 8191').replace(/#define CUTS \d+/, '#define CUTS 7').replace(/#define RIND \d+/, '#define RIND 1').replace(/#define PLACES \d+/, '#define PLACES 4095')
    // the same words in both, and only the numbers differ: so the compiler has nothing to cut in either
    const asked = (s) => s.replace(/#define KINDS \d+/, 'uniform int uKi;uniform int uCu;uniform int uRi;uniform int uPl;\n#define KINDS uKi').replace(/#define CUTS \d+/, '#define CUTS uCu').replace(/#define RIND \d+/, '#define RIND uRi').replace(/#define PLACES \d+/, '#define PLACES uPl')
    const ALL = { uKi: 8191, uCu: 7, uRi: 1, uPl: 4095 }, swap = (n) => { const l = stones().map((m) => { const now = m.material, k = n + now.uuid; let x = made.get(k); if (!x) { x = now.clone(); const f = now.fragmentShader, v = n === 'all' ? ALL : { uKi: num(f, 'KINDS'), uCu: num(f, 'CUTS'), uRi: num(f, 'RIND'), uPl: num(f, 'PLACES') }; x.uniforms = n === 'every' ? now.uniforms : { ...now.uniforms, ...Object.fromEntries(Object.entries(v).map(([q, value]) => [q, { value }])) }; x.fragmentShader = n === 'every' ? every(f) : asked(f); made.set(k, x) } m.material = x; return [m, now] }); return () => { for (const [m, now] of l) m.material = now } }
    const take = () => { e.mirrored = null; e.frame(0); const p = new Uint8Array(X * Y * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X, Y, g.RGBA, g.UNSIGNED_BYTE, p); return p }, with_ = (n) => { const back = swap(n); take(); const p = take(); back(); return p }
    const diff = (a, b, over, edge) => { let n = 0, most = 0, at = null, side = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (d > over) { n++; if (d > most) { most = d; at = [(i >> 2) % X, Y - 1 - Math.floor((i >> 2) / X)] } if (edge) { let k = 0; for (const o of [-8, -4, 4, 8, -8 * X, -4 * X, 4 * X, 8 * X]) for (let c = 0; c < 3; c++) k = Math.max(k, Math.abs((a[i + c] ?? 0) - (a[i + o + c] ?? a[i + c]))); if (k > 6) side++ } } } return { n, most, at, side } }
    window.go = () => { const a = with_('all'), b = with_('own'), c = take(), d = with_('all'), noise = diff(a, d, 0), pal = diff(a, b, 0), words = diff(c, a, 2, true); return { noise: noise.n, missing: pal, cut: words } } })
  for (const z of P.ZONES) for (const [k, [x, w, floor]] of places(z).entries()) for (let t = 0; t < Number(turns); t++) { const a = ((t + 0.5 * (k & 1)) * 2 * Math.PI) / Number(turns), y = floor + P.EYE; await stand(page, k % 3 === 1 ? 'gold' : k % 3 === 2 ? 'night' : 'day', [x, y, w], [x + Math.sin(a) * 10, y + (t & 1 ? 1.5 : 0), w - Math.cos(a) * 10])
    const r = await page.evaluate(() => { S.e.film.playing = false; return go() }); all.push({ zone: z.id, at: [x, y, w], a, ...r }); cut += r.cut.n; onEdge += r.cut.side; most = Math.max(most, r.cut.most)
    if (r.missing.n > r.noise) { bad++; console.log(`${tier} ${z.id} ${x.toFixed(1)},${y.toFixed(1)},${w.toFixed(1)} looking ${Math.round((a * 180) / Math.PI)}: ${r.missing.n} points MISS SOMETHING, by ${r.missing.most}, at ${r.missing.at} (${r.noise} change by themselves)`) } }
  console.log(`${tier}: ${all.length} views, day, evening and night; in ${bad} of them a room's program lacks something it has. The cut words change ${cut} points by more than 2 in all of them, ${most} at most, ${cut ? Math.round((100 * onEdge) / cut) : 100} % of these at an edge`); if (bad) process.exitCode = 1
} finally { fs.writeFileSync(file, JSON.stringify(all)); await close() }
