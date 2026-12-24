/**
 * Stone of one room over the floor of another: a bench or a margin that was drawn on past its own room's wall stands knee-high in the room next door.
 * Looks straight up from every place one can walk on, as far as a head reaches. Used by check.mjs and by tests/unit/stone-strangers.test.ts.
 */
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import * as P from '../../src/stone/world/plan.ts'

/** From a step's height over the floor to over the head. */
export const FROM = 0.2, TO = 2.2
/** Every place one can walk on whose neighbours a stride away all belong to the same room: in a doorway the two rooms' stones meet. [x, floor, z, room] */
export function inside(step = 0.4, round = 0.5) {
  const out = []
  for (let x = Math.floor(P.REACH.x0) + 0.013; x <= P.REACH.x1; x += step) for (let z = Math.floor(P.REACH.z0) + 0.017; z <= P.REACH.z1; z += step) for (const y of P.floorsAt(x, z)) if (P.MUSEUM.walkable(x, z, y)) {
    const zone = P.zoneAt(x, z, y + 1); if ([[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => P.MUSEUM.walkable(x + a * round, z + b * round, y) && P.zoneAt(x + a * round, z + b * round, y + 1) === zone)) out.push([x, y, z, zone])
  }
  return out
}
/** chunks: { name: { p, i, from? } }; spots as `inside` gives them; rooms: the names that are rooms, all others (water, plants, the land) belong everywhere. Returns [{ zone, of, n, low, high, at }], the most places first. */
export function strangers(chunks, spots = inside(), rooms = new Set(spots.map((s) => s[3]))) {
  const pos = [], idx = [], own = []
  for (const [k, c] of Object.entries(chunks)) {
    if (!Array.isArray(c?.p) || !rooms.has(k)) continue
    const base = pos.length / 3, F = c.from ?? []; let f = 0; for (const v of c.p) pos.push(v)
    for (let t = 0; t < c.i.length; t += 3) { while (f + 1 < F.length && F[f + 1][0] <= t) f++; idx.push(c.i[t] + base, c.i[t + 1] + base, c.i[t + 2] + base); own.push([k, (F[f]?.[1] ?? []).join(' < ')]) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1))
  const bvh = new MeshBVH(g, { indirect: true }), ray = new THREE.Ray(), found = new Map()
  for (const [x, f, z, zone] of spots) {
    ray.origin.set(x, f, z); ray.direction.set(0.0007, 1, 0.0011).normalize(); const met = new Set()
    for (const h of bvh.raycast(ray, THREE.DoubleSide, FROM, TO)) {
      const [k, lines] = own[h.faceIndex]; if (k === zone) continue
      const key = `${zone} ${k} ${lines}`, e = found.get(key) ?? { zone, of: `${k} ${lines}`.trim(), n: 0, low: Infinity, high: 0, at: [] }; e.low = Math.min(e.low, h.distance); e.high = Math.max(e.high, h.distance)
      if (!met.has(key)) { met.add(key); if (e.n % 25 === 0 && e.at.length < 5) e.at.push([x, f + h.distance, z].map((v) => v.toFixed(1)).join(',')); e.n++ } found.set(key, e)
    }
  }
  return [...found.values()].sort((a, b) => b.n - a.n)
}
