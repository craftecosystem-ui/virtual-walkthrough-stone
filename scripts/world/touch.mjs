/**
 * Packs what the visitor can touch (public/world/touch.bin), every triangle where it was: a third of what the same tree weighed written out whole.
 *   npx tsx scripts/world/touch.mjs [file]        packs one that was written whole
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { createHash } from 'node:crypto'
import { MeshoptEncoder } from 'meshoptimizer'
import { grown } from '../../src/stone/world/collide.ts'

/** One name for the stone of all rooms, out of their fingerprints (stones.mjs, printOf; `stone` in manifest.json): written into touch.bin, so that nobody walks on other stone than is shown. */
export const nameOf = (prints) => createHash('sha1').update(JSON.stringify(Object.entries(prints).sort(([a], [b]) => (a < b ? -1 : 1)))).digest('hex').slice(0, 12)

/** Which collide.mjs worked the walls out: the same stone can be walked on in two ways, and a bake brings the walls of the script it began with (land.mjs asks). */
export const madeBy = () => createHash('sha1').update(fs.readFileSync(path.join(import.meta.dirname, 'collide.mjs'), 'utf8').replaceAll('\r\n', '\n')).digest('hex').slice(0, 12)
/** `q`: places in 65535ths of `ext` from `lo`; `idx`: triangles in the order of the tree; `root`: the tree as three-mesh-bvh writes it. */
export async function packed({ lo, ext, version, stone, by }, q, idx, root) {
  await MeshoptEncoder.ready; const n = root.byteLength / 32, u = new Uint32Array(root), s = new Uint16Array(root), shape = new Uint8Array(n)
  for (let k = 0; k < n; k++) { const leaf = s[k * 16 + 15] === 0xffff, v = leaf ? s[k * 16 + 14] : u[k * 8 + 7]; if (v > (leaf ? 251 : 2)) throw new Error('a box that does not fit'); shape[k] = leaf ? 4 + v : v }
  // the places in the order the triangles ask for them, so that neighbours lie side by side
  const to = new Uint32Array(q.length / 3).fill(0xffffffff), at = new Uint16Array((q.length / 3) * 4), I = new Uint32Array(idx.length); let c = 0
  for (let i = 0; i < idx.length; i++) { const v = idx[i]; if (to[v] === 0xffffffff) { for (let a = 0; a < 3; a++) at[c * 4 + a] = q[v * 3 + a]; to[v] = c++ } I[i] = to[v] }
  const pos = new Float32Array(c * 3); for (let i = 0; i < c; i++) for (let a = 0; a < 3; a++) pos[i * 3 + a] = lo[a] + (at[i * 4 + a] / 65535) * ext
  // it has to grow back with the same branches, and with boxes that hold the old ones and are hardly wider
  const back = grown(shape, I, pos), f = new Float32Array(root), F = new Float32Array(back), U = new Uint32Array(back)
  for (let k = 0; k < n * 8; k++) { const m = k % 8, wider = m < 3 ? f[k] - F[k] : F[k] - f[k]; if (m < 6 ? !(wider >= 0 && wider < 3e-4) : U[k] !== u[k]) throw new Error(`the tree does not grow back as it was: ${k >> 3} ${m} ${wider}`) }
  const a = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(I.buffer), I.length, 4), b = MeshoptEncoder.encodeVertexBuffer(new Uint8Array(at.buffer, 0, c * 8), c, 8)
  const head = Buffer.from(JSON.stringify({ lo, ext, verts: c, tris: I.length / 3, nodes: n, version, stone, by, idx: a.length, pos: b.length })), len = Buffer.alloc(4); len.writeUInt32LE(head.length)
  return zlib.gzipSync(Buffer.concat([len, head, a, b, shape]), { level: 9 })
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const file = process.argv[2] ?? path.resolve(import.meta.dirname, '../../public/world/touch.bin'), was = fs.readFileSync(file), r = zlib.gunzipSync(was), n = r.readUInt32LE(0), h = JSON.parse(r.subarray(4, 4 + n)); if (h.idx) { console.log('packed already'); process.exit(0) }
  let o = 4 + n; const cut = (k) => r.buffer.slice(r.byteOffset + o, r.byteOffset + (o += k)), idx = new Uint32Array(cut(h.tris * 12)), root = cut(h.nodes), z = await packed(h, new Uint16Array(cut(h.verts * 6)), idx, root)
  fs.writeFileSync(file, z); console.log(`${(was.length / 1e6).toFixed(2)} > ${(z.length / 1e6).toFixed(2)} MB`)
}
