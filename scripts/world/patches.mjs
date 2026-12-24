/**
 * Cuts the blocks of a room's walls into patches of a few metres, so that only those are drawn that lie in the picture and can be seen from where one stands
 * (sight.mjs). A block is still drawn as fine or as coarse as a whole, in one draw; its lists of faces are only put in order, patch after patch. For settle.mjs.
 */
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import { glbOf, pad, X } from './corners.mjs'

/** Metres along the side of a patch: of the rooms, and of the mountain's skin. */
export const SIDE = 5, SKIN = 15
const read = (v, bin) => { const e = v.extensions[X], out = new Uint8Array(e.count * e.byteStride); MeshoptDecoder.decodeGltfBuffer(out, e.count, e.byteStride, bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter); return out }
/** A walls' file taken apart: its places on the metre and its lists of faces. */
export function opened(file, chunk) {
  const n = file.readUInt32LE(12), j = JSON.parse(file.subarray(20, 20 + n)), bin = file.subarray(28 + n), S = j.bufferViews[0].extensions[X].byteStride, raw = read(j.bufferViews[0], bin), q = new DataView(raw.buffer), pos = new Float32Array((raw.length / S) * 3)
  for (let v = 0; v < pos.length / 3; v++) for (let a = 0; a < 3; a++) pos[v * 3 + a] = chunk.lo[a] + (q.getUint16(v * S + a * 2, true) / 65535) * chunk.ext
  return { j, bin, pos, lists: j.bufferViews.slice(1).map((v) => new Uint32Array(read(v, bin).buffer)) }
}
/**
 * Faces whose first and last corner do not name the same stone and the same cut. There must be none: a face takes both unchanged from one of its corners (`flat` in the
 * shaders), and engine.ts lets the graphics chip choose the first instead of the last, because that is twice as fast on Windows.
 */
export function mixed(file) {
  const n = file.readUInt32LE(12), j = JSON.parse(file.subarray(20, 20 + n)), bin = file.subarray(28 + n), views = new Map(), of = (k) => { if (!views.has(k)) views.set(k, read(j.bufferViews[k], bin)); return views.get(k) }; let bad = 0, faces = 0
  for (const { primitives } of j.meshes) for (const { attributes: at, indices } of primitives) {
    if (at._SURFACE === undefined || indices === undefined) continue; const ix = j.accessors[indices], whole = of(ix.bufferView), l = new Uint32Array(whole.buffer, whole.byteOffset + (ix.byteOffset ?? 0), ix.count), said = [[at._SURFACE, 0], [at._TAN, 3]].filter(([k]) => k !== undefined).map(([k, add]) => { const a = j.accessors[k]; return [of(a.bufferView), (a.byteOffset ?? 0) + add, j.bufferViews[a.bufferView].extensions[X].byteStride] })
    if (ix.componentType !== 5125 || said.some(([, , S]) => !S)) throw new Error('not faces as light.mjs writes them')
    for (let t = 0; t < l.length; t += 3) { faces++; if (said.some(([b, o, S]) => b[l[t] * S + o] !== b[l[t + 2] * S + o])) bad++ } }
  return { bad, faces }
}
/** Gives back the file with its lists in order, and for every block how many corners of faces each patch has: in the fine list, then in every coarser one (none: the list before serves). */
export function patched(file, chunk, side = SIDE) {
  const { j, bin, pos, lists: [near, far] } = opened(file, chunk), out = [], key = (l, t) => [0, 1, 2].map((a) => Math.floor((pos[l[t] * 3 + a] + pos[l[t + 1] * 3 + a] + pos[l[t + 2] * 3 + a]) / 3 / side)).join()
  for (const c of chunk.cells) { const sets = [], names = new Set()
    for (let k = 0; k < c.length; k += 2) { const l = k ? far : near, m = new Map(); if (!c[k + 1]) { sets.push(null); continue } for (let t = c[k]; t < c[k] + c[k + 1]; t += 3) { const q = key(l, t); let b = m.get(q); if (!b) { m.set(q, (b = [])); names.add(q) } b.push(l[t], l[t + 1], l[t + 2]) } sets.push(m) }
    // neighbours after one another: what is seen together is then drawn in few strokes
    const at = [...names].map((q) => [q, q.split(',').map(Number)]).sort(([, a], [, b]) => a[1] - b[1] || a[0] - b[0] || a[2] - b[2]).map(([q]) => q)
    sets.forEach((m, k) => { if (m) (k ? far : near).set(at.flatMap((q) => m.get(q) ?? []), c[k * 2]) }); out.push(sets.map((m) => (m ? at.map((q) => m.get(q)?.length ?? 0) : null))) }
  const parts = [pad(Buffer.from(bin.subarray(0, j.bufferViews[0].extensions[X].byteLength)))], views = [j.bufferViews[0]]; let to = parts[0].length
  j.bufferViews.slice(1).forEach((v, i) => { const l = [near, far][i], code = Buffer.from(MeshoptEncoder.encodeGltfBuffer(new Uint8Array(l.buffer), l.length, 4, 'TRIANGLES')); parts.push(pad(code)); views.push({ ...v, extensions: { [X]: { ...v.extensions[X], byteOffset: to, byteLength: code.length } } }); to += parts.at(-1).length })
  const body = Buffer.concat(parts); return { file: glbOf(pad(Buffer.from(JSON.stringify({ ...j, bufferViews: views, buffers: [{ byteLength: body.length }, j.buffers[1]] })), 32), body), patches: out }
}
