/**
 * What the visitor can touch -> public/world/touch.bin: the palace, the mountain's skin and its boulders, simplified to
 * a few centimetres, with the search tree already built so the browser only has to unpack it.
 *   npx tsx scripts/world/collide.mjs            after bake.mjs and scatter.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { agree, printOf, stones } from './stones.mjs'
import { madeBy, nameOf, packed } from './touch.mjs'
import { COLOSSUS, LEVELS, STAIRS } from '../../src/stone/world/plan.ts'
import { BOARD, SIGNS } from '../../src/stone/world/signs.ts'
const OUT = path.resolve(import.meta.dirname, '../../public/world'), t0 = Date.now(); await MeshoptSimplifier.ready; await MeshoptDecoder.ready
const pos = [], idx = []
/** Weld by place (light and texture seams mean nothing to a shoulder), then thin out within `err` metres. */
function thin(p, i, err) {
  const key = new Map(), map = new Uint32Array(p.length / 3), q = []
  for (let k = 0; k < map.length; k++) { const s = Math.round(p[k * 3] * 500) + '_' + Math.round(p[k * 3 + 1] * 500) + '_' + Math.round(p[k * 3 + 2] * 500); let w = key.get(s); if (w === undefined) { key.set(s, (w = q.length / 3)); q.push(p[k * 3], p[k * 3 + 1], p[k * 3 + 2]) } map[k] = w }
  const I = []; for (let t = 0; t < i.length; t += 3) { const a = map[i[t]], b = map[i[t + 1]], c = map[i[t + 2]]; if (a !== b && b !== c && a !== c) I.push(a, b, c) }
  const P = new Float32Array(q), [J] = err === 0 ? [I] : MeshoptSimplifier.simplify(new Uint32Array(I), P, 3, 0, err, ['ErrorAbsolute']), used = new Map(), op = [], oi = []
  for (const v of J) { let w = used.get(v); if (w === undefined) { used.set(v, (w = op.length / 3)); op.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]) } oi.push(w) }
  return [op, oi]
}
const add = ([p, i]) => { const b = pos.length / 3; for (const v of p) pos.push(v); for (const v of i) idx.push(v + b) }
/** Level floor in large pieces stays as it is: it is only a few triangles, and thinned beside its neighbours it opened a hole one fell through. */
const flat = (c, t) => { const [a, b, d] = [0, 1, 2].map((e) => c.i[t + e] * 3), p = c.p; return Math.abs(p[a + 1] - p[b + 1]) < 1e-3 && Math.abs(p[a + 1] - p[d + 1]) < 1e-3 && Math.abs((p[b] - p[a]) * (p[d + 2] - p[a + 2]) - (p[b + 2] - p[a + 2]) * (p[d] - p[a])) > 0.1 }
/** Turning stairs stay as they were carved: their steps are narrower than what thinning may move, and it opened holes in them. */
const turning = (c, t) => { const m = [0, 1, 2].map((e) => (c.p[c.i[t] * 3 + e] + c.p[c.i[t + 1] * 3 + e] + c.p[c.i[t + 2] * 3 + e]) / 3); return STAIRS.some((s) => Math.hypot(m[0] - s.c[0], m[2] - s.c[1]) < s.r + 0.6 && m[1] > s.y0 - 0.3 && m[1] < s.y1 + 3.2) }
/** Whether a triangle lies in one of the openings that are closed for the body, looked up by the square metre. */
function hollow(shut) {
  const cells = new Map(); for (const s of shut) { const X = [0, s.w], D = [0, -s.deep - 0.05], xs = [], zs = []; for (const q of X) for (const d of D) { xs.push(s.at[0] + s.R[0] * q + s.F[0] * d); zs.push(s.at[2] + s.R[1] * q + s.F[1] * d) } for (let i = Math.floor(Math.min(...xs)); i <= Math.max(...xs); i++) for (let j = Math.floor(Math.min(...zs)); j <= Math.max(...zs); j++) { const k = i * 10000 + j; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(s) } }
  return (c, t) => { const m = [0, 1, 2].map((e) => (c.p[c.i[t] * 3 + e] + c.p[c.i[t + 1] * 3 + e] + c.p[c.i[t + 2] * 3 + e]) / 3), near = cells.get(Math.floor(m[0]) * 10000 + Math.floor(m[2])); return !!near?.some((s) => { const x = m[0] - s.at[0], y = m[1] - s.at[1], z = m[2] - s.at[2], q = x * s.R[0] + z * s.R[1], d = x * s.F[0] + z * s.F[1]; return y > -0.001 && y < s.h + 0.001 && q > -0.001 && q < s.w + 0.001 && d < -0.004 && d > -s.deep - 0.05 }) }
}
// `--same <folder>`: the walls were made on another machine, beside the light: only whether they are of the stone that was baked
if (process.argv.includes('--same')) { agree(JSON.parse(fs.readFileSync(path.join(process.argv[process.argv.indexOf('--same') + 1], 'stone.json'), 'utf8')), JSON.parse(fs.readFileSync(path.join(OUT, 'manifest.json'), 'utf8')).stone, 'walls'); process.exit(0) }
/**
 * The boards of the cells hang a hand's breadth clear of the door posts, so that they can be read; between such a board and a broad work a shoulder no longer went through. For the body alone they
 * hang as far out as the posts. The eye still stays well before their face.
 */
const BACK = 0.1, boardsIn = SIGNS.filter((s) => s.zone === 'cells').map((s) => { const a = (s.yaw * Math.PI) / 180, R = [-Math.cos(a), -Math.sin(a)], F = [Math.sin(a), -Math.cos(a)]; return { s, at: (q, y, d) => [s.x + R[0] * q + F[0] * d, s.y + y, s.z + R[1] * q + F[1] * d], of: ([x, y, z]) => [(x - s.x) * R[0] + (z - s.z) * R[1], y - s.y, (x - s.x) * F[0] + (z - s.z) * F[1]] } })
const board = (c, t) => { const m = [0, 1, 2].map((e) => (c.p[c.i[t] * 3 + e] + c.p[c.i[t + 1] * 3 + e] + c.p[c.i[t + 2] * 3 + e]) / 3); return boardsIn.some(({ s, of }) => { const [q, y, d] = of(m); return Math.abs(q) < BOARD.w / 2 + 0.005 && Math.abs(y) < BOARD.h / 2 + 0.005 && d > s.proud - 0.06 && d < s.proud + 0.005 }) }
const Z = await stones(), log = []
// one must walk on the stone one sees; `--unbaked`: to walk on new stone before it has been lit
if (!process.argv.includes('--unbaked')) agree(printOf(Z), JSON.parse(fs.readFileSync(path.join(OUT, 'manifest.json'), 'utf8')).stone, 'walls')
for (const [k, c] of Object.entries(Z)) { if (!Array.isArray(c?.p) || k === 'plinth' || k === 'land') continue; 
  // ornament far over anyone's head, and not near an upper floor, is thinned harder than what is walked on and brushed against
  const low = [], high = [], level = [], steps = [], hid = hollow(c.shut ?? []); for (let t = 0; t < c.i.length; t += 3) { if (hid(c, t) || (k === 'cells' && board(c, t))) continue; if (turning(c, t)) { steps.push(c.i[t], c.i[t + 1], c.i[t + 2]); continue } if (flat(c, t)) { level.push(c.i[t], c.i[t + 1], c.i[t + 2]); continue } const y = Math.min(...[0, 1, 2].map((e) => c.p[c.i[t + e] * 3 + 1])); (k !== 'terrain' && y > 8.2 && LEVELS.every((l) => Math.abs(y - l) > 3) ? high : low).push(c.i[t], c.i[t + 1], c.i[t + 2]) }
  for (const s of c.shut ?? []) { const at = (q, y, d) => [s.at[0] + s.R[0] * q + s.F[0] * d, s.at[1] + y, s.at[2] + s.R[1] * q + s.F[1] * d], o = 0.22; add([[at(-o, -0.36, -0.02), at(s.w + o, -0.36, -0.02), at(s.w + o, s.h, -0.02), at(-o, s.h, -0.02), at(-o, -0.36, o), at(s.w + o, -0.36, o), at(s.w + o, s.h, o), at(-o, s.h, o)].flat(), [4, 5, 6, 4, 6, 7, 0, 4, 7, 0, 7, 3, 5, 1, 2, 5, 2, 6, 7, 6, 2, 7, 2, 3, 0, 1, 5, 0, 5, 4]]) }
  let n = 0; for (const [part, err] of [[steps, 0], [level, 0], [low, k === 'terrain' ? 0.08 : 0.045], [high, 0.2]]) if (part.length) { const r = thin(c.p, part, err); add(r); n += r[1].length } log.push(`${k} ${Math.round(c.i.length / 3000)}k>${Math.round(n / 3000)}k`) }
// slots in the picture that are narrower than a body, closed for the body alone: who squeezed in did not get out. In the corners of the
// Colossus's court half a metre is left between the wall and the first blind arch
const plug = (x0, y0, z0, x1, y1, z1) => { const p = []; for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) p.push(x, y, z); add([p, [0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3]]) }
for (const s of [-1, 1]) { const g = COLOSSUS, z = g.zc + s * g.half; plug(g.x0 - 0.1, -0.1, Math.min(z + s * 0.1, z - s * 0.42), g.x0 + 0.52, 7.6, Math.max(z + s * 0.1, z - s * 0.42)) }
for (const { s, at } of boardsIn) { const p = []; for (const q of [-BOARD.w / 2, BOARD.w / 2]) for (const y of [-BOARD.h / 2, BOARD.h / 2]) for (const d of [s.proud - BACK - 0.05, s.proud - BACK]) p.push(...at(q, y, d)); add([p, [0, 1, 3, 0, 3, 2, 4, 6, 7, 4, 7, 5, 0, 4, 5, 0, 5, 1, 2, 3, 7, 2, 7, 6, 0, 2, 6, 0, 6, 4, 1, 5, 7, 1, 7, 3]]) }
// boulders and outcrops, each kind thinned once and set down where the scatter put it. Bushes and ferns give way.
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }), S = JSON.parse(fs.readFileSync(path.join(OUT, 'scatter.json'))); let rocks = 0
for (const [name, d] of Object.entries(S)) {
  if (d.plant) continue
  const doc = await io.read(path.join(OUT, d.file)), node = doc.getRoot().listNodes().find((n) => n.getMesh()), pr = node.getMesh().listPrimitives()[0], A = pr.getAttribute('POSITION'), M = new THREE.Matrix4().fromArray(node.getWorldMatrix()), v = new THREE.Vector3(), p = []
  for (let i = 0; i < A.getCount(); i++) { v.fromArray(A.getElement(i, [])).applyMatrix4(M); p.push(v.x, v.y, v.z) }
  const [bp, bi] = thin(p, [...pr.getIndices().getArray()], name.includes('cliff') ? 0.22 : 0.06)
  for (const at of Object.values(d.at)) for (let i = 0; i < at.length; i += 7) { const [x, y, z, s, turn, lean] = at.slice(i, i + 6); if (s < 0.3) continue; const c = Math.cos(turn), n = Math.sin(turn), a = Math.cos(lean), b = Math.sin(lean), o = []
    for (let k = 0; k < bp.length; k += 3) { const X = bp[k], Y = a * bp[k + 1] - b * bp[k + 2], Zz = b * bp[k + 1] + a * bp[k + 2]; o.push((c * X + n * Zz) * s + x, Y * s + y, (-n * X + c * Zz) * s + z) } add([o, bi]); rocks++ }
  log.push(`${name} ${bi.length / 3}`)
}
const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < pos.length; i++) { const a = i % 3; if (pos[i] < lo[a]) lo[a] = pos[i]; if (pos[i] > hi[a]) hi[a] = pos[i] }
const ext = Math.max(...hi.map((v, a) => v - lo[a])), q = Uint16Array.from(pos, (v, i) => Math.round(((v - lo[i % 3]) / ext) * 65535)), P = Float32Array.from(q, (v, i) => lo[i % 3] + (v / 65535) * ext)
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1))
const bvh = new MeshBVH(g, { maxLeafTris: 8 }), s = MeshBVH.serialize(bvh, { cloneBuffers: false }), I = new Uint32Array(s.index)
if (s.roots.length !== 1) throw new Error('expected one tree')
const z = await packed({ lo, ext, version: s.version, stone: nameOf(printOf(Z)), by: madeBy() }, q, I, s.roots[0])
fs.writeFileSync(path.join(OUT, 'touch.bin'), z); if (process.argv.includes('--unbaked')) { const f = path.resolve(import.meta.dirname, '../../out'); fs.mkdirSync(f, { recursive: true }); fs.writeFileSync(path.join(f, 'stone.json'), JSON.stringify(printOf(Z))) }
console.log(log.join('  ')); console.log(`${I.length / 3} triangles, ${rocks} rocks, ${(z.length / 1e6).toFixed(2)} MB, ${((Date.now() - t0) / 1000).toFixed(1)} s`)
