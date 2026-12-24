/** The work one stands before. Pure maths, so that the page and the tests ask the same. */
import { turnedAway } from './backs'
import { backFrom } from './before'
import { parted, RIM, type Slot, type ZoneId } from './plan'

/** A work on its stand: its height, and half its width. */
export interface Stood { id: string; slot: Slot; height: number; radius: number }
/** Within this of a work's side one stands before it; before a tall one also as far back as "take me there" leads. */
const NEAR = 3.4, SLACK = 0.6
export const reachOf = (q: Stood) => Math.max(NEAR, backFrom(q.height) - q.radius + SLACK)

/** Near, on the side one looks to, with no wall between (`clear` asks the stone, from the eye to the middle of the work). The nearer and the straighter ahead wins, as in the museum of clay. */
export function faced(v: { x: number; z: number; yaw: number }, zone: ZoneId, works: readonly Stood[], clear: (q: Stood) => boolean): Stood | null {
  const fx = Math.sin(v.yaw), fz = -Math.cos(v.yaw), slots = works.map((q) => q.slot); let best: Stood | null = null, score = Infinity
  for (const q of works) {
    if (q.slot.zone !== zone) continue
    const dx = q.slot.x - v.x, dz = q.slot.z - v.z, d = Math.hypot(dx, dz), gap = d - q.radius; if (gap > reachOf(q) || d < 0.2) continue
    const ahead = (dx * fx + dz * fz) / d; if (ahead < 0.55) continue
    const k = Math.max(0.2, gap) * (2 - ahead); if (k >= score || turnedAway(q.slot, slots, v.x, v.z) || !clear(q)) continue
    score = k; best = q
  }
  return best
}

/** The door in the Ambulatory's south-east leads to the terrace above it at once, and from anywhere on the terrace one gets down again: but never in the place of the work or the table one stands `before`. */
export function wayAt(pos: { x: number; y: number; z: number }, zone: ZoneId, before: boolean): 'up' | 'down' | null {
  if (zone === 'rim') return before ? null : 'down'
  const [x, z] = RIM.door; return Math.hypot(pos.x - x, pos.z - z) < 1.2 && !parted(pos, { x, y: 0, z }) ? 'up' : null
}
