/**
 * Which way round the carving lies on a face (its picture, or that picture mirrored) is one sign, written at each of its corners and taken unchanged from ONE of them (`flat` in the shaders).
 * A patch that is laid partly mirrored has corners where both kinds of face meet: there one corner can only speak for one of them, and the other face's carving would be lit from the wrong side.
 * The stone itself says which sign is right: how the picture runs over the face. Corners that speak for the other side are given a second time with the other sign, for the faces that need it;
 * light, places and every other face stay as they are. For settle.mjs, before the walls are cut into patches.
 */
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import { glbOf, pad, X } from './corners.mjs'

const read = (v, bin) => { const e = v.extensions[X], out = new Uint8Array(e.count * e.byteStride); MeshoptDecoder.decodeGltfBuffer(out, e.count, e.byteStride, bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter); return out }
/** The right sign of a face from its corners' places, facings, ways across and places on the carving; 0 where the picture has no extent there. How sure: 0..1. */
export function side(p, n, t, m) {
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], e = sub(p[1], p[0]), g = sub(p[2], p[0]), u1 = m[1][0] - m[0][0], v1 = m[1][1] - m[0][1], u2 = m[2][0] - m[0][0], v2 = m[2][1] - m[0][1], D = u1 * v2 - u2 * v1
  if (!D) return [0, 0]; const W = g.map((x, q) => (x * u1 - e[q] * u2) * Math.sign(D)), l = Math.hypot(...W); if (l < 1e-12) return [0, 0]
  let s = 0; for (let k = 0; k < 3; k++) { const N = n[k], T = t[k]; s += ((N[1] * T[2] - N[2] * T[1]) * W[0] + (N[2] * T[0] - N[0] * T[2]) * W[1] + (N[0] * T[1] - N[1] * T[0]) * W[2]) / l } return [Math.sign(s), Math.abs(s) / 3]
}
/** Gives back the file, how many faces had corners of both sides, how many corners were given twice, faces of two different stones or cuts (`other`: there must be none), and faces of one mind that the stone contradicts (`against`), which are only counted. */
export function sided(file) {
  const n0 = file.readUInt32LE(12), j = JSON.parse(file.subarray(20, 20 + n0)), at = j.meshes[0].primitives[0].attributes, out = { file, both: 0, twice: 0, other: 0, against: 0, sure: 0, faces: 0 }; if (at._TAN === undefined || at._MAP === undefined) return out
  const bin = file.subarray(28 + n0), S = j.bufferViews[0].extensions[X].byteStride, raw = read(j.bufferViews[0], bin), dv = new DataView(raw.buffer), count = raw.length / S, off = (k) => j.accessors[at[k]].byteOffset ?? 0, oP = off('POSITION'), oN = off('NORMAL'), oT = off('_TAN'), oM = off('_MAP'), oS = off('_SURFACE'), W = (v) => dv.getInt8(v * S + oT + 3)
  if (j.accessors[at._MAP].componentType !== 5123 || j.accessors[at._TAN].componentType !== 5120) throw new Error('not faces as light.mjs writes them')
  const P = (v) => [0, 2, 4].map((a) => dv.getUint16(v * S + oP + a, true)), V = (v, o) => [0, 1, 2].map((a) => dv.getInt8(v * S + o + a)), M = (v) => [4, 6].map((a) => dv.getUint16(v * S + oM + a, true)), lists = j.bufferViews.slice(1).map((v) => new Uint32Array(read(v, bin).buffer)), more = [], second = new Map()
  for (const l of lists) for (let t = 0; t < l.length; t += 3) {
    const f = [l[t], l[t + 1], l[t + 2]], w = f.map(W); out.faces++; if (f.some((v) => raw[v * S + oS] !== raw[f[0] * S + oS] || Math.abs(W(v)) !== Math.abs(w[0]))) { out.other++; continue } if (!w[0]) continue
    const mixed = w[0] !== w[1] || w[1] !== w[2], [s, sure] = side(f.map(P), f.map((v) => V(v, oN)), f.map((v) => V(v, oT)), f.map(M)); if (!mixed) { if (s && sure > 1000) { out.sure++; if (s !== Math.sign(w[0])) out.against++ } continue }
    out.both++; const right = s || Math.sign(w[0] + w[1] + w[2]) // no picture there to speak of: as most corners say
    f.forEach((v, k) => { if (Math.sign(w[k]) === right) return; let q = second.get(v); if (q === undefined) { second.set(v, (q = count + more.length)); more.push(v) } l[t + k] = q })
  }
  out.twice = more.length; out.verts = count + more.length; if (!more.length) return out
  const all = new Uint8Array(out.verts * S), dw = new DataView(all.buffer); all.set(raw); more.forEach((v, k) => { all.set(raw.subarray(v * S, v * S + S), (count + k) * S); dw.setInt8((count + k) * S + oT + 3, -W(v)) })
  const code = [Buffer.from(MeshoptEncoder.encodeGltfBuffer(all, out.verts, S, 'ATTRIBUTES')), ...lists.map((l) => Buffer.from(MeshoptEncoder.encodeGltfBuffer(new Uint8Array(l.buffer), l.length, 4, 'TRIANGLES')))]; let to = 0, lies = 0
  const views = j.bufferViews.map((v, k) => { const e = v.extensions[X], n = k ? lists[k - 1].length : out.verts, q = { ...v, byteLength: n * e.byteStride, ...(k ? { byteOffset: lies } : {}), extensions: { [X]: { ...e, byteOffset: to, byteLength: code[k].length, count: n } } }; lies += n * e.byteStride; to += pad(code[k]).length; return q }), body = Buffer.concat(code.map((c) => pad(c)))
  out.file = glbOf(pad(Buffer.from(JSON.stringify({ ...j, accessors: j.accessors.map((a) => (a.bufferView === 0 ? { ...a, count: out.verts } : a)), bufferViews: views, buffers: [{ byteLength: body.length }, { ...j.buffers[1], byteLength: lies }] })), 32), body); return out
}
