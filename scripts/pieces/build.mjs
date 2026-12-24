/**
 * A world piece from its original (the gltf archive, fetch/download.mjs) at all three levels: public/pieces/<id>.full.glb, <id>.glb and <id>.far.glb.
 *   node scripts/pieces/build.mjs <raw dir> [--team dir] [--only id,id] [--out dir] [--log file] [--was dir]      then index-full.mjs, src/stone/content/measure.mjs, winding.mjs
 * full: every triangle of the original, never fewer; the photograph at 4096. near: up to 120,000 triangles, 2048. far: about 10,000, 512.
 * Several materials share one level's picture, each by its share of the surface. Pictures are only ever made smaller, never larger than the source's.
 * near carries a normal map drawn from the full mesh (and from the scanner's own normal map where there is one), so the carving that the lighter mesh
 * leaves out still catches the light.
 * CONVENTION, every normal map in public/pieces: green points DOWN the picture (+v), as PIECE_FS reads it, not up as glTF has it. Sources come both ways:
 * green() measures which, and those that point up are turned over. three's own materials (GLTFLoader) need normalScale.y *= -1.
 * --was: a folder with the pieces as they were; the light baked at a vertex of <id>.full.glb is taken over instead of traced again (same mesh, same settings).
 * --team: the folder of the workshop's own files (team.json), which are 1024 px at the source; without it those pieces are passed over.
 */
import fs from 'node:fs'
import path from 'node:path'
import * as THREE from 'three'
import { Logger, NodeIO, getBounds } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions'
import { cloneDocument, compactPrimitive, dequantize, flatten, join, meshopt, prune, transformMesh, unpartition, weld } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
import { ALL } from './all.mjs'
import { light, lit } from './light.mjs'
import { carving, cover, fill, green, nearest, normalMap, notBlack, pixels, raster, unwrap, webp } from './paint.mjs'
import { LIMIT, narrow } from './patches.mjs'
import { KEY, openSource } from './source.mjs'
import { trim } from './trim.mjs'

const raw = process.argv[2], opt = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d }
const only = opt('--only', '').split(',').filter(Boolean), here = import.meta.dirname, OUT = path.resolve(opt('--out', path.resolve(here, '../../public/pieces'))), read = (f) => JSON.parse(fs.readFileSync(path.join(here, f)))
const ORIENT = read('orient.json'), TRIM = read('trim.json'), TEAM = read('team.json'), D = Math.PI / 180
/** Scans whose picture is cut into a patch for every triangle or two: no lighter mesh can keep it, so it is laid out anew and the photograph carried over. */
const RELAY = new Set(['amenhotep', 'amun-horemheb', 'senenmut', 'false-door', 'stone-bowl', 'parthenon-cavalcade', 'jizo', 'sinboksa-bodhisattva'])
/** Of those, the ones whose patches are wide enough for the full model to keep the scanner's own layout, which is a little sharper. In the others they are
 *  only a pixel or two wide: neighbours mix, and specks of ruler, wall or shadow come out on the stone (see patches.mjs). */
const OWN = new Set(['parthenon-cavalcade', 'sinboksa-bodhisattva'])
/** Pictures whose patches stand on black. */
const PAD = new Set(['teocalli'])
const FULL = { map: 4096, nrm: 2048, rough: 1024, q: 90, qn: 92 }, NEAR = { tris: 12e4, map: 2048, nrm: 1024, rough: 512, q: 88, qn: 90 }, FAR = { tris: 1e4, map: 512, q: 84 }, FAR_OF = { teocalli: { tris: 24e3, map: 1024 }, 'amaravati-drum-frieze': { tris: 24e3, map: 1024 } }
const fileOf = (pc) => (TEAM[pc.id] ? opt('--team') && path.join(opt('--team'), TEAM[pc.id] + '.glb') : path.join(raw, KEY(pc) + '.zip'))
sharp.concurrency(1); sharp.cache(false)
await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })
const prims = (d) => d.getRoot().listMeshes().flatMap((m) => m.listPrimitives()), count = (d) => prims(d).reduce((n, p) => n + p.getIndices().getCount() / 3, 0)
const arr = (p) => ({ pos: new Float32Array(p.getAttribute('POSITION').getArray()), N: p.getAttribute('NORMAL') && new Float32Array(p.getAttribute('NORMAL').getArray()), uv: p.getAttribute('TEXCOORD_0') && new Float32Array(p.getAttribute('TEXCOORD_0').getArray()), idx: new Uint32Array(p.getIndices().getArray()) })
const area3 = (m) => { let s = 0; for (let t = 0; t < m.idx.length; t += 3) { const [i, j, k] = [m.idx[t] * 3, m.idx[t + 1] * 3, m.idx[t + 2] * 3], u = [0, 1, 2].map((e) => m.pos[j + e] - m.pos[i + e]), v = [0, 1, 2].map((e) => m.pos[k + e] - m.pos[i + e]); s += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2 } return s }
const area2 = (m) => { let s = 0; for (let t = 0; t < m.idx.length; t += 3) { const [i, j, k] = [m.idx[t] * 2, m.idx[t + 1] * 2, m.idx[t + 2] * 2]; s += Math.abs((m.uv[j] - m.uv[i]) * (m.uv[k + 1] - m.uv[i + 1]) - (m.uv[k] - m.uv[i]) * (m.uv[j + 1] - m.uv[i + 1])) / 2 } return s }

/** Each material's share of a level's picture: the same number of texels to the square metre everywhere, no larger than the source. */
function share(set, budget, size) {
  // stone to the texel; a small patch with next to no photograph of its own is measured as the main body is, or it would take the whole budget
  const S = set.map((s) => size(s)), raw = set.map((s, i) => (S[i] ? s.a3 / (Math.max(s.a2, 1e-4) * S[i][0] * S[i][1]) : 0)), all = set.reduce((n, s) => n + (s?.a3 ?? 0), 0), main = raw[set.reduce((b, s, i) => (S[i] && (!S[b] || s.a3 > set[b].a3) ? i : b), 0)]
  const need = raw.map((v, i) => (set[i] && set[i].a3 < all * 0.1 ? Math.min(v, main) : v)), scale = (K) => set.map((s, i) => (S[i] ? Math.min(1, Math.sqrt(K * need[i])) : 0)), sum = (f) => f.reduce((n, v, i) => n + (S[i] ? v * v * S[i][0] * S[i][1] : 0), 0)
  let lo = 0, hi = 1e12; for (let q = 0; q < 200; q++) { const m = lo ? Math.sqrt(lo * hi) : hi / 1e3; if (sum(scale(m)) > budget * budget) hi = m; else { if (lo === m) break; lo = m; if (hi / lo < 1.0001) break } if (!lo && hi < 1e-9) break }
  const f = scale(lo || hi); if (set.length === 1 && S[0]) f[0] = Math.min(1, budget / Math.max(...S[0]))
  return S.map((s, i) => s && s.map((v) => Math.max(8, Math.min(v, Math.round((v * f[i]) / 4) * 4))))
}
/** Fewer triangles; returns the largest distance the surface moved, in the units of the mesh. */
function lighten(doc, tris, error) {
  const have = count(doc), P = prims(doc); if (have <= tris) return 0
  let worst = 0
  for (const p of P) {
    const pos = new Float32Array(p.getAttribute('POSITION').getArray()), idx = new Uint32Array(p.getIndices().getArray()), [o, e] = MeshoptSimplifier.simplify(idx, pos, 3, Math.floor((idx.length / 3) * (tris / have)) * 3, error, P.length > 1 && tris > 5e4 ? ['LockBorder'] : [])
    worst = Math.max(worst, e * MeshoptSimplifier.getScale(pos, 3)); p.setIndices(doc.createAccessor().setType('SCALAR').setArray(o).setBuffer(doc.getRoot().listBuffers()[0])); compactPrimitive(p)
  }
  return worst
}
/** A small picture the full model can carry byte for byte: packing it a second time would only lose. */
const whole = (pic, w) => pic.size[0] <= 1024 && w === pic.size[0] && pic.image[0] === 0xff && pic.image[1] === 0xd8
const put = (doc, m, slot, image) => { const jpeg = image?.[0] === 0xff, t = image && doc.createTexture().setImage(image).setMimeType(jpeg ? 'image/jpeg' : 'image/webp'); if (t && !jpeg) doc.createExtension(EXTTextureWebP).setRequired(true); m[`set${slot}Texture`](t || null) }

/** `alone`: 'own' makes the full model alone in the scanner's layout; 'far' makes the far one alone with the photograph carried over. */
async function build(pc, alone = '') {
  const doc = await openSource(io, fileOf(pc)), root = doc.getRoot(); doc.setLogger(new Logger(Logger.Verbosity.ERROR))
  // the pictures are taken out first: the mesh is worked on without them
  const pics = new Map(), same = new Map()
  for (const m of root.listMaterials()) {
    const sg = m.getExtension('KHR_materials_pbrSpecularGlossiness'), colour = sg?.getDiffuseTexture() ?? m.getBaseColorTexture() ?? m.getEmissiveTexture(), nrm = m.getNormalTexture(), gl = sg?.getSpecularGlossinessTexture(), mr = gl ?? (sg ? null : m.getMetallicRoughnessTexture()) // some scanners put the only photograph in the glow slot
    // two materials with the same pictures are one: a black cap that uses a corner of the photograph must not take a share of its size
    const twin = [colour, nrm, mr].map((t) => root.listTextures().indexOf(t)).join() + [gl ? sg.getGlossinessFactor() : 0, m.getRoughnessFactor()], one = same.get(twin); if (colour && one) { for (const me of root.listMeshes()) for (const p of me.listPrimitives()) if (p.getMaterial() === m) p.setMaterial(one); m.dispose(); continue }
    same.set(twin, m)
    const pick = (t) => t && { image: t.getImage(), size: t.getSize() }
    const name = `m${pics.size}`; pics.set(name, { map: pick(colour), nrm: pick(nrm), rough: pick(mr), gloss: gl ? sg.getGlossinessFactor() : 0, rf: m.getRoughnessFactor() })
    m.setName(name).setBaseColorTexture(null).setNormalTexture(null).setOcclusionTexture(null).setEmissiveTexture(null).setMetallicRoughnessTexture(null).setEmissiveFactor([0, 0, 0]).setMetallicFactor(0).setRoughnessFactor(1).setBaseColorFactor([1, 1, 1, 1]).setAlphaMode('OPAQUE')
  }
  for (const x of root.listExtensionsUsed()) if (/unlit|specular|ior|clearcoat|sheen|transmission/i.test(x.extensionName)) x.dispose()
  for (const t of root.listTextures()) t.dispose(); for (const a of root.listAnimations()) a.dispose(); for (const s of root.listSkins()) s.dispose()
  for (const m of root.listMeshes()) for (const p of m.listPrimitives()) { if (p.getMode() !== 4) { p.dispose(); continue } for (const s of p.listSemantics()) if (!['POSITION', 'TEXCOORD_0'].includes(s)) p.setAttribute(s, null) }
  await doc.transform(dequantize(), flatten(), join({ keepNamed: false }), weld())
  const [ry = 0, rx = 0, rz = 0] = ORIENT[pc.id] ?? [], rot = new THREE.Matrix4().makeRotationY(ry * D).multiply(new THREE.Matrix4().makeRotationX(rx * D)).multiply(new THREE.Matrix4().makeRotationZ(rz * D))
  for (const nd of root.listNodes()) { const m = nd.getMesh(); if (m) { transformMesh(m, nd.getWorldMatrix()); nd.setMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]) } }
  for (const m of root.listMeshes()) transformMesh(m, rot.elements)
  const source = count(doc), cut = trim(doc, TRIM[pc.id]), b = getBounds(root.listScenes()[0]), s = pc.height / (b.max[1] - b.min[1]), fit = new THREE.Matrix4().makeScale(s, s, s).multiply(new THREE.Matrix4().makeTranslation(-(b.min[0] + b.max[0]) / 2, -b.min[1], -(b.min[2] + b.max[2]) / 2))
  for (const m of root.listMeshes()) transformMesh(m, fit.elements)
  const kept = count(doc), relay = alone ? alone === 'far' : RELAY.has(pc.id), say = { id: pc.id, source, cut, levels: {} }

  const src = prims(doc).filter((p) => p.getAttribute('TEXCOORD_0')).map((p) => { const m = arr(p); return { ...m, name: p.getMaterial()?.getName(), pic: pics.get(p.getMaterial()?.getName()), a3: area3(m), a2: area2(m) } })
  say.px = src.map((x) => x.pic?.map?.size?.join('x')).join(); const sizes = (k) => (x) => x.pic?.[k]?.size
  if (relay) { for (const m of root.listMeshes()) for (const p of m.listPrimitives()) p.setAttribute('TEXCOORD_0', null).setMaterial(root.listMaterials()[0]); await doc.transform(join({ keepNamed: false }), weld()) }
  const lv = alone === 'far' ? [] : [['full', doc, FULL]], moved = { full: 0 }
  const F = { ...FAR, ...FAR_OF[pc.id] }
  if (!alone) { const n = cloneDocument(doc); n.setLogger(doc.getLogger()); moved.near = lighten(n, NEAR.tris, 0.02); lv.push(['near', n, NEAR]) }
  if (alone !== 'own') { const f = cloneDocument(doc); f.setLogger(doc.getLogger()); moved.far = lighten(f, F.tris, 0.05); lv.push(['far', f, F]) }

  const old = opt('--was') && path.join(opt('--was'), `${pc.id}.full.glb`), box = getBounds(root.listScenes()[0]); let before = old && fs.existsSync(old) ? lit(await io.read(old)) : null
  if (before && [...box.min, ...box.max].some((v, i) => Math.abs(v - before.box[i]) > pc.height * 1e-3)) before = null // cut or placed otherwise since
  // the scanner's own normal maps, turned the museum's way up, at twice near's size
  if (!relay) for (const x of src) if (x.pic?.nrm) { const [w, h] = x.pic.nrm.size.map((v) => Math.min(v, 2048)), d = await pixels(x.pic.nrm.image, w, h), g = green(d, w, h); x.green = +g.toFixed(2); if (g > 0.08) for (let i = 1; i < d.length; i += 3) d[i] = 255 - d[i]; x.map = { d, w, h } }
  say.green = src.filter((x) => x.green !== undefined).map((x) => x.green).join()
  const paint = async (d, w, h, mask, q) => { fill(d, w, h, mask); return webp(d, w, h, q) }
  let dense = null
  const shine = (d, name) => {
    if (name !== 'full') return light(d, pc.height)
    let hit = 0, all = 0; light(d, pc.height, { ao: 36, key: 8, rim: 6, known: before && ((...a) => { const r = before(...a); all++; hit += r; return r }) }); if (all) say.taken = +(hit / all).toFixed(3)
  }
  for (const [name, d, L] of lv) {
    const T = {}
    if (!relay) {
      shine(d, name)
      const P = prims(d).filter((p) => p.getAttribute('TEXCOORD_0')), set = P.map((p) => src.find((x) => x.name === p.getMaterial()?.getName())), size = share(set, L.map, sizes('map')), all3 = set.reduce((a, x) => a + (x?.a3 ?? 0), 0), nsize = L.nrm && share(set, L.nrm, (x) => (x.pic?.nrm?.size ?? x.pic?.map?.size))
      for (const [i, x] of set.entries()) if (x?.pic?.map && P.length > 1 && x.a3 > all3 * 0.1 && size[i][0] < Math.min(L.map, x.pic.map.size[0]) / (P.length * 2)) throw new Error(`${x.name} carries much of the work and would get only ${size[i]} px`)
      if (name === 'full') dense = P.map((p) => arr(p))
      for (const [i, p] of P.entries()) {
        const x = set[i], m = p.getMaterial(), g = arr(p); if (!x?.pic?.map) continue
        const [w, h] = size[i], c = await pixels(x.pic.map.image, w, h); let mask = cover(g.uv, g.idx, w, h); if (PAD.has(pc.id)) mask = notBlack(c, w, h, mask)
        put(d, m, 'BaseColor', name === 'full' && whole(x.pic.map, w) ? x.pic.map.image : await paint(c, w, h, mask, L.q)); T.map = [...(T.map ?? []), `${w}x${h}`]
        if (name === 'full' && x.map) { const [nw, nh] = nsize[i], n = await pixels(x.pic.nrm.image, nw, nh); if (x.green > 0.08) for (let k = 1; k < n.length; k += 3) n[k] = 255 - n[k]; for (let k = 0; k < n.length; k += 3) { const a = n[k] / 127.5 - 1, b2 = n[k + 1] / 127.5 - 1, c2 = n[k + 2] / 127.5 - 1, l = Math.hypot(a, b2, c2) || 1; n[k] = Math.round((a / l) * 127.5 + 127.5); n[k + 1] = Math.round((b2 / l) * 127.5 + 127.5); n[k + 2] = Math.round((c2 / l) * 127.5 + 127.5) } put(d, m, 'Normal', whole(x.pic.nrm, nw) && !(x.green > 0.08) ? x.pic.nrm.image : await paint(n, nw, nh, cover(g.uv, g.idx, nw, nh), L.qn)); T.nrm = [...(T.nrm ?? []), `${nw}x${nh}`] }
        if (L.rough && x.pic.rough) { // kept only where the shine changes over the stone, or is clearly more than the 0.74 the museum gives a work without one
          const [rw, rh] = share(set, L.rough, (y) => y.pic?.rough?.size)[i], r = await sharp(Buffer.from(x.pic.rough.image), { limitInputPixels: false }).resize(rw, rh, { fit: 'fill' }).ensureAlpha().raw().toBuffer(), mk = cover(g.uv, g.idx, rw, rh), o = new Uint8Array(rw * rh * 3); let a = 0, q = 0, n = 0
          for (let k = 0; k < mk.length; k++) { const v = x.pic.gloss ? 255 - r[k * 4 + 3] * x.pic.gloss : r[k * 4 + 1] * x.pic.rf; o[k * 3 + 1] = v; if (mk[k]) { a += v; q += v * v; n++ } }
          const sd = Math.sqrt(Math.max(0, q / n - (a / n) ** 2)) / 255; T.roughSd = +sd.toFixed(3); T.roughMean = +(a / n / 255).toFixed(3); if (sd > 0.05 || a / n / 255 < 0.66) { put(d, m, 'MetallicRoughness', name === 'full' && whole(x.pic.rough, rw) && !x.pic.gloss && x.pic.rf === 1 ? x.pic.rough.image : await paint(o, rw, rh, mk, 88)); T.rough = [...(T.rough ?? []), `${rw}x${rh}`] }
        }
        if (name === 'near' && (x.map || count(d) < count(doc) * 0.8)) {
          const [nw, nh] = nsize[i], W = nw * 2, H = nh * 2, own = x.map && (x.map.w === W && x.map.h === H ? x.map.d : await pixels(x.pic.nrm.image, W, H)); if (own && own !== x.map.d && x.green > 0.08) for (let k = 1; k < own.length; k += 3) own[k] = 255 - own[k]
          const C = carving(dense[i], W, H, own); put(d, m, 'Normal', await normalMap(g, nw, nh, (k, a, b2, c2, t, o) => { o[0] = C[k * 3]; o[1] = C[k * 3 + 1]; o[2] = C[k * 3 + 2]; return o[0] || o[1] || o[2] }, L.qn)); T.nrm = [...(T.nrm ?? []), `${nw}x${nh}`]
        }
      }
    } else {
      const p = prims(d)[0], g = arr(p), u = unwrap(g.pos, g.idx, L.map), buf = d.getRoot().listBuffers()[0], pos = new Float32Array(u.from.length * 3); u.from.forEach((v, i) => { for (let e = 0; e < 3; e++) pos[i * 3 + e] = g.pos[v * 3 + e] })
      for (const [k, t, a] of [['POSITION', 'VEC3', pos], ['TEXCOORD_0', 'VEC2', u.uv]]) p.setAttribute(k, d.createAccessor().setType(t).setArray(a).setBuffer(buf)); p.setIndices(d.createAccessor().setType('SCALAR').setArray(u.idx).setBuffer(buf))
      shine(d, name); const m = arr(p); T.charts = u.charts; T.used = +u.used.toFixed(2)
      if (!dense) {
        let n = 0; for (const x of src) n += x.idx.length; const at = [], J = { pos: new Float32Array(src.reduce((a, x) => a + x.pos.length, 0)), idx: new Uint32Array(n) }; let v = 0, q = 0
        for (const x of src) { J.pos.set(x.pos, v * 3); for (let i = 0; i < x.idx.length; i++) J.idx[q + i] = x.idx[i] + v; at.push([q / 3, x]); v += x.pos.length / 3; q += x.idx.length }
        // read at a size where one texel of the photograph is about one of the new picture
        const size = share(src, 5200, sizes('map')); for (const [i, x] of src.entries()) if (x.pic?.map) x.photo = { w: size[i][0], h: size[i][1], d: await pixels(x.pic.map.image, ...size[i]) }
        dense = { hit: nearest(J), at, N: m.N, idx: m.idx, near: nearest(m) }
      }
      const c = new Uint8Array(L.map * L.map * 3), mask = new Uint8Array(L.map * L.map)
      const where = (g3, t, a, b2, c2) => [0, 1, 2].map((e) => g3.pos[g3.idx[t * 3] * 3 + e] * a + g3.pos[g3.idx[t * 3 + 1] * 3 + e] * b2 + g3.pos[g3.idx[t * 3 + 2] * 3 + e] * c2)
      raster(m.uv, m.idx, L.map, L.map, (i, a, b2, c2, t) => {
        const [f, wa, wb, wc] = dense.hit(...where(m, t, a, b2, c2)); let k = dense.at.length - 1; while (dense.at[k][0] > f) k--; const [first, x] = dense.at[k], ph = x.photo; if (!ph) return
        const [q0, q1, q2] = [0, 1, 2].map((e) => x.idx[(f - first) * 3 + e] * 2), U = (x.uv[q0] * wa + x.uv[q1] * wb + x.uv[q2] * wc) * ph.w - 0.5, V = (x.uv[q0 + 1] * wa + x.uv[q1 + 1] * wb + x.uv[q2 + 1] * wc) * ph.h - 0.5, X = Math.floor(U), Y = Math.floor(V), fx = U - X, fy = V - Y, cx = (v) => ((v % ph.w) + ph.w) % ph.w, cy = (v) => ((v % ph.h) + ph.h) % ph.h
        const A = (cy(Y) * ph.w + cx(X)) * 3, B = (cy(Y) * ph.w + cx(X + 1)) * 3, C = (cy(Y + 1) * ph.w + cx(X)) * 3, E = (cy(Y + 1) * ph.w + cx(X + 1)) * 3
        for (let e = 0; e < 3; e++) c[i * 3 + e] = ph.d[A + e] * (1 - fx) * (1 - fy) + ph.d[B + e] * fx * (1 - fy) + ph.d[C + e] * (1 - fx) * fy + ph.d[E + e] * fx * fy + 0.5; mask[i] = 1
      })
      const mat = p.getMaterial(); put(d, mat, 'BaseColor', await paint(c, L.map, L.map, mask, L.q)); T.map = [`${L.map}x${L.map}`]
      if (name === 'near') { put(d, mat, 'Normal', await normalMap(m, L.nrm, L.nrm, (i, a, b2, c2, t, o) => { const [f, wa, wb, wc] = dense.near(...where(m, t, a, b2, c2)); for (let e = 0; e < 3; e++) o[e] = dense.N[dense.idx[f * 3] * 3 + e] * wa + dense.N[dense.idx[f * 3 + 1] * 3 + e] * wb + dense.N[dense.idx[f * 3 + 2] * 3 + e] * wc; return true }, L.qn)); T.nrm = [`${L.nrm}x${L.nrm}`] }
    }
    { // patches too narrow for the picture's size come out as specks, which a measure of sharpness would even praise
      let bad = 0, all = 0; for (const p of prims(d)) { const t = p.getMaterial()?.getBaseColorTexture(); if (!t || !p.getAttribute('TEXCOORD_0')) continue; const m = arr(p), a = area3(m); bad += narrow(m, ...t.getSize())[1] * a; all += a }
      T.narrow = +(bad / (all || 1)).toFixed(3); if (name !== 'far' && T.narrow > LIMIT) throw new Error(`${name}: ${Math.round(T.narrow * 100)} percent of the surface lies on patches under 3 px of the picture and would be speckled; put the work in RELAY`)
    }
    for (const m of d.getRoot().listMaterials()) if (!d.getRoot().listMeshes().some((me) => me.listPrimitives().some((p) => p.getMaterial() === m))) m.dispose()
    const q = name === 'full' ? { quantizePosition: 16, quantizeNormal: 12, quantizeTexcoord: 16 } : { quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 14 }
    const file = path.join(OUT, `${pc.id}${name === 'near' ? '' : '.' + name}.glb`), tris = count(d), mem = d.getRoot().listTextures().reduce((n, t) => { const z = t.getSize(); return n + (z[0] * z[1] * 16) / 3 }, 0) / 1048576
    await d.transform(prune({ keepAttributes: true }), unpartition(), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizeColor: 8, ...q })); await io.write(file + '.part.glb', d); fs.renameSync(file + '.part.glb', file)
    say.levels[name] = { tris, movedMm: +(moved[name] * 1000).toFixed(2), gpu: +mem.toFixed(1), mb: +(fs.statSync(file).size / 1e6).toFixed(2), ...T }
  }
  if (relay && !alone && OWN.has(pc.id)) say.levels.full = (await build(pc, 'own')).levels.full
  // a photograph in thousands of shreds keeps a mesh from getting light: the far one then gets a layout of its own
  if (!relay && !alone && (say.levels.far.tris > F.tris * 1.2 || say.levels.far.narrow > LIMIT / 2)) say.levels.far = (await build(pc, 'far')).levels.far
  say.kept = kept; return say
}
fs.mkdirSync(OUT, { recursive: true })
for (const pc of ALL.filter((p) => fileOf(p) && (only.length ? only.includes(p.id) : fs.existsSync(fileOf(p))))) {
  const t = Date.now()
  try { const s = await build(pc, process.argv.includes('--far') ? 'far' : process.argv.includes('--full') ? 'own' : ''); s.s = Math.round((Date.now() - t) / 1000); console.log(JSON.stringify(s)); if (opt('--log')) fs.appendFileSync(opt('--log'), JSON.stringify(s) + '\n') } catch (e) { console.log(pc.id, 'FAILED', e.stack); process.exitCode = 1 }
}
