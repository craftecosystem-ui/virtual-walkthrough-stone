/** Where to stand before something. Pure data and maths, so the page, the visitor's legs and the tests agree. */
import { groundY, STATION_BY_ID, walkable, zoneAt, type Slot, type ZoneId } from './plan'

/** x, z, and which way to look: yaw and pitch in degrees. */
export type Pose = [number, number, number, number]
type Round = { x: number; z: number; r: number }[]
/** `want` metres from it on the side it faces, or as near to that as the room allows, looking at `height` metres above its floor. */
export function before(obs: Round, s: { x: number; z: number; yaw: number; zone: ZoneId; /** somewhere above its floor, on a stand, say */ y?: number }, want: number, height: number): Pose | null {
  const foot = s.y === undefined ? undefined : groundY(s.x, s.z, s.y)
  for (let r = 0; r < 14; r++) for (const turn of [0, 20, -20, 45, -45, 80, -80]) {
    const d = want + (r % 2 ? 1 : -1) * Math.ceil(r / 2) * 0.35, a = ((s.yaw + turn) * Math.PI) / 180, x = s.x + Math.sin(a) * d, z = s.z - Math.cos(a) * d
    if (d > 0.9 && walkable(x, z, obs, foot) && zoneAt(x, z, foot) === s.zone) return [x, z, s.yaw + turn + 180, Math.max(-30, Math.min(40, (Math.atan2(height - 1.66, d) * 180) / Math.PI))]
  }
  return null
}
/** As far back as its size asks for, looking at its middle. */
export const beforeWork = (obs: Round, s: Slot, tall: number) => before(obs, s, Math.max(2, tall * 1.25 + 0.6), s.y - groundY(s.x, s.z, s.y) + tall * 0.5)
export const beforeStation = (obs: Round, id: string) => { const s = STATION_BY_ID[id]; return s ? before(obs, s, s.r + (s.kind === 'making' ? 2.1 : 1.2), s.kind === 'making' ? 1.2 : 1.1) : null }
