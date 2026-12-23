/**
 * For the workshop's own pieces; world pieces are made by build.mjs.
 * Stage B: orient, size, light. Writes public/pieces/<id>.glb (near) and <id>.far.glb.
 *   node scripts/pieces/finish.mjs <stageA dir> [--only id,id] [--shard i/n]
 * COLOR_0 holds what a studio would spend a week lighting: r = ambient occlusion, g = how much of the key light
 * reaches this point past the carving itself, b = the same for the rim light. No shadow maps at run time.
 */
import fs from 'node:fs'
import path from 'node:path'
import * as THREE from 'three'
import { Logger, NodeIO, getBounds } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { cloneDocument, meshopt, prune, simplify, textureCompress, transformMesh, weld } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
import { ALL } from './all.mjs'
import { light } from './light.mjs'
import { trim } from './trim.mjs'

const A = process.argv[2], opt = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : '' }
const only = opt('--only').split(',').filter(Boolean), [si, sn] = (opt('--shard') || '0/1').split('/').map(Number), OUT = path.resolve(import.meta.dirname, '../../public/pieces')
const TEAM = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'team.json')))
/** Turn (degrees about y, then x, then z) that makes each scan stand up and face +z. Read off the contact sheet. */
const ORIENT = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'orient.json')))
/** What to cut away: see trim.mjs. */
const TRIM = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'trim.json')))
/** Far models are cut to 12 % and a 256 px picture. A scan whose picture is a mosaic of small patches comes apart at that, and needs more of both. */
const FAR = { teocalli: { ratio: 0.3, error: 0.01, px: 1024 } }
/** Pictures whose patches stand on black, which bleeds in along every seam from a distance: the black is painted over from the patches' edges outward. */
const PAD = new Set(['teocalli'])
async function pad(texture) {
  const { data: d, info: { width: w, height: h } } = await sharp(Buffer.from(texture.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true }), n = w * h
  const near = (i) => [i % w ? i - 1 : -1, (i + 1) % w ? i + 1 : -1, i - w, i + w].filter((j) => j >= 0 && j < n), black = (i) => d[i * 3] + d[i * 3 + 1] + d[i * 3 + 2] < 30
  const done = Uint8Array.from({ length: n }, (_, i) => (black(i) || near(i).some(black) ? 0 : 1)) // the patches' own rims are half black: painted too
  let ring = []; for (let i = 0; i < n; i++) if (!done[i] && near(i).some((j) => done[j])) ring.push(i)
  while (ring.length) {
    for (const i of ring) { const from = near(i).filter((j) => done[j] === 1); for (let k = 0; k < 3; k++) d[i * 3 + k] = Math.round(from.reduce((a, j) => a + d[j * 3 + k], 0) / from.length) }
    for (const i of ring) done[i] = 1
    ring = [...new Set(ring.flatMap(near))].filter((i) => !done[i])
  }
  texture.setImage(new Uint8Array(await sharp(d, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 88 }).toBuffer())).setMimeType('image/webp')
}
/** Downloads are named by the first six characters of the Sketchfab id that ends every source link. */
const KEY = (pc) => pc.source.split('-').pop().slice(0, 6)
await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })
fs.mkdirSync(OUT, { recursive: true })

for (const [n, pc] of ALL.entries()) {
  if (only.length ? !only.includes(pc.id) : n % sn !== si) continue
  const src = TEAM[pc.id] ? path.join(A, 'team', TEAM[pc.id] + '.glb') : path.join(A, 'world', KEY(pc) + '.glb')
  const doc = await io.read(src); doc.setLogger(new Logger(Logger.Verbosity.ERROR))
  const root = doc.getRoot(), scene = root.listScenes()[0], [ry = 0, rx = 0, rz = 0] = ORIENT[pc.id] ?? []
  const D = Math.PI / 180, rot = new THREE.Matrix4().makeRotationY(ry * D).multiply(new THREE.Matrix4().makeRotationX(rx * D)).multiply(new THREE.Matrix4().makeRotationZ(rz * D))
  for (const m of root.listMaterials()) { m.setEmissiveFactor([0, 0, 0]).setMetallicFactor(0); m.getNormalTextureInfo()?.setTexCoord(0) }
  for (const nd of root.listNodes()) { const m = nd.getMesh(); if (m) { transformMesh(m, nd.getWorldMatrix()); nd.setMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]) } }
  for (const m of root.listMeshes()) transformMesh(m, rot.elements)
  trim(doc, TRIM[pc.id])
  if (PAD.has(pc.id)) for (const t of root.listTextures()) await pad(t)
  const b = getBounds(scene), s = pc.height / (b.max[1] - b.min[1]), fit = new THREE.Matrix4().makeScale(s, s, s).multiply(new THREE.Matrix4().makeTranslation(-(b.min[0] + b.max[0]) / 2, -b.min[1], -(b.min[2] + b.max[2]) / 2))
  for (const m of root.listMeshes()) transformMesh(m, fit.elements)
  const far = cloneDocument(doc), { ratio = 0.12, error = 0.05, px = 256 } = FAR[pc.id] ?? {}
  await far.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio, error }), prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [px, px], quality: 78 }))
  const q = { encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeNormal: 10, quantizeColor: 8, quantizeTexcoord: 13 }
  for (const [d, f] of [[doc, `${pc.id}.glb`], [far, `${pc.id}.far.glb`]]) { light(d, pc.height); await d.transform(prune({ keepAttributes: true }), meshopt(q)); await io.write(path.join(OUT, f), d) }
  const nb = getBounds(scene), kb = (f) => Math.round(fs.statSync(path.join(OUT, f)).size / 1024)
  console.log(pc.id.padEnd(24), kb(`${pc.id}.glb`) + ' KB', kb(`${pc.id}.far.glb`) + ' KB', 'w', (nb.max[0] - nb.min[0]).toFixed(2), 'd', (nb.max[2] - nb.min[2]).toFixed(2))
}
