/**
 * Links from before the court was made round (docs/ARCHITECTURE.md, stage 3). They wrote a place without its height, or without all of it; since
 * then every link says the height, so that is how the old ones are known. Each room of that plan is given here by its walls, with what became of it.
 */
import { polar } from './outline'
import { C1, C2, CH, COLOSSUS, HALL, inWing, MARBLE, NAVE, RING, SIDE, STAR, WELL, ZONES, type ZoneId } from './plan'

type Place = [x: number, z: number, yaw: number]
const floorOf = (id: ZoneId) => ZONES.find((q) => q.id === id)!.floor
interface Was { zone: ZoneId; x0: number; x1: number; z0: number; z1: number; to: (x: number, z: number, yaw: number) => Place }
const north = (by: number) => (x: number, z: number, yaw: number): Place => [x, z - by, yaw]
/** From a square room into a round one: every square walk round the middle becomes a circle. */
const rounded = ([a, b]: readonly [number, number], half: number, [c, d]: readonly [number, number], r: number) => (x: number, z: number, yaw: number): Place => { const u = x - a, v = z - b, l = Math.hypot(u, v) || 1, k = (Math.max(Math.abs(u), Math.abs(v)) * r) / half / l; return [c + u * k, d + v * k, yaw] }
/** The rooms beside the court ran east and west from 40 m, 18.9 m south of the middle; now they are turned to the tower. */
const wing = (w: 'workshop' | 'bazaar') => (x: number, z: number, yaw: number): Place => [...inWing(w, Math.abs(x) - 40 + SIDE.x0, 18.9 - z), yaw + SIDE[w] - (w === 'workshop' ? 90 : 270)]
/** The first that holds a place is the one it was in: the doors go with the room they led to. */
const WAS: readonly Was[] = [
  { zone: 'rim', x0: 9, x1: 33, z0: 40.4, z1: 58, to: north(0) }, // it lay over nothing then, so its links have no height either
  { zone: 'cleft', x0: -14, x1: 14, z0: 47, z1: 140, to: north(0) },
  { zone: 'nave', x0: 40, x1: 96, z0: -12, z1: 4, to: (x, z, yaw) => [x + NAVE.x0 - 40, z + NAVE.zc + 4, yaw] },
  { zone: 'marble', x0: -101, x1: -40, z0: -11, z1: 3, to: (x, _z, yaw) => { const az = 254 + ((-42 - x) / 58) * 40; return [...polar(C1, (MARBLE.r0 + MARBLE.r1) / 2, az), yaw + az - 180] } },
  { zone: 'marble', x0: -120, x1: -99, z0: -15, z1: 7, to: (x, z, yaw) => [x + 109 + MARBLE.domeX, z + 4 + MARBLE.domeZ, yaw] },
  { zone: 'workshop', x0: 40, x1: 76, z0: 10, z1: 27, to: wing('workshop') }, { zone: 'bazaar', x0: -76, x1: -40, z0: 10, z1: 27, to: wing('bazaar') },
  // round the court went a walk behind pillars; what was behind them is in the gallery now
  { zone: 'court', x0: -29, x1: 29, z0: -39, z1: 36, to: north(0) },
  { zone: 'ring', x0: -40, x1: 40, z0: -46, z1: 47, to: (x, z, yaw) => [...polar(C1, (RING.r0 + RING.r1) / 2, (Math.atan2(x - C1[0], C1[1] - z) * 180) / Math.PI), yaw] },
  { zone: 'hall', x0: -27, x1: 27, z0: -100, z1: -46, to: rounded([0, -73], 27, CH, HALL.r) },
  { zone: 'stepwell', x0: -34, x1: 34, z0: -175, z1: -100, to: rounded([0, -138], 32, C2, WELL.r1 - 1.6) },
  // the gallery of the reliefs ran straight to the east; it bends round the Descent now, and one walks it sunwise
  { zone: 'frieze', x0: 34, x1: 88, z0: -132, z1: -117, to: (x, z, yaw) => { const az = 46 + ((x - 34) / 54) * 60; return [...polar(C2, 51 - (z + 124.5) * 0.6, az), yaw + az] } },
  { zone: 'colossus', x0: 88, x1: 120, z0: -138, z1: -111, to: (x, z, yaw) => [x < 110 ? COLOSSUS.x0 + ((x - 90) / 19.5) * (COLOSSUS.base - COLOSSUS.x0) : x - 21, z + 124.5 + COLOSSUS.zc, yaw] },
  { zone: 'star', x0: -67, x1: -34, z0: -137, z1: -112, to: (x, z, yaw) => [x + 54 + STAR.x, z + 124.5 + STAR.zc, yaw] },
]
/** Where an old link leads today, near enough: into the same room, at the same place in it where it kept its shape; and a height near its floor. Null where the old plan had nothing. */
export function moved(x: number, z: number, yaw: number, free: (x: number, z: number, y: number) => boolean): [...Place, number] | null {
  const was = WAS.find((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1); if (!was) return null
  const [X, Z, turn] = was.to(x, z, yaw), y = floorOf(was.zone), to = ((turn % 360) + 360) % 360; if (free(X, Z, y)) return [X, Z, to, y]
  // something stands there now: the nearest free floor, else where one comes in
  for (let r = 0.4; r < 5; r += 0.4) for (let k = 0; k < 16; k++) { const a = (k * Math.PI) / 8, u = X + r * Math.sin(a), v = Z - r * Math.cos(a); if (free(u, v, y)) return [u, v, to, y] }
  return [...ZONES.find((q) => q.id === was.zone)!.arrive, y]
}
