/**
 * How each room answers a sound, worked out from its real size (plan.ts) rather than picked by ear.
 * Rays are followed through a box the size of the room; rock, water and openings each take their share per octave,
 * so an open court comes out dry and a sealed nave rings, without anyone deciding it. No DOM, no Web Audio.
 */
import { azimuth, outline, polar, rad, starPoints } from '../world/outline'
import { ANTE, C1, CELL, CLEFT, COLOSSUS, COURT, fold, FOLDS, FRIEZE, HALL, inWing, MARBLE, MONO, NAVE, NORTH_DOORS, NORTH_ROOMS, OPEN_POINTS, PILLARS, portal, RIM, RING, SIDE, STAIRS, STAR, STREET, WELL, WING_SKY, cleftHalf, cleftX, MEANT, mountainY, type ZoneId } from '../world/plan'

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

/** How wide a bay of the Upper Walk opens to the court. */
const wideOf = (az: number) => { const { edge } = fold(az); return edge.reduce((l, p, i) => (i ? l + Math.hypot(p[0] - edge[i - 1][0], p[1] - edge[i - 1][1]) : 0), 0) }
export function rooms(): Room[] {
  let w = 0, h = 0, n = 0
  for (let z = CLEFT.end + 2; z < CLEFT.z0 - 14; z += 2, n++) { w += 2 * cleftHalf(z); h += mountainY(cleftX(z) + cleftHalf(z) + 2, z) - MEANT.groundY(0, z) }
  w /= n; h /= n
  const star = starPoints(C1, COURT.r, COURT.turns), cx = Math.sqrt(Math.abs(star.reduce((a, [x, z], i) => { const [u, v] = star[(i + 1) % star.length]; return a + x * v - u * z }, 0)) / 2), side = cx * COURT.wall
  const L = CLEFT.z0 - CLEFT.end, below = OPEN_POINTS.reduce((a, az) => a + portal(az).w * portal(az).h, 0), above = OPEN_POINTS.reduce((a, az) => a + portal(az).w * portal(az).up, 0) + FOLDS.reduce((a, az) => a + wideOf(az) * 4.6, 0), round = Math.PI * (RING.r0 + RING.r1), rw = RING.r1 - RING.r0, hd = Math.sqrt(Math.PI) * HALL.r, hh = HALL.h + (2 * Math.PI * HALL.dome.r ** 2 * (HALL.dome.top - HALL.h)) / 3 / (hd * hd) // a square of the drum's floor, the dome's air spread over it
  const nl = NAVE.x1 - NAVE.x0, nw = 2 * NAVE.half, nh = NAVE.spring + (NAVE.col * Math.PI) / 4 // the barrel's mean height
  const ml = (((MARBLE.a1 - MARBLE.a0) * Math.PI) / 180) * ((MARBLE.r0 + MARBLE.r1) / 2), mw = MARBLE.r1 - MARBLE.r0, rs = Math.sqrt(Math.PI) * MARBLE.domeR, rh = MARBLE.h + MARBLE.domeR * (2 / 3)
  const ww = Math.sqrt(Math.PI) * WELL.r1, wh = WELL.wall + (WELL.tiers * WELL.tierH) / 3
  const fl = rad(FRIEZE.a1 - FRIEZE.a0) * ((FRIEZE.r0 + FRIEZE.r1) / 2), fw = FRIEZE.r1 - FRIEZE.r0, cl = COLOSSUS.x1 - COLOSSUS.x0, cw = 2 * COLOSSUS.half
  /** A court open to the sky: as long and wide as a box of the same floor, with walls as high as the rock that stands round it, as far as that answers. */
  const court = (id: 'dawn' | 'moon' | 'quarry' | 'lotus', l: number, wall: number): Room => { const p = outline(NORTH_ROOMS.find((r) => r.id === id)!.shape).rings()[0], area = Math.abs(p.reduce((a, [x, z], i) => { const [u, v] = p[(i + 1) % p.length]; return a + x * v - u * z }, 0)) / 2, w = area / l, holes = NORTH_DOORS.filter((d) => d.a === id || d.b === id).reduce((a, d) => a + d.w * d.h!, 0) / 2, wet = id === 'dawn' || id === 'moon' ? 'water' : 'rough'; return { id, size: [l, wall, w], faces: [F('rough', holes, w * wall), F('rough', holes, w * wall), F(wet), F('open', 1), F('rough'), F('rough')], rough: 0.8, clutter: id === 'quarry' ? 30 : 0, carved: 1.3 } }
  return [
    { id: 'cleft', size: [w, h, L], faces: [F('rough'), F('rough'), F('rough'), F('open', 1), F('rough', 1), F('rough', 1)], rough: 0.8, clutter: 0, carved: 1.3 },
    // a star's folds send every sound somewhere else: a square of the same floor, its walls rough and pierced all round, below and above
    { id: 'court', size: [cx, COURT.wall, cx], faces: [F('rough', (below + above) / 4, side), F('rough', (below + above) / 4, side), F('rough'), F('open', 1), F('rough', (below + above) / 4, side), F('rough', (below + above) / 4, side)], rough: 0.85, clutter: (cx * cx) / (2 * MONO.half * 1.27), carved: 1.25 },
    // the galleries rolled out straight: as long as they are round, open to the court on one side
    { id: 'ring', size: [rw, RING.h, round], faces: [F('rough', below, round * RING.h), F('rough', 70, round * RING.h), F('polished'), F('rough'), F('rough'), F('rough')], rough: 0.6, clutter: 0, carved: 1.3 },
    { id: 'upper', size: [rw, RING.uh, round], faces: [F('rough', above, round * RING.uh), F('rough', Math.PI * NAVE.windowR ** 2, round * RING.uh), F('polished'), F('rough'), F('rough'), F('rough')], rough: 0.6, clutter: 0, carved: 1.3 },
    { id: 'sanctum', size: [2 * MONO.cella, MONO.cellaH, 2 * MONO.cella], faces: [F('rough'), F('rough'), F('polished'), F('rough'), F('rough'), F('rough', 2 * MONO.doorW * MONO.doorH, 2 * MONO.cella * MONO.cellaH)], rough: 0.3, clutter: 0, carved: 1.3 },
    { id: 'hall', size: [hd, hh, hd], faces: [F('rough', 66, hd * hh), F('rough', 66, hd * hh), F('polished'), F('rough', HALL.wells.length * (2 * HALL.wellHalf) ** 2, hd * hd), F('rough', 38, hd * hh), F('rough', 45, hd * hh)], rough: 0.5, clutter: (hd * hd) / (PILLARS.length * 2.1 * 1.27), carved: 1.35 },
    { id: 'nave', size: [nl, nh, nw], faces: [F('rough', 20 + Math.PI * NAVE.windowR ** 2, nw * nh), F('rough'), F('polished'), F('rough'), F('rough'), F('rough')], rough: 0.35, clutter: (nl * nw) / (28 * 1.24), carved: 1.35 },
    { id: 'marble', size: [ml, MARBLE.h, mw], faces: [F('polished', 1), F('polished', 30, mw * MARBLE.h), F('polished'), F('polished', MARBLE.slot * ml, ml * mw), F('polished'), F('polished')], rough: 0.2, clutter: 60, carved: 1.1 },
    ...(['workshop', 'bazaar'] as const).map((id): Room => { const l = SIDE.x1 - SIDE.x0, w = 2 * SIDE.half, h = id === 'bazaar' ? SIDE.h + STREET.rise : 10.5, sky = WING_SKY[id].reduce((a, [, , p, q]) => a + 4 * p * q, 0), d = 2 * SIDE.door * SIDE.doorH, skin = id === 'bazaar' ? 'polished' : 'rough'; return { id, size: [l, h, w], faces: [F(skin, d, w * h), F(skin), F('rough'), F('rough', sky, l * w), F(skin), F(skin)], rough: id === 'bazaar' ? 0.3 : 0.7, clutter: 45, carved: 1.2 } }),
    { id: 'rotunda', size: [rs, rh, rs], faces: [F('polished'), F('polished', mw * MARBLE.h, rs * rh), F('polished'), F('polished', 7, rs * rs), F('polished'), F('polished')], rough: 0.25, clutter: 80, carved: 1.15 },
    { id: 'stepwell', size: [ww, wh, ww], faces: [F('rough'), F('rough'), F('water'), F('open', 1), F('rough'), F('rough', 42, ww * wh)], rough: 0.8, clutter: 0, carved: 1.3 },
    { id: 'frieze', size: [fl, FRIEZE.h, fw], faces: [F('rough'), F('rough', 20, fw * FRIEZE.h), F('polished'), F('rough', 2 * FRIEZE.sky.half * (fl - FRIEZE.bays * FRIEZE.sky.rib), fl * fw), F('rough', 31, fl * FRIEZE.h), F('rough')], rough: 0.55, clutter: 90, carved: 1.5 },
    { id: 'colossus', size: [cl, 13, cw], faces: [F('rough', 39, cw * 13), F('rough'), F('rough'), F('open', 1), F('rough'), F('rough')], rough: 0.7, clutter: 60, carved: 1.3 },
    { id: 'star', size: [Math.sqrt(Math.PI) * STAR.r, STAR.h + STAR.rise * (2 / 3), Math.sqrt(Math.PI) * STAR.r], faces: [F('rough'), F('rough', 2 * STAR.door * STAR.doorH, 21 * 10), F('polished'), F('polished', 5, Math.PI * STAR.r ** 2), F('polished'), F('polished')], rough: 0.35, clutter: 70, carved: 1.5 },
    court('dawn', 78, 12), court('moon', 78, 12), court('quarry', 40, 11), court('lotus', 24, 11),
    { id: 'cells', size: [CELL.w, CELL.h, CELL.r1 - CELL.r0], faces: [F('rough'), F('rough'), F('rough'), F('rough'), F('rough'), F('rough', CELL.door * CELL.doorH, CELL.w * CELL.h)], rough: 0.5, clutter: 0, carved: 1.2 },
    { id: 'ante', size: [Math.sqrt(2.83) * ANTE.r, 5.7, Math.sqrt(2.83) * ANTE.r], faces: [F('rough', 20, 48), F('rough', 25, 48), F('polished'), F('rough'), F('rough', 14, 48), F('rough')], rough: 0.4, clutter: 0, carved: 1.3 },
    // open air: a floor underfoot and nothing else to answer
    { id: 'rim', size: [160, 60, 160], faces: [F('open', 1), F('open', 1), F('rough'), F('open', 1), F('open', 1), F('open', 1)], rough: 0.5, clutter: 0, carved: 1 },
  ]
}

const OPEN: RoomId[] = ['cleft', 'court', 'stepwell', 'rim', 'colossus', 'dawn', 'moon', 'quarry', 'lotus']
/** Which room's answer is heard at a point: the rotunda is its own room, the terrace on the tower stands in the court's air, and high above an open room is open air. */
export const roomAt = (zone: ZoneId, x: number, z: number, y = 0): RoomId => (zone === 'marble' && Math.hypot(x - MARBLE.domeX, z - MARBLE.domeZ) < MARBLE.domeR + 0.5 ? 'rotunda' : zone === 'upper' && Math.hypot(x - C1[0], z - C1[1]) < RING.r0 - 1 ? (y > 14 ? 'rim' : 'court') : y > 14 && OPEN.includes(zone) ? 'rim' : zone)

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

type V3 = [number, number, number]
export interface Portal { a: RoomId; b: RoomId; /** its middle */ p: V3; area: number; /** which way one goes through it, on the plan, one metre long */ n: readonly [number, number]; /** the floor under it */ y: number }
const EAST = [1, 0] as const, NORTH = [0, -1] as const, out = (az: number) => polar([0, 0], 1, az)
const roomOf = (id: string): RoomId => (id === 'dome' ? 'rotunda' : id.startsWith('cell') ? 'cells' : (id as ZoneId))
const gate = (a: RoomId, b: RoomId, [x, z]: readonly [number, number], n: readonly [number, number], up: number, area: number, y = 0): Portal => ({ a, b, p: [x, y + up, z], area, n, y })
export const PORTALS: Portal[] = [
  gate('cleft', 'ring', [0, CLEFT.end], NORTH, 2.6, 26),
  gate('court', 'sanctum', [0, MONO.z + MONO.half - 2], NORTH, 2, 2 * MONO.doorW * MONO.doorH),
  ...OPEN_POINTS.flatMap((az) => { const q = portal(az); return [gate('court', 'ring', polar(C1, 42, az), out(az), q.h / 2, q.w * q.h), gate('court', 'upper', polar(C1, 42, az), out(az), q.up / 2, q.w * q.up, RING.up)] }),
  ...FOLDS.map((az) => gate('court', 'upper', polar(C1, 37.2, az), out(az), 2, wideOf(az) * 4.6, RING.up)),
  ...STAIRS.filter((s) => s.a === 'ring').map((s) => gate('ring', 'upper', s.c, out(azimuth(C1, s.c)), RING.up / 2, 2.5)),
  // every door of the northern half, and of the courts beside the wings
  ...NORTH_DOORS.map((d) => { const l = Math.hypot(d.q[0] - d.p[0], d.q[1] - d.p[1]); return gate(roomOf(d.a), roomOf(d.b), [(d.p[0] + d.q[0]) / 2, (d.p[1] + d.q[1]) / 2], [(d.q[0] - d.p[0]) / l, (d.q[1] - d.p[1]) / l], d.h! / 2, d.w * d.h!) }),
  gate('ring', 'nave', [(47 + NAVE.x0) / 2, NAVE.zc], EAST, 2.4, 20), gate('upper', 'nave', [NAVE.x0 - 1, NAVE.zc], EAST, NAVE.windowY - RING.up, Math.PI * NAVE.windowR ** 2, RING.up),
  gate('ring', 'marble', polar(C1, 52.5, 270), EAST, 2.6, 30), gate('bazaar', 'marble', inWing('bazaar', 60.5, 12), out(SIDE.bazaar + 90), 2.3, 13.8),
  gate('ring', 'workshop', inWing('workshop', 51.3), out(SIDE.workshop), 2.4, 17), gate('ring', 'bazaar', inWing('bazaar', 51.3), out(SIDE.bazaar), 2.4, 17),
  gate('marble', 'rotunda', [MARBLE.domeX - 1.6, MARBLE.domeZ + MARBLE.domeR - 1], NORTH, 4, 66),
  gate('court', 'rim', [(RIM.x0 + RIM.x1) / 2, C1[1] + 38], NORTH, 1, 400, RIM.y),
]
const D = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
/** Metres from place to place within one room: round a gallery, straight across any other. */
const within = (room: RoomId, a: V3, b: V3) => { if (room !== 'ring' && room !== 'upper') return D(a, b); const t = Math.abs(((azimuth(C1, [b[0], b[2]]) - azimuth(C1, [a[0], a[2]]) + 540) % 360) - 180); return t < 25 ? D(a, b) : ((t * Math.PI) / 180) * RING.r0 }
/** From every doorway to every other, the shortest way: how far, and the next doorway on it. */
const REACHES = (() => {
  const n = PORTALS.length, far = PORTALS.map((p, i) => PORTALS.map((q, j) => (i === j ? 0 : Math.min(...[p.a, p.b].filter((r) => r === q.a || r === q.b).map((r) => within(r, p.p, q.p)), Infinity)))), next = far.map((l) => l.map((d, j) => (d < Infinity ? j : -1)))
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (far[i][k] + far[k][j] < far[i][j]) { far[i][j] = far[i][k] + far[k][j]; next[i][j] = next[i][k] }
  return { far, next }
})()
/** The doorways between two rooms, in order. Most rooms have several, so it is the shortest way from one place to the other that counts. */
export function way(from: RoomId, to: RoomId, me?: V3, src?: V3): Portal[] | null {
  if (from === to) return []
  let best = Infinity, at: [number, number] | null = null
  PORTALS.forEach((p, i) => { if (p.a !== from && p.b !== from) return; const d = me ? within(from, me, p.p) : 0; PORTALS.forEach((q, j) => { if (q.a !== to && q.b !== to) return; const l = d + REACHES.far[i][j] + (src ? within(to, q.p, src) : 0); if (l < best) { best = l; at = [i, j] } }) })
  if (!at) return null
  const [first, j] = at as [number, number], l = [PORTALS[first]]; let i = first; while (i !== j) { i = REACHES.next[i][j]; l.push(PORTALS[i]) } return l
}
export interface Heard { /** direction it seems to come from */ at: [number, number, number]; dist: number; /** decibels lost round corners, low and high */ low: number; high: number; /** how strongly it feeds this room's echo, against its own loudness at one metre */ send: number }

/**
 * What reaches a listener: straight on in the same room; otherwise round the doorways, each corner taking more from the
 * high notes than the low (Maekawa's screen formula on the extra distance walked by the sound).
 */
export function hear(me: V3, room: RoomId, src: V3, home: RoomId): Heard | null {
  const direct = D(me, src)
  if (room === home) return { at: src, dist: direct, low: 0, high: 0, send: 1 }
  if (room === 'rim') { // from above: straight across the open country, bent over whatever rock stands in between
    if (!OPEN.includes(home)) return null
    let over = 0; for (let k = 1; k < 32; k++) { const u = k / 32, x = me[0] + (src[0] - me[0]) * u, z = me[2] + (src[2] - me[2]) * u, q = MEANT.zoneAt(x, z), top = OPEN.includes(q) ? MEANT.groundY(x, z) : mountainY(x, z), e = top - (me[1] + (src[1] - me[1]) * u); if (e > 0) over = Math.max(over, Math.hypot(u * direct, e) + Math.hypot((1 - u) * direct, e) - direct) }
    const cut = (f: number) => Math.min(30, 10 * Math.log10(1 + (40 * over * f) / C)); return { at: src, dist: direct + over, low: cut(250) * 0.6, high: cut(4000), send: 1 / direct }
  }
  const w = way(room, home, me, src); if (!w) return null
  // pass each doorway where the straight line would cross it, or at its nearest edge
  let L = 0, from: number[] = me; const pts = w.map((q, i) => {
    const [u, v] = q.n, half = Math.sqrt(q.area) * 0.45, to = w[i + 1]?.p ?? src, off = (a: number[]) => (a[0] - q.p[0]) * u + (a[2] - q.p[2]) * v, side = (a: number[]) => (a[2] - q.p[2]) * u - (a[0] - q.p[0]) * v, d = off(from) - off(to), k = Math.min(1, Math.max(0, off(from) / (d || 1)))
    const s = Math.max(-half, Math.min(half, side(from) + (side(to) - side(from)) * k)), p: V3 = [q.p[0] - v * s, Math.max(q.y + 0.5, Math.min(q.y + 2 * half, from[1] + (to[1] - from[1]) * k)), q.p[2] + u * s]; from = p; return p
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
