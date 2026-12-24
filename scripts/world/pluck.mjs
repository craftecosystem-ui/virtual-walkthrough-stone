/**
 * Faces that were left standing by mistake, taken out of the finished files: their three corners become one, so that nothing is drawn there and every list, block and patch keeps its length. Light,
 * the stone's print, the table of what is seen and the walking surface stay as they are. Only what is surplus can be cured so; with the next stone the cure belongs into the room itself. For settle.mjs.
 */
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import { glbOf, pad, X } from './corners.mjs'
import { opened } from './patches.mjs'
import { MAT } from './kit/stone.mjs'

/**
 * One entry for every fault: `chunk`, `what` in words, `most` faces that may go from the fine list (more, and the landing stops), and one of the two:
 * `is(corners, stone)` is asked for every face; `find(o)` is given the whole file once and answers with `(list, first) => boolean`, for rules that need a face's neighbours or differ from list to list.
 * `o`: `pos` (three metres a corner), `lists` (the fine one, then the coarser ones in one), `cells` (blocks: start and length in the fine list, then in the coarser ones), `stone(v)`, `facing(v, axis)`.
 */
export const SURPLUS = [
  // the lower half of every upright tile of the plan's plain drum, kept under water by its middle, stood out of the water as a comb of spikes round the flower
  { chunk: 'lotus', what: 'spikes round the stone flower', most: 144, is: (q, stone) => stone !== MAT.marble && stone !== MAT.limestone && stone !== MAT.granite && q.every(([x, , z]) => Math.abs(Math.hypot(x + 79.5, z - 16.4) - 1.15) < 0.06) && q.some(([, y]) => y > -0.02) && q.some(([, y]) => y < -0.02) },
]
const KIND = { 5120: ['getInt8', 1], 5122: ['getInt16', 2], 5126: ['getFloat32', 4] }
/**
 * The file without the faces the `rules` name (`sum`: how many went from the fine list and from the coarser ones), and with the faces of the coarser lists turned round that thinning has folded over:
 * a room's stone is drawn from its front alone, so such a face was a hole, and in the mountain's skin a black patch (`turned`). The fine list is never turned.
 */
export function plucked(file, chunk, rules = []) {
  const { j, bin, pos, lists } = opened(file, chunk), acc = j.meshes[0].primitives[0].attributes, S = j.accessors[acc._SURFACE], N = j.accessors[acc.NORMAL], e = j.bufferViews[0].extensions[X], raw = new Uint8Array(e.count * e.byteStride), sum = lists.map(() => 0); let turned = 0
  MeshoptDecoder.decodeGltfBuffer(raw, e.count, e.byteStride, bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter)
  const view = new DataView(raw.buffer), [get, size] = KIND[N.componentType], P = (v, a) => pos[v * 3 + a], facing = (v, a) => view[get](v * e.byteStride + (N.byteOffset ?? 0) + a * size, true)
  const o = { pos, lists, cells: chunk.cells, stone: (v) => raw[v * e.byteStride + (S.byteOffset ?? 0)], facing }, asked = rules.map((r) => r.find?.(o) ?? ((k, t) => r.is([0, 1, 2].map((q) => { const v = lists[k][t + q]; return [P(v, 0), P(v, 1), P(v, 2)] }), o.stone(lists[k][t]))))
  const gone = lists.map((l, k) => { const g = []; for (let t = 0; t < l.length; t += 3) if (l[t] !== l[t + 1] && asked.some((f) => f(k, t))) g.push(t); return g }) // all are asked before the first one goes
  gone.forEach((g, k) => { sum[k] = g.length; for (const t of g) lists[k][t + 1] = lists[k][t + 2] = lists[k][t] })
  lists.forEach((l, k) => { for (let t = 0; t < l.length; t += 3) { const [a, b, c] = [l[t], l[t + 1], l[t + 2]]; if (a === b) continue
    if (!k) continue; const u = [0, 1, 2].map((q) => P(b, q) - P(a, q)), w = [0, 1, 2].map((q) => P(c, q) - P(a, q)), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (Math.hypot(...n) < 1e-9) continue
    // first and last corner change places: both name the same stone (patches.mjs, mixed)
    if ([a, b, c].reduce((q, v) => q + n[0] * facing(v, 0) + n[1] * facing(v, 1) + n[2] * facing(v, 2), 0) < 0) { l[t] = c; l[t + 2] = a; turned++ } } })
  if (!turned && !sum.some(Boolean)) return { file, sum, turned }
  const parts = [pad(Buffer.from(bin.subarray(0, e.byteLength)))], views = [j.bufferViews[0]]; let to = parts[0].length
  j.bufferViews.slice(1).forEach((v, i) => { const l = lists[i], code = Buffer.from(MeshoptEncoder.encodeGltfBuffer(new Uint8Array(l.buffer), l.length, 4, 'TRIANGLES')); parts.push(pad(code)); views.push({ ...v, extensions: { [X]: { ...v.extensions[X], byteOffset: to, byteLength: code.length } } }); to += parts.at(-1).length })
  const body = Buffer.concat(parts); return { file: glbOf(pad(Buffer.from(JSON.stringify({ ...j, bufferViews: views, buffers: [{ byteLength: body.length }, j.buffers[1]] })), 32), body), sum, turned }
}
