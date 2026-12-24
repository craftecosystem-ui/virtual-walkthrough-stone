/**
 * What the files that a visit fetches weigh, by kind, and what of it is there for nothing: the same bytes under two names, the same carving in two rooms' sheets, the same picture or faces in two
 * works, and what a tighter packing that loses nothing would take off. Changes no file.
 *   npx tsx scripts/world/waste.mjs [out.json]
 */
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { lists, PUBLIC, visit } from './fetched.mjs'
const sha = (b) => crypto.createHash('sha1').update(b).digest('hex'), MB = (n) => +(n / 1e6).toFixed(1), Z = zlib.constants, br = (b, q) => zlib.brotliCompressSync(b, { params: { [Z.BROTLI_PARAM_QUALITY]: q, [Z.BROTLI_PARAM_LGWIN]: 24, [Z.BROTLI_PARAM_SIZE_HINT]: b.length } }).length
const zs = (b) => zlib.zstdCompressSync(b, { params: { [Z.ZSTD_c_compressionLevel]: 22, [Z.ZSTD_c_windowLog]: 25 } }).length
const kindOf = (f) => f.startsWith('/pieces/') ? (f.includes('.far.') ? 'works, far' : f.includes('.full.') ? 'works, finest' : f.endsWith('.glb') ? 'works, near' : 'works, lists') : /relief-small/.test(f) ? 'carving, small' : /relief/.test(f) ? 'carving, fine' : /light-small/.test(f) ? 'light, small' : /light/.test(f) ? 'light, fine' : /prop-/.test(f) ? 'plants and boulders' : f.endsWith('.glb') ? 'stone' : f.endsWith('.webp') ? 'pictures of stone and sky' : 'the rest'
const l = lists('high'), files = visit({ ...l, close: [] }), rows = {}, same = new Map(), layers = new Map(), parts = new Map(), twice = { files: 0, layers: 0, parts: 0 }, names = [], glb = {}
const doubled = (map, id, size, who, what) => { const was = map.get(id); if (was === undefined) { map.set(id, who); return false } twice[what] += size; names.push(`${what}: ${was} = ${who} ${MB(size)}`); return true }
for (const f of files) {
  const at = path.join(PUBLIC, f); if (!fs.existsSync(at)) { console.log('not here', f); continue } const b = fs.readFileSync(at), k = kindOf(f), r = (rows[k] ??= { files: 0, raw: 0, host: 0, best: 0 }); r.files++; r.raw += b.length; doubled(same, sha(b), b.length, f, 'files')
  let best = b.length, host = b.length
  if (f.endsWith('.ktx2')) { const u = (o) => Number(b.readBigUInt64LE(o)), n = Math.max(1, b.readUInt32LE(40)), m = Math.max(1, b.readUInt32LE(32)); best = 80 + 24 * n + 300
    for (let i = 0; i < n; i++) { const o = u(80 + 24 * i), s = u(88 + 24 * i), raw = zlib.zstdDecompressSync(b.subarray(o, o + s)), t = zs(raw); best += Math.min(s, t); if (k.startsWith('carving')) for (let q = 0; q < m; q++) doubled(layers, sha(raw.subarray((raw.length / m) * q, (raw.length / m) * (q + 1))), s / m, `${f} level ${i} sheet ${q}`, 'layers') } }
  else if (!f.endsWith('.webp')) { host = Math.min(b.length, br(b, 5)); best = Math.min(b.length, br(b, 11)) }
  if (f.startsWith('/pieces/') && f.endsWith('.glb')) { const n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), base = 28 + n, view = (v) => b.subarray(base + (v.byteOffset ?? 0), base + (v.byteOffset ?? 0) + v.byteLength), pics = new Set((j.images ?? []).map((i) => i.bufferView)), g = (glb[k] ??= { json: 0, pictures: 0, faces: 0, unused: 0 }), used = new Set((j.textures ?? []).map((t) => t.extensions?.EXT_texture_webp?.source ?? t.source)); g.json += n
    for (const [i, v] of (j.bufferViews ?? []).entries()) { const e = v.extensions?.EXT_meshopt_compression, d = e ? b.subarray(base + (e.byteOffset ?? 0), base + (e.byteOffset ?? 0) + e.byteLength) : view(v); if (pics.has(i)) { g.pictures += d.length; if (!used.has(j.images.findIndex((q) => q.bufferView === i))) g.unused += d.length } else g.faces += d.length; if (d.length > 2000) doubled(parts, sha(d), d.length, `${f}#${i}`, 'parts') } }
  r.host += host; r.best += best }
console.log('kind | files | MB on the disk | MB as the host packs it | MB packed as tightly as can be, nothing lost'); const all = { files: 0, raw: 0, host: 0, best: 0 }
for (const [k, r] of Object.entries(rows).sort((a, b) => b[1].raw - a[1].raw)) { console.log(`${k} | ${r.files} | ${MB(r.raw)} | ${MB(r.host)} | ${MB(r.best)}`); for (const q in all) all[q] += r[q] } console.log(`all | ${all.files} | ${MB(all.raw)} | ${MB(all.host)} | ${MB(all.best)}`)
for (const [k, g] of Object.entries(glb)) console.log(`${k}: faces ${MB(g.faces)}, pictures ${MB(g.pictures)} (asked for by nothing ${MB(g.unused)}), names ${MB(g.json)}`)
console.log('there twice, MB:', JSON.stringify(Object.fromEntries(Object.entries(twice).map(([k, v]) => [k, MB(v)])))); for (const n of names.slice(0, 80)) console.log('  ', n)
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify({ rows, glb, twice, names }))
