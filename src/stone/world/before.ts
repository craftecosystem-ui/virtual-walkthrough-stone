/** Where to stand before something. Pure data and maths, so the page, the visitor's legs and the tests agree. */
import type { Disc, Ground } from './layout'
import { moved } from './moved'
import { groundY, MUSEUM, NAVE_COLS, PILLARS, STATION_BY_ID, WELL_COLS, ZONES, type Slot, type Station, type ZoneId } from './plan'

/** x, z, which way to look (yaw and pitch in degrees), and the height of the floor. */
export type Pose = [x: number, z: number, yaw: number, pitch: number, y: number]
/** As a link writes it: always with the height of its floor. A link without one is from before the court was round, and is read by moved.ts. */
export const written = ([x, z, yaw, pitch, y]: Readonly<Pose>, plan: Ground = MUSEUM): number[] => [x, z, yaw, pitch, plan.groundY(x, z, y)]
/** And read again, links from before there were heights too; null where nobody can stand. */
export function readPose([x, z, yaw, pitch = 0, h]: readonly number[], plan: Ground = MUSEUM): Pose | null {
  if (![x, z, yaw, pitch, h ?? 0].every(Number.isFinite)) return null
  if (h === undefined && plan === MUSEUM) { const at = moved(x, z, yaw, (u, v, f) => MUSEUM.walkable(u, v, groundY(u, v, f))); return at && [at[0], at[1], at[2], pitch, groundY(at[0], at[1], at[3])] }
  const y = h === undefined ? plan.meant.groundY(x, z) : plan.groundY(x, z, h); return plan.walkable(x, z, y) ? [x, z, yaw, pitch, y] : null
}
/** Where one stands at first in a room. */
export const arrival = (zone: ZoneId, pitch = zone === 'rim' ? -22 : zone === 'cleft' ? 6 : 0 /* there one looks down into the court, before the Cleft up to the dome on the summit */): Pose => { const { arrive: [x, z, yaw], floor } = ZONES.find((q) => q.id === zone)!; return [x, z, yaw, pitch, groundY(x, z, floor)] }
/** What stands about, with its foot and its top. */
export type Round = readonly Disc[]
/** Whether a pillar stands in the straight line between two places. */
const hidden = (ax: number, az: number, bx: number, bz: number, shafts: readonly Shaft[]) => { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; return shafts.some(([x, z, r]) => { const k = ((x - ax) * dx + (z - az) * dz) / l; return k > 0 && k < 1 && Math.hypot(ax + dx * k - x, az + dz * k - z) < r }) }
const TURNS = [0, 20, -20, 45, -45, 80, -80], FINE = [0, 10, -10, 30, -30, 60, -60]
type Shaft = readonly [x: number, z: number, r: number]
/** `want` metres from it on the side it faces, or as near to that as the room allows, looking at `height` metres above its floor; not behind one of the `shafts`, if there is another place. */
export function before<Z extends string>(obs: Round, s: { x: number; z: number; yaw: number; zone: Z; /** its floor, or somewhere above that, on a stand, say */ y: number }, want: number, height: number, plan: Ground<Z>, shafts: readonly Shaft[] = []): Pose | null {
  const foot = plan.groundY(s.x, s.z, s.y)
  for (const [open, turns] of [...(shafts.length ? [[true, TURNS], [true, FINE]] as const : []), [false, TURNS] as const]) for (let r = 0; r < 14; r++) for (const turn of turns) {
    const d = want + (r % 2 ? 1 : -1) * Math.ceil(r / 2) * 0.35, a = ((s.yaw + turn) * Math.PI) / 180, x = s.x + Math.sin(a) * d, z = s.z - Math.cos(a) * d
    if (d > 0.9 && plan.walkable(x, z, foot, obs) && plan.zoneAt(x, z, foot) === s.zone && !(open && hidden(x, z, s.x, s.z, shafts))) return [x, z, s.yaw + turn + 180, Math.max(-30, Math.min(40, (Math.atan2(height - 1.66, d) * 180) / Math.PI)), plan.groundY(x, z, foot)]
  }
  return null
}
/** How far back a work of this height asks one to stand. */
export const backFrom = (tall: number) => Math.max(2, tall * 1.25 + 0.6)
const SHAFTS: Partial<Record<ZoneId, Shaft[]>> = { hall: PILLARS.map(([x, z]) => [x, z, 1.16]), nave: NAVE_COLS.map(([x, z]) => [x, z, 0.65]), stepwell: WELL_COLS.map(([x, z]) => [x, z, 0.65]) }
/** As far back as its size asks for, looking at its middle. */
export const beforeWork = (obs: Round, s: Slot, tall: number) => before(obs, s, backFrom(tall), s.y - groundY(s.x, s.z, s.y) + tall * 0.5, MUSEUM, SHAFTS[s.zone])
export const beforeStation = (obs: Round, id: string) => { const s: Station | undefined = STATION_BY_ID[id]; return s ? before(obs, s, s.r + (s.kind === 'making' ? 2.1 : 1.2), s.kind === 'making' ? 1.2 : 1.1, MUSEUM) : null }
