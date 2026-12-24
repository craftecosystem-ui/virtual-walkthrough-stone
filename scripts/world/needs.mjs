/**
 * What each room's stone asks of its shader: which kinds of stone its faces are (vM), which sheets of carving or marks of tools (vCut.x), whether any of it is crusted, and how large its box is, so that
 * a part of the shader that speaks of another kind, sheet or place can be left out of that room's program without changing a point. Read from the finished files, face by face.
 *   npx tsx scripts/world/needs.mjs [folder]      one line of JSON for each chunk
 */
import fs from 'node:fs'
import path from 'node:path'
import { MeshoptDecoder } from 'meshoptimizer'
import { X } from './corners.mjs'
await MeshoptDecoder.ready
const dir = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, '../../public/world')), man = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'))
for (const [k, c] of Object.entries(man.chunks)) { const f = path.join(dir, c.file); if (!fs.existsSync(f)) continue
  const b = fs.readFileSync(f), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n), read = (i) => { const e = j.bufferViews[i].extensions[X], o = new Uint8Array(e.count * e.byteStride); MeshoptDecoder.decodeGltfBuffer(o, e.count, e.byteStride, bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter); return [o, e.byteStride] }
  const { attributes: at, indices } = j.meshes[0].primitives[0], S = j.accessors[at._SURFACE], T = at._TAN === undefined ? null : j.accessors[at._TAN], [raw, step] = read(S.bufferView), [t, wide] = T ? read(T.bufferView) : [], I = j.accessors[indices], [ix] = read(I.bufferView), l = new Uint32Array(ix.buffer, I.byteOffset ?? 0, I.count), kinds = {}, sheets = {}; let crust = 0
  for (let i = 0; i < l.length; i += 3) { const v = l[i], m = raw[v * step + (S.byteOffset ?? 0)]; kinds[m] = (kinds[m] ?? 0) + 1; if ([0, 1, 2].some((q) => raw[l[i + q] * step + (S.byteOffset ?? 0) + 3] > 1)) crust++; if (T) { const w = new Int8Array(t.buffer, l[i] * wide + (T.byteOffset ?? 0) + 3, 1)[0] / 127, s = Math.floor((Math.abs(w) * 127) / 5 + 0.5) - 1; sheets[s] = (sheets[s] ?? 0) + 1 } }
  console.log(JSON.stringify({ room: k, faces: l.length / 3, kinds, ...(T ? { sheets } : {}), crusted: crust, lo: c.lo, hi: c.hi })) }
