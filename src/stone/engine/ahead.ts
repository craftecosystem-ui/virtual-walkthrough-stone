/**
 * Which room's files come next. Every room comes in two steps: first all it needs to stand complete (its stone, its light, every work as it looks from
 * afar), for all rooms, the nearest first; then what only shows from close by (the finest points of the light, the works' near copies). Pure, so that
 * scripts/look/lead.mjs can walk through the plan against a slow line.
 */
import type { ZoneId } from '../world/plan'

/** The first step's name for a room. */
export const stands = (id: ZoneId) => `${id}:`
/** The smaller, the sooner: 0 for the room the visitor is in, 1 for what is seen from it, 2 for what will be seen from there, then by the metres to it. A first step comes before every second one. */
export function ahead(id: string, here: ZoneId, sees: Record<ZoneId, ZoneId[]>, metres: (z: ZoneId) => number): number {
  if (id.endsWith(':')) return ahead(id.slice(0, -1), here, sees, metres) / 1e3 - 1
  const z = id as ZoneId, ring = sees[here].includes(z) ? 1 : sees[here].some((q) => q !== 'rim' && sees[q].includes(z)) ? 2 : 3
  return z === here ? 0 : ring + Math.min(9999, metres(z)) / 1e4
}
