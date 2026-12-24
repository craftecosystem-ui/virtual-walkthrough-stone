/**
 * The first stone a look meets, found several times sooner than MeshBVH's own raycastFirst finds it, with the same answer: the nearer half of the tree comes first,
 * and nothing is opened that begins behind what has already been met. Every baker spends nearly all its time here.
 *   quick(bvh)        the same bvh, with raycastFirst(ray, side, near, far) replaced
 * The answer has faceIndex, distance, point and face.normal, as there.
 */
import * as THREE from 'three'

export function quick(bvh) {
  const roots = bvh._roots.map((b) => ({ f: new Float32Array(b), u: new Uint32Array(b), h: new Uint16Array(b) })), of = bvh._indirectBuffer ?? null, P = bvh.geometry.attributes.position.array, I = bvh.geometry.index.array
  const stack = new Int32Array(512), from = new Float64Array(512)
  bvh.raycastFirst = (ray, side = THREE.FrontSide, near = 0, far = Infinity) => {
    const { x: ox, y: oy, z: oz } = ray.origin, { x: dx, y: dy, z: dz } = ray.direction, ax = Math.abs(dx), ay = Math.abs(dy), az = Math.abs(dz)
    const ix = 1 / (dx || 1e-30), iy = 1 / (dy || 1e-30), iz = 1 / (dz || 1e-30), x0 = ix >= 0 ? 0 : 3, y0 = iy >= 0 ? 1 : 4, z0 = iz >= 0 ? 2 : 5, x1 = 3 - x0, y1 = 5 - y0, z1 = 7 - z0
    // the axis the look runs along most, and the two others, turned so that a face keeps its winding (Woop, Benthin, Wald 2013)
    const kz = ax >= ay && ax >= az ? 0 : ay >= az ? 1 : 2, dk = kz === 0 ? dx : kz === 1 ? dy : dz; if (dk === 0) return null
    const a = (kz + 1) % 3, b = (kz + 2) % 3, kx = dk >= 0 ? a : b, ky = dk >= 0 ? b : a, O = [ox, oy, oz], D = [dx, dy, dz], sx = D[kx] / dk, sy = D[ky] / dk, sz = 1 / dk, okx = O[kx], oky = O[ky], okz = O[kz]
    let best = far, face = -1
    for (const { f, u, h } of roots) {
      const enter = (n) => { const lo = Math.max((f[n + x0] - ox) * ix, (f[n + y0] - oy) * iy, (f[n + z0] - oz) * iz, near), hi = Math.min((f[n + x1] - ox) * ix, (f[n + y1] - oy) * iy, (f[n + z1] - oz) * iz); return lo <= hi * 1.0000004 && lo <= best ? lo : -1 }
      let top = 0, n = 0; if (enter(0) < 0) continue
      for (;;) {
        if (h[n * 2 + 15] === 0xffff) {
          for (let t = u[n + 6], e = t + h[n * 2 + 14]; t < e; t++) {
            const q = of ? of[t] : t, A = I[q * 3] * 3, B = I[q * 3 + 1] * 3, C = I[q * 3 + 2] * 3, za = P[A + kz] - okz, zb = P[B + kz] - okz, zc = P[C + kz] - okz
            const xa = P[A + kx] - okx - sx * za, ya = P[A + ky] - oky - sy * za, xb = P[B + kx] - okx - sx * zb, yb = P[B + ky] - oky - sy * zb, xc = P[C + kx] - okx - sx * zc, yc = P[C + ky] - oky - sy * zc
            const U = xc * yb - yc * xb, V = xa * yc - ya * xc, W = xb * ya - yb * xa, front = U >= 0 && V >= 0 && W >= 0, back = U <= 0 && V <= 0 && W <= 0
            if (!(side === 2 ? front || back : side === 0 ? front : back)) continue
            const det = U + V + W; if (det === 0) continue
            const d = (sz * (U * za + V * zb + W * zc)) / det; if (d >= near && (d < best || (face < 0 && d <= best))) { best = d; face = q }
          }
        } else {
          let l = n + 8, r = n + u[n + 6] * 8, tl = enter(l), tr = enter(r)
          if (tr >= 0 && (tl < 0 || tr < tl)) { let k = l; l = r; r = k; k = tl; tl = tr; tr = k }
          if (tl >= 0) { if (tr >= 0) { stack[top] = r; from[top++] = tr } n = l; continue }
        }
        while (top > 0 && from[top - 1] > best) top--
        if (!top) break
        n = stack[--top]
      }
    }
    if (face < 0) return null
    return { faceIndex: face, distance: best, point: new THREE.Vector3(ox + dx * best, oy + dy * best, oz + dz * best), get face() { const [p, q, r] = [0, 1, 2].map((k) => new THREE.Vector3().fromArray(P, I[face * 3 + k] * 3)); return { normal: new THREE.Triangle(p, q, r).getNormal(new THREE.Vector3()) } } }
  }
  return bvh
}
