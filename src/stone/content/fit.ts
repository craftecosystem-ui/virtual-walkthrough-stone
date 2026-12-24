/**
 * Does a sculpture fit where the curator wants it? Measured against the same plan that carves the rooms (world/plan.ts):
 * ceiling, walls, pillars, its neighbours, and whether a visitor can still walk to every room afterwards.
 */
import { bedOf } from '../world/beds'
import { flood, type Disc } from '../world/layout'
import { outline, roomLeft } from '../world/outline'
import { groundY, LAYOUT, MUSEUM, NAVE_COLS, PILLARS, RIM, SLOTS, SLOT_BY_ID, STUPA, ZONES, type Slot } from '../world/plan'
import { rounds, standOf, type Foot } from '../world/stand'
import { placesOf } from '../world/twins'
import dimsJson from './dims.json'
import type { Dims, Problem, StonePiece } from './types'

const BUNDLED = dimsJson as Record<string, Dims>
type Sized = Pick<StonePiece, 'model' | 'height' | 'turn'> & { dims?: Dims }

/** The model's proportions, or null when unknown. */
export const dimsOf = (p: Pick<StonePiece, 'model'> & { dims?: Dims }): Dims | null =>
  p.model.startsWith('/pieces/') ? (BUNDLED[p.model.slice(8).replace(/\.glb$/, '')] ?? null) : (p.dims ?? null)

export interface Footprint { /** half extents along x and z, metres */ ex: number; ez: number; /** the renderer's own radius */ r: number; /** half its width and half its depth, and how it is turned (radians) */ w: number; d: number; a: number }
export function footprint(p: Sized, s: Slot): Footprint | null {
  const d = dimsOf(p)
  if (!d) return null
  const k = p.height / d.h, a = ((s.yaw + (p.turn ?? 0)) * Math.PI) / 180, c = Math.abs(Math.cos(a)), n = Math.abs(Math.sin(a)), w = (d.w * k) / 2, z = (d.d * k) / 2
  return { ex: c * w + n * z, ez: n * w + c * z, r: Math.min(3, Math.max(w, z)), w, d: z, a }
}
/** The patch it rests on, in its stand's own frame, as the engine measures it; null for a model from the studio, whose stand is always square. */
export function footOf(p: Sized): Foot | null {
  const l = dimsOf(p)?.foot; if (!l?.length || p.model.endsWith('.glb')) return null
  const a = ((p.turn ?? 0) * Math.PI) / 180, c = Math.cos(a) * p.height, n = Math.sin(a) * p.height, X = l.map(([x, z]) => x * c - z * n), Z = l.map(([x, z]) => x * n + z * c), x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z)
  return [(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2]
}
/** Half the length and half the depth of the stand's top under it. */
export const standUnder = (p: Sized, s: Slot) => standOf(s, footprint(p, s)?.r ?? s.r, footOf(p))
/** The circles visitors walk round (the same rule as engine.obstacles): one, or a row of them under a long work. */
export const obstacles = (p: Sized, s: Slot): Disc[] => (bedOf(s.id)?.rounds ?? rounds(s, standUnder(p, s))).map((o) => ({ ...o, /** from its foot to its top: another floor may lie over it */ y0: s.y - 1.2, y1: s.y + p.height }))

/** The stands of a whole collection, second places too, as a body meets them; an empty slot keeps the room of a plain stand. For robots and tests. */
export function standing(pieces: readonly (Sized & { id: string; slot: string })[]): (Disc & { y0: number; y1: number })[] {
  const used = pieces.flatMap((p) => placesOf(p, pieces).map((s) => ({ s, on: obstacles(p, s), top: s.y + p.height }))), taken = new Set(used.map((u) => u.s.id)), foot = (s: Slot) => groundY(s.x, s.z, s.y) - 0.2
  return [...used.flatMap((u) => u.on.map(({ x, z, r }) => ({ x, z, r, y0: foot(u.s), y1: u.top }))), ...SLOTS.filter((s) => !taken.has(s.id)).flatMap((s) => (bedOf(s.id)?.rounds ?? [{ x: s.x, z: s.z, r: s.r * 1.15 }]).map((o) => ({ ...o, y0: foot(s), y1: s.y + 2 })))]
}

const ROOMS = LAYOUT.rooms.map((room) => ({ ...room, out: outline(room.shape) }))
/** The room of the plan a place is in: the one of its own zone that holds it, or the first of them. */
const roomOf = (s: Slot) => ROOMS.find((r) => r.zone === s.zone && r.out.holds(s.x, s.z)) ?? ROOMS.find((r) => r.zone === s.zone)!
/** Height of the stone overhead at a slot (Infinity under the sky). */
export function ceilingAt(s: Slot): number { const r = roomOf(s); return (typeof r.y === 'number' ? r.y : 0) + (r.clear?.(s.x, s.z) ?? r.h ?? Infinity) }

/** Metres left between the piece's box and the nearest wall of its room; negative = inside the stone. */
export function wallRoom(s: Slot, f: Footprint): number {
  const { out } = roomOf(s); if (Math.abs(Math.sin(2 * f.a)) < 0.01) return roomLeft(out, s.x, s.z, f.ex, f.ez)
  // turned to a round wall: the box's own sides, a few points along each, for the box round it would be larger than the work
  const c = Math.cos(f.a), n = Math.sin(f.a); let left = Infinity
  for (let i = -4; i <= 4; i++) for (const k of [-1, 1]) for (const [u, v] of [[(i / 4) * f.w, k * f.d], [k * f.w, (i / 4) * f.d]]) left = Math.min(left, out.depth(s.x + c * u - n * v, s.z + n * u + c * v))
  return left
}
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
  const foot = footOf(p), st = standUnder(p, s), over = foot ? Math.max(Math.abs(foot[0]) + foot[2] - st.along, Math.abs(foot[1]) + foot[3] - st.across) : f.r > s.r * 1.9 ? f.r - st.along : 0
  if (over > 0.02) add('warn', 'height', `Wider than its stand can be, so its edges hang ${m(over)} in the air.`)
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
  const near = walkFrom([...also, ...pieces.flatMap((p) => (SLOT_BY_ID[p.slot] ? obstacles(p, SLOT_BY_ID[p.slot]) : []))])
  // against the empty building: a place entered through a door that moves the visitor (the rim) is judged by that door
  empty ??= walkFrom([])
  const shut = (x: number, z: number, y: number) => empty!(x, z, 1, y) && !near(x, z, 1, y)
  return {
    rooms: ZONES.filter((z) => shut(z.arrive[0], z.arrive[1], z.floor) || (z.id === 'rim' && shut(...RIM.door, 0))).map((z) => z.name),
    pieces: pieces.filter((p) => { const s = SLOT_BY_ID[p.slot]; return s && !obstacles(p, s).some((o) => near(o.x, o.z, o.r + 3, groundY(s.x, s.z, s.y))) }).map((p) => p.id),
  }
}

type Near = (x: number, z: number, r: number, y: number) => boolean
let empty: Near | undefined
/** Walks everywhere the entrance leads to; the answer tells whether any of it lies within r of a point. */
const walkFrom = (obs: Disc[]): Near => { const { arrive: [x, z], floor } = ZONES[0]; return flood(MUSEUM, [{ x, y: groundY(x, z, floor), z }], 0.5, obs).near }
