/** Moments worth having twice: a place to stand, the way to face and the light it is best in. The arrival is flown, not stood in. No three.js in here. */
import type { Hour } from '../engine/state'
export type MomentId = 'arrival' | 'pigeons' | 'nave' | 'fall' | 'rim'
export const MOMENTS: readonly { id: MomentId; hour: Hour; /** x, z, compass yaw, pitch; none for the arrival and for a room's own beginning */ at?: readonly [number, number, number, number] }[] = [
  { id: 'arrival', hour: 'day' },
  { id: 'pigeons', hour: 'day', at: [-7, 36, 0, -7] },
  { id: 'nave', hour: 'gold', at: [46, -4, 90, 5] },
  { id: 'fall', hour: 'day', at: [1.5, -168.8, 180, 4] },
  { id: 'rim', hour: 'gold' },
]
