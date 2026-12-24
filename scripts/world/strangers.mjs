/**
 * Stone of one room over the floor of another: a bench or a margin that was drawn on past its own room's wall stands knee-high in the room next door.
 * Looks straight up from every place of every floor, as far as a head reaches. Used by check.mjs and by tests/unit/stone-twins.test.ts.
 */
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import * as P from '../../src/stone/world/plan.ts'

/** From a step's height over the floor to over the head. */
export const FROM = 0.2, TO = 2.2
/** As near a wall as one can walk; how far behind a room's wall still counts as its own, for its rock steps back in places; and how far any other room's stone may reach out behind its own. */
const PAD = 0.45, BEHIND = 1, OWN = 0.6
/**
 * What does belong in or behind a room's wall although another room's carver made it, by the room that looks at it and the lines that build it: the pierced screens in the Hall's windows on the two courts
 * beside it; the tower itself, round which its terrace runs, with the parapet at the terrace's edge; and the heads of the Court's pillars behind the gallery upstairs.
 */
const BETWEEN = [['dawn', 'kit/screens'], ['moon', 'kit/screens'], ['upper', 'rooms/tower'], ['upper', 'rooms/courtwall']]
/** Every place where one can walk within a room, and those just behind its walls that belong to no other room; not the doorways, where the stones of two rooms meet. [x, floor, z, room, whether it is behind the wall] */
export function inside(step = 0.4) {
  const out = [], rooms = P.MUSEUM.spaces.filter((s) => s.kind === 'room'), others = P.MUSEUM.spaces.filter((s) => s.kind !== 'room')
  for (const r of rooms) { const { x0, z0, x1, z1 } = r.out.box; if ((x1 - x0) * (z1 - z0) > 40000) continue // the open mountain
    for (let x = Math.max(x0 - BEHIND, P.REACH.x0) + 0.013; x <= Math.min(x1 + BEHIND, P.REACH.x1); x += step) for (let z = Math.max(z0 - BEHIND, P.REACH.z0) + 0.017; z <= Math.min(z1 + BEHIND, P.REACH.z1); z += step) if (r.out.holds(x, z, -BEHIND)) for (const y of r.floors(x, z)) {
      if (others.some((s) => s.out.holds(x, z, -0.3) && s.floors(x, z).some((v) => Math.abs(v - y) < TO))) continue
      if (r.out.holds(x, z, Math.max(PAD, r.pad))) { if (P.MUSEUM.walkable(x, z, y) && P.zoneAt(x, z, y + 1) === r.zone) out.push([x, y, z, r.zone, false]) }
      else if (!rooms.some((s) => s !== r && s.out.holds(x, z, -OWN) && s.floors(x, z).some((v) => Math.abs(v - y) < TO))) out.push([x, y, z, r.zone, true])
    } }
  return out
}
/** The tree of the rooms' stones, and whose each triangle is. */
function grown(chunks, rooms) {
  const pos = [], idx = [], own = []
  for (const [k, c] of Object.entries(chunks)) {
    if (!Array.isArray(c?.p) || !rooms.has(k)) continue
    const base = pos.length / 3, F = c.from ?? []; let f = 0; for (const v of c.p) pos.push(v)
    for (let t = 0; t < c.i.length; t += 3) { while (f + 1 < F.length && F[f + 1][0] <= t) f++; idx.push(c.i[t] + base, c.i[t + 1] + base, c.i[t + 2] + base); own.push([k, F[f]?.[1] ?? []]) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1))
  return { bvh: new MeshBVH(g, { indirect: true }), own }
}
/** chunks: { name: { p, i, from? } }; spots as `inside` gives them; rooms: the names that are rooms, all others (water, plants, the land) belong everywhere. made: { bvh, own } of whoever has a tree of these stones already (own: the chunk's name and its lines, by triangle): a second one does not fit into a runner's memory beside it. Returns [{ zone, of, n, low, high, at }], the most places first. */
export function strangers(chunks, spots = inside(), rooms = new Set(spots.map((s) => s[3])), made = grown(chunks, rooms)) {
  const { bvh, own } = made, ray = new THREE.Ray(), found = new Map()
  for (const [x, f, z, zone, behind] of spots) {
    ray.origin.set(x, f, z); ray.direction.set(0.0007, 1, 0.0011).normalize(); const met = new Set()
    for (const h of bvh.raycast(ray, THREE.DoubleSide, FROM, TO)) {
      const [k, from] = own[h.faceIndex], lines = from.join(' < '); if (k === zone || !rooms.has(k) || (behind && (h.face.normal.y < 0.7 || BETWEEN.some(([a, b]) => a === zone && lines.includes(b))))) continue // behind a wall only what lies flat is a floor or a bench that ran on
      const key = `${zone} ${k} ${lines} ${behind}`, e = found.get(key) ?? { zone, of: `${k} ${lines}${behind ? ' (behind the wall)' : ''}`.trim(), n: 0, low: Infinity, high: 0, at: [] }; e.low = Math.min(e.low, h.distance); e.high = Math.max(e.high, h.distance)
      if (!met.has(key)) { met.add(key); if (e.n % 25 === 0 && e.at.length < 5) e.at.push([x, f + h.distance, z].map((v) => v.toFixed(1)).join(',')); e.n++ } found.set(key, e)
    }
  }
  return [...found.values()].sort((a, b) => b.n - a.n)
}
