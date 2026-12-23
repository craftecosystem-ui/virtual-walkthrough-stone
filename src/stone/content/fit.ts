/**
 * Does a sculpture fit where the curator wants it? Measured against the same plan that carves the rooms (world/plan.ts):
 * ceiling, walls, pillars, its neighbours, and whether a visitor can still walk to every room afterwards.
 */
import { flood, type Disc } from '../world/layout'
import { outline, roomLeft } from '../world/outline'
import { groundY, LAYOUT, MUSEUM, NAVE_COLS, PILLARS, RIM, SLOTS, SLOT_BY_ID, STUPA, ZONES, type Slot } from '../world/plan'
import dimsJson from './dims.json'
import type { Dims, Problem, StonePiece } from './types'

const BUNDLED = dimsJson as Record<string, Dims>
type Sized = Pick<StonePiece, 'model' | 'height' | 'turn'> & { dims?: Dims }

/** The model's proportions, or null when unknown. */
export const dimsOf = (p: Pick<StonePiece, 'model'> & { dims?: Dims }): Dims | null =>
  p.model.startsWith('/pieces/') ? (BUNDLED[p.model.slice(8).replace(/\.glb$/, '')] ?? null) : (p.dims ?? null)

export interface Footprint { /** half extents along x and z, metres */ ex: number; ez: number; /** the renderer's own radius */ r: number }
export function footprint(p: Sized, s: Slot): Footprint | null {
  const d = dimsOf(p)
  if (!d) return null
  const k = p.height / d.h, a = ((s.yaw + (p.turn ?? 0)) * Math.PI) / 180, c = Math.abs(Math.cos(a)), n = Math.abs(Math.sin(a)), w = (d.w * k) / 2, z = (d.d * k) / 2
  return { ex: c * w + n * z, ez: n * w + c * z, r: Math.min(3, Math.max(w, z)) }
}
/** The circle visitors walk round (the same rule as engine.obstacles). */
export const obstacle = (p: Sized, s: Slot) => ({ x: s.x, z: s.z, r: Math.max(s.r, Math.min(footprint(p, s)?.r ?? s.r, s.r * 1.9)) * 1.15, /** from its foot to its top: another floor may lie over it */ y0: s.y - 1.2, y1: s.y + p.height })

const ROOMS = LAYOUT.rooms.map((room) => ({ ...room, out: outline(room.shape) }))
/** The room of the plan a place is in: the one of its own zone that holds it, or the first of them. */
const roomOf = (s: Slot) => ROOMS.find((r) => r.zone === s.zone && r.out.holds(s.x, s.z)) ?? ROOMS.find((r) => r.zone === s.zone)!
/** Height of the stone overhead at a slot (Infinity under the sky). */
export function ceilingAt(s: Slot): number { const r = roomOf(s); return (typeof r.y === 'number' ? r.y : 0) + (r.clear?.(s.x, s.z) ?? r.h ?? Infinity) }

/** Metres left between the piece's box and the nearest wall of its room; negative = inside the stone. */
export const wallRoom = (s: Slot, f: Footprint): number => roomLeft(roomOf(s).out, s.x, s.z, f.ex, f.ez)
const boxGap = (a: Slot, f: Footprint, x: number, z: number, hx: number, hz: number) => Math.max(Math.abs(a.x - x) - f.ex - hx, Math.abs(a.z - z) - f.ez - hz)

const m = (v: number) => `${v.toFixed(2)} m`
type Placed = Pick<StonePiece, 'id' | 'title' | 'slot' | 'model' | 'height' | 'turn' | 'dims'>

/** One piece in one slot, with whatever else is standing. `others` may include the piece itself. */
export function checkFit(p: Placed, others: readonly Placed[]): Problem[] {
  const out: Problem[] = [], add = (level: Problem['level'], field: string, message: string) => out.push({ level, on: p.id, field, message }), s = SLOT_BY_ID[p.slot]
  if (!s) { add('block', 'slot', p.slot ? `“${p.slot}” is not a place in this building.` : 'Choose where it stands.'); return out }
  for (const o of others) if (o.id !== p.id && o.slot === p.slot) add('block', 'slot', `“${o.title}” already stands here.`)
  const top = ceilingAt(s) - s.y - p.height
  if (top < 0.05) add('block', 'height', `Too tall here: the stone overhead leaves ${m(Math.max(0, ceilingAt(s) - s.y - 0.05))}.`)
  else if (top < 0.35) add('warn', 'height', `Only ${m(top)} left above it.`)
  const f = footprint(p, s)
  if (!f) { add('block', 'model', 'The size of this model is unknown. Upload it again.'); return out }
  const wall = wallRoom(s, f)
  if (wall < -0.12) add('block', 'height', `It goes ${m(-wall)} into the wall. Make it smaller, turn it, or choose another place.`)
  if (f.r > s.r * 1.9) add('warn', 'height', `Much wider than its stand (${m(f.r * 2)} on ${m(s.r * 2)}), so its edges hang in the air.`)
  const cols = s.zone === 'hall' ? PILLARS.map(([x, z]) => [x, z, 0.82]) : s.zone === 'nave' ? NAVE_COLS.filter(([x, z]) => Math.hypot(x - STUPA.x, z - STUPA.z) > 3).map(([x, z]) => [x, z, 0.6]) : []
  if (cols.some(([x, z, h]) => boxGap(s, f, x, z, h, h) < -0.05)) add('block', 'height', 'It runs into a pillar. Make it smaller, turn it, or choose another place.')
  for (const o of others) {
    const t = SLOT_BY_ID[o.slot], g = t && o.id !== p.id && o.slot !== p.slot && t.zone === s.zone ? footprint(o, t) : null
    if (g && boxGap(s, f, t.x, t.z, g.ex, g.ez) < 0.05) add('block', 'height', `It touches “${o.title}”.`)
  }
  return out
}

/** Slots with nothing in them. */
export const freeSlots = (pieces: readonly Pick<StonePiece, 'slot'>[]) => { const used = new Set(pieces.map((p) => p.slot)); return SLOTS.filter((s) => !used.has(s.id)) }

/**
 * Rooms a visitor can no longer reach with these pieces standing (walked on a half-metre grid from the entrance, up the stairs too), and
 * pieces nobody can get within three metres of. The final word before publishing: one wide sculpture can close a door.
 * `also` = other things standing in the way (none today).
 */
export function unreachable(pieces: readonly Placed[], also: Disc[] = []): { rooms: string[]; pieces: string[] } {
  const near = walkFrom([...also, ...pieces.flatMap((p) => (SLOT_BY_ID[p.slot] ? [obstacle(p, SLOT_BY_ID[p.slot])] : []))])
  // against the empty building: a place entered through a door that moves the visitor (the rim) is judged by that door
  empty ??= walkFrom([])
  const shut = (x: number, z: number) => empty!(x, z, 1) && !near(x, z, 1)
  return {
    rooms: ZONES.filter((z) => shut(z.arrive[0], z.arrive[1]) || (z.id === 'rim' && shut(...RIM.door))).map((z) => z.name),
    pieces: pieces.filter((p) => { const s = SLOT_BY_ID[p.slot]; return s && !near(s.x, s.z, obstacle(p, s).r + 3) }).map((p) => p.id),
  }
}

type Near = (x: number, z: number, r: number) => boolean
let empty: Near | undefined
/** Walks everywhere the entrance leads to; the answer tells whether any of it lies within r of a point. */
const walkFrom = (obs: Disc[]): Near => { const [x, z] = ZONES[0].arrive; return flood(MUSEUM, [{ x, y: groundY(x, z), z }], 0.5, obs).near }
