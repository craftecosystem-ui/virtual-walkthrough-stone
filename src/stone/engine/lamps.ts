/**
 * The lamps on the works. Every room has its own strength: how bright the lamp's light looks once the eye has settled there, whatever the hour.
 * Under the open sky a lamp only fills; deep in the rock it carries the work alone. There is no fallback: a new room needs its own line.
 */
import type { ZoneId } from '../world/plan'

export const LAMP: Record<ZoneId, number> = {
  rim: 0.22, cleft: 0.22, court: 0.22, stepwell: 0.26, // open to the sky
  upper: 0.5, ring: 0.9, dawn: 0.45, moon: 0.45, quarry: 0.6, lotus: 0.5, colossus: 0.8, // under a roof with the day coming in
  marble: 0.55, // white stone needs little
  sanctum: 1.6, hall: 1.6, nave: 1.6, workshop: 1.6, bazaar: 1.6, frieze: 1.6, star: 1.6, cells: 1.2, ante: 1.6,
}
type RGB = [number, number, number]
const lum = (c: number[]) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
/**
 * The colour of a lamp, as bright as white: neutral as the visitor sees it, so that grey stone looks grey, as in the museum's own photograph. The eye's
 * white balance in the room (`white`) is taken out again. `own` is a colour given to one work's lamp on purpose.
 */
export function lampColour(white: readonly number[] = [1, 1, 1], own?: RGB): RGB {
  const c = [0, 1, 2].map((i) => (own?.[i] ?? 1) / (own ? 1 : white[i])), l = lum(c); return c.map((x) => x / l) as RGB
}
