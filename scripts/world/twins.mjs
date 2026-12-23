/**
 * Two surfaces in one plane flicker: the graphics card draws now the one, now the other. Looks down at every place one can walk on and round about from there, and names every
 * pair that lies closer than `NEAR` and faces the same way, with the lines that built both. Used by check.mjs and by tests/unit/stone-twins.test.ts.
 */
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import * as P from '../../src/stone/world/plan.ts'

export const NEAR = 0.0025 // the ways' own floors lie 4 mm under the rooms' (kit/ways.mjs)
/** chunks: { name: { p, i, from? } }; spots: [x, floor, z]. Returns [{ a, b, n, at }], the most often met first. */
export function twins(chunks, spots, { around = 3, eye = P.EYE } = {}) {
  const pos = [], idx = [], own = []
  for (const [k, c] of Object.entries(chunks)) {
    if (!Array.isArray(c?.p) || k === 'land' || k === 'plinth') continue
    const base = pos.length / 3, F = c.from ?? []; let f = 0; for (const v of c.p) pos.push(v)
    for (let t = 0; t < c.i.length; t += 3) { while (f + 1 < F.length && F[f + 1][0] <= t) f++; idx.push(c.i[t] + base, c.i[t + 1] + base, c.i[t + 2] + base); own.push(`${k} ${(F[f]?.[1] ?? []).join(' < ')}`.trim()) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1))
  const bvh = new MeshBVH(g, { indirect: true }), ray = new THREE.Ray(), found = new Map(); let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  const look = () => {
    const h = bvh.raycastFirst(ray, THREE.FrontSide); if (!h || h.distance > 14) return
    const slant = -h.face.normal.dot(ray.direction); if (slant < 0.2) return // at a grazing look the way through both says little
    const reach = NEAR / slant, both = bvh.raycast(ray, THREE.FrontSide, Math.max(0, h.distance - 1e-5), h.distance + reach)
    for (const q of both) {
      if (q.faceIndex === h.faceIndex || q.face.normal.dot(h.face.normal) < 0.99998) continue // two that only cross, as a flagstone and the sand on it, do not flicker
      const A = idx.slice(h.faceIndex * 3, h.faceIndex * 3 + 3), B = idx.slice(q.faceIndex * 3, q.faceIndex * 3 + 3), at = (v) => [0, 1, 2].map((k) => Math.round(pos[v * 3 + k] * 1000)).join()
      const C = new Set(A.map(at)); if (B.some((v) => C.has(at(v))) && own[h.faceIndex] === own[q.faceIndex]) continue // neighbours in one sheet, met on their common edge
      const [a, b] = [own[h.faceIndex], own[q.faceIndex]].sort(), key = `${a} | ${b}`, e = found.get(key) ?? { a, b, n: 0, at: h.point.toArray().map((v) => +v.toFixed(2)) }; e.n++; found.set(key, e)
    }
  }
  for (const [x, f, z] of spots) {
    ray.origin.set(x, f + eye, z); ray.direction.set(0.0007, -1, 0.0011).normalize(); look()
    for (let n = 0; n < around; n++) { const y = rnd() * 1.3 - 0.6, a = rnd() * Math.PI * 2, c = Math.sqrt(1 - y * y); ray.direction.set(Math.cos(a) * c, y, Math.sin(a) * c); look() }
  }
  return [...found.values()].sort((p, q) => q.n - p.n)
}
/** Every place one can walk on, a hand and a half apart, and closer in the ways between the rooms. */
export function walked(step = 0.3) {
  const out = [], add = (x, z) => { for (const y of P.floorsAt(x, z)) if (P.MUSEUM.walkable(x, z, y)) out.push([x, y, z]) }
  for (let x = Math.floor(P.REACH.x0) + 0.013; x <= P.REACH.x1; x += step) for (let z = Math.floor(P.REACH.z0) + 0.017; z <= P.REACH.z1; z += step) add(x, z)
  for (const d of P.LAYOUT.doors) { const l = Math.hypot(d.q[0] - d.p[0], d.q[1] - d.p[1]) || 1, u = [(d.q[0] - d.p[0]) / l, (d.q[1] - d.p[1]) / l]; for (let a = -0.6; a <= l + 0.6; a += 0.1) for (let b = -d.w / 2 + 0.05; b < d.w / 2; b += 0.1) add(d.p[0] + u[0] * a - u[1] * b, d.p[1] + u[1] * a + u[0] * b) }
  return out
}
