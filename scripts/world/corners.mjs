/**
 * A room lit point by point takes its light from its map. The light of its stone's corners is then wanted only by the photograph's rays, and by a room whose
 * map cannot be had: it goes into a file of its own, <room>-corners, and is not on the way of whoever walks. For settle.mjs.
 */
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'

export const X = 'EXT_meshopt_compression', pad = (b, by = 0) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4, by)])
/** A file of its two halves, the description and what it describes. */
export function glbOf(js, body) { const head = Buffer.alloc(20), bh = Buffer.alloc(8); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + body.length, 8); head.writeUInt32LE(js.length, 12); head.writeUInt32LE(0x4e4f534a, 16); bh.writeUInt32LE(body.length, 0); bh.writeUInt32LE(0x004e4942, 4); return Buffer.concat([head, js, bh, body]) }
/** The walls' file without the light of its corners, and that light: for every corner its stone, its own shade, bounced sky and rind, then its four lights and their colour. Nothing is lost between the two. */
export function parted(file) {
  const n = file.readUInt32LE(12), j = JSON.parse(file.subarray(20, 20 + n)), bin = file.subarray(28 + n), at = j.meshes[0].primitives[0].attributes; if (at._LIGHT === undefined || at._MAP === undefined) return null
  const V = j.bufferViews[0], c = V.extensions[X], S = c.byteStride; if (S !== 36 || Object.values(at).some((k) => j.accessors[k].bufferView !== 0)) throw new Error('not a wall as light.mjs writes it')
  const all = new Uint8Array(c.count * S); MeshoptDecoder.decodeGltfBuffer(all, c.count, S, bin.subarray(c.byteOffset, c.byteOffset + c.byteLength), c.mode, c.filter)
  const T = 28, main = new Uint8Array(c.count * T), rest = new Uint8Array(c.count * 12)
  for (let v = 0; v < c.count; v++) { const s = v * S; main.set(all.subarray(s, s + 16), v * T); main[v * T + 13] = main[v * T + 14] = 0; main.set(all.subarray(s + 24, s + 36), v * T + 16); rest.set(all.subarray(s + 12, s + 24), v * 12) }
  const code = Buffer.from(MeshoptEncoder.encodeGltfBuffer(main, c.count, T, 'ATTRIBUTES')), parts = [pad(code)]; let to = parts[0].length, was = V.byteLength; const own = { ...V, byteLength: main.length, byteStride: T, extensions: { [X]: { ...c, byteOffset: 0, byteLength: code.length, byteStride: T } } }, views = [own]
  for (const w of j.bufferViews.slice(1)) { const e = w.extensions[X], b = pad(Buffer.from(bin.subarray(e.byteOffset, e.byteOffset + e.byteLength))); parts.push(b); views.push({ ...w, byteOffset: w.byteOffset - was + main.length, extensions: { [X]: { ...e, byteOffset: to } } }); to += b.length }
  // the two accessors stay in the list, unused, so that every other keeps its number
  const move = new Map([[at._MAP, 16], [at._TAN, 24]]), gone = new Set([at._LIGHT, at._TINT]), accessors = j.accessors.map((a, k) => (move.has(k) ? { ...a, byteOffset: move.get(k) } : gone.has(k) ? { ...a, byteOffset: 12 } : a)), body = Buffer.concat(parts)
  const meshes = j.meshes.map((m) => ({ ...m, primitives: m.primitives.map((p) => { const { _LIGHT, _TINT, ...a } = p.attributes; void _LIGHT; void _TINT; return { ...p, attributes: a } }) })), js = pad(Buffer.from(JSON.stringify({ ...j, meshes, accessors, bufferViews: views, buffers: [{ byteLength: body.length }, { ...j.buffers[1], byteLength: j.buffers[1].byteLength - was + main.length }] })), 32)
  return { walls: glbOf(js, body), corners: Buffer.from(MeshoptEncoder.encodeVertexBuffer(rest, c.count, 12)), rest, main }
}
