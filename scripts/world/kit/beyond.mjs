/** Where a carved room ends at a door: from its wall on, the way through belongs to the room beyond, or to the plan as long as that one is not carved. */
import * as P from '../../../src/stone/world/plan.ts'
import { outline } from '../../../src/stone/world/outline.ts'

/** The doors from this zone into rooms that nobody has carved yet; `outs`: the outlines of the zone's own rooms. */
function waysOut(zone) {
  const rooms = P.LAYOUT.rooms.filter((r) => r.zone === zone), outs = rooms.map((r) => outline(r.shape)), ids = new Set(rooms.map((r) => r.id)), of = new Map(P.LAYOUT.rooms.map((r) => [r.id, r.zone]))
  return { outs, ways: P.LAYOUT.doors.flatMap((d) => (ids.has(d.a) === ids.has(d.b) ? [] : [{ ...d, other: of.get(ids.has(d.a) ? d.b : d.a), l: Math.hypot(d.q[0] - d.p[0], d.q[1] - d.p[1]) }])).filter((d) => NEW.has(d.other)) }
}
/** For `chunk.leave` (stones.mjs): whether a piece of the plan's stone lies in a way out of this zone that nobody has carved yet. */
export function beyondDoors(zone) {
  const { outs, ways } = waysOut(zone)
  return (x, y, z, plain) => ways.some((d) => { if (!plain.has(d.other) || y > d.h + 0.05) return false; const u = [(d.q[0] - d.p[0]) / d.l, (d.q[1] - d.p[1]) / d.l], a = (x - d.p[0]) * u[0] + (z - d.p[1]) * u[1], b = (z - d.p[1]) * u[0] - (x - d.p[0]) * u[1]; return a > -0.4 && a < d.l + 0.4 && Math.abs(b) < d.w / 2 + 0.05 && !outs.some((o) => o.holds(x, z)) })
}
/** A bed under the floor of those ways, a hair lower than it: the plan's floor comes in large pieces, and where one lies half in the room it is left out whole. In the world's own axes. */
export function beds(c, zone, mat) {
  for (const d of waysOut(zone).ways) { const u = [(d.q[0] - d.p[0]) / d.l, (d.q[1] - d.p[1]) / d.l], n = Math.max(2, Math.ceil(d.l / 1.2)); c.patch((s, t) => { const a = -0.4 + (d.l + 0.8) * s, b = (t - 0.5) * d.w; return [d.p[0] + u[0] * a - u[1] * b, -0.008, d.p[1] + u[1] * a + u[0] * b] }, n, 3, mat, { normal: () => [0, 1, 0] }) }
}
/** The rooms that carve the ways into them themselves. */
const NEW = new Set(['quarry', 'lotus', 'moon'])
