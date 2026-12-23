/**
 * Does a sculpture fit where the curator wants it? Measured against the same plan that carves the rooms (world/plan.ts):
 * ceiling, walls, pillars, its neighbours, and whether a visitor can still walk to every room afterwards.
 */
import { COLOSSUS, COURT, FRIEZE, HALL, MARBLE, MONO, NAVE, NAVE_COLS, PILLARS, RIM, SIDE, SLOTS, SLOT_BY_ID, STAR, STUPA, WELL, ZONES, walkable, type Slot } from '../world/plan'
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
export const obstacle = (p: Sized, s: Slot) => ({ x: s.x, z: s.z, r: Math.max(s.r, Math.min(footprint(p, s)?.r ?? s.r, s.r * 1.9)) * 1.15 })

/** Height of the stone overhead at a slot (Infinity under the sky). */
export function ceilingAt(s: Slot): number {
  if (s.zone === 'sanctum') return MONO.cellaH
  if (s.zone === 'hall') return HALL.h - 0.8 // under the beams
  if (s.zone === 'nave') return Math.abs(s.z - NAVE.zc) < NAVE.col ? NAVE.spring + Math.sqrt(Math.max(0, NAVE.col ** 2 - (s.z - NAVE.zc) ** 2)) - 0.4 : 7.2
  if (s.zone === 'marble') { const q = Math.hypot(s.x - MARBLE.domeX, s.z - MARBLE.zc); return q < MARBLE.domeR ? MARBLE.h + Math.sqrt(MARBLE.domeR ** 2 - q * q) * 0.8 : MARBLE.h }
  if (s.zone === 'workshop' || s.zone === 'bazaar') return SIDE.h - 1
  if (s.zone === 'frieze') return FRIEZE.h - 1
  if (s.zone === 'star') return STAR.h + STAR.rise * Math.sqrt(Math.max(0, 1 - (Math.hypot(s.x - STAR.x, s.z - STAR.zc) / STAR.r) ** 2)) * 0.7
  if (s.zone === 'court' && Math.abs(s.x) > COURT.x - 5) return 6.2 // the cloister
  return Infinity
}

/** Metres left between the piece's box and the nearest wall of its room; negative = inside the stone. */
export function wallRoom(s: Slot, f: Footprint): number {
  const rect = (x0: number, x1: number, z0: number, z1: number) => Math.min(s.x - f.ex - x0, x1 - s.x - f.ex, s.z - f.ez - z0, z1 - s.z - f.ez)
  switch (s.zone) {
    case 'sanctum': return rect(-MONO.cella, MONO.cella, MONO.z - MONO.cella, MONO.z + MONO.cella)
    case 'hall': return rect(-HALL.x, HALL.x, HALL.z1, HALL.z0)
    case 'nave': return rect(NAVE.x0, NAVE.x1, NAVE.zc - NAVE.half, NAVE.zc + NAVE.half)
    case 'marble': return Math.hypot(s.x - MARBLE.domeX, s.z - MARBLE.zc) < MARBLE.domeR ? MARBLE.domeR - Math.hypot(Math.abs(s.x - MARBLE.domeX) + f.ex, Math.abs(s.z - MARBLE.zc) + f.ez) : rect(MARBLE.x1, MARBLE.x0, MARBLE.zc - MARBLE.half, MARBLE.zc + MARBLE.half)
    case 'workshop': return rect(SIDE.x0, SIDE.x1, SIDE.zc - SIDE.half, SIDE.zc + SIDE.half)
    case 'bazaar': return rect(-SIDE.x1, -SIDE.x0, SIDE.zc - SIDE.half, SIDE.zc + SIDE.half)
    case 'frieze': return rect(FRIEZE.x0, FRIEZE.x1, FRIEZE.zc - FRIEZE.half, FRIEZE.zc + FRIEZE.half)
    case 'colossus': return rect(COLOSSUS.x0, COLOSSUS.x1, COLOSSUS.zc - COLOSSUS.half, COLOSSUS.zc + COLOSSUS.half)
    case 'star': return STAR.r - Math.hypot(Math.abs(s.x - STAR.x) + f.ex, Math.abs(s.z - STAR.zc) + f.ez)
    case 'stepwell': return rect(-WELL.half, WELL.half, WELL.zc - WELL.half, WELL.zc + WELL.half)
    default: return rect(-COURT.x, COURT.x, -COURT.z, COURT.z)
  }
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
 * Rooms a visitor can no longer reach with these pieces standing (walked on a half-metre grid from the entrance), and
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

interface Disc { x: number; z: number; r: number }
type Near = (x: number, z: number, r: number) => boolean
let empty: Near | undefined
/** Walks everywhere the entrance leads to; the answer tells whether any of it lies within r of a point. */
function walkFrom(obs: Disc[]): Near {
  const G = 0.5, key = (i: number, j: number) => (i + 400) * 2000 + (j + 1000)
  const bucket = new Map<number, Disc[]>(), B = 6, bk = (x: number, z: number) => Math.floor(x / B + 100) * 1000 + Math.floor(z / B + 100)
  for (const o of obs) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = bk(o.x + a * B, o.z + b * B); bucket.set(k, [...(bucket.get(k) ?? []), o]) }
  const ok = (i: number, j: number) => walkable(i * G, j * G, bucket.get(bk(i * G, j * G)) ?? [])
  const start: [number, number] = [Math.round(ZONES[0].arrive[0] / G), Math.round(ZONES[0].arrive[1] / G)], seen = new Set([key(...start)]), q = [start]
  while (q.length) { const [i, j] = q.pop()!; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(i + a, j + b); if (!seen.has(k) && ok(i + a, j + b)) { seen.add(k); q.push([i + a, j + b]) } } }
  return (x, z, r) => { const n = Math.ceil(r / G), i0 = Math.round(x / G), j0 = Math.round(z / G); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (Math.hypot(i, j) * G <= r && seen.has(key(i0 + i, j0 + j))) return true; return false }
}
