/**
 * A quick look at the geometry before it is baked: grey stone, one light, one ray a pixel and one to the light.
 *   npx tsx scripts/world/glance.mjs out.jpg "x,y,z,lookx,looky,lookz" …
 */
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import sharp from 'sharp'
import { stones } from './stones.mjs'
const [out, ...views] = process.argv.slice(2), Z = await stones(), pos = [], idx = [], mat = [], C = [[178, 98, 72], [190, 128, 88], [80, 82, 90], [225, 222, 214], [120, 96, 96], [214, 205, 180], [150, 120, 90], [180, 150, 120], [215, 212, 200], [230, 180, 60], [170, 110, 80], [170, 110, 80], [186, 130, 96]]
for (const [k, c] of Object.entries(Z)) { if (!Array.isArray(c?.p) || k === 'land' || k === 'plinth') continue; const b = pos.length / 3; for (const v of c.p) pos.push(v); for (const v of c.i) idx.push(v + b); for (const m of c.m) mat.push(m) }
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1))
const bvh = new MeshBVH(g, { indirect: true }), W = 640, H = 360, cols = Math.min(3, views.length), img = Buffer.alloc(W * cols * H * Math.ceil(views.length / cols) * 3), ray = new THREE.Ray(), ix = g.index.array
views.forEach((v, q) => { const [x, y, z, X, Y, Q] = v.split(',').map(Number), cam = new THREE.PerspectiveCamera(66, W / H, 0.1, 500); cam.position.set(x, y, z); cam.lookAt(X, Y, Q); cam.updateMatrixWorld(); const d = new THREE.Vector3()
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { d.set(((i + 0.5) / W) * 2 - 1, 1 - ((j + 0.5) / H) * 2, 0.5).unproject(cam).sub(cam.position).normalize(); ray.origin.copy(cam.position); ray.direction.copy(d); const h = bvh.raycastFirst(ray, THREE.DoubleSide), o = ((Math.floor(q / cols) * H + j) * W * cols + (q % cols) * W + i) * 3; let c = [120, 160, 215]
    if (h) { const n = h.face.normal, back = n.dot(d) > 0.02, m = C[mat[ix[h.faceIndex * 3]]] ?? [255, 0, 255], a = Math.max(0, n.y * 0.55 + n.x * -0.35 + 0.25 * Math.abs(n.z) + 0.35), s = 0.28 + 0.8 * a; ray.origin.copy(h.point).addScaledVector(n, 0.02); ray.direction.set(-0.45, 0.8, 0.12).normalize(); const near = bvh.raycastFirst(ray, THREE.DoubleSide), k = s * (near ? 0.55 + 0.4 * Math.min(1, near.distance / 8) : 1.15); c = back ? [255, 0, 200] : m.map((t) => Math.min(255, t * k)) }
    img[o] = c[0]; img[o + 1] = c[1]; img[o + 2] = c[2] } })
await sharp(img, { raw: { width: W * cols, height: img.length / 3 / W / cols, channels: 3 } }).jpeg({ quality: 88 }).toFile(out)
