/**
 * What a room's stone asks of its shader. The one stone program knows every stone, every sheet and every place of the museum, and carries all of it to every point; a room lit point by point gets a
 * program with only what its own corners name and its own box can reach. What is left out could never have been reached there, so the picture stays the same.
 */
import * as THREE from 'three'
import { C1, C2, FALL, FRIEZE, HALL, MARBLE, MONO, NAVE, NAVE_BEAM, inWing, RIM, RING, SIDE, STAIRS, STAR, WELL, WINDOW } from '../world/plan'
import { FALL_FOOT } from '../world/lip'

/** Bits of PLACES in shaders.ts. */
export const PLACE = { nave: 1, gallery: 2, jali: 4, reliefs: 8, wet: 16, market: 32, quarry: 64, rim: 128, star: 256, path: 512, tower: 1024, beam: 2048 } as const
export type Box = readonly [lo: readonly number[], hi: readonly number[]]
/** Metres a box is taken larger than its corners: a point between two rounded corners may lie a hair outside. */
const SPARE = 0.5

/** The places a box can reach. */
export function places([a, b]: Box): number {
  const [x0, y0, z0] = a.map((v) => v - SPARE) as [number, number, number], [x1, y1, z1] = b.map((v) => v + SPARE) as [number, number, number]
  const meets = (u0: number, u1: number, w0: number, w1: number, v0 = -1e9, v1 = 1e9) => x0 <= u1 && x1 >= u0 && z0 <= w1 && z1 >= w0 && y0 <= v1 && y1 >= v0
  /** A ring about a place, seen from above. */
  const ring = (cx: number, cz: number, r1: number, r0 = 0) => Math.hypot(Math.max(x0 - cx, 0, cx - x1), Math.max(z0 - cz, 0, cz - z1)) <= r1 && Math.hypot(Math.max(cx - x0, x1 - cx), Math.max(cz - z0, z1 - cz)) >= r0
  const wing = (w: 'bazaar' | 'workshop', out0: number, out1: number, off: number, v0 = -1e9, v1 = 1e9) => { const p = [out0, out1].flatMap((o) => [-off, off].map((s) => inWing(w, o, s))), xs = p.map((q) => q[0]), zs = p.map((q) => q[1]); return meets(Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), v0, v1) }
  /** The evening's beam through the Nave's window: a slanting round shaft from there on. */
  const beam = () => { const from = Math.max(x0, WINDOW.x + 1); if (from > x1) return false; const r = WINDOW.r + 1.3, at = (x: number, k: 1 | 2, w: number) => w - (NAVE_BEAM[k] * (WINDOW.x - x)) / NAVE_BEAM[0], y = [at(from, 1, WINDOW.y), at(x1, 1, WINDOW.y)], z = [at(from, 2, WINDOW.z), at(x1, 2, WINDOW.z)]; return meets(from, x1, Math.min(...z) - r, Math.max(...z) + r, Math.min(...y) - r, Math.max(...y) + r) }
  const star = Math.SQRT2 * (MONO.moatOut + 2) // the damp round the moat is measured by the smaller of two squares, and so reaches farthest along the axes
  const tower = STAIRS.find((s) => s.id === 'tower')!, on: Record<keyof typeof PLACE, boolean> = {
    nave: meets(WINDOW.x + 1.5, NAVE.x1 + 3, NAVE.zc - NAVE.half - 2.6, NAVE.zc + NAVE.half + 2.6, -1e9, 14.5), beam: beam(),
    gallery: y0 < 19 && (ring(MARBLE.domeX, MARBLE.domeZ, MARBLE.domeR + 1.8) || (x0 < MARBLE.x0 + 14 && ring(C1[0], C1[1], MARBLE.r1 + 1.6, MARBLE.r0 - 1.6))),
    jali: ring(HALL.c[0]!, HALL.c[1]!, HALL.r + 0.4), reliefs: ring(C2[0], C2[1], FRIEZE.r1 + 0.7, FRIEZE.r0 - 0.7),
    wet: meets(-FALL.half - 15, FALL.half + 15, FALL.z - 15, FALL.z + 37) || meets(-star, star, MONO.z - star, MONO.z + star, -1e9, 0.12) || ring(0, WELL.zc, WELL.half + 0.9) || meets(-14.9, 14.9, FALL_FOOT - 7.4, FALL_FOOT + 7.4, -0.6, 3),
    market: wing('bazaar', SIDE.x0 - 1, SIDE.x1, 2.2), quarry: wing('workshop', SIDE.x0 - 0.7, 91, 10.5, -0.03, 0.01), rim: y1 > RIM.y + 0.35 && y0 < RIM.y + 1.2,
    star: ring(STAR.x, STAR.zc, STAR.r + 1), path: meets(-45, 45, C1[1] + RING.r1 + 0.4, 1e9, -1e9, 21 /* the lamps' light climbs so far */), tower: y0 < tower.y1 && ring(tower.c[0]!, tower.c[1]!, tower.r! + 0.25),
  }
  return (Object.keys(PLACE) as (keyof typeof PLACE)[]).reduce((n, k) => n | (on[k] ? PLACE[k] : 0), 0)
}

/** Which stones, which sheets (1 carving, 2 slabs, 4 marks of tools) and whether any of the old crust: one look over a room's corners, a few milliseconds. */
export function kinds(g: THREE.BufferGeometry): { kinds: number; cuts: number; rind: number } {
  const s = g.getAttribute('_surface'), t = g.getAttribute('_tan'); let kinds = 0, cuts = 0, rind = 0
  const raw = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, k: number) => { const i = a as THREE.InterleavedBufferAttribute, own = !i.isInterleavedBufferAttribute; return { l: (own ? a.array : i.data.array) as unknown as ArrayLike<number>, step: own ? a.itemSize : i.data.stride, at: (own ? 0 : i.offset) + k } }
  { const m = raw(s, 0), r = raw(s, 3); for (let i = 0, n = s.count; i < n; i++) { kinds |= 1 << Math.round(m.l[m.at + i * m.step]!); if (r.l[r.at + i * r.step]! > 0) rind = 1 } }
  if (t) { const w = raw(t, 3), k = (t.normalized ? 1 : 127) / 5; for (let i = 0, n = t.count; i < n; i++) { const c = Math.floor(Math.abs(w.l[w.at + i * w.step]!) * k + 0.5) - 1; if (c >= 0) cuts |= c < 22 ? 1 : c === 22 ? 2 : 4 } }
  if (kinds & (1 << 9)) kinds |= (1 << 1) | (1 << 3) // gilded stone has mostly lost its leaf and shows the sandstone or the marble under it
  return { kinds, cuts, rind }
}

export interface Asks { kinds: number; cuts: number; rind: number; places: number }
/** The Nave's paving is polished black. */
const paved = (n: Asks) => (n.places & PLACE.nave && n.kinds & (1 << 4) ? n.kinds | (1 << 5) : n.kinds)
/** The same for the one program that serves every room: `uAsks` in shaders.ts. */
export const asks = (n: Asks): [kinds: number, cuts: number, rind: number, places: number] => [paved(n), n.cuts, n.rind, n.places]
/** Writes them into the program's words. */
export const worded = (src: string, n: Asks) => src.replace(/#define KINDS \d+/, `#define KINDS ${paved(n)}`).replace(/#define CUTS \d+/, `#define CUTS ${n.cuts}`).replace(/#define RIND \d+/, `#define RIND ${n.rind}`).replace(/#define PLACES \d+/, `#define PLACES ${n.places}`)
