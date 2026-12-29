/** Reads a packed light sheet and a packed stone as the museum does. */
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { MeshoptDecoder } from 'meshoptimizer'
await MeshoptDecoder.ready
const at = path.join(import.meta.dirname, '../../node_modules/three/examples/jsm/libs/basis'), RGBA = 13
let made
const basis = () => (made ??= (async () => { const mod = { exports: {} }; new Function('module', 'exports', 'require', '__dirname', '__filename', fs.readFileSync(path.join(at, 'basis_transcoder.js'), 'utf8'))(mod, mod.exports, createRequire(import.meta.url), at, ''); const b = await mod.exports({ wasmBinary: fs.readFileSync(path.join(at, 'basis_transcoder.wasm')) }); b.initializeBasis(); return b })())
/** All pictures of a sheet, coarseness by coarseness and layer by layer, a byte a channel. */
export async function seen(ktx) {
  const B = await basis(), f = new B.KTX2File(new Uint8Array(ktx)); if (!f.isValid() || !f.startTranscoding()) throw new Error('not a sheet that can be read')
  const out = []; for (let l = 0; l < f.getLevels(); l++) { const i = f.getImageLevelInfo(l, 0, 0), one = []; for (let y = 0; y < Math.max(1, f.getLayers()); y++) { const d = new Uint8Array(f.getImageTranscodedSizeInBytes(l, y, 0, RGBA)); if (!f.transcodeImage(d, l, y, 0, RGBA, 0, -1, -1)) throw new Error('a picture of the sheet cannot be read'); one.push(d) } out.push({ w: i.origWidth, h: i.origHeight, layers: one }) }
  f.close(); f.delete(); return out
}
/** The finest faces of a packed stone: places, facings and where each corner lies on the light sheet. */
export function stone(file) {
  const b = fs.readFileSync(file), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n), kept = new Map()
  const view = (i) => { if (kept.has(i)) return kept.get(i); const v = j.bufferViews[i], e = v.extensions?.EXT_meshopt_compression; let o; if (e) { const d = new Uint8Array(e.count * e.byteStride); MeshoptDecoder.decodeGltfBuffer(d, e.count, e.byteStride, bin.subarray(e.byteOffset ?? 0, (e.byteOffset ?? 0) + e.byteLength), e.mode, e.filter); o = [d, e.byteStride] } else o = [bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength), v.byteStride]; kept.set(i, o); return o }
  const get = (i, c) => { const a = j.accessors[i], [o, st] = view(a.bufferView), dv = new DataView(o.buffer, o.byteOffset), size = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[a.componentType], s = st || size * c, g = { 5120: 'getInt8', 5121: 'getUint8', 5122: 'getInt16', 5123: 'getUint16', 5125: 'getUint32', 5126: 'getFloat32' }[a.componentType], m = a.normalized ? { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType] : 1, out = new Float64Array(a.count * c); for (let v = 0; v < a.count; v++) for (let q = 0; q < c; q++) out[v * c + q] = dv[g]((a.byteOffset ?? 0) + v * s + q * size, true) / m; return out }
  const node = j.nodes.find((q) => q.mesh !== undefined), p = j.meshes[node.mesh].primitives[0], at = get(p.attributes.POSITION, 3), s = node.scale ?? [1, 1, 1], t = node.translation ?? [0, 0, 0]; for (let i = 0; i < at.length; i++) at[i] = at[i] * s[i % 3] + t[i % 3]
  return { at, facing: get(p.attributes.NORMAL, 3), map: get(p.attributes._MAP, 4), along: get(p.attributes._TAN, { VEC3: 3, VEC4: 4 }[j.accessors[p.attributes._TAN].type]), wide: { VEC3: 3, VEC4: 4 }[j.accessors[p.attributes._TAN].type], faces: Uint32Array.from(get(p.indices, 1)) }
}
