/**
 * The lamps on the works. Every room has its own strength: how bright the lamp's light looks once the eye has settled there, whatever the hour.
 * Under the open sky a lamp only fills; deep in the rock it carries the work alone. There is no fallback: a new room needs its own line.
 */
import type { ZoneId } from '../world/plan'

export const LAMP: Record<ZoneId, number> = {
  rim: 0.22, cleft: 0.22, court: 0.22, stepwell: 0.26, // open to the sky
  upper: 0.34, ring: 0.6, dawn: 0.45, moon: 0.45, quarry: 0.55, lotus: 0.45, colossus: 0.6, // under a roof with the day coming in
  marble: 0.45, // white stone needs little
  sanctum: 1.3, hall: 1.2, nave: 1.2, workshop: 1.2, bazaar: 1.1, frieze: 1.2, star: 1.3, cells: 0.7, ante: 1.2,
}
/** The colour of the lamps on the works of a room, in kelvin, where it is not neutral: over the Nave's black floor they are warm. A work's own (collection.ts, warmth) goes before it. */
export const WARM: Partial<Record<ZoneId, number>> = { nave: 4300 }
/**
 * Where the stone of one room takes the common light otherwise than the rest, by day and at evening: the low sun on the Colossus is held back until folds and face read in it, and the shade of the
 * Upper Walk is lifted for its reliefs while the tower outside stays as it is. Settings of the room's own stone; night is not touched.
 */
export const TRIM: Partial<Record<ZoneId, { gold: number; shade: number }>> = { colossus: { gold: 0.62, shade: 1 }, upper: { gold: 1, shade: 1.5 } }
/**
 * The light its own flame throws on the low bowl of the Sanctum. One looks down into that bowl, never into the tall lamp's: at a hand's breadth the map holds 1.0 to 1.4 there, thirty times what lies on the outside of both, and
 * so bright a light runs out to cream on the film curve however yellow the brass is. Up to `from` it stays as it is; above, it closes in on `most`, which still shows as brass, a good deal brighter than the outside.
 */
export const BOWL_LIGHT = { from: 0.05, most: 0.16 }
export const bowlLight = (l: number, { from, most } = BOWL_LIGHT) => (l <= from ? l : most - (most - from) * Math.exp((from - l) / (most - from)))
type RGB = [number, number, number]
const lum = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
/**
 * The colour of a lamp, as bright as white: neutral as the visitor sees it, so that grey stone looks grey, as in the museum's own photograph. The eye's
 * white balance in the room (`white`) is taken out again. `own` is a colour given to one work's lamp on purpose.
 */
export function lampColour(white: readonly number[] = [1, 1, 1], own?: RGB): RGB {
  const c = [0, 1, 2].map((i) => (own?.[i] ?? 1) / (own ? 1 : white[i])), l = lum(c); return c.map((x) => x / l) as RGB
}
