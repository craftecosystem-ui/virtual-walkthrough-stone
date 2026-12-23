/**
 * Places in the air one is lifted to, to look down on a room from outside. Each goes round the middle of a room in plan.ts, by its own size;
 * the older museums' balcony and sky rim were stood on, this mountain has the Rim for that. No three.js in here.
 */
import { COURT, MONO, WELL, type ZoneId } from '../world/plan'

export type PerchId = 'tower' | 'well' | 'mountain'
export interface Perch { id: PerchId; zone: ZoneId; /** the middle one looks at */ mid: [number, number, number]; /** metres away: nearest, at first, farthest */ far: [number, number, number]; /** compass way one looks at first, and how steeply down, degrees */ yaw: number; down: number }
export const PERCHES: readonly Perch[] = [
  { id: 'tower', zone: 'court', mid: [0, MONO.h * 0.4, MONO.z], far: [58, 74, 120], yaw: 335, down: 48 },
  { id: 'well', zone: 'stepwell', mid: [0, WELL.water / 2, WELL.zc], far: [WELL.half * 2.1, WELL.half * 2.6, WELL.half * 4], yaw: 20, down: 56 },
  { id: 'mountain', zone: 'court', mid: [0, 6, (COURT.zc + COURT.z + WELL.zc) / 2], far: [130, 185, 240], yaw: 320, down: 42 },
]
/** The whole mountain is held back while its outside still shows open shafts and bare slabs from the air. Mended? Then make this true, and name it again on the home page and in docs/FEATURES.md. */
export const MOUNTAIN_IS_WHOLE: boolean = false
/** Those a visitor is offered. */
export const ON_OFFER = PERCHES.filter((p) => p.id !== 'mountain' || MOUNTAIN_IS_WHOLE)
/** Never lower than this: clear of the cliffs, as the film and the flights between rooms are. */
export const LOWEST = 54
export interface Air { yaw: number; down: number; far: number }
/** Keeps the eye out of the rock, and off the straight-down view where left and right change places. */
export function held(p: Perch, a: Air): Air {
  const far = Math.min(p.far[2], Math.max(p.far[0], a.far)), least = (Math.asin(Math.min(0.99, (LOWEST - p.mid[1]) / far)) * 180) / Math.PI
  return { yaw: ((a.yaw % 360) + 360) % 360, down: Math.min(82, Math.max(least, a.down)), far }
}
export function eye(p: Perch, a: Air): [number, number, number] {
  const y = (a.yaw * Math.PI) / 180, d = (a.down * Math.PI) / 180, r = Math.cos(d) * a.far; return [p.mid[0] - Math.sin(y) * r, p.mid[1] + Math.sin(d) * a.far, p.mid[2] + Math.cos(y) * r]
}
/** The one nearest to where the visitor stands. */
export const perchFor = (zone: ZoneId): PerchId => (['stepwell', 'cells', 'frieze', 'ante', 'colossus', 'star', 'dawn', 'moon'].includes(zone) ? 'well' : 'tower')
