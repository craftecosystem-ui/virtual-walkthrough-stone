/**
 * The full-detail version of the workshop's own pieces: public/pieces/<id>.full.glb (world pieces: build.mjs)
 *   node scripts/pieces/full.mjs <workshop dir> <world raw dir> [--only id,id] [--shard i/n]
 * Nothing is simplified: every triangle of the sculpture is kept (only what trim.json names is cut away), and colour, normal and roughness textures are the
 * source's own files (JPEG and WebP copied byte for byte; PNG re-packed losslessly). Only the storage changes: 16-bit
 * positions over the piece (0.03 mm on a two-metre figure) and meshopt's lossless packing.
 */
import fs from 'node:fs'
import path from 'node:path'
import * as THREE from 'three'
import { Logger, NodeIO, getBounds } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions'
import { dequantize, flatten, join, meshopt, metalRough, prune, transformMesh, unpartition, weld } from '@gltf-transform/functions'
import draco3d from 'draco3d'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import sharp from 'sharp'
import { ALL } from './all.mjs'
import { light } from './light.mjs'
import { trim } from './trim.mjs'

const [teamDir, rawDir] = process.argv.slice(2), opt = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d }
const only = opt('--only', '').split(',').filter(Boolean), [si, sn] = opt('--shard', '0/1').split('/').map(Number)
const here = import.meta.dirname, OUT = path.resolve(here, '../../public/pieces'), read = (f) => JSON.parse(fs.readFileSync(path.join(here, f)))
const TEAM = read('team.json'), ORIENT = read('orient.json'), TRIM = read('trim.json'), D = Math.PI / 180
await MeshoptDecoder.ready; await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule(), 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })
const count = (d) => d.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((n, p) => n + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0)
const srcOf = (pc) => (TEAM[pc.id] ? path.join(teamDir, TEAM[pc.id] + '.glb') : path.join(rawDir, pc.source.split('-').pop().slice(0, 6) + '.glb'))
const jobs = ALL.filter((pc) => !only.length || only.includes(pc.id)).map((pc) => [pc, fs.statSync(srcOf(pc)).size]).sort((a, b) => b[1] - a[1]).map(([pc]) => pc).filter((_, i) => i % sn === si)
for (const pc of jobs) {
  const t = Date.now(), out = path.join(OUT, `${pc.id}.full.glb`)
  if (!only.length && fs.existsSync(out)) continue
  try {
    const doc = await io.read(srcOf(pc)), root = doc.getRoot(); doc.setLogger(new Logger(Logger.Verbosity.ERROR))
    await doc.transform(metalRough())
    for (const x of root.listExtensionsUsed()) if (/unlit|specular|ior|clearcoat|sheen|transmission/i.test(x.extensionName)) x.dispose()
    for (const a of root.listAnimations()) a.dispose(); for (const s of root.listSkins()) s.dispose()
    for (const m of root.listMeshes()) for (const p of m.listPrimitives()) { if (p.getMode() !== 4) { p.dispose(); continue } for (const s of p.listSemantics()) if (!['POSITION', 'TEXCOORD_0'].includes(s)) p.setAttribute(s, null) }
    // some scanners put the only photograph in the glow slot
    for (const m of root.listMaterials()) if (!m.getBaseColorTexture() && m.getEmissiveTexture()) { m.setBaseColorTexture(m.getEmissiveTexture()).setBaseColorFactor([1, 1, 1, 1]) }
    for (const m of root.listMaterials()) { m.setOcclusionTexture(null).setEmissiveTexture(null).setEmissiveFactor([0, 0, 0]); m.getNormalTextureInfo()?.setTexCoord(0); m.getMetallicRoughnessTextureInfo()?.setTexCoord(0) }
    const before = count(doc)
    await doc.transform(dequantize(), flatten(), join({ keepNamed: false }), weld())
    const [ry = 0, rx = 0, rz = 0] = ORIENT[pc.id] ?? [], rot = new THREE.Matrix4().makeRotationY(ry * D).multiply(new THREE.Matrix4().makeRotationX(rx * D)).multiply(new THREE.Matrix4().makeRotationZ(rz * D))
    for (const nd of root.listNodes()) { const m = nd.getMesh(); if (m) { transformMesh(m, nd.getWorldMatrix()); nd.setMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]) } }
    for (const m of root.listMeshes()) transformMesh(m, rot.elements)
    const cut = trim(doc, TRIM[pc.id])
    const b = getBounds(root.listScenes()[0]), s = pc.height / (b.max[1] - b.min[1]), fit = new THREE.Matrix4().makeScale(s, s, s).multiply(new THREE.Matrix4().makeTranslation(-(b.min[0] + b.max[0]) / 2, -b.min[1], -(b.min[2] + b.max[2]) / 2))
    for (const m of root.listMeshes()) transformMesh(m, fit.elements)
    light(doc, pc.height, { ao: 36, key: 8, rim: 6 })
    let px = 0
    for (const x of root.listTextures()) { const sz = x.getSize(); if (sz) px = Math.max(px, ...sz); if (x.getMimeType() === 'image/png') { doc.createExtension(EXTTextureWebP).setRequired(true); x.setImage(new Uint8Array(await sharp(Buffer.from(x.getImage())).webp({ lossless: true, effort: 2 }).toBuffer())).setMimeType('image/webp').setURI('') } }
    await doc.transform(prune({ keepAttributes: true }), unpartition(), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeNormal: 12, quantizeColor: 8, quantizeTexcoord: 16 }))
    const after = count(doc); await io.write(out.replace(/\.glb$/, '.part.glb'), doc); fs.renameSync(out.replace(/\.glb$/, '.part.glb'), out)
    console.log(pc.id.padEnd(24), String(before).padStart(8), '->', String(after).padStart(8), 'tris', cut ? `(${cut} trimmed)` : '', px + 'px', (fs.statSync(out).size / 1e6).toFixed(1) + ' MB', ((Date.now() - t) / 1000).toFixed(0) + 's')
  } catch (e) { console.log(pc.id, 'FAILED', e.stack) }
}
