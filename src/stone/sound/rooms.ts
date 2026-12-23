/**
 * How each room answers a sound, worked out from its real size (plan.ts) rather than picked by ear.
 * Rays are followed through a box the size of the room; rock, water and openings each take their share per octave,
 * so an open court comes out dry and a sealed nave rings, without anyone deciding it. No DOM, no Web Audio.
 */
import { CLEFT, COLOSSUS, COURT, FRIEZE, HALL, MARBLE, MONO, NAVE, PILLARS, RIM, SIDE, STAR, WELL, cleftHalf, cleftX, MEANT, mountainY, type ZoneId } from '../world/plan'

export type RoomId = ZoneId | 'rotunda'
export const BANDS = [125, 250, 500, 1000, 2000, 4000] as const
export const C = 343 // m/s, 20 degrees
type Six = readonly [number, number, number, number, number, number]

/** Share of energy a surface keeps, per octave: typical handbook values for bare stone and water. */
export const ABSORB = {
  rough: [0.02, 0.02, 0.03, 0.04, 0.05, 0.05],
  polished: [0.01, 0.01, 0.01, 0.02, 0.02, 0.02],
  water: [0.01, 0.01, 0.01, 0.02, 0.02, 0.03],
  open: [1, 1, 1, 1, 1, 1],
} satisfies Record<string, Six>
type Skin = keyof typeof ABSORB
/** Energy lost to the air itself, per metre (20 degrees, 50 % humidity). */
export const AIR: Six = [0.0001, 0.0003, 0.0006, 0.00105, 0.0025, 0.00725]

export interface Room {
  id: RoomId
  /** x, y, z of the equivalent box, metres. */
  size: [number, number, number]
  /** -x, +x, floor, ceiling, -z, +z: what it is made of, and how much of it is a hole. */
  faces: { skin: Skin; open: number }[]
  /** Chance that a reflection leaves at random instead of like a mirror. */
  rough: number
  /** Mean distance between hits on things standing in the room (pillars, the tower), or 0. */
  clutter: number
  /** Extra wall area that carving adds. */
  carved: number
}
const F = (skin: Skin, hole = 0, area = 1) => ({ skin, open: Math.min(1, hole / area) })

export function rooms(): Room[] {
  let w = 0, h = 0, n = 0
  for (let z = CLEFT.z1 + 4; z < CLEFT.z0 - 14; z += 2, n++) { w += 2 * cleftHalf(z); h += mountainY(cleftX(z) + cleftHalf(z) + 2, z) - MEANT.groundY(0, z) }
  w /= n; h /= n
  const L = CLEFT.z0 - CLEFT.z1, cx = 2 * COURT.x, cz = 2 * COURT.z, hx = 2 * HALL.x, hz = HALL.z0 - HALL.z1
  const nl = NAVE.x1 - NAVE.x0, nw = 2 * NAVE.half, nh = NAVE.spring + (NAVE.col * Math.PI) / 4 // the barrel's mean height
  const ml = MARBLE.x0 - MARBLE.x1, mw = 2 * MARBLE.half, rs = Math.sqrt(Math.PI) * MARBLE.domeR, rh = MARBLE.h + MARBLE.domeR * (2 / 3)
  const ww = 2 * WELL.half, wh = WELL.wall + (WELL.tiers * WELL.tierH) / 3
  return [
    { id: 'cleft', size: [w, h, L], faces: [F('rough'), F('rough'), F('rough'), F('open', 1), F('rough', 1), F('rough', 1)], rough: 0.8, clutter: 0, carved: 1.3 },
    { id: 'court', size: [cx, COURT.wall, cz], faces: [F('rough', 30, cz * COURT.wall), F('rough', 30, cz * COURT.wall), F('rough'), F('open', 1), F('rough', 70, cx * COURT.wall), F('rough', 2 * cleftHalf(CLEFT.z1) * COURT.wall, cx * COURT.wall)], rough: 0.7, clutter: (cx * cz) / (2 * MONO.half * 1.27), carved: 1.25 },
    { id: 'sanctum', size: [2 * MONO.cella, MONO.cellaH, 2 * MONO.cella], faces: [F('rough'), F('rough'), F('polished'), F('rough'), F('rough'), F('rough', 2 * MONO.doorW * MONO.doorH, 2 * MONO.cella * MONO.cellaH)], rough: 0.3, clutter: 0, carved: 1.3 },
    { id: 'hall', size: [hx, HALL.h, hz], faces: [F('rough', 20, hz * HALL.h), F('rough', 20, hz * HALL.h), F('polished'), F('rough', HALL.wells.length * (2 * HALL.wellHalf) ** 2, hx * hz), F('rough', 42, hx * HALL.h), F('rough', 70, hx * HALL.h)], rough: 0.4, clutter: (hx * hz) / (PILLARS.length * 2.1 * 1.27), carved: 1.35 },
    { id: 'nave', size: [nl, nh, nw], faces: [F('rough', 20 + Math.PI * NAVE.windowR ** 2, nw * nh), F('rough'), F('polished'), F('rough'), F('rough'), F('rough')], rough: 0.35, clutter: (nl * nw) / (28 * 1.24), carved: 1.35 },
    { id: 'marble', size: [ml, MARBLE.h, mw], faces: [F('polished', 1), F('polished', 30, mw * MARBLE.h), F('polished'), F('polished', MARBLE.slot * ml, ml * mw), F('polished'), F('polished')], rough: 0.2, clutter: 60, carved: 1.1 },
    ...(['workshop', 'bazaar'] as const).map((id): Room => { const l = SIDE.x1 - SIDE.x0, w = 2 * SIDE.half, d = 2 * SIDE.door * SIDE.doorH, skin = id === 'bazaar' ? 'polished' : 'rough'; return { id, size: [l, SIDE.h, w], faces: [F(skin, d, w * SIDE.h), F(skin), F('rough'), F('rough', 4 * SIDE.sky[1] * SIDE.sky[2], l * w), F(skin), F(skin)], rough: id === 'bazaar' ? 0.3 : 0.7, clutter: 45, carved: 1.2 } }),
    { id: 'rotunda', size: [rs, rh, rs], faces: [F('polished'), F('polished', mw * MARBLE.h, rs * rh), F('polished'), F('polished', 7, rs * rs), F('polished'), F('polished')], rough: 0.25, clutter: 80, carved: 1.15 },
    { id: 'stepwell', size: [ww, wh, ww], faces: [F('rough'), F('rough'), F('water'), F('open', 1), F('rough'), F('rough', 42, ww * wh)], rough: 0.8, clutter: 0, carved: 1.3 },
    { id: 'frieze', size: [FRIEZE.x1 - FRIEZE.x0, FRIEZE.h, 2 * FRIEZE.half], faces: [F('rough', 2 * FRIEZE.door * FRIEZE.doorH, 2 * FRIEZE.half * FRIEZE.h), F('rough', 2 * FRIEZE.gate * FRIEZE.gateH, 2 * FRIEZE.half * FRIEZE.h), F('polished'), F('rough', 4 * FRIEZE.sky[1] * FRIEZE.sky[2], (FRIEZE.x1 - FRIEZE.x0) * 2 * FRIEZE.half), F('rough'), F('rough')], rough: 0.55, clutter: 90, carved: 1.5 },
    { id: 'colossus', size: [COLOSSUS.x1 - COLOSSUS.x0, 13, 2 * COLOSSUS.half], faces: [F('rough', 2 * FRIEZE.gate * FRIEZE.gateH, 26 * 13), F('rough'), F('rough'), F('open', 1), F('rough'), F('rough')], rough: 0.7, clutter: 60, carved: 1.3 },
    { id: 'star', size: [Math.sqrt(Math.PI) * STAR.r, STAR.h + STAR.rise * (2 / 3), Math.sqrt(Math.PI) * STAR.r], faces: [F('rough'), F('rough', 2 * STAR.door * STAR.doorH, 21 * 10), F('polished'), F('polished', 5, Math.PI * STAR.r ** 2), F('polished'), F('polished')], rough: 0.35, clutter: 70, carved: 1.5 },
    // open air: a floor underfoot and nothing else to answer
    { id: 'rim', size: [160, 60, 160], faces: [F('open', 1), F('open', 1), F('rough'), F('open', 1), F('open', 1), F('open', 1)], rough: 0.5, clutter: 0, carved: 1 },
  ]
}

const OPEN: RoomId[] = ['cleft', 'court', 'stepwell', 'rim', 'colossus']
/** Which room's answer is heard at a point: the rotunda is its own room, and high above an open room is open air. */
export const roomAt = (zone: ZoneId, x: number, y = 0): RoomId => (zone === 'marble' && x < MARBLE.x1 ? 'rotunda' : y > 14 && OPEN.includes(zone) ? 'rim' : zone)

const rng = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }

export const BIN = 0.01
export interface Early { t: number; dir: [number, number, number]; gain: number[] }
export interface Answer { /** loudness squared per bin and band, relative to the same sound heard at one metre */ late: Float32Array[]; early: Early[]; t60: number[]; seconds: number }

/** Follow the rays. Hands the thread back every few milliseconds, so it can run while someone is walking. */
export async function trace(r: Room, max = 8, rays = 1400, rest: () => Promise<void> = async () => {}): Promise<Answer> {
  const rnd = rng(r.size[0] * 1000 + r.size[2]), bins = Math.ceil(max / BIN), E = BANDS.map(() => new Float32Array(bins)), S = r.size, V = S[0] * S[1] * S[2]
  const late = BANDS.map(() => new Float32Array(bins)), keep = r.faces.map((f) => ABSORB[f.skin].map((a) => (1 - Math.min(1, a * r.carved)) * (f.skin === 'open' ? 0 : 1))), ck = ABSORB.rough.map((a) => 1 - a * 1.2)
  const p = [0, 0, 0], d = [0, 0, 0], e = new Float64Array(6)
  let mark = now()
  for (let k = 0; k < rays; k++) {
    if (now() - mark > 4) { await rest(); mark = now() }
    p[0] = S[0] * (0.2 + 0.6 * rnd()); p[1] = Math.min(1.6, S[1] / 2); p[2] = S[2] * (0.2 + 0.6 * rnd())
    const z = 2 * rnd() - 1, a = 2 * Math.PI * rnd(), q = Math.sqrt(1 - z * z); d[0] = q * Math.cos(a); d[1] = z; d[2] = q * Math.sin(a); e.fill(1 / rays)
    let t = 0, bounces = 0
    while (t < max) {
      let s = Infinity, ax = 0; for (let i = 0; i < 3; i++) { const v = d[i] > 1e-6 ? (S[i] - p[i]) / d[i] : d[i] < -1e-6 ? -p[i] / d[i] : Infinity; if (v < s) { s = v; ax = i } }
      const c = r.clutter ? -Math.log(1 - rnd()) * r.clutter : Infinity, inner = c < s; if (inner) s = c
      const t1 = t + s / C, b0 = Math.floor(t / BIN), b1 = Math.min(bins - 1, Math.floor(t1 / BIN))
      for (let b = b0; b <= b1; b++) { const part = (Math.min(t1, (b + 1) * BIN) - Math.max(t, b * BIN)) / BIN; if (part > 0) for (let i = 0; i < 6; i++) { E[i][b] += e[i] * part; if (bounces > 2 || inner) late[i][b] += e[i] * part } }
      for (let i = 0; i < 6; i++) e[i] *= Math.exp(-AIR[i] * s)
      for (let i = 0; i < 3; i++) p[i] = Math.min(S[i], Math.max(0, p[i] + d[i] * s)); t = t1; bounces++
      if (inner) { for (let i = 0; i < 6; i++) e[i] *= ck[i]; const y = 2 * rnd() - 1, g = 2 * Math.PI * rnd(), h = Math.sqrt(1 - y * y); d[0] = h * Math.cos(g); d[1] = y; d[2] = h * Math.sin(g) }
      else {
        const f = ax * 2 + (d[ax] > 0 ? 1 : 0); if (r.faces[f].skin === 'open' || rnd() < r.faces[f].open) break
        for (let i = 0; i < 6; i++) e[i] *= keep[f][i]
        const sg = d[ax] > 0 ? -1 : 1
        if (rnd() < r.rough) { const u = rnd(), g = 2 * Math.PI * rnd(), h = Math.sqrt(u); d[ax] = sg * Math.sqrt(1 - u); d[(ax + 1) % 3] = h * Math.cos(g); d[(ax + 2) % 3] = h * Math.sin(g) } else d[ax] = -d[ax]
      }
      if (e[2] * rays < 1e-7) break
    }
  }
  const k = (4 * Math.PI * C * BIN) / V // energy held in the room -> loudness squared against one metre
  for (const b of late) for (let i = 0; i < bins; i++) b[i] *= k
  const t60 = E.map(decay); let end = 0; for (const t of t60) end = Math.max(end, t)
  return { late, early: images(r), t60, seconds: Math.min(max, Math.max(0.25, end)) }
}
const now = () => (typeof performance === 'undefined' ? 0 : performance.now())

/** Seconds to fall 60 dB, from the slope between -5 and -25 dB of the backward-summed energy. */
export function decay(e: ArrayLike<number>, _i?: number, _a?: unknown, bin = BIN): number {
  const n = e.length, s = new Float64Array(n); let q = 0; for (let i = n - 1; i >= 0; i--) { q += e[i]; s[i] = q }
  if (!q) return 0
  let sx = 0, sy = 0, sxx = 0, sxy = 0, m = 0; for (let i = 0; i < n; i++) { const y = 10 * Math.log10(s[i] / q + 1e-30); if (y > -5) continue; if (y < -25) break; const x = i * bin; sx += x; sy += y; sxx += x * x; sxy += x * y; m++ }
  if (m < 3) { let i = 0; while (i < n && s[i] / q > 1e-2) i++; return i * bin * 3 }
  return -60 / ((m * sxy - sx * sy) / (m * sxx - sx * sx))
}

/** First and second reflections, exact: mirror images of a sound four metres in front of someone near the middle of the floor. */
export function images(r: Room): Early[] {
  const S = r.size, me = [S[0] * 0.46, Math.min(1.66, S[1] / 2), S[2] * 0.55], src = [me[0], Math.min(1.2, S[1] / 2), Math.max(0.6, me[2] - Math.min(4, S[2] * 0.3))], out: Early[] = []
  const axis = (i: number) => [-2, -1, 0, 1, 2].map((n) => ({ n: Math.abs(n), at: n % 2 ? (n + 1) * S[i] - src[i] : n * S[i] + src[i], lo: n < 0 ? Math.ceil(-n / 2) : Math.floor(n / 2), hi: n > 0 ? Math.ceil(n / 2) : Math.floor(-n / 2) }))
  for (const x of axis(0)) for (const y of axis(1)) for (const z of axis(2)) {
    const n = x.n + y.n + z.n; if (n < 1 || n > 2) continue
    const v = [x.at - me[0], y.at - me[1], z.at - me[2]], L = Math.hypot(v[0], v[1], v[2]), hits = [x.lo, x.hi, y.lo, y.hi, z.lo, z.hi]
    const gain = BANDS.map((_, b) => { let g = (1 / (L * L)) * Math.exp(-AIR[b] * L); hits.forEach((h, f) => { for (let q = 0; q < h; q++) g *= r.faces[f].skin === 'open' ? 0 : (1 - ABSORB[r.faces[f].skin][b]) * (1 - r.faces[f].open) * (1 - r.rough) }); return Math.sqrt(g) })
    if (gain[2] > 1e-5) out.push({ t: L / C, dir: [v[0] / L, v[1] / L, v[2] / L], gain })
  }
  return out.sort((a, b) => a.t - b.t)
}

/* ------------------------------------------------------------------ how sound travels between rooms */

export interface Portal { a: RoomId; b: RoomId; p: [number, number, number]; area: number }
export const PORTALS: Portal[] = [
  { a: 'cleft', b: 'court', p: [0, 4, CLEFT.z1], area: 60 },
  { a: 'court', b: 'sanctum', p: [0, 2, MONO.z + MONO.half - 2], area: 2 * MONO.doorW * MONO.doorH },
  { a: 'court', b: 'hall', p: [0, 3.2, (HALL.z0 - COURT.z) / 2], area: 70 },
  { a: 'hall', b: 'stepwell', p: [0, 3, (HALL.z1 + WELL.zc + WELL.half) / 2], area: 42 },
  { a: 'court', b: 'nave', p: [(COURT.x + NAVE.x0) / 2, 2.4, NAVE.zc], area: 20 },
  { a: 'court', b: 'marble', p: [-(COURT.x - MARBLE.x0) / 2, 2.6, MARBLE.zc], area: 30 },
  { a: 'court', b: 'workshop', p: [(COURT.x + SIDE.x0) / 2, 2.4, SIDE.zc], area: 17 },
  { a: 'court', b: 'bazaar', p: [-(COURT.x + SIDE.x0) / 2, 2.4, SIDE.zc], area: 17 },
  { a: 'stepwell', b: 'frieze', p: [(WELL.half + FRIEZE.x0) / 2, 2.3, FRIEZE.zc], area: 2 * FRIEZE.door * FRIEZE.doorH },
  { a: 'frieze', b: 'colossus', p: [(FRIEZE.x1 + COLOSSUS.x0) / 2, 3.5, FRIEZE.zc], area: 2 * FRIEZE.gate * FRIEZE.gateH },
  { a: 'stepwell', b: 'star', p: [(STAR.x + STAR.r - WELL.half) / 2, 2.3, STAR.zc], area: 2 * STAR.door * STAR.doorH },
  { a: 'marble', b: 'rotunda', p: [MARBLE.x1, 4, MARBLE.zc], area: 2 * MARBLE.half * MARBLE.h },
  { a: 'court', b: 'rim', p: [(RIM.x0 + RIM.x1) / 2, RIM.y + 1, COURT.z], area: 400 },
]
/** The doorways between two rooms, in order. The plan is a tree, so there is one way. */
export function way(from: RoomId, to: RoomId, seen: RoomId[] = []): Portal[] | null {
  if (from === to) return []
  for (const q of PORTALS) { const n = q.a === from ? q.b : q.b === from ? q.a : null; if (!n || seen.includes(n)) continue; const w = way(n, to, [...seen, from]); if (w) return [q, ...w] }
  return null
}
export interface Heard { /** direction it seems to come from */ at: [number, number, number]; dist: number; /** decibels lost round corners, low and high */ low: number; high: number; /** how strongly it feeds this room's echo, against its own loudness at one metre */ send: number }

/**
 * What reaches a listener: straight on in the same room; otherwise round the doorways, each corner taking more from the
 * high notes than the low (Maekawa's screen formula on the extra distance walked by the sound).
 */
export function hear(me: [number, number, number], room: RoomId, src: [number, number, number], home: RoomId): Heard | null {
  const D = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), direct = D(me, src)
  if (room === home) return { at: src, dist: direct, low: 0, high: 0, send: 1 }
  if (room === 'rim') { // from above: straight across the open country, bent over whatever rock stands in between
    if (!OPEN.includes(home)) return null
    let over = 0; for (let k = 1; k < 32; k++) { const u = k / 32, x = me[0] + (src[0] - me[0]) * u, z = me[2] + (src[2] - me[2]) * u, q = MEANT.zoneAt(x, z), top = OPEN.includes(q) ? MEANT.groundY(x, z) : mountainY(x, z), e = top - (me[1] + (src[1] - me[1]) * u); if (e > 0) over = Math.max(over, Math.hypot(u * direct, e) + Math.hypot((1 - u) * direct, e) - direct) }
    const cut = (f: number) => Math.min(30, 10 * Math.log10(1 + (40 * over * f) / C)); return { at: src, dist: direct + over, low: cut(250) * 0.6, high: cut(4000), send: 1 / direct }
  }
  const w = way(room, home); if (!w) return null
  // pass each doorway where the straight line would cross it, or at its nearest edge
  let L = 0, from: number[] = me; const pts = w.map((q, i) => {
    const n = q.b === 'nave' || q.b === 'marble' || q.b === 'rotunda' || q.b === 'frieze' || q.b === 'colossus' || q.b === 'star' ? 0 : 2, side = 2 - n, half = Math.sqrt(q.area) * 0.45, to = w[i + 1]?.p ?? src, u = Math.min(1, Math.max(0, (q.p[n] - from[n]) / (to[n] - from[n] || 1))), p = [...q.p] as [number, number, number]
    p[side] += Math.max(-half, Math.min(half, from[side] + (to[side] - from[side]) * u - p[side])); p[1] = Math.max(0.5, Math.min(2 * half, from[1] + (to[1] - from[1]) * u)); from = p; return p
  }); from = me
  for (const p of pts) { L += D(from, p); from = p }
  const last = D(from, src); L += last
  const N = (f: number) => (2 * Math.max(0, L - direct)) / (C / f), loss = (f: number) => Math.min(30, 10 * Math.log10(1 + 20 * N(f)))
  // a stone wall between rooms never lets more through than the doorway does
  let narrow = 0; for (let i = 1; i < w.length; i++) narrow += Math.max(0, 10 * Math.log10((2 * Math.PI * D(pts[i - 1], pts[i]) ** 2) / w[i].area) * 0.25)
  narrow *= Math.min(1, Math.max(0, L - direct) / 3) // in clear line of sight a doorway takes nothing
  const low = Math.min(40, loss(250) * 0.6 + narrow), high = Math.min(60, loss(4000) + narrow)
  return { at: pts[0], dist: Math.max(1, L), low, high, send: Math.sqrt(w[0].area / (4 * Math.PI)) / Math.max(1, L - D(me, pts[0])) }
}
