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
/** The way across at a point: the picture's own; where a whole row runs together in one point (the middle of a flagstone, the crown of a dome) there is none, and any that lies in the stone serves. Without it every look goes straight along the normal: at the bottom of the Cleft, up into the open sky. */
export const across = (T, N) => (T[0] * T[0] + T[1] * T[1] + T[2] * T[2] > 0.25 ? T : frame(N)[0])
/** A hanging ring is six flames, not one point inside its own stem. */
/** How much of a lamp's light arrives this many metres away, beside the square of the way: all of it, unless the lamp is one of many small ones with a `reach`; those fade softly and are at an end there, so that no looks go out to them from half the museum. */
export const fades = (l, q) => (!l.reach ? 1 : q >= l.reach ? 0 : (1 - (q / l.reach) ** 4) ** 2)
export const BULBS = P.LAMPS.flatMap((l) => (l.hang ? [0, 1, 2, 3, 4, 5].map((k) => ({ power: l.power / 6, p: [l.p[0] + Math.sin(((k + 0.5) * Math.PI) / 3) * P.CHANDELIER_R, l.p[1] + 0.1, l.p[2] + Math.cos(((k + 0.5) * Math.PI) / 3) * P.CHANDELIER_R] })) : [l]))
/** Whether light coming along d passes both mouths of the nave's window on its way to p. */
export const inWindow = (p, d) => [P.WINDOW.x, P.NAVE.x0].every((x) => { const t = (x - p[0]) / d[0]; return t < 0 && Math.hypot(p[1] + d[1] * t - P.WINDOW.y, p[2] + d[2] * t - P.WINDOW.z) < P.WINDOW.r })
/** Daylight falling inwards through the hall's carved screens, averaged over the lattice: how much, and the way back to each screen it comes from. */
export const jaliAt = (p) => P.JALIS.flatMap(({ at, out, half, y1 }) => {
  const x = p[0] - at[0], z = p[2] - at[2], run = -(x * out[0] + z * out[1]), y = p[1] + run * P.JALI.slope, l = Math.hypot(1, P.JALI.slope)
  return run > -0.9 && run < 2 * P.HALL.r && Math.abs(x * out[1] - z * out[0]) < half && y > P.JALI.y0 && y < y1 ? [{ way: [out[0] / l, P.JALI.slope / l, out[1] / l], k: 0.5 }] : []
})
/**
 * The mouths the sky's light comes into a room by: its windows and the eyes in its roof, as flat discs and rectangles: middle, two ways across, half as far each way, and which way they face. Not its doors: those open on other rooms, and looking harder at them took a third longer and made nothing calmer.
 * Only where to look harder is taken from them, not what is seen there: a place set down a little wrong costs a few looks, never light.
 */
export const mouths = (room) => {
  const up = (x, y, z, a, b, round, turn = 0) => ({ c: [x, y, z], u: [Math.cos(turn), 0, Math.sin(turn)], v: [-Math.sin(turn), 0, Math.cos(turn)], a, b, round, n: [0, 1, 0] }), l = []
  if (room === 'nave') l.push({ c: [P.WINDOW.x, P.WINDOW.y, P.WINDOW.z], u: [0, 0, 1], v: [0, 1, 0], a: P.WINDOW.r, b: P.WINDOW.r, round: true, n: [1, 0, 0] })
  if (room === 'ante') l.push(up(P.ANTE.c[0], P.ANTE.steps.at(-1)[1], P.ANTE.c[1], P.ANTE.eye, P.ANTE.eye, true))
  if (room === 'star') l.push(up(P.STAR.x, P.STAR.h + P.STAR.rise, P.STAR.zc, P.STAR.eye, P.STAR.eye, true))
  for (const [out, left, along, across] of P.WING_SKY[room] ?? []) { const [x, z] = P.inWing(room, out, left), [X, Z] = P.inWing(room, out + 1, left); l.push(up(x, P.SIDE.h ?? 8, z, along, across, false, Math.atan2(Z - z, X - x))) }
  return l
}
/** How much a mouth fills of what a place sees, its own slant left out: worth looks of its own when it is little, but not next to nothing. */
export const worth = (m, O) => { const x = m.c[0] - O[0], y = m.c[1] - O[1], z = m.c[2] - O[2], q = x * x + y * y + z * z, l = Math.sqrt(q); if (l < 1.5 * Math.max(m.a, m.b)) return 0; const s = ((m.round ? 1 : 4 / Math.PI) * m.a * m.b * Math.abs(x * m.n[0] + y * m.n[1] + z * m.n[2])) / l / q; return s > 0.0006 && s < 0.07 ? s : 0 }
/** Whether a look from O along d goes through it. */
export const through = (m, O, d) => { const k = d.x * m.n[0] + d.y * m.n[1] + d.z * m.n[2]; if (Math.abs(k) < 1e-6) return false; const t = ((m.c[0] - O[0]) * m.n[0] + (m.c[1] - O[1]) * m.n[1] + (m.c[2] - O[2]) * m.n[2]) / k; if (t <= 0) return false; const p = [0, 1, 2].map((i) => O[i] + [d.x, d.y, d.z][i] * t - m.c[i]), a = (p[0] * m.u[0] + p[1] * m.u[1] + p[2] * m.u[2]) / m.a, b = (p[0] * m.v[0] + p[1] * m.v[1] + p[2] * m.v[2]) / m.b; return m.round ? a * a + b * b < 1 : Math.abs(a) < 1 && Math.abs(b) < 1 }
/** The j-th of n places spread evenly over it, less where O is, and the share of an even look round that one such look stands for, but for the slant of the place itself. */
export const aim = (m, O, j, n, rot) => { let a, b; if (m.round) { const r = Math.sqrt((j + 0.5) / n), t = 2 * Math.PI * j * G + rot; a = r * Math.cos(t); b = r * Math.sin(t) } else { a = (((j + 0.5) * 0.7548776662 + rot) % 1) * 2 - 1; b = ((j + 0.5) / n) * 2 - 1 }
  const e = [0, 1, 2].map((i) => m.c[i] + m.u[i] * a * m.a + m.v[i] * b * m.b - O[i]), q = e[0] ** 2 + e[1] ** 2 + e[2] ** 2, l = Math.sqrt(q); return { d: e.map((x) => x / l), m: ((m.round ? 1 : 4 / Math.PI) * m.a * m.b * Math.abs(e[0] * m.n[0] + e[1] * m.n[1] + e[2] * m.n[2])) / l / q / n } }
