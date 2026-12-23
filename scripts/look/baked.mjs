/**
 * What a bake made, seen without a browser: every room written in manifest.json, with its light by day, from where one arrives in it.
 *   npx tsx scripts/look/baked.mjs out-dir [room …]        a picture of each, and in magenta any stone met from behind
 */
import fs from 'node:fs'
import path from 'node:path'
import * as THREE from 'three'
import sharp from 'sharp'
import { MeshBVH } from 'three-mesh-bvh'
import { MeshoptDecoder } from 'meshoptimizer'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import * as P from '../../src/stone/world/plan.ts'

const [dir = 'out', ...asked] = process.argv.slice(2), OUT = path.resolve(import.meta.dirname, '../../public/world'), man = JSON.parse(fs.readFileSync(path.join(OUT, 'manifest.json'), 'utf8')); fs.mkdirSync(dir, { recursive: true }); await MeshoptDecoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }), pos = [], idx = [], lit = [], sq = (x) => (x / 255) ** 2
for (const [k, c] of Object.entries(man.chunks)) {
  if (k === 'plinth' || k === 'land') continue
  const pr = (await io.read(path.join(OUT, c.file))).getRoot().listMeshes()[0].listPrimitives()[0], A = (n) => pr.getAttribute(n).getArray(), p = A('POSITION'), S = A('_SURFACE'), b = pos.length / 3; if (!pr.getAttribute('_LIGHT')) continue
  const L = A('_LIGHT'), T = A('_TINT')
  for (let i = 0; i < p.length / 3; i++) { for (let q = 0; q < 3; q++) pos.push(c.lo[q] + (p[i * 3 + q] / 65535) * c.ext); const a = man.albedo[S[i * 4]] ?? man.albedo[0]; for (let q = 0; q < 3; q++) lit.push(a[q] * (sq(L[i * 4]) + sq(T[i * 4 + q]) * (sq(S[i * 4 + 2]) + sq(L[i * 4 + 1]) * 2.5 + sq(L[i * 4 + 3]) * 0.8))) }
  for (const i of pr.getIndices().getArray()) idx.push(b + i)
}
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1))
const bvh = new MeshBVH(g, { indirect: true }), ray = new THREE.Ray(), W = 960, H = 540, at = new THREE.Vector3(), bc = new THREE.Vector3(), tri = new THREE.Triangle()
for (const z of P.ZONES) {
  if (asked.length ? !asked.includes(z.id) : !man.chunks[z.id]) continue
  for (const turn of [0, 120]) {
    const [x, w, yaw] = z.arrive, y = (z.floor ?? 0) + P.EYE, a = ((yaw + turn) * Math.PI) / 180, cam = new THREE.PerspectiveCamera(66, W / H, 0.1, 500), px = new Float32Array(W * H * 3), d = new THREE.Vector3(); let back = 0, sky = 0
    cam.position.set(x, y, w); cam.lookAt(x + Math.sin(a), y + 0.12, w - Math.cos(a)); cam.updateMatrixWorld()
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      d.set(((i + 0.5) / W) * 2 - 1, 1 - ((j + 0.5) / H) * 2, 0.5).unproject(cam).sub(cam.position).normalize(); ray.origin.copy(cam.position); ray.direction.copy(d); const h = bvh.raycastFirst(ray, THREE.DoubleSide), o = (j * W + i) * 3
      if (!h) { sky++; px[o] = -1; continue } if (h.face.normal.dot(d) > 0.02) { back++; px[o] = -2; continue }
      const v = [h.face.a, h.face.b, h.face.c]; tri.a.fromArray(pos, v[0] * 3); tri.b.fromArray(pos, v[1] * 3); tri.c.fromArray(pos, v[2] * 3); at.copy(h.point); tri.getBarycoord(at, bc); const m = [bc.x, bc.y, bc.z]; for (let q = 0; q < 3; q++) px[o + q] = v.reduce((s, e, r) => s + lit[e * 3 + q] * m[r], 0)
    }
    const lum = []; for (let o = 0; o < px.length; o += 3) if (px[o] >= 0) lum.push((px[o] + px[o + 1] + px[o + 2]) / 3); lum.sort((p, q) => p - q); const e = 0.3 / Math.max(1e-5, lum[Math.floor(lum.length * 0.6)] ?? 1), img = Buffer.alloc(px.length)
    for (let o = 0; o < px.length; o += 3) { const c = px[o] === -1 ? [150, 185, 230] : px[o] === -2 ? [255, 0, 200] : [0, 1, 2].map((q) => { const t = px[o + q] * e; return 255 * Math.min(1, t / (1 + t * 0.55)) ** (1 / 2.2) }); for (let q = 0; q < 3; q++) img[o + q] = c[q] }
    await sharp(img, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 88 }).toFile(path.join(dir, `baked-${z.id}-${turn}.jpg`)); console.log(z.id.padEnd(9), String(turn).padStart(3), `met from behind ${((back / W / H) * 100).toFixed(2)} %, sky ${((sky / W / H) * 100).toFixed(1)} %, median light ${(lum[lum.length >> 1] ?? 0).toFixed(4)}`)
  }
}
