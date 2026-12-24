/**
 * Walls whose upper edge ends exactly at a ceiling, without sharing its corners: the ceiling's edge runs straight for metres, the wall's has a corner every few centimetres, and between the two
 * a hair stays open through which the sky or a sunlit rock shows as a row of bright dots. In the finished file such an edge is lifted a few millimetres into the ceiling, where nobody sees it.
 * Order and number of corners stay, so the light, the blocks and the patches do too. For settle.mjs; a second time it finds nothing left to lift.
 */
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import { glbOf, pad, X } from './corners.mjs'
import { opened } from './patches.mjs'

/** `y`: the ceiling's height; `steps`: how far to lift, in the file's own steps (1.6 mm in the Upper Walk); more corners than `most` is another stone than was looked at: then nothing is lifted, and `left` says how many there were. */
export const TUCKS = [{ chunk: 'upper', what: 'the Upper Walk\'s ceiling', y: 13.8, steps: 2, most: 2600 }]

export function tucked(file, chunk, { y, steps, most }) {
  const { j, bin, pos, lists } = opened(file, chunk), at = j.accessors[j.meshes[0].primitives[0].attributes.POSITION], e = j.bufferViews[0].extensions[X], step = chunk.ext / 65535, near = 1.5 * step, n = pos.length / 3, wall = new Uint8Array(n), other = new Uint8Array(n)
  if (at.componentType !== 5123) throw new Error('places are not kept in sixteen bits')
  const P = (v, a) => pos[v * 3 + a], list = lists[0]
  for (let t = 0; t < list.length; t += 3) { const v = [list[t], list[t + 1], list[t + 2]]; if (!v.some((q) => Math.abs(P(q, 1) - y) < near)) continue
    const u = [0, 1, 2].map((a) => P(v[1], a) - P(v[0], a)), w = [0, 1, 2].map((a) => P(v[2], a) - P(v[0], a)), c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...c); if (l < 1e-12) continue
    // the ceiling itself, and the sides of its sunk fields, which begin at this height and go up, stay where they are
    const stays = Math.abs(c[1] / l) > 0.5 || v.some((q) => P(q, 1) > y + near); for (const q of v) if (Math.abs(P(q, 1) - y) < near) (stays ? other : wall)[q] = 1 }
  const up = []; for (let v = 0; v < n; v++) if (wall[v] && !other[v]) up.push(v)
  if (!up.length) return { file, up: 0 }; if (up.length > most) return { file, up: 0, left: up.length }
  const raw = new Uint8Array(e.count * e.byteStride); MeshoptDecoder.decodeGltfBuffer(raw, e.count, e.byteStride, bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter)
  const view = new DataView(raw.buffer); for (const v of up) { const o = v * e.byteStride + (at.byteOffset ?? 0) + 2, h = view.getUint16(o, true) + steps; if (h > 65535) throw new Error('the ceiling is the highest there is'); view.setUint16(o, h, true) }
  if (at.max) for (const v of up) at.max[1] = Math.max(at.max[1], view.getUint16(v * e.byteStride + (at.byteOffset ?? 0) + 2, true))
  const code = Buffer.from(MeshoptEncoder.encodeGltfBuffer(raw, e.count, e.byteStride, 'ATTRIBUTES')), parts = [pad(code)], views = [{ ...j.bufferViews[0], extensions: { [X]: { ...e, byteOffset: 0, byteLength: code.length } } }]; delete views[0].extensions[X].filter; let to = parts[0].length
  for (const v of j.bufferViews.slice(1)) { const q = v.extensions[X], b = pad(Buffer.from(bin.subarray(q.byteOffset, q.byteOffset + q.byteLength))); parts.push(b); views.push({ ...v, extensions: { [X]: { ...q, byteOffset: to } } }); to += b.length }
  const body = Buffer.concat(parts); return { file: glbOf(pad(Buffer.from(JSON.stringify({ ...j, bufferViews: views, buffers: [{ byteLength: body.length }, j.buffers[1]] })), 32), body), up: up.length }
}
