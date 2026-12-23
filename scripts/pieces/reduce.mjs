/**
 * For the workshop's own pieces; world pieces are made by build.mjs.
 * Stage A: a downloaded scan -> one clean mesh per texture at two levels of detail, cached outside the repository.
 *   node scripts/pieces/reduce.mjs <rawDir> <cacheDir> [--tris 48000] [--shard i/n]
 */
import fs from 'node:fs'
import path from 'node:path'
import { Logger, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, dequantize, flatten, join, metalRough, prune, simplify, textureCompress, unpartition, weld } from '@gltf-transform/functions'
import draco3d from 'draco3d'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'

const [raw, cache] = process.argv.slice(2), opt = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d }
const TRIS = Number(opt('--tris', 48000)), [si, sn] = opt('--shard', '0/1').split('/').map(Number)
await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule(), 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })
// scans whose every triangle has its own texture seam: welded by position, coloured by the museum's own stone
const BARE = new Set(['d5c86e', 'ff5f85', '3a2d94', '769d78', 'd1ff40'])
const count = (d) => d.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((n, p) => n + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0)
fs.mkdirSync(cache, { recursive: true })
// largest first, dealt round the shards, so they finish together
const files = fs.readdirSync(raw).filter((f) => f.endsWith('.glb')).map((f) => [f, fs.statSync(path.join(raw, f)).size]).sort((a, b) => b[1] - a[1]).filter((_, i) => i % sn === si)
for (const [f] of files) {
  const id = f.slice(0, -4), out = path.join(cache, id + '.glb')
  if (fs.existsSync(out)) continue
  const t = Date.now()
  try {
    const doc = await io.read(path.join(raw, f)); doc.setLogger(new Logger(Logger.Verbosity.ERROR))
    await doc.transform(metalRough())
    for (const x of doc.getRoot().listExtensionsUsed()) if (/unlit|specular|ior|clearcoat|sheen|transmission/i.test(x.extensionName)) x.dispose()
    for (const a of doc.getRoot().listAnimations()) a.dispose(); for (const s of doc.getRoot().listSkins()) s.dispose()
    for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) { if (p.getMode() !== 4) { p.dispose(); continue } for (const s of p.listSemantics()) if (!['POSITION', 'NORMAL', 'TEXCOORD_0'].includes(s)) p.setAttribute(s, null) }
    // scans split into 65k pieces carry their own normals: drop them so the seams weld, recompute later
    for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) p.setAttribute('NORMAL', null)
    // some scanners put the only photograph in the glow slot
    for (const m of doc.getRoot().listMaterials()) if (!m.getBaseColorTexture() && m.getEmissiveTexture()) { m.setBaseColorTexture(m.getEmissiveTexture()).setBaseColorFactor([1, 1, 1, 1]) }
    for (const m of doc.getRoot().listMaterials()) m.setOcclusionTexture(null).setEmissiveTexture(null).setMetallicRoughnessTexture(null)
    if (BARE.has(id)) { const one = doc.getRoot().listMaterials()[0]; one.setBaseColorTexture(null).setNormalTexture(null).setBaseColorFactor([1, 1, 1, 1]); for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) p.setAttribute('TEXCOORD_0', null).setMaterial(one) }
    const before = count(doc)
    await doc.transform(dequantize(), flatten(), dedup(), join({ keepNamed: false }), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, TRIS / before), error: 0.02 }), prune({ keepAttributes: false }), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 84 }), unpartition())
    await io.write(out, doc)
    console.log(id, Math.round(before), '->', Math.round(count(doc)), 'mats', doc.getRoot().listMaterials().length, 'nrm', !!doc.getRoot().listMaterials()[0]?.getNormalTexture(), (fs.statSync(out).size / 1e6).toFixed(1) + 'MB', ((Date.now() - t) / 1000).toFixed(1) + 's')
  } catch (e) { console.log(id, 'FAILED', e.message) }
}
