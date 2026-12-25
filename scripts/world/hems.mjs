/**
 * Hairs in the Workshop through which the sky shows. Its rough walls stand in tiers, each a little behind the one below; near the corners of the room the two faces come so close that the upper hangs
 * a centimetre or two over the lower, and a steep look goes in between its hem and the lower one's rim, which end at the same height. And where two lanes of the ceiling lie higher and lower, the head of the
 * upright strip between them and the edge of the higher lane are broken at different places, so that they touch only here and there. In the finished file the hems go a little further down, behind the
 * lower tier's rim or just before it, and the heads a little further up, above the ceiling, where nobody sees them. Order and number of corners stay, so the light, the blocks and the patches do too.
 * For settle.mjs; a second time it finds nothing left to move.
 */
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import { glbOf, pad, X } from './corners.mjs'
import { opened } from './patches.mjs'

/** `levels`: where one tier ends and the next begins; `down`: how far its hem goes; `between`: from where to where the ceilings lie, whose lanes are looked at (the light shafts' mouths far above are not); `up`: how far their heads go; more corners than `most` is another stone than was looked at: then nothing is moved, and `left` says how many there were. */
export const HEMS = [{ chunk: 'workshop', what: 'the quarry walls\' tiers and the lanes of its ceiling', levels: [2.7, 5.1, 7.4, 9.7], down: 0.07, between: [8, 13.5], up: 0.015, most: [2400, 250] }]

/** Which corners go down, and which up. */
export function hems(pos, list, { levels, between: [low, high] }, step) {
  const near = 1.5 * step, hem = new Uint8Array(pos.length / 3), other = new Uint8Array(hem.length), at = (v) => [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]], name = (v) => at(v).map((q) => Math.round(q / step)).join()
  const less = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((q) => q / l) }
  const edges = new Map(), roof = new Uint8Array(hem.length), strip = new Uint8Array(hem.length)
  for (let t = 0; t < list.length; t += 3) {
    const v = [list[t], list[t + 1], list[t + 2]], p = v.map(at), c = cross(less(p[1], p[0]), less(p[2], p[0])); if (Math.hypot(...c) < 1e-9) continue; const n = unit(c)
    for (const y of levels) if (p.some((q) => Math.abs(q[1] - y) < near)) { const upper = Math.abs(n[1]) < 0.35 && p.every((q) => q[1] > y - near) && p.some((q) => q[1] > y + 0.1); for (const [k, q] of p.entries()) if (Math.abs(q[1] - y) < near) (upper ? hem : other)[v[k]] = 1 }
    if (p.some((q) => q[1] > low && q[1] < high)) for (const q of v) (Math.abs(n[1]) < 0.1 ? strip : roof)[q] = 1
    if (p.every((q) => q[1] > low && q[1] < high) && (n[1] < -0.5 || Math.abs(n[1]) < 0.1)) for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3], key = [name(a), name(b)].sort().join(' '); edges.set(key, edges.has(key) ? null : { a, b, c: v[(k + 2) % 3], n }) }
  }
  // a place may be kept several times, once for each face that ends there: all of them go together, or none
  const whole = (can, not, wanted) => { const held = new Set(), l = []; for (let v = 0; v < not.length; v++) if (not[v]) held.add(name(v)); for (let v = 0; v < can.length; v++) if (can[v] && (!wanted || wanted.has(name(v))) && !held.has(name(v))) l.push(v); return l }
  // the ceiling's free edges, each with the way into its own face, and the upright strips' that look towards such a face and end at its height
  const roofs = new Map(), cell = (x, z) => `${Math.floor(x * 4)},${Math.floor(z * 4)}`, up = new Set(), free = [...edges.values()].filter((e) => e && (e.long = Math.hypot(...less(at(e.b), at(e.a)))) > 0.02)
  for (const e of free) { if (e.n[1] > -0.5) continue; const a = at(e.a), d = less(at(e.b), a), l = dot(d, d), w = less(at(e.c), a), s = dot(w, d) / l, q = { a, d, l, into: unit(w.map((x, i) => x - s * d[i])) }, m = Math.ceil(e.long * 8); let last = ''; for (let k = 0; k <= m; k++) { const key = cell(a[0] + (d[0] * k) / m, a[2] + (d[2] * k) / m); if (key !== last) { if (!roofs.has(key)) roofs.set(key, []); roofs.get(key).push(q); last = key } } }
  for (const e of free) { if (e.n[1] < -0.5) continue; const h = Math.max(pos[e.a * 3 + 1], pos[e.b * 3 + 1]); if (pos[e.c * 3 + 1] > h) continue
    for (const v of [e.a, e.b]) { const p = at(v); let is = false; for (let x = -1; !is && x < 2; x++) for (let z = -1; !is && z < 2; z++) for (const r of roofs.get(cell(p[0] + x * 0.25, p[2] + z * 0.25)) ?? []) { const s = Math.min(1, Math.max(0, dot(less(p, r.a), r.d) / r.l)), f = less(p, r.a.map((q, i) => q + s * r.d[i])); if (Math.hypot(f[0], f[2]) < 0.006 && Math.abs(f[1]) < 0.006 && dot(r.into, e.n) > 0.5) { is = true; break } } if (is) up.add(name(v)) } }
  return { down: whole(hem, other), up: whole(strip, roof, up) }
}
export function hemmed(file, chunk, rule) {
  const { j, bin, pos, lists } = opened(file, chunk), at = j.accessors[j.meshes[0].primitives[0].attributes.POSITION], e = j.bufferViews[0].extensions[X], step = chunk.ext / 65535, { down, up } = hems(pos, lists[0], rule, step)
  if (at.componentType !== 5123) throw new Error('places are not kept in sixteen bits')
  if (!down.length && !up.length) return { file, down: 0, up: 0 }; if (down.length > rule.most[0] || up.length > rule.most[1]) return { file, down: 0, up: 0, left: Math.max(down.length, up.length) }
  const raw = new Uint8Array(e.count * e.byteStride); MeshoptDecoder.decodeGltfBuffer(raw, e.count, e.byteStride, bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter)
  const view = new DataView(raw.buffer), move = (l, d) => { for (const v of l) { const o = v * e.byteStride + (at.byteOffset ?? 0) + 2, h = view.getUint16(o, true) + Math.round(d / step); if (h < 0 || h > 65535) throw new Error('outside the room\'s own measure'); view.setUint16(o, h, true); if (at.max) at.max[1] = Math.max(at.max[1], h); if (at.min) at.min[1] = Math.min(at.min[1], h) } }
  move(down, -rule.down); move(up, rule.up)
  const code = Buffer.from(MeshoptEncoder.encodeGltfBuffer(raw, e.count, e.byteStride, 'ATTRIBUTES')), parts = [pad(code)], views = [{ ...j.bufferViews[0], extensions: { [X]: { ...e, byteOffset: 0, byteLength: code.length } } }]; delete views[0].extensions[X].filter; let to = parts[0].length
  for (const v of j.bufferViews.slice(1)) { const q = v.extensions[X], b = pad(Buffer.from(bin.subarray(q.byteOffset, q.byteOffset + q.byteLength))); parts.push(b); views.push({ ...v, extensions: { [X]: { ...q, byteOffset: to } } }); to += b.length }
  const body = Buffer.concat(parts); return { file: glbOf(pad(Buffer.from(JSON.stringify({ ...j, bufferViews: views, buffers: [{ byteLength: body.length }, j.buffers[1]] })), 32), body), down: down.length, up: up.length }
}
