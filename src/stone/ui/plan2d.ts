/** The plan as drawings, from the same numbers the mountain is carved from. Units are metres; north is up. */
import { placeNames, type Box } from './planNames'
import * as plan from '../world/plan'
import { ZONES, CLEFT, cleftHalf, cleftX, COURT, HALL, MARBLE, MONO, NAVE, RIM, SIDE, WELL, type Zone, type ZoneId } from '../world/plan'

const rect = (x0: number, z0: number, x1: number, z1: number) => `M${x0} ${z0}H${x1}V${z1}H${x0}Z`
const cleft = () => {
  const l: string[] = [], r: string[] = []
  for (let z = CLEFT.z0; z >= CLEFT.z1; z -= 3) { l.push(`${(cleftX(z) - cleftHalf(z)).toFixed(1)} ${z}`); r.unshift(`${(cleftX(z) + cleftHalf(z)).toFixed(1)} ${z}`) }
  return `M${l.join('L')}L${r.join('L')}Z`
}
const S = MONO.half
export const ROOMS: { id: ZoneId; d: string }[] = [
  { id: 'cleft', d: cleft() },
  { id: 'court', d: rect(-COURT.x, -COURT.z, COURT.x, COURT.z) },
  { id: 'hall', d: rect(-HALL.x, HALL.z1, HALL.x, HALL.z0) + rect(-4, HALL.z0, 4, -COURT.z) },
  { id: 'nave', d: rect(NAVE.x0, NAVE.zc - NAVE.half, NAVE.x1, NAVE.zc + NAVE.half) + rect(COURT.x, NAVE.zc - 2, NAVE.x0, NAVE.zc + 2) },
  { id: 'marble', d: rect(MARBLE.x1, MARBLE.zc - MARBLE.half, MARBLE.x0, MARBLE.zc + MARBLE.half) + rect(MARBLE.x0, MARBLE.zc - 3, -COURT.x, MARBLE.zc + 3) + `M${MARBLE.domeX - MARBLE.domeR} ${MARBLE.zc}a${MARBLE.domeR} ${MARBLE.domeR} 0 1 0 ${MARBLE.domeR * 2} 0a${MARBLE.domeR} ${MARBLE.domeR} 0 1 0 ${-MARBLE.domeR * 2} 0Z` },
  ...([['workshop', 1], ['bazaar', -1]] as const).map(([id, s]) => ({ id, d: rect(Math.min(s * SIDE.x0, s * SIDE.x1), SIDE.zc - SIDE.half, Math.max(s * SIDE.x0, s * SIDE.x1), SIDE.zc + SIDE.half) + rect(Math.min(s * COURT.x, s * SIDE.x0), SIDE.zc - SIDE.door, Math.max(s * COURT.x, s * SIDE.x0), SIDE.zc + SIDE.door) })),
  { id: 'stepwell', d: rect(-WELL.half, WELL.zc - WELL.half, WELL.half, WELL.zc + WELL.half) + rect(-3, WELL.zc + WELL.half, 3, HALL.z1) },
  { id: 'rim', d: rect(RIM.x0, RIM.z0, RIM.x1, RIM.z1) },
  { id: 'sanctum', d: rect(-S, MONO.z - S, S, MONO.z + S) },
]
/**
 * Rooms added to the plan later draw themselves. For a zone `frieze` the plan's own FRIEZE says what it is: { x0, x1, zc, half } is a
 * rectangle, { x, zc, r } a round room, and a passage is drawn to the room next to it, east or west. With no such constant it is a circle where one arrives.
 */
interface Later { x0?: number; x1?: number; x?: number; zc?: number; half?: number; r?: number; door?: number }
const circle = (x: number, z: number, r: number) => `M${x - r} ${z}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`
export function drawLater(zones: readonly Pick<Zone, 'id' | 'arrive'>[], numbers: Record<string, unknown>, beside: readonly Box[]): (Box & { id: ZoneId; d: string })[] {
  const made = zones.map((z) => {
    const q = numbers[z.id.toUpperCase()] as Later | undefined
    if (q && q.x0 !== undefined && q.x1 !== undefined && q.zc !== undefined && q.half !== undefined) { const b = { x0: Math.min(q.x0, q.x1), x1: Math.max(q.x0, q.x1), z0: q.zc - q.half, z1: q.zc + q.half }; return { id: z.id, ...b, zc: q.zc, door: q.door ?? 0, d: rect(b.x0, b.z0, b.x1, b.z1) } }
    const x = q?.x ?? z.arrive[0], zc = q?.zc ?? z.arrive[1], r = q?.r ?? 9
    return { id: z.id, x0: x - r, x1: x + r, z0: zc - r, z1: zc + r, zc, door: q?.door ?? 0, d: circle(x, zc, r) }
  })
  return made.map(({ zc, door, d, ...b }) => {
    if (door) for (const o of [...beside, ...made.filter((m) => m.id !== b.id)]) {
      if (zc < o.z0 || zc > o.z1) continue
      if (b.x0 >= o.x1 && b.x0 - o.x1 < 14) d += rect(o.x1, zc - door, b.x0 + 0.4, zc + door)
      if (b.x1 <= o.x0 && o.x0 - b.x1 < 14) d += rect(b.x1 - 0.4, zc - door, o.x0, zc + door)
    }
    return { ...b, d }
  })
}
const LATER = drawLater(ZONES.filter((z) => !ROOMS.some((r) => r.id === z.id)), plan, [{ x0: -WELL.half, x1: WELL.half, z0: WELL.zc - WELL.half, z1: WELL.zc + WELL.half }])
ROOMS.push(...LATER.map(({ id, d }) => ({ id, d })))
/** What each such room takes up, for its name. */
export const TAKES: Partial<Record<ZoneId, Box>> = Object.fromEntries(LATER.map(({ id, x0, x1, z0, z1 }) => [id, { x0, x1, z0, z1 }]))
/** The stepwell's terraces, drawn inside its room. */
export const TERRACES = [...Array(WELL.tiers)].map((_, t) => { const r = WELL.pit - t * WELL.inset; return rect(-r, WELL.zc - r, r, WELL.zc + r) }).join('')
/** What the drawing covers: x, z, width, height. It grows with the rooms. */
const WEST = Math.min(-126, ...LATER.map((b) => b.x0 - 13)), EAST = Math.max(104, ...LATER.map((b) => b.x1 + 13)), NORTH = Math.min(-178, ...LATER.map((b) => b.z0 - 8))
export const VIEW = `${WEST} ${NORTH} ${EAST - WEST} ${138 - NORTH}`
/** Where a name is written by hand, for rooms with something standing in the middle. The others are placed by planNames.ts. */
const AT: Partial<Record<ZoneId, [number, number]>> = { cleft: [20, 98], court: [0, -27], sanctum: [0, -4], hall: [0, HALL.z0 - 27], nave: [67, -4], marble: [-74, -4], workshop: [58, 18.9], bazaar: [-58, 18.9], stepwell: [0, -138], rim: [21, 49.4] }
export const namesOn = (size: number, name: (id: ZoneId) => string) => placeNames(ZONES.map((z) => ({ id: z.id, name: name(z.id), at: AT[z.id], box: AT[z.id] ? undefined : TAKES[z.id] })), size, { x0: WEST, x1: EAST, z0: NORTH, z1: 138 })
