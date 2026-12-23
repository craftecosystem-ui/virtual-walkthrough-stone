/** Moments worth having twice: a place to stand, the way to face and the light it is best in. The arrival is flown, not stood in. No three.js in here. */
import type { Hour } from '../engine/state'
import type { Pose } from './before'
import { COLOSSUS, FALL, NAVE, WELL } from './plan'
export type MomentId = 'arrival' | 'pigeons' | 'nave' | 'fall' | 'dive' | 'colossus' | 'rim'
export const MOMENTS: readonly { id: MomentId; hour: Hour; /** x, z, compass yaw, pitch and floor; none for the arrival and for a room's own beginning */ at?: Readonly<Pose> }[] = [
  { id: 'arrival', hour: 'day' },
  { id: 'pigeons', hour: 'day', at: [-7, 28.5, 0, -7, 0] },
  { id: 'nave', hour: 'gold', at: [NAVE.x0 + 6, NAVE.zc, 90, 5, 0] },
  { id: 'fall', hour: 'day', at: [1.5, WELL.zc - 38, 180, 4, 0] },
  { id: 'dive', hour: 'day', at: [0, FALL.z + FALL.ledge + 1, 180, -24, FALL.ledgeY] },
  { id: 'colossus', hour: 'gold', at: [COLOSSUS.x0 + 1.6, COLOSSUS.zc, 90, 17, 0] },
  { id: 'rim', hour: 'gold' },
]
