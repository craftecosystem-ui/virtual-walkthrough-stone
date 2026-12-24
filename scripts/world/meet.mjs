/**
 * Where a moulding begins a little inside a wall, on the very surface that lines the opening beside it, the graphics card draws now the one and now the other: carved leaves and plain stone
 * change places in splinters while one walks past. In the finished file the moulding's hidden edge is put on the lining's own corners, so that the two meet there and nowhere lie over each other.
 * Order and number of corners stay, so the light, the blocks and the patches do too. For settle.mjs; a second time it finds nothing left to move.
 */
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import { glbOf, pad, X } from './corners.mjs'
import { opened } from './patches.mjs'

/** `at`, `out`: a place [x, z] in the wall's face and the way out of it; `y`: from where to where; `deep`: how far inside the edge lies; more corners than `most` is another stone than was looked at: then nothing is moved, and `left` says how many there were. */
export const MEETS = [{ chunk: 'upper', what: 'the frame of the Nave\'s great window', at: [45.361840, -23.812963], out: [-0.945817, 0.324701], y: [9.2, 13.4], deep: 0.03, most: 400 }]

/** Which corners go where: [the edge's, the lining's], among places on the metre kept to `step`. Also for the stone as it is laid (tests/unit/stone-twins.test.ts). */
export function meeting(pos, { at, out, y, deep }, step) {
  const edge = [], face = [], go = []
  for (let v = 0; v < pos.length / 3; v++) { const h = pos[v * 3 + 1]; if (h < y[0] || h > y[1]) continue; const d = (pos[v * 3] - at[0]) * out[0] + (pos[v * 3 + 2] - at[1]) * out[1]; if (Math.abs(d + deep) < 1.5 * step) edge.push(v); else if (Math.abs(d) < 1.5 * step) face.push(v) }
  for (const v of edge) { const p = [pos[v * 3] + out[0] * deep, pos[v * 3 + 1], pos[v * 3 + 2] + out[1] * deep]; let best = 2.5 * step, to = -1; for (const w of face) { const l = Math.hypot(pos[w * 3] - p[0], pos[w * 3 + 1] - p[1], pos[w * 3 + 2] - p[2]); if (l < best) { best = l; to = w } } if (to >= 0) go.push([v, to]) }
  return go
}
export function met(file, chunk, rule) {
  const { j, bin, pos } = opened(file, chunk), a = j.accessors[j.meshes[0].primitives[0].attributes.POSITION], e = j.bufferViews[0].extensions[X], go = meeting(pos, rule, chunk.ext / 65535)
  if (a.componentType !== 5123) throw new Error('places are not kept in sixteen bits')
  if (!go.length) return { file, met: 0 }; if (go.length > rule.most) return { file, met: 0, left: go.length }
  const raw = new Uint8Array(e.count * e.byteStride), o = a.byteOffset ?? 0, S = e.byteStride; MeshoptDecoder.decodeGltfBuffer(raw, e.count, S, bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter)
  for (const [v, w] of go) raw.copyWithin(v * S + o, w * S + o, w * S + o + 6)
  const code = Buffer.from(MeshoptEncoder.encodeGltfBuffer(raw, e.count, S, 'ATTRIBUTES')), parts = [pad(code)], views = [{ ...j.bufferViews[0], extensions: { [X]: { ...e, byteOffset: 0, byteLength: code.length } } }]; delete views[0].extensions[X].filter; let to = parts[0].length
  for (const v of j.bufferViews.slice(1)) { const q = v.extensions[X], b = pad(Buffer.from(bin.subarray(q.byteOffset, q.byteOffset + q.byteLength))); parts.push(b); views.push({ ...v, extensions: { [X]: { ...q, byteOffset: to } } }); to += b.length }
  const body = Buffer.concat(parts); return { file: glbOf(pad(Buffer.from(JSON.stringify({ ...j, bufferViews: views, buffers: [{ byteLength: body.length }, j.buffers[1]] })), 32), body), met: go.length }
}
