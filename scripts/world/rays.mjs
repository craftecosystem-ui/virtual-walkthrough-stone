/** What both bakers (bake.mjs by the vertex, light.mjs by the point) know of rays and lamps. */
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import * as P from '../../src/stone/world/plan.ts'

export function bvhOf(pos, idx) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1))
  return new MeshBVH(g, { maxLeafTris: 6, indirect: true })
}
export const G = (1 + Math.sqrt(5)) / 2
export function frame(n) { const s = Math.abs(n[1]) < 0.95 ? [0, 1, 0] : [1, 0, 0], t = [s[1] * n[2] - s[2] * n[1], s[2] * n[0] - s[0] * n[2], s[0] * n[1] - s[1] * n[0]], l = Math.hypot(...t); t[0] /= l; t[1] /= l; t[2] /= l; return [t, [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]]] }
/** A hanging ring is six flames, not one point inside its own stem. */
export const BULBS = P.LAMPS.flatMap((l) => (l.hang ? [0, 1, 2, 3, 4, 5].map((k) => ({ power: l.power / 6, p: [l.p[0] + Math.sin(((k + 0.5) * Math.PI) / 3) * P.CHANDELIER_R, l.p[1] + 0.1, l.p[2] + Math.cos(((k + 0.5) * Math.PI) / 3) * P.CHANDELIER_R] })) : [l]))
/** Whether light coming along d passes both mouths of the nave's window on its way to p. */
export const inWindow = (p, d) => [P.WINDOW.x, P.NAVE.x0].every((x) => { const t = (x - p[0]) / d[0]; return t < 0 && Math.hypot(p[1] + d[1] * t - P.WINDOW.y, p[2] + d[2] * t - P.WINDOW.z) < P.WINDOW.r })
export const jaliAt = (p, day) => { // daylight falling inwards through the carved screens, averaged over the lattice
  if (p[2] > P.HALL.z0 || p[2] < P.HALL.z1 || Math.abs(p[0]) > P.HALL.x + 0.9) return 0
  void day; const s = Math.sign(p[0]), run = P.HALL.x - Math.abs(p[0]), y = p[1] + run * P.JALI.slope
  return P.JALI.z.some((z) => Math.abs(p[2] - z) < P.JALI.half) && y > P.JALI.y0 && y < P.JALI.y1 && s ? 0.5 : 0
}
