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
import { BufferAttribute, BufferGeometry, DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import * as P from '../../src/stone/world/plan.ts'
import { landY } from './geometry.mjs'
import { edges } from './kit/lip.mjs'
import { foremost } from './kit/strewn.mjs'
import { brink, dug, fromWay, skinAt as skinNow, skinWas as skinAt, wild } from './kit/skin.mjs'
import { tubs } from './kit/tubs.mjs'
import { smooth } from './kit/vec.mjs'

const src = process.argv[2] === '--pictures' ? undefined : process.argv[2], OUT = path.join(import.meta.dirname, '../../public/world')
await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
// name: [triangles, picture size, which mesh of a set, plant?]
const PROPS = { namaqualand_boulder_02: [1800, 1024], namaqualand_boulder_03: [2200, 1024], namaqualand_boulder_04: [2200, 1024], namaqualand_cliff_01: [6000, 1024], namaqualand_cliff_02: [12000, 1024], quiver_tree_02: [9000, 512], fern_02: [0, 512, 3, true], searsia_lucida: [0, 512, 6, true], wild_rooibos_bush: [0, 512, 3, true] }
const out = {}
if (!src) for (const [n, o] of Object.entries(JSON.parse(fs.readFileSync(path.join(OUT, 'scatter.json'), 'utf8')))) if (PROPS[n]) out[n] = { ...o, at: { out: [], well: [], cleft: [] } }
else for (const f of fs.readdirSync(OUT)) if (f.startsWith('prop-') && ![...Object.keys(PROPS), 'tussock', 'sledge'].some((n) => f.startsWith(`prop-${n}.`))) fs.rmSync(path.join(OUT, f))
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
/** `--pictures <folder>`: only the pictures of the boulders anew, for one lies beside the path within everybody's reach; their shapes and places stay. */
if (process.argv[2] === '--pictures') { for (const name of Object.keys(PROPS).filter((n) => n.includes('boulder'))) { const o = JSON.parse(fs.readFileSync(path.join(OUT, 'scatter.json'), 'utf8')), file = path.join(OUT, o[name].file), doc = await io.read(file), m = doc.getRoot().listMaterials()[0], dir = path.join(process.argv[3], name, 'textures'), find = (k) => path.join(dir, fs.readdirSync(dir).find((f) => f.includes(k))), px = PROPS[name][1]
  for (const [t, k] of [[m.getBaseColorTexture(), '_diff_'], [m.getNormalTexture(), '_nor_']]) t.setImage(await sharp(find(k)).resize(px, px).removeAlpha().webp({ quality: 86 }).toBuffer()).setMimeType('image/webp')
  doc.setLogger(new Logger(Logger.Verbosity.ERROR)); await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' })); const bin = Buffer.from(await io.writeBinary(doc)); fs.rmSync(file); o[name].file = `prop-${name}.${crypto.createHash('sha1').update(bin).digest('hex').slice(0, 8)}.glb`; fs.writeFileSync(path.join(OUT, o[name].file), bin); fs.writeFileSync(path.join(OUT, 'scatter.json'), JSON.stringify(o)); console.log(name, (bin.length / 1024) | 0, 'KB') } process.exit() }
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
 * A scan of a cliff is a shell: it ends where the camera saw no more, and seen from the side that end is thin as paper, from behind there is nothing. Here each is closed into a block: its own
 * face, mirrored and less deep, is its back, and a narrow strip joins the two. The boulder that is open underneath is shut below in the same way. So all of it wears the scan's own picture.
 */
const BACK = { namaqualand_cliff_01: 0.55, namaqualand_cliff_02: 0.55, namaqualand_boulder_02: 0.12 }
for (const [name, less] of Object.entries(BACK)) {
  const o = out[name]; if (o.closed) continue // done before: packed, its edges no longer meet to the hair, and it would be closed a second time
  const doc = await io.read(path.join(OUT, o.file)), root = doc.getRoot(), nodes = root.listNodes().filter((n) => n.getMesh()), buffer = root.listBuffers()[0];
  for (const node of nodes) {
    const prim = node.getMesh().listPrimitives()[0], M = node.getWorldMatrix(), read = (k) => { const a = prim.getAttribute(k); return Array.from({ length: a.getCount() }, (_, i) => a.getElement(i, [])) }, I = Array.from(prim.getIndices().getArray()), U = read('TEXCOORD_0'), n = U.length, turn = (v, t) => [0, 1, 2].map((r) => M[r] * v[0] + M[4 + r] * v[1] + M[8 + r] * v[2] + t * M[12 + r]), unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l) }
    const V = read('POSITION').map((v) => turn(v, 1)), N = read('NORMAL').map((v) => unit(turn(v, 0))), at = new Map(), id = V.map((v) => { const k = v.map((q) => Math.round(q * 400)).join(); if (!at.has(k)) at.set(k, at.size); return at.get(k) }), sides = new Map(); for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const a = I[t + k], b = I[t + ((k + 1) % 3)]; if (id[a] !== id[b]) sides.set(id[a] * 1e6 + id[b], [a, b]) }
    const open = [...sides].filter(([k]) => !sides.has((k % 1e6) * 1e6 + Math.floor(k / 1e6))).map(([, e]) => e); if (!open.length) continue
    // the plane its edge lies in, nearly: through the middle of the edge, square to the way the scan looks as a whole
    const mid = [0, 1, 2].map((k) => open.reduce((s, [a]) => s + V[a][k] / open.length, 0)), F = [0, 0, 0]; for (let t = 0; t < I.length; t += 3) { const [a, b, d] = [V[I[t]], V[I[t + 1]], V[I[t + 2]]], u = b.map((v, k) => v - a[k]), w = d.map((v, k) => v - a[k]); F[0] += u[1] * w[2] - u[2] * w[1]; F[1] += u[2] * w[0] - u[0] * w[2]; F[2] += u[0] * w[1] - u[1] * w[0] }
    const f = unit(F), edge = new Set(open.flat().map((v) => id[v])), size = Math.sqrt(Math.hypot(...F) / 2), first = I.length
    for (let i = 0; i < n; i++) { const h = V[i].reduce((s, v, k) => s + (v - mid[k]) * f[k], 0), back = edge.has(id[i]) ? 0.012 * size : 0.012 * size + Math.max(0, h) * (1 + less), m = N[i].reduce((s, v, k) => s + v * f[k], 0); V.push(V[i].map((v, k) => v - f[k] * back)); N.push(unit(N[i].map((v, k) => v - 2 * m * f[k]))); U.push(U[i]) }
    for (let t = 0; t < first; t += 3) I.push(I[t] + n, I[t + 2] + n, I[t + 1] + n); for (const [a, b] of open) I.push(b, a, a + n, b, a + n, b + n)
    const acc = (type, A, T = Float32Array) => doc.createAccessor().setType(type).setArray(T.from(A)).setBuffer(buffer); prim.setIndices(acc('SCALAR', I, Uint32Array)).setAttribute('POSITION', acc('VEC3', V.flat())).setAttribute('NORMAL', acc('VEC3', N.flat())).setAttribute('TEXCOORD_0', acc('VEC2', U.flat())); node.setMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); console.log(name.padEnd(24), node.getName(), first / 3, 'faces, closed', I.length / 3, 'looks', f.map((v) => v.toFixed(2)).join(' '))
  }
  o.closed = true; doc.setLogger(new Logger(Logger.Verbosity.ERROR)); await doc.transform(prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); const bin = Buffer.from(await io.writeBinary(doc)), file = `prop-${name}.${crypto.createHash('sha1').update(bin).digest('hex').slice(0, 8)}.glb`; if (file !== o.file) { fs.rmSync(path.join(OUT, o.file)); fs.writeFileSync(path.join(OUT, file), bin); o.file = file }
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
const TALL = { namaqualand_cliff_01: 4.5, namaqualand_cliff_02: 7, namaqualand_boulder_02: 0.8, namaqualand_boulder_03: 1.2, namaqualand_boulder_04: 1.4 }
const put = (n, set, x, y, z, s, turn = rnd() * 6.283, lean = 0, to = null) => {
  const one = [x, y, z, s, turn, lean, 0.82 + rnd() * 0.36], L = P.LOOKOUT; if (set === 'out' && (y + (TALL[n] ?? 0) * s > brink(x, z) + 0.35 || (Math.abs(x - L.x) < L.half + 0.5 + (TALL[n] ?? 0.4) * s * 0.7 && z > L.z - 0.4 && z < P.RIM.z0))) return // nothing before the look-out
  const q = one.map((v) => +v.toFixed(3)); if (to) (to[n] ??= []).push(q); else out[n].at[set].push(...q)
}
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
// what one looks down on from the terrace's low wall, and what one walks by on the way in: every upright break of the mountain's skin within 42 m gets a face of real rock as high as it is, and at its foot lies what fell from it
for (const [seed, FAR, NEAR, name] of [[9241, 42, 9, 'the terrace'], [6007, 34, 0.8, 'the way in']]) { let own = seed; const r = () => { own = (own * 16807) % 2147483647; return own / 2147483647 }, T = P.RIM, way = NEAR < 1, [x0, x1, z0, z1] = way ? [-46, 46, 66, 154] : [T.x0 - FAR, T.x1 + FAR, T.z0 - FAR, T.z1 + FAR], e = 0.45, all = [], set = [], trodden = (x, z, w) => way && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => P.floorsAt(x + a * w, z + b * w).some((y) => P.MUSEUM.walkable(x + a * w, z + b * w, y) && y < skinAt(x, z) + 3))
  for (let x = x0; x <= x1; x += 0.5) for (let z = z0; z <= z1; z += 0.5) {
    const d = way ? fromWay(x, z) : Math.hypot(Math.max(T.x0 - x, x - T.x1, 0), Math.max(T.z0 - z, z - T.z1, 0)); if (d > FAR || d < NEAR /* nearer to the terrace than that a scan is coarser than the mountain's own stone */ || wild(x, z) < 0.5) continue
    const a = (skinAt(x + e, z) - skinAt(x - e, z)) / (2 * e), b = (skinAt(x, z + e) - skinAt(x, z - e)) / (2 * e), s = Math.hypot(a, b); if (s < 0.9) continue
    const n = [-a / s, -b / s], lo = skinAt(x + n[0], z + n[1]), hi = skinAt(x - n[0] * 0.9, z - n[1] * 0.9); if (hi - lo > 0.75 + 0.75 * smooth(10, 30, d)) all.push({ x, z, n, lo, hi, d, size: Math.min(1.15, (hi - lo + 0.3) / 4.4) })
  }
  all.sort((p, q) => q.size / (1 + q.d / 30) - p.size / (1 + p.d / 30))
  for (const q of all) {
    const s = q.size * (0.92 + 0.3 * r()), wide = 3.1 * s; if (set.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < (0.55 + 0.5 * smooth(8, 26, q.d)) * (wide + o.wide) + 0.15) || P.underSky(q.x, q.z, wide + 0.4) || trodden(q.x, q.z, wide + 0.5)) continue; // never the same rock as the nearest two, and what is the same kind near by is turned or sized otherwise: the cliff has one front, a boulder may lie any way round
    const by = set.map((o) => [Math.hypot(o.x - q.x, o.z - q.z), o]).sort((a, b) => a[0] - b[0]), kinds = [0, 1, 2, 3].filter((k) => !by.slice(0, 2).some(([d, o]) => d < 9 && o.kind === k)), kind = q.size > 0.75 && kinds.includes(0) ? 0 : kinds[Math.floor(r() * kinds.length)], face = Math.atan2(q.n[0], q.n[1])
    let turn = kind ? r() * 6.283 : face + 0.9 * (r() - 0.5); for (let k = 0; k < 12 && by.some(([d, o]) => d < 14 && o.kind === kind && Math.abs(Math.sin((o.turn - turn) / 2)) < 0.14 && Math.abs(o.s / s - 1) < 0.25); k++) turn = kind ? r() * 6.283 : face + 0.9 * (r() - 0.5)
    set.push({ ...q, wide, kind, turn, s }); if (kind) { const t = (s * 4.4) / [0, 1.0, 1.55, 1.9][kind]; put(rocks[kind - 1], 'out', q.x - q.n[0] * 0.45 * t, q.lo - 0.14 * t, q.z - q.n[1] * 0.45 * t, Math.min(t, 2.3), turn, 0.5 * (r() - 0.5)) }
    else put('namaqualand_cliff_01', 'out', q.x - q.n[0] * 0.15 * s, q.lo - 0.25 * s - 0.1, q.z - q.n[1] * 0.15 * s, s, turn, 0.24 * (r() - 0.5))
    for (let k = 0, m = 1 + Math.floor((q.d < 14 ? 5 : q.d < 26 ? 2.5 : 1) * r()); k < m; k++) { const o = 0.75 + 0.6 * s + 1.3 * r() ** 1.6, t = (r() - 0.5) * wide * 1.6, x = q.x + q.n[0] * o - q.n[1] * t, z = q.z + q.n[1] * o + q.n[0] * t, g = 0.09 + 0.34 * r() ** 2.6 * (0.5 + s); if (P.underSky(x, z, 0.6) || wild(x, z) < 0.3 || trodden(x, z, 0.4)) continue; put(rocks[Math.floor(r() * 3)], 'out', x, Math.min(skinAt(x, z), skinAt(x + 0.2, z), skinAt(x, z + 0.2), skinAt(x - 0.2, z), skinAt(x, z - 0.2)) - 0.1 * g, z, g, r() * 6.283, (r() - 0.5) * 1.1) }
  }
  console.log('faces of rock by', name, set.length, [0, 1, 2, 3].map((k) => set.filter((o) => o.kind === k).length).join(' ')) }
// beside the first steps of all the rock is within reach: measured boulders lie bedded in both sides of the path, never further out of them than anybody's shoulder keeps off
{ let own = 1709; const r = () => { own = (own * 16807) % 2147483647; return own / 2147483647 }, SIZE = [[1.0, 0.8], [1.35, 1.46], [1.25, 1.87]] /* half across, height */; let last = -1, n = 0
  for (const s of [-1, 1]) for (let z = 114.5; z < P.CLEFT.z0 + 6; ) {
    const zz = Math.min(z, P.CLEFT.z0), x0 = P.cleftX(z) + s * P.cleftHalf(zz), y = P.MEANT.groundY(P.cleftX(z), z), top = Math.max(skinAt(x0 + s * 0.9, z), skinAt(x0 + s * 1.5, z)) - y; let k = Math.floor(r() * 3); if (k === last) k = (k + 1) % 3; last = k
    const tall = Math.max(0.7, Math.min(2.3, top * (0.75 + 0.5 * r()))), t = Math.min(1.35, (tall + 0.25) / SIZE[k][1]), wide = SIZE[k][0] * t; put(rocks[k], 'out', x0 + s * (wide * 0.86 - 0.26), y - 0.22 * t, z, t, r() * 6.283, 0.3 * (r() - 0.5)); n++; z += wide * (1.25 + 0.7 * r())
  }
  console.log('boulders beside the path', n) }
// the flanks of the crag either side of the fall, seen from all over the stepwell: so steep that the skin hangs there like a curtain, and beds of real cliff stand out of it, one over another
{ let own = 3307; const r = () => { own = (own * 16807) % 2147483647; return own / 2147483647 }, F = P.FALL, e = 0.8, all = [], set = []
  for (let x = -78; x <= 78; x += 0.6) for (let z = F.z - 34; z <= F.z + 26; z += 0.6) {
    if (Math.abs(x) < 21 || P.underSky(x, z, 0.3)) continue; const y = skinAt(x, z), a = (skinAt(x + e, z) - skinAt(x - e, z)) / (2 * e), b = (skinAt(x, z + e) - skinAt(x, z - e)) / (2 * e), s = Math.hypot(a, b); if (s < 1.7 || y < 17 || -b < 0.1 * s) continue // only what looks towards the well
    all.push({ x, y, z, n: [-a / s, -b / s], s: r() })
  }
  all.sort((p, q) => p.s - q.s)
  for (const q of all) { const s = 1.15 + 0.85 * r(), R = 4.1 * s; if (set.some((o) => Math.hypot(o.x - q.x, 1.5 * (o.y - q.y), o.z - q.z) < 0.72 * (R + o.R)) || (q.y - 2.3 * s < 16 && P.underSky(q.x + q.n[0] * 1.5, q.z + q.n[1] * 1.5, 0.5))) continue; set.push({ ...q, R }); put('namaqualand_cliff_01', 'out', q.x - q.n[0] * 0.3 * s, q.y - 2.3 * s, q.z - q.n[1] * 0.3 * s, s, Math.atan2(q.n[0], q.n[1]) + 0.4 * (r() - 0.5), 0.1 * (r() - 0.6)) }
  console.log('cliffs on the flanks of the crag', set.length, 'of', all.length) }
// outcrops: the shoulders of the crag, and either side of the way in
for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { const x = s * (41 + k * 13 + 4 * rnd()), z = W.zc - W.half - 3 - 48 * Math.min(1, k / 4.2) ** 1.3 - 3 * rnd(); put('namaqualand_cliff_02', 'out', x, landY(x, z + 6) - 2.5, z, 1.5 + 0.8 * rnd(), s * (-0.5 - 0.25 * rnd())) ; put('namaqualand_cliff_01', 'out', x + s * 7, landY(x + s * 7, z + 9) - 1, z + 5, 1.3 + 0.8 * rnd(), s * -0.6) }
for (const s of [-1, 1]) for (let k = 0; k < 9; k++) { const x = s * (35 + (k % 3) * 10 + 3 * rnd()), z = W.zc - W.half - 1 - (k % 3) * 3.2 - Math.floor(k / 3) * 3.5; put(k & 1 ? 'namaqualand_cliff_02' : 'namaqualand_cliff_01', 'out', x, 15 + Math.floor(k / 3) * 9.5 - (k % 3) * 2.5, z, (k & 1 ? 1.5 : 2.6) + 0.5 * rnd(), s * (-0.25 - 0.5 * rnd())) }
// ferns and wet boulders where the spray reaches: at the foot of walls on every level, never in anybody's way, and on the beds of the cliff either side of the fall
const F = P.FALL
{ const { Chunk } = await import('./kit/chunk.mjs'), { carve } = await import('./rooms/stepwell.mjs'), Z = Object.fromEntries([...P.ZONES.map((q) => q.id), 'pillars', 'terrain'].map((q) => [q, new Chunk(q)])); carve(Z)
  const mesh = new BufferGeometry().setAttribute('position', new BufferAttribute(Float32Array.from(Z.stepwell.p), 3)).setIndex(Array.from(Z.stepwell.i)), stone = new MeshBVH(mesh), look = (x, y, z, dx, dy, dz, far) => stone.raycastFirst(new Ray(new Vector3(x, y, z), new Vector3(dx, dy, dz)), DoubleSide, 0, far)
  let own = 4711; const r = () => { own = (own * 16807) % 2147483647; return own / 2147483647 }, near = (x, z) => Math.exp(-Math.max(0, Math.abs(x) - F.half) / 4.5 - Math.max(0, z - F.z) / 13)
  const clear = [...P.SLOTS, ...P.BENCHES].filter((q) => q.zone === 'stepwell').map((q) => [q.x, q.z, 1.1])
  const levels = [F.ledgeY, ...[...Array(W.tiers + 1)].map((_, k) => -k * W.tierH)], foot = (x, z, y) => { let n = 0; for (let k = 0; k < 8; k++) if (look(x, y + 0.35, z, Math.sin(k * 0.7854), 0, Math.cos(k * 0.7854), 0.5)) n++; return n >= 2 && n < 7 }
  for (let k = 0, n = 0; k < 60000 && n < 210; k++) {
    const x = (r() * 2 - 1) * 22, z = F.z - 4 + r() * 34, fern = r(), size = r(); if (r() > near(x, z) || clear.some(([a, b, d]) => Math.hypot(x - a, z - b) < d)) continue
    for (const y of P.floorsAt(x, z)) { if (y < W.water + 0.2 || !levels.some((l) => Math.abs(l - y) < 0.05) || P.zoneAt(x, z, y + 0.9) !== 'stepwell' || Math.abs((look(x, y + 0.6, z, 0, -1, 0, 1)?.point.y ?? 99) - y) > 0.12 || !foot(x, z, y) || P.STAIRS.some((q) => Math.hypot(q.c[0] - x, q.c[1] - z) < 2.6)) continue
      if (fern < 0.86) put('fern_02', 'well', x, y - 0.02, z, 0.4 + 0.7 * size, r() * 6.283); else put(rocks[k % 3], 'well', x, y - 0.04, z, 0.12 + 0.16 * size, r() * 6.283); n++ } }
  // the cliff as it is carved: whatever lies level enough there and has room for a root
  const c = Z.stepwell, flat = []; let sum = 0
  for (let t = 0; t < c.i.length; t += 3) { const [a, b, d] = [0, 1, 2].map((q) => { const v = c.i[t + q] * 3; return [c.p[v], c.p[v + 1], c.p[v + 2]] }), m = [0, 1, 2].map((q) => (a[q] + b[q] + d[q]) / 3); if (m[1] < F.ledgeY + F.h + 0.6 || Math.abs(m[0]) > 24 || m[2] > W.zc - 20 || Math.hypot(m[0], m[2] - W.zc) > W.r1 + 6) continue
    const u = b.map((v, q) => v - a[q]), w = d.map((v, q) => v - a[q]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n); if (l < 0.03 || n[1] < 0.72 * l) continue; sum += l; flat.push([sum, a, u, w]) }
  for (let k = 0, n = 0; flat.length && k < 6000 && n < 170; k++) { const q = r() * sum, [, a, u, w] = flat.find((f) => f[0] >= q); let s = r(), t = r(); if (s + t > 1) { s = 1 - s; t = 1 - t } const [x, y, z] = a.map((v, i) => v + u[i] * s + w[i] * t), wet = Math.exp(-Math.max(0, Math.abs(x) - F.half) / 5), size = r(); if (Math.abs(x) < F.half - 0.5) continue
    if (r() < wet) put('fern_02', 'well', x, y - 0.04, z, 0.45 + 0.75 * size, r() * 6.283); else if (r() < 0.35) put('wild_rooibos_bush', 'well', x, y - 0.05, z, 0.4 + 0.6 * size, r() * 6.283); else continue; n++ }
}
for (let z = P.CLEFT.z1 + 6; z < P.CLEFT.z0 - 3; z += 0.75) { const s = rnd() < 0.5 ? 1 : -1, x = P.cleftX(z) + s * (P.cleftHalf(z) - 0.35 - 0.25 * rnd()); const q = rnd(); if (q < 0.42) put('fern_02', 'cleft', x, P.MEANT.groundY(x, z), z, 0.6 + 0.8 * rnd()); else if (q < 0.55) put(rocks[Math.floor(z * 4) % 3], 'cleft', x + s * 0.25, P.MEANT.groundY(x, z) - 0.1, z, 0.22 + 0.25 * rnd()); else if (q < 0.62) put('wild_rooibos_bush', 'cleft', x, P.MEANT.groundY(x, z), z, 0.9 + 0.5 * rnd()) }
// the terrace on the shoulder: low plants in the joints, thicker towards its edge and clear of the ways, of the kiosk and of what stands there
{ const T = P.RIM, K = [(T.x0 + T.x1) / 2, T.z1 - 5], keep = [[...K, 4.6], ...P.STAIRS.filter((s) => s.b === 'rim').map((s) => [...s.c, 3.1]), ...P.SLOTS.filter((s) => s.zone === 'rim').map((s) => [s.x, s.z, 1.2]), ...P.BENCHES.filter((b) => b.zone === 'rim').map((b) => [b.x, b.z, 1.5])]
  for (let k = 0; k < 420; k++) { const x = T.x0 + 0.25 + (T.x1 - T.x0 - 0.5) * rnd(), z = T.z0 + 0.25 + (T.z1 - T.z0 - 0.5) * rnd(), side = Math.min(x - T.x0, T.x1 - x, z - T.z0, T.z1 - z), s = rnd(), t = rnd(); if (rnd() > Math.max(0.12, 1 - side / 2.2) || keep.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) continue; if (k % 2) { put('tussock', 'out', x, T.y - 0.03, z, 0.5 + 0.6 * t); continue } put(s < 0.7 ? 'wild_rooibos_bush' : 'searsia_lucida', 'out', x, T.y - 0.05, z, s < 0.7 ? 0.3 + 0.5 * t : 0.25 + 0.3 * t) } }
// the sledge in the Quarry (sledge.mjs) under its block, and what grows in the tree beds of the open courts (kit/tubs.mjs). Nothing here takes a number from rnd() before all others have theirs
{ const f = fs.readdirSync(OUT).find((q) => q.startsWith('prop-sledge.')), G = P.SLEDGE; if (!f) throw new Error('no sledge: run scripts/world/sledge.mjs first'); out.sledge = { file: f, plant: false, r: 4.02, at: { quarry: [G.c[0], 0, G.c[1], 1, +G.turn.toFixed(3), 0, 1] } }
  tubs(P.TREES, out) }
/** Set by hand to cover something: these come first in their lists (kit/strewn.mjs), and are drawn on every machine. */
const cover = {}
const FOLDS = [[1, 4.37, 6.74, 123.88, 0.25, 0.6, 0.15, 0.98], [2, 3.65, 8.68, 112.85, 1.1, 1.9, 0.06, 1.02], [2, 9.45, 14.3, 103.8, 0.8, 0.5, 0.1, 1], [2, -4.95, 10.95, 110.05, 0.82, 2.6, 0.08, 1], [2, 9.95, 15.55, 103.95, 0.42, 2.2, 0.1, 1.02], [0, -7.05, 13.76, 108.2, 0.4, 0.15, 0.12, 1]]
// to the right of the first steps, where a block of the skin has broken up (skin.mjs, dug): what lay on it goes, and its pieces lie there as measured boulders, the greatest against the break, the small ones before them
for (const [name, o] of Object.entries(out)) if (o.at.out) { const l = []; for (let k = 0; k < o.at.out.length; k += 7) { const q = o.at.out.slice(k, k + 7), d = dug(q[0], q[2]); if (d > 0.02 && !o.plant && name !== 'tussock') continue; if (d) q[1] = +(q[1] + skinNow(q[0], q[2]) - skinAt(q[0], q[2])).toFixed(3); l.push(...q) } o.at.out = l }
for (const [k, x, z, s, turn, lean] of [[2, 8.9, 122.6, 1.75, 0.7, 0.12], [1, 7.05, 125.1, 1.3, 2.3, -0.1], [0, 10.9, 124.9, 1.7, 4.1, 0.1], [1, 6.5, 122.5, 0.95, 5.2, 0.16], [2, 9.5, 126.6, 0.8, 3.3, -0.2], [0, 6.2, 127.0, 0.72, 1.2, 0.14], [1, 8.2, 126.9, 0.42, 0.4, 0.3], [2, 7.3, 127.3, 0.27, 2.9, -0.3], [0, 5.7, 125.9, 0.34, 3.8, 0.2], [1, 10.7, 127.2, 0.36, 5.9, 0.1], [2, 5.9, 123.9, 0.3, 1.9, 0.4]]) put(rocks[k], 'out', x, Math.min(...[[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].map(([a, b]) => skinNow(x + a * s, z + b * s))) - 0.16 * s, z, s, turn, lean, cover)
// where the skin of the rock folds sharply in the very first view, a boulder is wedged into the fold: beside the way, four up the slope, and beside the Cleft. x, y, z of its foot, measured on the baked stone; none takes a number from rnd()
for (const [k, ...q] of FOLDS) (cover[rocks[k]] ??= []).push(q)
foremost(out, cover)
fs.writeFileSync(path.join(OUT, 'scatter.json'), JSON.stringify(out))
for (const [n, o] of Object.entries(out)) console.log(n.padEnd(24), Object.entries(o.at).map(([k, v]) => `${k} ${v.length / 7}`).join('  '))
