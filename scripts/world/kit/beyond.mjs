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
/** The rooms that carve the ways into them themselves. */
const NEW = new Set(['quarry', 'lotus', 'moon'])
