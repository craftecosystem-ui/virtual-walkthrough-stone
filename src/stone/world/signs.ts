/** Where a room's name is cut into the wall beside the way to it, at the height of the eyes: one on either side of every door between two rooms, and at the foot and the head of every stair. Found from the plan, so that they move with it. No three.js in here. */
import { outline, polar, type Pt } from './outline'
import { cleftHalf, cleftX, LAYOUT, MONO, MUSEUM, SLOTS, type ZoneId } from './plan'
import { C2, CELL, CELLS } from './north'

export interface Sign { id: string; /** the room it hangs in */ zone: ZoneId; /** the room it names */ to: ZoneId; /** a storey of the same room, named by the stair that leads there: the ledge over the Descent */ place?: string; /** the middle of the plate, on the wall */ x: number; y: number; z: number; /** which way it faces, degrees */ yaw: number; /** how far before the wall's own line the board's face is held: past the carving behind it */ proud: number; /** no wall here: it stands on the floor */ post?: boolean }
type Bare = Omit<Sign, 'proud' | 'post'>
/** Half the width of a plate. */
export const PLATE = 0.45
/** The board itself, metres: width, height, how deep the field with the letters lies, and the foot of one that stands on the floor, from its middle. */
export const BOARD = { w: 2 * PLATE, h: 0.28, sunk: 0.008, foot: -1.6 }
/** Held out past the pilasters of the carved rooms, further where a shrine stands behind it. */
const PROUD = 0.34, OUT: Record<string, number> = { 'court-ring': 0.62, 'ring-nave': 0.5, 'ring-court': 0.38, 'cleft-ring': 0.22, 'court-sanctum': 0.06, 'sanctum-court': 0.24, 'tower.foot': 0.24, 'ante-colossus': 0.78, 'frieze-stepwell': 0.5, 'quarry-nave': 0.06, 'dawn-hall': 0.44, 'moon-hall': 0.44, 'ring-cleft': 0.44, 'ledge.head': 0.44 }
/** Where a room ends in the open air. */
const OPEN = new Set(['tower.head', 'rim-up.head', 'rim-down.head'])
const RAISE = 1.6, BESIDE = 0.35
const ROOM = new Map(LAYOUT.rooms.map((r) => [r.id, { ...r, out: outline(r.shape) }]))
/** Beside a way out of a room: from inside it, `u` leads through the door. The right hand first, then the left. */
function beside(room: string, [x, z]: Pt, [u, v]: Pt, w: number, floor: number): Omit<Bare, 'id' | 'to'> | null {
  const r = ROOM.get(room)!, doors = MUSEUM.spaces.filter((s) => s.kind === 'door')
  for (const free of [true, false]) for (const side of [1, -1]) for (const more of [0, 0.4, 0.8, 1.4]) {
    const d = side * (w / 2 + BESIDE + PLATE + more), a: Pt = [x - v * d, z + u * d]; let t = -3.2; while (t < 4 && !r.out.holds(a[0] + u * t, a[1] + v * t, 0.02)) t += 0.1
    if (t >= 4) continue; while (t < 6 && r.out.holds(a[0] + u * t, a[1] + v * t, 0.02)) t += 0.02
    const X = a[0] + u * t, Z = a[1] + v * t
    // not into a corner, where the next wall comes forward and swallows half of it
    if (free && t < 6 && ![-1, 0, 1].every((k) => r.out.holds(X - v * k * (PLATE + 0.05) - u * 0.7, Z + u * k * (PLATE + 0.05) - v * 0.7, 0.02))) continue
    // not behind a stand, nor over another opening
    if (SLOTS.some((s) => Math.abs(s.y - floor) < 2.5 && Math.hypot(s.x - X, s.z - Z) < s.r + 0.45)) continue
    if (t < 6 && ![-1, 0, 1].some((k) => doors.some((s) => s.out.holds(X - v * k * PLATE + u * 0.05, Z + u * k * PLATE + v * 0.05) && Math.abs(s.floors(X, Z)[0] - floor) < 2))) return { zone: r.zone, x: X, y: floor + RAISE, z: Z, yaw: (Math.atan2(-u, v) * 180) / Math.PI }
  }
  return null
}
const unit = (a: Pt, b: Pt): Pt => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l] }
export const SIGNS: Sign[] = (() => {
  // three by hand: beside the door of a cell there is no room for a plate, so it hangs on the side wall; the Cleft's end is a door from wall to wall, so its sign hangs on the side a little before it; and the tower stands free in its court
  const l: Bare[] = [{ id: 'cleft-ring', zone: 'cleft', to: 'ring', x: cleftX(53) + cleftHalf(53), y: (ROOM.get('cleft')!.y as (x: number, z: number) => number)(cleftX(53), 53) + RAISE, z: 53, yaw: 270 }, { id: 'court-sanctum', zone: 'court', to: 'sanctum', x: MONO.doorW + BESIDE + PLATE, y: RAISE, z: MONO.z + MONO.half, yaw: 180 }], add = (id: string, to: ZoneId, s: Omit<Bare, 'id' | 'to'> | null) => { if (s && (s.zone !== to || id.includes('.')) && !l.some((q) => q.id === id)) l.push({ id, to, ...s, ...(s.zone === to ? { place: id.split('.')[0] } : {}) }) }
  CELLS.forEach((a, k) => { const [x, z] = polar(polar(C2, CELL.r0 + 1, a), CELL.w / 2, a + 90); l.push({ id: `cell${k + 1}-stepwell`, zone: 'cells', to: 'stepwell', x, y: RAISE, z, yaw: a + 270 }) })
  for (const d of LAYOUT.doors) {
    const u = unit(d.p, d.q), back: Pt = [-u[0], -u[1]], A = ROOM.get(d.a)!, B = ROOM.get(d.b)!, y = (r: typeof A, [x, z]: Pt) => (typeof r.y === 'function' ? r.y(x, z) : (r.y ?? 0))
    if (d.a === 'court' && d.b === 'ring' && Math.min(Math.abs(u[0]), Math.abs(u[1])) > 0.01) continue // the court has fourteen doors to the same gallery: four of them say so
    add(`${d.a}-${d.b}`, B.zone, beside(d.a, d.p, u, d.w, y(A, d.p))); add(`${d.b}-${d.a}`, A.zone, beside(d.b, d.q, back, d.w, y(B, d.q)))
  }
  for (const s of LAYOUT.stairs ?? []) for (const [end, here, to, y] of [['foot', s.a, s.b, s.y0], ['head', s.b, s.a, s.y1]] as const) { const w = MUSEUM.spaces.find((q) => q.id === `${s.id}.${end}`)!.out.shape; if (w.k === 'strip') add(`${s.id}.${end}`, ROOM.get(to)!.zone, beside(here, w.q, unit(w.q, w.p), w.w, y)) }
  return l.map((s) => ({ ...s, proud: OPEN.has(s.id) ? 0.5 : (OUT[s.id] ?? (s.zone === 'cells' ? 0.44 : PROUD)), ...(OPEN.has(s.id) ? { post: true } : {}) }))
})()
