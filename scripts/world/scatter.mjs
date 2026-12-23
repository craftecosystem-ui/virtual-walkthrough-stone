/**
 * Scanned boulders, cliffs, shrubs and ferns (Poly Haven, CC0): one light GLB each, and where every one of them stands.
 *   npx tsx scripts/world/scatter.mjs <folder of downloaded glTFs>
 *   npx tsx scripts/world/scatter.mjs                                   only their places anew, for the plan as it is now
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { Logger, NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization } from '@gltf-transform/extensions'
import { flatten, join, meshopt, simplify, weld, prune, dedup } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
import * as P from '../../src/stone/world/plan.ts'
import { landY } from './geometry.mjs'

const src = process.argv[2], OUT = path.join(import.meta.dirname, '../../public/world')
await MeshoptEncoder.ready; await MeshoptSimplifier.ready
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })
// name: [triangles, picture size, which mesh of a set, plant?]
const PROPS = { namaqualand_boulder_02: [1800, 512], namaqualand_boulder_03: [2200, 512], namaqualand_boulder_04: [2200, 512], namaqualand_cliff_01: [6000, 1024], namaqualand_cliff_02: [12000, 1024], quiver_tree_02: [9000, 512], fern_02: [0, 512, 3, true], searsia_lucida: [0, 512, 6, true], wild_rooibos_bush: [0, 512, 3, true] }
const out = {}
if (!src) for (const [n, o] of Object.entries(JSON.parse(fs.readFileSync(path.join(OUT, 'scatter.json'), 'utf8')))) out[n] = { ...o, at: { out: [], well: [], cleft: [] } }
else for (const f of fs.readdirSync(OUT)) if (f.startsWith('prop-') && !Object.keys(PROPS).some((n) => f.startsWith(`prop-${n}.`))) fs.rmSync(path.join(OUT, f))
await Promise.all(Object.entries(src ? PROPS : {}).map(async ([name, [tris, px, pick, plant]]) => {
  const dir = path.join(src, name), doc = await io.read(path.join(dir, `${name}_1k.gltf`)), root = doc.getRoot(); doc.setLogger(new Logger(Logger.Verbosity.ERROR))
  if (pick !== undefined) { const keep = root.listMeshes()[pick]; for (const n of root.listNodes()) if (n.getMesh() && n.getMesh() !== keep) n.dispose(); else n.setTranslation([0, 0, 0]) }
  const mats = root.listMaterials(), one = mats[0]
  for (const m of mats) { m.setOcclusionTexture(null).setMetallicRoughnessTexture(null).setAlphaMode('OPAQUE') }
  for (const m of root.listMeshes()) for (const p of m.listPrimitives()) p.setMaterial(one)
  await doc.transform(flatten(), dedup(), join({ keepNamed: false }), weld())
  if (tris) { const n = root.listMeshes().flatMap((m) => m.listPrimitives()).reduce((a, p) => a + p.getIndices().getCount() / 3, 0); await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, tris / n), error: 0.05 })) }
  const find = (k) => path.join(dir, 'textures', fs.readdirSync(path.join(dir, 'textures')).find((f) => f.includes(k)))
  let col = sharp(find('_diff_')).resize(px, px).removeAlpha()
  if (plant) { const a = await sharp(path.join(dir, 'alpha.png')).resize(px, px).extractChannel(0).raw().toBuffer(); col = sharp(await col.raw().toBuffer(), { raw: { width: px, height: px, channels: 3 } }).joinChannel(a, { raw: { width: px, height: px, channels: 1 } }) }
  doc.createExtension(EXTTextureWebP).setRequired(true)
  one.getBaseColorTexture().setImage(await col.webp({ quality: 86, alphaQuality: 90 }).toBuffer()).setMimeType('image/webp').setURI('')
  one.getNormalTexture().setImage(await sharp(find('_nor_')).resize(px, px).webp({ quality: 86 }).toBuffer()).setMimeType('image/webp').setURI('')
  await doc.transform(prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }))
  const bin = Buffer.from(await io.writeBinary(doc)), file = `prop-${name}.${crypto.createHash('sha1').update(bin).digest('hex').slice(0, 8)}.glb`
  for (const f of fs.readdirSync(OUT)) if (f.startsWith(`prop-${name}.`)) fs.rmSync(path.join(OUT, f))
  fs.writeFileSync(path.join(OUT, file), bin); out[name] = { file, plant: !!plant, at: { out: [], well: [], cleft: [] } }
  console.log(name.padEnd(24), root.listMeshes().flatMap((m) => m.listPrimitives()).reduce((a, p) => a + p.getIndices().getCount() / 3, 0), 'tris', (bin.length / 1024) | 0, 'KB')
}))
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
// x, y, z, scale, turn, lean, tint
const put = (n, set, x, y, z, s, turn = rnd() * 6.283, lean = 0) => out[n].at[set].push(...[x, y, z, s, turn, lean, 0.82 + rnd() * 0.36].map((v) => +v.toFixed(3)))
const W = P.WELL
const slope = (x, z) => Math.hypot(landY(x + 1, z) - landY(x - 1, z), landY(x, z + 1) - landY(x, z - 1)) / 2
const clump = (x, z) => 0.5 + 0.5 * Math.sin(x * 0.061 + 2 * Math.sin(z * 0.037)) * Math.cos(z * 0.071 + 1.6 * Math.sin(x * 0.043))
const rocks = ['namaqualand_boulder_02', 'namaqualand_boulder_03', 'namaqualand_boulder_04']
for (let k = 0; k < 5200; k++) {
  const r = 30 + 250 * rnd() ** 0.8, a = rnd() * 6.283, x = Math.sin(a) * r, z = Math.cos(a) * r * 1.1 - 40, q = rnd(), s = slope(x, z); if (P.underSky(x, z, 3.2)) continue
  const y = Math.min(landY(x, z), landY(x + 1.2, z), landY(x - 1.2, z), landY(x, z + 1.2), landY(x, z - 1.2)), c = clump(x, z)
  if (q < 0.10 && c < 0.55) { const big = rnd() ** 4; put(rocks[k % 3], 'out', x, y - 0.25 - big, z, 0.5 + 0.8 * rnd() + 3.2 * big, undefined, (rnd() - 0.5) * 0.5) }
  else if (q >= 0.1 && q < 0.38 && s < 0.9 && rnd() < c * c * 1.3) put('wild_rooibos_bush', 'out', x, y - 0.05, z, 1.3 + 1.5 * rnd())
  else if (q >= 0.38 && q < 0.47 && s < 0.6 && rnd() < c * c * c) put('searsia_lucida', 'out', x, y - 0.1, z, 0.9 + 0.9 * rnd())
  else if (q >= 0.47 && q < 0.476 && s < 0.5) put('quiver_tree_02', 'out', x, y - 0.1, z, 1.6 + 1.4 * rnd())
}
// outcrops: the shoulders of the crag, and either side of the way in
for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const x = s * (41 + k * 13 + 4 * rnd()), z = W.zc - W.half - 3 - 48 * Math.min(1, k / 4.2) ** 1.3 - 3 * rnd(); put('namaqualand_cliff_02', 'out', x, landY(x, z + 6) - 2.5, z, 1.5 + 0.8 * rnd(), s * (-0.5 - 0.25 * rnd())) ; put('namaqualand_cliff_01', 'out', x + s * 7, landY(x + s * 7, z + 9) - 1, z + 5, 1.3 + 0.8 * rnd(), s * -0.6) }
for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { const x = s * (35 + (k % 3) * 10 + 3 * rnd()), z = W.zc - W.half - 1 - (k % 3) * 3.2 - Math.floor(k / 3) * 3.5; put(k & 1 ? 'namaqualand_cliff_02' : 'namaqualand_cliff_01', 'out', x, 15 + Math.floor(k / 3) * 9.5 - (k % 3) * 2.5, z, (k & 1 ? 1.5 : 2.6) + 0.5 * rnd(), s * (-0.25 - 0.5 * rnd())) }
// ferns and wet boulders where the spray reaches; a green line along the foot of the canyon
const F = P.FALL
for (let k = 0; k < 90; k++) { const s = k & 1 ? 1 : -1, t = rnd(), x = s * (F.half + 1.2 + 9 * t * t), z = F.z + 1 + rnd() * 7; if (Math.abs(Math.abs(x) - 7.6) < 1.1) continue; if (z > F.z + 8) continue; put('fern_02', 'well', x, 0, z, 0.9 + 0.9 * rnd()) }
for (let k = 0; k < 60; k++) { const s = k & 1 ? 1 : -1, x = s * (F.half * 0.2 + rnd() * 9.5), z = F.z + 0.5 + rnd() * 3; put('fern_02', 'well', x, F.ledgeY + 0.1, z, 0.8 + 0.9 * rnd()) }
for (let t = 0; t < W.tiers - 1; t++) for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const z = W.zc - W.pit + t * W.inset + 0.5 + rnd() * 2.2; if (k < 3) put('fern_02', 'well', s * (F.half + 0.8 + rnd() * 3), -(t + 1) * W.tierH, z, 0.6 + 0.7 * rnd()); else put(rocks[k % 3], 'well', s * (F.half - 0.6 + rnd() * 2.2), -(t + 1) * W.tierH - 0.15, z, 0.35 + 0.4 * rnd()) }
for (let z = P.CLEFT.z1 + 6; z < P.CLEFT.z0 - 3; z += 0.75) { const s = rnd() < 0.5 ? 1 : -1, x = P.cleftX(z) + s * (P.cleftHalf(z) - 0.35 - 0.25 * rnd()); const q = rnd(); if (q < 0.42) put('fern_02', 'cleft', x, P.MEANT.groundY(x, z), z, 0.6 + 0.8 * rnd()); else if (q < 0.55) put(rocks[Math.floor(z * 4) % 3], 'cleft', x + s * 0.25, P.MEANT.groundY(x, z) - 0.1, z, 0.22 + 0.25 * rnd()); else if (q < 0.62) put('wild_rooibos_bush', 'cleft', x, P.MEANT.groundY(x, z), z, 0.9 + 0.5 * rnd()) }
// the terrace on the shoulder: low plants in the joints, thicker towards its edge and clear of the ways, of the kiosk and of what stands there
{ const T = P.RIM, K = [(T.x0 + T.x1) / 2, T.z1 - 5], keep = [[...K, 4.6], ...P.STAIRS.filter((s) => s.b === 'rim').map((s) => [...s.c, 3.1]), ...P.SLOTS.filter((s) => s.zone === 'rim').map((s) => [s.x, s.z, 1.2]), ...P.BENCHES.filter((b) => b.zone === 'rim').map((b) => [b.x, b.z, 1.5])]
  for (let k = 0; k < 260; k++) { const x = T.x0 + 0.25 + (T.x1 - T.x0 - 0.5) * rnd(), z = T.z0 + 0.25 + (T.z1 - T.z0 - 0.5) * rnd(), side = Math.min(x - T.x0, T.x1 - x, z - T.z0, T.z1 - z), s = rnd(), t = rnd(); if (rnd() > Math.max(0.12, 1 - side / 2.2) || keep.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) continue; put(s < 0.7 ? 'wild_rooibos_bush' : 'searsia_lucida', 'out', x, T.y - 0.05, z, s < 0.7 ? 0.3 + 0.5 * t : 0.25 + 0.3 * t) } }
fs.writeFileSync(path.join(OUT, 'scatter.json'), JSON.stringify(out))
for (const [n, o] of Object.entries(out)) console.log(n.padEnd(24), Object.entries(o.at).map(([k, v]) => `${k} ${v.length / 7}`).join('  '))
