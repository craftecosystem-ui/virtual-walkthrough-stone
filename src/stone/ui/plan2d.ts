/** The plan as drawings, from the same numbers the mountain is carved from. Units are metres; north is up. */
import { ZONES, CLEFT, cleftHalf, cleftX, COURT, HALL, MARBLE, MONO, NAVE, RIM, SIDE, WELL, type ZoneId } from '../world/plan'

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
// a room without a drawing yet is a circle where one arrives, so that a new line in ZONES is enough to put it on the map
for (const z of ZONES) if (!ROOMS.some((r) => r.id === z.id)) ROOMS.push({ id: z.id, d: `M${z.arrive[0] - 9} ${z.arrive[1]}a9 9 0 1 0 18 0a9 9 0 1 0 -18 0Z` })
/** The stepwell's terraces, drawn inside its room. */
export const TERRACES = [...Array(WELL.tiers)].map((_, t) => { const r = WELL.pit - t * WELL.inset; return rect(-r, WELL.zc - r, r, WELL.zc + r) }).join('')
export const VIEW = '-126 -178 230 316'
