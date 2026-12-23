/**
 * Scanned boulders, cliffs, shrubs and ferns (Poly Haven, CC0) and dry grass made here: one light GLB each, and where every one of them stands.
 *   npx tsx scripts/world/scatter.mjs <folder of downloaded glTFs>
 *   npx tsx scripts/world/scatter.mjs                                   only their places anew, for the plan as it is now
 */
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { Logger, NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization } from '@gltf-transform/extensions'
import { flatten, join, meshopt, simplify, weld, prune, dedup } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
import * as P from '../../src/stone/world/plan.ts'
import { landY } from './geometry.mjs'
import { edges } from './kit/lip.mjs'
import { skinAt, wild } from './kit/skin.mjs'
import { smooth } from './kit/vec.mjs'

const src = process.argv[2], OUT = path.join(import.meta.dirname, '../../public/world')
await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
// name: [triangles, picture size, which mesh of a set, plant?]
const PROPS = { namaqualand_boulder_02: [1800, 512], namaqualand_boulder_03: [2200, 512], namaqualand_boulder_04: [2200, 512], namaqualand_cliff_01: [6000, 1024], namaqualand_cliff_02: [12000, 1024], quiver_tree_02: [9000, 512], fern_02: [0, 512, 3, true], searsia_lucida: [0, 512, 6, true], wild_rooibos_bush: [0, 512, 3, true] }
const out = {}
if (!src) for (const [n, o] of Object.entries(JSON.parse(fs.readFileSync(path.join(OUT, 'scatter.json'), 'utf8')))) if (PROPS[n]) out[n] = { ...o, at: { out: [], well: [], cleft: [] } }
else for (const f of fs.readdirSync(OUT)) if (f.startsWith('prop-') && ![...Object.keys(PROPS), 'tussock'].some((n) => f.startsWith(`prop-${n}.`))) fs.rmSync(path.join(OUT, f))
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
/**
 * Every one of them once more for a little way off and for far away: `far1` with a quarter of the faces, `far2` with a twentieth. Of a boulder the faces that matter least go; of a shrub
 * whole leaves go, and those that stay grow, so that it stays as thick and as green.
 */
const FAR = { namaqualand_boulder_02: [520, 130], namaqualand_boulder_03: [560, 130], namaqualand_boulder_04: [560, 130], namaqualand_cliff_01: [2000, 500], namaqualand_cliff_02: [3600, 800], quiver_tree_02: [2600, 700], fern_02: [330, 120], searsia_lucida: [1500, 330], wild_rooibos_bush: [680, 170] }
for (const [name, o] of Object.entries(out)) {
  const doc = await io.read(path.join(OUT, o.file)), root = doc.getRoot(); if (root.listNodes().some((n) => n.getName() === 'far1')) continue
  const node = root.listNodes().find((n) => n.getMesh()), prim = node.getMesh().listPrimitives()[0], M = node.getWorldMatrix(), read = (k) => { const a = prim.getAttribute(k), e = []; return [...Array(a.getCount())].map((_, i) => [...a.getElement(i, e)]) }, ix = Uint32Array.from(prim.getIndices().getArray()), size = Math.hypot(M[0], M[1], M[2])
  const V = read('POSITION').map(([x, y, z]) => [0, 1, 2].map((r) => M[r] * x + M[4 + r] * y + M[8 + r] * z + M[12 + r])), N = read('NORMAL').map(([x, y, z]) => { const q = [0, 1, 2].map((r) => M[r] * x + M[4 + r] * y + M[8 + r] * z), l = Math.hypot(...q) || 1; return q.map((v) => v / l) }), T = read('TEXCOORD_0'), leafy = o.plant && ix.length / 3 > 1000; void size
  const near = V.reduce((s, v) => v.map((x, k) => s[k] + x / V.length), [0, 0, 0]), buffer = root.listBuffers()[0]; o.r = +Math.max(...V.map((v) => Math.hypot(...v.map((x, k) => x - near[k])))).toFixed(3)
  FAR[name].forEach((want, level) => {
    let P2 = V, J = ix
    if (leafy) {
      const up = [...V.keys()], find = (x) => { while (up[x] !== x) x = up[x] = up[up[x]]; return x }; for (let i = 0; i < ix.length; i += 3) { up[find(ix[i])] = find(ix[i + 1]); up[find(ix[i + 1])] = find(ix[i + 2]) }
      const parts = new Map(); for (let i = 0; i < ix.length; i += 3) { const k = find(ix[i]); if (!parts.has(k)) parts.set(k, []); parts.get(k).push(ix[i], ix[i + 1], ix[i + 2]) }
      const list = [...parts.values()], share = (want * 3) / ix.length, big = [...list].sort((a, b) => b.length - a.length)[Math.floor(list.length * 0.02)].length; J = []; P2 = V.map((v) => v); let k = 0
      for (const p of list) { k += p.length > big ? 1 : share; if (k < 1) continue; k -= 1; J.push(...p); if (p.length > big) continue; const own = [...new Set(p)], m = own.reduce((s, v) => V[v].map((x, q) => s[q] + x / own.length), [0, 0, 0]), grow = Math.min(3.2, share ** -0.46); for (const v of own) P2[v] = V[v].map((x, q) => m[q] + (x - m[q]) * grow) }
      J = Uint32Array.from(J)
    }
    const flat = Float32Array.from(P2.flat()); if (J.length > want * 3 * 1.3) { J = MeshoptSimplifier.simplify(J, flat, 3, want * 3, 0.2)[0]; if (J.length > want * 3 * 1.6) J = MeshoptSimplifier.simplifySloppy(J, flat, 3, null, want * 3, 0.4)[0] }
    const at = new Map(), I = Array.from(J, (v) => { if (!at.has(v)) at.set(v, at.size); return at.get(v) }), keys = [...at.keys()], acc = (type, A) => doc.createAccessor().setType(type).setArray(Float32Array.from(keys.flatMap((v) => A[v]))).setBuffer(buffer)
    const mesh = doc.createMesh(`far${level + 1}`).addPrimitive(doc.createPrimitive().setMaterial(prim.getMaterial()).setIndices(doc.createAccessor().setType('SCALAR').setArray(Uint32Array.from(I)).setBuffer(buffer)).setAttribute('POSITION', acc('VEC3', P2)).setAttribute('NORMAL', acc('VEC3', N)).setAttribute('TEXCOORD_0', acc('VEC2', T)))
    root.listScenes()[0].addChild(doc.createNode(`far${level + 1}`).setMesh(mesh)); console.log(name.padEnd(24), `far${level + 1}`, I.length / 3)
  })
  node.setName('near'); await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' })); const bin = Buffer.from(await io.writeBinary(doc)), file = `prop-${name}.${crypto.createHash('sha1').update(bin).digest('hex').slice(0, 8)}.glb`; fs.rmSync(path.join(OUT, o.file)); fs.writeFileSync(path.join(OUT, file), bin); o.file = file
}
/**
 * A tuft of dry grass, built blade by blade: the blades of many summers, the old ones lying outwards, the young ones upright, each narrowing to its tip and bent by its own weight; some
 * carry a seed head. Four tones of straw lie beside one another on its picture. Three finenesses like the others.
 */
async function tussock() {
  const { hash } = await import('./kit/vec.mjs'), { Document } = await import('@gltf-transform/core'), W0 = 128, H0 = 256, doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene(), col = Buffer.alloc(W0 * H0 * 4), nrm = Buffer.alloc(W0 * H0 * 3)
  const TONE = [[196, 164, 102], [171, 137, 80], [212, 187, 134], [139, 112, 68]]
  for (let y = 0; y < H0; y++) for (let x = 0; x < W0; x++) { const k = Math.floor(x / 32), t = 1 - y / H0, f = ((x % 32) - 15.5) / 16, streak = 0.86 + 0.2 * hash(x * 1.7) + 0.08 * hash(x * 3.1 + Math.floor(y / 9)), d = streak * (0.62 + 0.46 * Math.min(1, t * 2.2)) * (1 - 0.18 * (Math.abs(f) < 0.12)) * (hash(k * 9 + Math.floor(y / 5) * 1.3) > 0.93 ? 0.72 : 1), o = y * W0 + x; for (let q = 0; q < 3; q++) col[o * 4 + q] = Math.min(255, TONE[k][q] * d); col[o * 4 + 3] = 255; nrm.set([128 + 70 * f, 128, 235], o * 3) }
  doc.createExtension(EXTTextureWebP).setRequired(true); const tex = async (b, ch) => doc.createTexture().setImage(await sharp(b, { raw: { width: W0, height: H0, channels: ch } }).webp({ quality: 88 }).toBuffer()).setMimeType('image/webp'), mat = doc.createMaterial('straw').setBaseColorTexture(await tex(col, 4)).setNormalTexture(await tex(nrm, 3)).setDoubleSided(true)
  let r = 0; for (const [name, blades, parts, wide] of [['near', 118, 4, 1], ['far1', 46, 2, 1.7], ['far2', 16, 1, 3.4]]) {
    const pos = [], nor = [], uv = [], ix = []; for (let b = 0; b < blades; b++) {
      const h = (k) => hash(b * 7.3 + k * 3.9 + 1), az = h(1) * 6.283, old = h(2), out = 0.12 + 1.15 * old ** 1.6, long = (0.34 + 0.4 * h(3)) * (1 - 0.35 * old), w = (0.0035 + 0.0035 * h(4)) * wide, D = [Math.sin(az), Math.cos(az)], S = [D[1], -D[0]], tw = (h(5) - 0.5) * 1.4, u0 = Math.floor(h(6) * 4) / 4, r0 = 0.085 * Math.sqrt(h(7)), first = pos.length / 3; let y = 0, d = r0, a = Math.PI / 2 - out * 0.45
      for (let j = 0; j <= parts; j++) { const t = j / parts, ww = w * (1 - t) ** 0.6 + (h(8) > 0.72 && j === parts ? w * 1.5 : 0.0004), c = [D[0] * d + S[0] * tw * 0.12 * t * t, y, D[1] * d + S[1] * tw * 0.12 * t * t], n = [D[0] * Math.sin(a), 0.55 + 0.45 * Math.cos(a), D[1] * Math.sin(a)], l = Math.hypot(...n); for (const s of [-1, 1]) { pos.push(c[0] + S[0] * ww * s, c[1], c[2] + S[1] * ww * s); nor.push(...n.map((v) => v / l)); uv.push(u0 + 0.125 + s * 0.11, 1 - t * 0.98 - 0.01) } if (j < parts) ix.push(first + j * 2, first + j * 2 + 1, first + j * 2 + 3, first + j * 2, first + j * 2 + 3, first + j * 2 + 2); y += (Math.sin(a) * long) / parts; d += (Math.cos(a) * long) / parts; a -= (out * 1.5) / parts }
    }
    for (let k = 0; k < pos.length; k += 3) r = Math.max(r, Math.hypot(pos[k], pos[k + 1] - 0.2, pos[k + 2])); const acc = (type, A, T = Float32Array) => doc.createAccessor().setType(type).setArray(T.from(A)).setBuffer(buffer)
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(`blades-${name}`).addPrimitive(doc.createPrimitive().setMaterial(mat).setIndices(acc('SCALAR', ix, Uint32Array)).setAttribute('POSITION', acc('VEC3', pos)).setAttribute('NORMAL', acc('VEC3', nor)).setAttribute('TEXCOORD_0', acc('VEC2', uv)))))
  }
  doc.setLogger(new Logger(Logger.Verbosity.ERROR)); await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' })); const bin = Buffer.from(await io.writeBinary(doc)), file = `prop-tussock.${crypto.createHash('sha1').update(bin).digest('hex').slice(0, 8)}.glb`; for (const f of fs.readdirSync(OUT)) if (f.startsWith('prop-tussock.')) fs.rmSync(path.join(OUT, f)); fs.writeFileSync(path.join(OUT, file), bin)
  out.tussock = { file, plant: true, r: +r.toFixed(3), at: { out: [], well: [], cleft: [] } }
}
await tussock()
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
// x, y, z, scale, turn, lean, tint
const put = (n, set, x, y, z, s, turn = rnd() * 6.283, lean = 0) => out[n].at[set].push(...[x, y, z, s, turn, lean, 0.82 + rnd() * 0.36].map((v) => +v.toFixed(3)))
const W = P.WELL
const slope = (x, z) => Math.hypot(landY(x + 1, z) - landY(x - 1, z), landY(x, z + 1) - landY(x, z - 1)) / 2
const clump = (x, z) => 0.5 + 0.5 * Math.sin(x * 0.061 + 2 * Math.sin(z * 0.037)) * Math.cos(z * 0.071 + 1.6 * Math.sin(x * 0.043))
const rocks = ['namaqualand_boulder_02', 'namaqualand_boulder_03', 'namaqualand_boulder_04']
for (let k = 0; k < 5200; k++) {
  const r = 30 + 250 * rnd() ** 0.8, a = rnd() * 6.283, x = Math.sin(a) * r, z = Math.cos(a) * r * 1.1 - 40, q = rnd(), s = slope(x, z); if (P.underSky(x, z, 3.2)) continue
  if (wild(x, z) > 0) continue // the mountain itself comes below
  const y = Math.min(landY(x, z), landY(x + 1.2, z), landY(x - 1.2, z), landY(x, z + 1.2), landY(x, z - 1.2)), c = clump(x, z)
  if (q < 0.10 && c < 0.55) { const big = rnd() ** 4; put(rocks[k % 3], 'out', x, y - 0.25 - big, z, 0.5 + 0.8 * rnd() + 3.2 * big, undefined, (rnd() - 0.5) * 0.5) }
  else if (q >= 0.1 && q < 0.38 && s < 0.9 && rnd() < c * c * 1.3) put('wild_rooibos_bush', 'out', x, y - 0.05, z, 1.3 + 1.5 * rnd())
  else if (q >= 0.38 && q < 0.47 && s < 0.6 && rnd() < c * c * c) put('searsia_lucida', 'out', x, y - 0.1, z, 0.9 + 0.9 * rnd())
  else if (q >= 0.47 && q < 0.476 && s < 0.5) put('quiver_tree_02', 'out', x, y - 0.1, z, 1.6 + 1.4 * rnd())
}
// the mountain: what broke off a bed lies at the foot of its face, small stones and now and then a great one; dry shrubs root where sand gathers on the treads, thickest in the lee of a face
for (let k = 0, stones = 0, green = 0, straw = 0; k < 90000 && (stones < 620 || green < 640 || straw < 1500); k++) {
  const x = -146 + 292 * rnd(), z = -210 + 366 * rnd(); if (wild(x, z) < 0.5) continue; const q = rnd(), y = skinAt(x, z), d = 0.45, tip = Math.hypot(skinAt(x + d, z) - skinAt(x - d, z), skinAt(x, z + d) - skinAt(x, z - d)) / (2 * d); if (tip > 0.75) continue
  let over = -1; for (let i = 0; i < 6; i++) over = Math.max(over, skinAt(x + 1.7 * Math.sin(i * 1.047), z + 1.7 * Math.cos(i * 1.047)) - y); const c = clump(x, z), y0 = Math.min(y, skinAt(x + 0.3, z), skinAt(x - 0.3, z), skinAt(x, z + 0.3), skinAt(x, z - 0.3))
  if (q < 0.5 && stones < 620) { if (over < 0.8 && rnd() > 0.06) continue; const s = 0.16 + 0.5 * rnd() ** 2.4 + (rnd() < 0.05 ? 0.9 * rnd() : 0); put(rocks[k % 3], 'out', x, y0 - 0.12 * s, z, s, undefined, (rnd() - 0.5) * 1.1); stones++ }
  // grass stands in companies: where one tuft found soil, others did
  else if (q >= 0.72 && straw < 1500) { if (rnd() > (over > 0.6 ? 0.9 : 0.4) * smooth(0.45, 0.8, clump(x * 2.3 + 40, z * 2.3))) continue; for (let i = 0; i < 1 + 4 * rnd(); i++) { const a = x + (rnd() - 0.5) * 1.5, b = z + (rnd() - 0.5) * 1.5, e = Math.min(skinAt(a, b), skinAt(a + 0.12, b), skinAt(a - 0.12, b), skinAt(a, b + 0.12), skinAt(a, b - 0.12)); put('tussock', 'out', a, e - 0.02, b, 0.65 + 0.85 * rnd()); straw++ } }
  else if (q >= 0.5 && q < 0.72 && green < 640) { if (rnd() > (over > 0.7 ? 0.75 : 0.28) * (0.25 + c)) continue; const t = rnd(); if (t < 0.8) put('wild_rooibos_bush', 'out', x, y0 - 0.04, z, 0.55 + 1.3 * rnd() ** 1.5); else if (t < 0.985) put('searsia_lucida', 'out', x, y0 - 0.06, z, 0.6 + 0.8 * rnd()); else put('quiver_tree_02', 'out', x, y0 - 0.1, z, 1.3 + 1.1 * rnd()); green++ }
}
// along the great cuts: what fell from their lips, shrubs in the cracks and grass
for (const { pts } of edges()) for (const [x0, z0, a, b] of pts) { const q = rnd(), d = 0.35 + 2.6 * rnd() ** 1.4, x = x0 + a * d, z = z0 + b * d; if (P.underSky(x, z, 0.15) || q > 0.62) continue; const y = Math.min(skinAt(x, z), skinAt(x + 0.3, z), skinAt(x, z + 0.3), skinAt(x - 0.3, z)); if (Math.abs(skinAt(x + 0.5, z) - skinAt(x - 0.5, z)) + Math.abs(skinAt(x, z + 0.5) - skinAt(x, z - 0.5)) > 1.6) continue
  if (q < 0.2) { const s = 0.14 + 0.5 * rnd() ** 2.2; if (d > s * 1.1) put(rocks[Math.floor(q * 15)], 'out', x, y - 0.1 * s, z, s, undefined, (rnd() - 0.5) * 1.1) } else if (q < 0.3) put(q < 0.285 ? 'wild_rooibos_bush' : 'searsia_lucida', 'out', x, y - 0.04, z, 0.45 + 0.9 * rnd()); else put('tussock', 'out', x, y - 0.02, z, 0.6 + 0.8 * rnd()) }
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
  for (let k = 0; k < 420; k++) { const x = T.x0 + 0.25 + (T.x1 - T.x0 - 0.5) * rnd(), z = T.z0 + 0.25 + (T.z1 - T.z0 - 0.5) * rnd(), side = Math.min(x - T.x0, T.x1 - x, z - T.z0, T.z1 - z), s = rnd(), t = rnd(); if (rnd() > Math.max(0.12, 1 - side / 2.2) || keep.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) continue; if (k % 2) { put('tussock', 'out', x, T.y - 0.03, z, 0.5 + 0.6 * t); continue } put(s < 0.7 ? 'wild_rooibos_bush' : 'searsia_lucida', 'out', x, T.y - 0.05, z, s < 0.7 ? 0.3 + 0.5 * t : 0.25 + 0.3 * t) } }
fs.writeFileSync(path.join(OUT, 'scatter.json'), JSON.stringify(out))
for (const [n, o] of Object.entries(out)) console.log(n.padEnd(24), Object.entries(o.at).map(([k, v]) => `${k} ${v.length / 7}`).join('  '))
