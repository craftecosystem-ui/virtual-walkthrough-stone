/** Where to stand before something. Pure data and maths, so the page, the visitor's legs and the tests agree. */
import type { Disc, Ground } from './layout'
import { groundY, MUSEUM, STATION_BY_ID, ZONES, type Slot, type Station, type ZoneId } from './plan'

/** x, z, which way to look (yaw and pitch in degrees), and the height of the floor. */
export type Pose = [x: number, z: number, yaw: number, pitch: number, y: number]
/** As a link writes it: the height only where the plan means another floor for the spot. */
export const written = ([x, z, yaw, pitch, y]: Readonly<Pose>, plan: Ground = MUSEUM): number[] => { const f = plan.groundY(x, z, y); return Math.abs(f - plan.meant.groundY(x, z)) < 0.5 ? [x, z, yaw, pitch] : [x, z, yaw, pitch, f] }
/** And read again, links from before there were heights too; null where nobody can stand. */
export function readPose([x, z, yaw, pitch = 0, h]: readonly number[], plan: Ground = MUSEUM): Pose | null {
  if (![x, z, yaw, pitch, h ?? 0].every(Number.isFinite)) return null
  const y = h === undefined ? plan.meant.groundY(x, z) : plan.groundY(x, z, h); return plan.walkable(x, z, y) ? [x, z, yaw, pitch, y] : null
}
/** Where one stands at first in a room. */
export const arrival = (zone: ZoneId, pitch = 0): Pose => { const { arrive: [x, z, yaw], floor } = ZONES.find((q) => q.id === zone)!; return [x, z, yaw, pitch, groundY(x, z, floor)] }
/** What stands about, with its foot and its top. */
export type Round = readonly Disc[]
/** `want` metres from it on the side it faces, or as near to that as the room allows, looking at `height` metres above its floor. */
export function before<Z extends string>(obs: Round, s: { x: number; z: number; yaw: number; zone: Z; /** its floor, or somewhere above that, on a stand, say */ y: number }, want: number, height: number, plan: Ground<Z>): Pose | null {
  const foot = plan.groundY(s.x, s.z, s.y)
  for (let r = 0; r < 14; r++) for (const turn of [0, 20, -20, 45, -45, 80, -80]) {
    const d = want + (r % 2 ? 1 : -1) * Math.ceil(r / 2) * 0.35, a = ((s.yaw + turn) * Math.PI) / 180, x = s.x + Math.sin(a) * d, z = s.z - Math.cos(a) * d
    if (d > 0.9 && plan.walkable(x, z, foot, obs) && plan.zoneAt(x, z, foot) === s.zone) return [x, z, s.yaw + turn + 180, Math.max(-30, Math.min(40, (Math.atan2(height - 1.66, d) * 180) / Math.PI)), plan.groundY(x, z, foot)]
  }
  return null
}
/** As far back as its size asks for, looking at its middle. */
export const beforeWork = (obs: Round, s: Slot, tall: number) => before(obs, s, Math.max(2, tall * 1.25 + 0.6), s.y - groundY(s.x, s.z, s.y) + tall * 0.5, MUSEUM)
export const beforeStation = (obs: Round, id: string) => { const s: Station | undefined = STATION_BY_ID[id]; return s ? before(obs, s, s.r + (s.kind === 'making' ? 2.1 : 1.2), s.kind === 'making' ? 1.2 : 1.1, MUSEUM) : null }
