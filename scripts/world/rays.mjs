/** What both bakers (bake.mjs by the vertex, light.mjs by the point) know of rays and lamps. */
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import * as P from '../../src/stone/world/plan.ts'
import { quick } from './kit/quick.mjs'

export function bvhOf(pos, idx) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1))
  return quick(new MeshBVH(g, { maxLeafTris: 6, indirect: true }))
}
/**
 * Rooms are thin shells in a hollow mountain. A point at the rim of a piece sunk into a wall may look out behind that wall, past all stone, and would count the sky.
 * But whoever leaves through the back of the mountain's skin was in the rock: `skin` is the terrain, and the answer how far away it lies, or 0 for a true look at the sky.
 */
export function beneath(skin) {
  return (ray) => { const h = skin.raycastFirst(ray, THREE.DoubleSide); return h && h.face.normal.dot(ray.direction) > 0 ? h.distance + 1e-3 : 0 }
}
/** The mountain's skin, and from the edge where it ends a curtain down into the ground: the rock goes on there under the far land, and a level look from behind a room's wall would else come out under the edge and find sky. */
export function skinOf(p, idx, deep = -60) {
  const box = [1e9, -1e9, 1e9, -1e9], P = [], I = Array.from(idx); for (const v of idx) { const x = p[v * 3], z = p[v * 3 + 2]; box[0] = Math.min(box[0], x); box[1] = Math.max(box[1], x); box[2] = Math.min(box[2], z); box[3] = Math.max(box[3], z) }
  const n = p.length / 3, sides = [[0, box[0], -1], [0, box[1], 1], [2, box[2], -1], [2, box[3], 1]]
  for (let t = 0; t < idx.length; t += 3) for (let k = 0; k < 3; k++) { const a = idx[t + k] * 3, b = idx[t + ((k + 1) % 3)] * 3; for (const [axis, at, out] of sides) { if (Math.abs(p[a + axis] - at) > 0.02 || Math.abs(p[b + axis] - at) > 0.02) continue
    const q = n + P.length / 3, along = p[b + 2 - axis] - p[a + 2 - axis], turn = (axis === 0 ? along : -along) * out > 0; if (!along) continue
    P.push(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[a], deep, p[a + 2], p[b], deep, p[b + 2]); I.push(...(turn ? [q, q + 1, q + 2, q + 1, q + 3, q + 2] : [q, q + 2, q + 1, q + 1, q + 2, q + 3])) } }
  const all = new Float32Array(p.length + P.length); all.set(p); all.set(P, p.length); return bvhOf(all, Uint32Array.from(I))
}
export const G = (1 + Math.sqrt(5)) / 2
export function frame(n) { const s = Math.abs(n[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0], t = [s[1] * n[2] - s[2] * n[1], s[2] * n[0] - s[0] * n[2], s[0] * n[1] - s[1] * n[0]], l = Math.hypot(...t); t[0] /= l; t[1] /= l; t[2] /= l; return [t, [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]]] }
/** A hanging ring is six flames, not one point inside its own stem. */
export const BULBS = P.LAMPS.flatMap((l) => (l.hang ? [0, 1, 2, 3, 4, 5].map((k) => ({ power: l.power / 6, p: [l.p[0] + Math.sin(((k + 0.5) * Math.PI) / 3) * P.CHANDELIER_R, l.p[1] + 0.1, l.p[2] + Math.cos(((k + 0.5) * Math.PI) / 3) * P.CHANDELIER_R] })) : [l]))
/** Whether light coming along d passes both mouths of the nave's window on its way to p. */
export const inWindow = (p, d) => [P.WINDOW.x, P.NAVE.x0].every((x) => { const t = (x - p[0]) / d[0]; return t < 0 && Math.hypot(p[1] + d[1] * t - P.WINDOW.y, p[2] + d[2] * t - P.WINDOW.z) < P.WINDOW.r })
/** Daylight falling inwards through the hall's carved screens, averaged over the lattice: how much, and the way back to each screen it comes from. */
export const jaliAt = (p) => P.JALIS.flatMap(({ at, out, half, y1 }) => {
  const x = p[0] - at[0], z = p[2] - at[2], run = -(x * out[0] + z * out[1]), y = p[1] + run * P.JALI.slope, l = Math.hypot(1, P.JALI.slope)
  return run > -0.9 && run < 2 * P.HALL.r && Math.abs(x * out[1] - z * out[0]) < half && y > P.JALI.y0 && y < y1 ? [{ way: [out[0] / l, P.JALI.slope / l, out[1] / l], k: 0.5 }] : []
})
