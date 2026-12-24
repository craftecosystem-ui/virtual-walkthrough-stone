/**
 * Which room's files come next. Every room comes in three steps: all it needs to stand complete (its stone, its light); its works as they look from
 * afar, which show only within SIGHT of the eye; and, after these of all rooms, what only shows from close by (the finest points of the light, the works'
 * near copies). Pure, so that scripts/look/lead.mjs can walk through the plan against a slow line.
 */
import type { ZoneId } from '../world/plan'

/** Metres from the eye beyond which no work is drawn. */
export const SIGHT = 95
/** The names of a room's first and second step. */
export const stands = (id: ZoneId) => `${id}:`
export const works = (id: ZoneId) => `${id}~`
/**
 * The smaller, the sooner: 0 for the room the visitor is in, 1 for what is seen from it, 2 for what will be seen from there, then by the metres to it. A
 * first or second step comes before every third one; works too far to show wait for the stone of all that may be seen. `left`: millions of bytes a
 * step has still to come. What has much to come is begun sooner than what is as near and light.
 */
export function ahead(id: string, here: ZoneId, sees: Record<ZoneId, ZoneId[]>, metres: (z: ZoneId, step: string) => number, left: (step: string) => number = () => 0): number {
  const step = id.at(-1)!, early = step === ':' || step === '~', z = (early ? id.slice(0, -1) : id) as ZoneId, m = metres(z, id)
  let ring = z === here ? 0 : sees[here].includes(z) ? 1 : sees[here].some((q) => q !== 'rim' && sees[q].includes(z)) ? 2 : 3
  if (step === '~' && m > SIGHT + 30) ring = Math.max(ring, 2.5)
  const k = ring && ring + Math.min(9999, Math.max(0, 200 + m - 3 * left(id))) / 1e5; return early ? k / 1e3 - 1 : k
}

/** Millions of bytes that may be fetched before one may enter, at the very most. */
export const ENTER = 117
/** Seconds the fastest runner needs from the cleft to where the other rooms begin to show. */
const RUNNING = 12
/**
 * Seconds the doors wait after the first rooms stand, so that on a slow line no room is met unfinished. `left`: millions of bytes still to come of the
 * stone, light and works that show from the Court; `speed`: millions a second; `had`: what has come. None on a quick line, and never past what may be fetched before entering.
 */
export const held = (left: number, speed: number, had: number) => Math.max(0, Math.min(left / speed - RUNNING, (ENTER - had) / speed))
