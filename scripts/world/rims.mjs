/**
 * A slab that hangs a finger lower than its neighbour's ceiling shows its upright edge, thinner than a point of the picture, and the light that was worked out for that edge makes a dotted line of it.
 * In the finished file the edge takes its light and its carving from the slab's underside, along the corners both share. No corner moves and no face changes. For settle.mjs; a second time there is nothing to do.
 */
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import { glbOf, pad, X } from './corners.mjs'

/** `ends`: the two lower corners of the edge, in metres; `top`: how high it goes up; `most`: that many corners belong to it. */
export const RIMS = [{ chunk: 'lotus', what: 'the slab over the door to the Bazaar', ends: [[-70.1395, 4.5878, 35.2849], [-67.7017, 4.5878, 33.578]], top: 4.8877, near: 0.003, most: 4 }]

export function rimmed(file, chunk, rule) {
  const n = file.readUInt32LE(12), j = JSON.parse(file.subarray(20, 20 + n)), bin = file.subarray(28 + n), at = j.meshes[0].primitives[0].attributes, e = j.bufferViews[0].extensions[X], T = e.byteStride, of = (a) => j.accessors[at[a]].byteOffset ?? 0, P = of('POSITION'), N = of('NORMAL')
  const raw = new Uint8Array(e.count * T); MeshoptDecoder.decodeGltfBuffer(raw, e.count, T, bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter); const v = new DataView(raw.buffer), p = (i, a) => chunk.lo[a] + (v.getUint16(i * T + P + a * 2, true) / 65535) * chunk.ext
  const under = [], low = [[], []], [a, b] = rule.ends, across = [a[2] - b[2], b[0] - a[0]], long = Math.hypot(...across), near = (i, q, y) => Math.abs(p(i, 0) - q[0]) < rule.near && Math.abs(p(i, 2) - q[2]) < rule.near && Math.abs(p(i, 1) - y) < rule.near
  const out = (i) => v.getInt8(i * T + N + 1) === 0 && Math.abs(v.getInt8(i * T + N) * across[0] + v.getInt8(i * T + N + 2) * across[1]) > 125 * long // looks the way across the line between the two ends
  for (let i = 0; i < e.count; i++) { const k = rule.ends.findIndex((q) => near(i, q, q[1])); if (k < 0) continue; if (v.getInt8(i * T + N + 1) < -125) under[k] = i; else if (out(i)) low[k].push(i) }
  // the piers beside the door have corners at the same places: the edge's own are those of the faces that hang on its two lower corners
  const F = j.bufferViews[1].extensions[X], list = new Uint8Array(F.count * F.byteStride); MeshoptDecoder.decodeGltfBuffer(list, F.count, F.byteStride, bin.subarray(F.byteOffset, F.byteOffset + F.byteLength), F.mode, F.filter); const f = new Uint32Array(list.buffer), lower = new Set(low.flat()), of4 = new Set(lower); if (lower.size) for (let t = 0; t < f.length; t += 3) if ([f[t], f[t + 1], f[t + 2]].some((i) => lower.has(i))) for (let q = 0; q < 3; q++) of4.add(f[t + q])
  const own = rule.ends.map((q) => [...of4].filter((i) => near(i, q, q[1]) || near(i, q, rule.top))), all = own.flat()
  if (!all.length) return { file, turned: 0 }
  if (all.length !== rule.most || of4.size !== rule.most || under[0] === undefined || under[1] === undefined) return { file, turned: 0, left: all.length }
  // nearly the underside's own look, leaning a little out still, so that it goes on saying which side of the face is its front
  own.forEach((l, k) => { for (const i of l) { const side = [v.getInt8(i * T + N), v.getInt8(i * T + N + 2)]; for (const w of ['_MAP', '_TAN']) raw.copyWithin(i * T + of(w), under[k] * T + of(w), under[k] * T + of(w) + (w === '_MAP' ? 8 : 4)); v.setInt8(i * T + N, Math.round(side[0] * 0.29)); v.setInt8(i * T + N + 1, -121); v.setInt8(i * T + N + 2, Math.round(side[1] * 0.29)) } })
  const code = Buffer.from(MeshoptEncoder.encodeGltfBuffer(raw, e.count, T, 'ATTRIBUTES')), parts = [pad(code)], views = [{ ...j.bufferViews[0], extensions: { [X]: { ...e, byteOffset: 0, byteLength: code.length } } }]; delete views[0].extensions[X].filter; let to = parts[0].length
  for (const w of j.bufferViews.slice(1)) { const q = w.extensions[X], c = pad(Buffer.from(bin.subarray(q.byteOffset, q.byteOffset + q.byteLength))); parts.push(c); views.push({ ...w, extensions: { [X]: { ...q, byteOffset: to } } }); to += c.length }
  const body = Buffer.concat(parts); return { file: glbOf(pad(Buffer.from(JSON.stringify({ ...j, bufferViews: views, buffers: [{ byteLength: body.length }, j.buffers[1]] })), 32), body), turned: all.length }
}
