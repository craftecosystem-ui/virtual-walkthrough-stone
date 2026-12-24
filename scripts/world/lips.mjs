/**
 * The flower panels of the Bazaar: the innermost row of the frame ended a finger before the relief behind it, and whoever looked along the wall saw between the two out of the mountain. In the finished
 * file that row is set further into the wall, through the relief's plane. Only corners move, and only into the wall; faces, sheet and light map stay. For settle.mjs; a second time there is nothing to do.
 */
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import { glbOf, pad, X } from './corners.mjs'
import * as P from '../../src/stone/world/plan.ts'

const S = P.SIDE, BAYS = P.STREET.behind[1], edges = [S.x0, ...BAYS.flatMap((x) => [x - 1.95, x + 1.95]), S.x1]
/** The panels as rooms/bazaar.mjs cuts them: along the wall, up it, and the frame's innermost row, 0.13 within their edge. `wall`: 0 the two long sides, -1 and 1 the ends of the street. */
const PANELS = []; for (let k = 0; k < edges.length; k += 2) { const a = edges[k], b = edges[k + 1]; if (b - a <= 1.2) continue; const x = (a + b) / 2, w = Math.min(1.24, b - a - 0.5); PANELS.push({ wall: 0, q: [x - w / 2 + 0.13, 0.91, x + w / 2 - 0.13, 0.78 + Math.min(2.3, w * 2.3) - 0.13] }) }
for (const q of [-1, 1]) PANELS.push({ wall: -1, q: [q * 6.9 - 0.39, 1.08, q * 6.9 + 0.39, 3.07] }, { wall: 1, q: [q * 3.65 - 0.59, 1.08, q * 3.65 + 0.59, 3.67] })
/** Along a wall and how far behind its face; and back. */
const onto = (wall, a, b) => (wall ? [b, wall * a - (wall > 0 ? S.x1 : -S.x0)] : [a, Math.abs(b) - S.half]), from = (wall, m, d, b) => (wall ? [wall * (d + (wall > 0 ? S.x1 : -S.x0)), m] : [m, Math.sign(b) * (S.half + d)])
/** `lip`: where the row lies behind the wall's face; `to`: where it goes. */
export const LIPS = [{ chunk: 'bazaar', what: 'the flower panels', panels: PANELS, lip: [0.04, 0.057], to: 0.1, near: 0.004, most: 1200 }]

export function sunk(file, chunk, rule) {
  const n = file.readUInt32LE(12), j = JSON.parse(file.subarray(20, 20 + n)), bin = file.subarray(28 + n), at = j.meshes[0].primitives[0].attributes, e = j.bufferViews[0].extensions[X], T = e.byteStride, off = j.accessors[at.POSITION].byteOffset ?? 0
  const raw = new Uint8Array(e.count * T); MeshoptDecoder.decodeGltfBuffer(raw, e.count, T, bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter); const v = new DataView(raw.buffer), p = (i, a) => chunk.lo[a] + (v.getUint16(i * T + off + a * 2, true) / 65535) * chunk.ext; let moved = 0; const seen = new Set(), deep = []
  for (let i = 0; i < e.count; i++) { const y = p(i, 1); if (y < 0.8 || y > 3.8) continue; const [a, b] = P.ofWing(rule.chunk, p(i, 0), p(i, 2))
    let m, d; const k = rule.panels.findIndex(({ wall, q: [x0, y0, x1, y1] }) => { [m, d] = onto(wall, a, b); return d >= rule.lip[0] && d <= rule.lip[1] && Math.abs(Math.max(x0 - m, m - x1, y0 - y, y - y1)) < rule.near }); if (k < 0) continue
    const [x, z] = P.inWing(rule.chunk, ...from(rule.panels[k].wall, m, rule.to, b)); v.setUint16(i * T + off, Math.round(((x - chunk.lo[0]) / chunk.ext) * 65535), true); v.setUint16(i * T + off + 4, Math.round(((z - chunk.lo[2]) / chunk.ext) * 65535), true); moved++; deep.push(d); seen.add(k + (rule.panels[k].wall ? '' : b > 0 ? ' left' : ' right')) }
  if (!moved || moved > rule.most) return { file, moved: 0, left: moved }
  const code = Buffer.from(MeshoptEncoder.encodeGltfBuffer(raw, e.count, T, 'ATTRIBUTES')), parts = [pad(code)], views = [{ ...j.bufferViews[0], extensions: { [X]: { ...e, byteOffset: 0, byteLength: code.length } } }]; delete views[0].extensions[X].filter; let to = parts[0].length
  for (const w of j.bufferViews.slice(1)) { const q = w.extensions[X], b = pad(Buffer.from(bin.subarray(q.byteOffset, q.byteOffset + q.byteLength))); parts.push(b); views.push({ ...w, extensions: { [X]: { ...q, byteOffset: to } } }); to += b.length }
  const body = Buffer.concat(parts); return { file: glbOf(pad(Buffer.from(JSON.stringify({ ...j, bufferViews: views, buffers: [{ byteLength: body.length }, j.buffers[1]] })), 32), body), moved, seen: seen.size, deep }
}
