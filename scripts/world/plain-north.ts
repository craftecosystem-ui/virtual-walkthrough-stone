/** The northern half of the plan in plain volumes: what plain.ts cuts and leaves standing in the hall, the moon courts, the Descent, the reliefs, the Dark Room, the Colossus's court, the Quarry and the Lotus Court. No carving: only what gives a room its shape and size. */
import { azimuth, block, box, disc, outline, polar, rad, type Pt, type Shape } from '../../src/stone/world/outline'
import * as P from '../../src/stone/world/plan'

type High = (x: number, z: number) => number
interface Tools {
  cut(zone: P.ZoneId, shape: Shape, lo: number | High, hi: number | High, o?: { bent?: boolean }): void
  put(zone: P.ZoneId, shape: Shape, lo: number | High, hi: number | High, kind?: number, bent?: boolean): void
  SKY: number; KIND: { floor: number; pillar: number; tower: number; bridge: number; work: number }
}
/** Rooms that plain.ts leaves to this file: their ceilings or floors are not one height. */
export const OWN = new Set(['hall', 'stepwell', 'flight', 'ledge', 'colossus', 'star'])
/** An arch over a strip: straight sides, a round head. `m` is the middle, `u` the way across. */
const arched = (m: Pt, u: Pt, half: number, top: number, rise = half): High => (x, z) => { const q = Math.min(1, Math.abs((x - m[0]) * u[0] + (z - m[1]) * u[1]) / half); return top - rise + rise * Math.sqrt(1 - q * q) }

export function north({ cut, put, SKY, KIND }: Tools) {
  const onH = (r: number, a: number) => polar(P.CH, r, a), on2 = (r: number, a: number) => polar(P.C2, r, a), across = (a: number): Pt => [Math.cos(rad(a)), Math.sin(rad(a))]
  const rooms = P.LAYOUT.rooms.filter((r) => !r.within).map((r) => ({ id: r.id, out: outline(r.shape) })), doors = P.MUSEUM.spaces.filter((s) => s.kind !== 'room')
  /** Blind arches sunk into a wall, wherever the rock behind is thick enough and no door, bench or stand is near. */
  const niche = (zone: P.ZoneId, id: string, foot: Pt, a: number, half: number, top: number, deep: number, sill = 0) => {
    const back: Pt = polar(foot, deep, a), u = across(a), l = [-half, 0, half].map((q): Pt => [back[0] + u[0] * q, back[1] + u[1] * q])
    if (l.some((p) => rooms.some((r) => r.id !== id && r.out.holds(...p, -1.25)) || doors.some((d) => d.out.holds(...p, -1.3)))) return
    if (sill < 1 && [...P.SLOTS, ...P.STATIONS].some((s) => Math.hypot(s.x - foot[0], s.z - foot[1]) < half + s.r - 0.6)) return
    cut(zone, { k: 'strip', p: polar(foot, -0.4, a), q: back, w: 2 * half }, sill, arched(foot, u, half, top), { bent: true })
  }

  /** A small arch high in the wall of an open court, where the wall goes on well above it. */
  const high = (zone: P.ZoneId, foot: Pt, a: number, half: number, y0: number, y1: number) => { if (P.mountainY(...polar(foot, 0.8, a)) > y1 + 1.4) cut(zone, { k: 'strip', p: polar(foot, -0.4, a), q: polar(foot, 0.7, a), w: 2 * half }, y0, arched(foot, across(a), half, y1), { bent: true }) }

  /** A square hollow a block was taken from. */
  const bite = (zone: P.ZoneId, foot: Pt, a: number, half: number, y0: number, y1: number, deep: number) => {
    const u = across(a), back = polar(foot, deep, a), l = [-half, 0, half].map((q): Pt => [back[0] + u[0] * q, back[1] + u[1] * q])
    if (l.some((p) => rooms.some((r) => r.id !== zone && r.out.holds(...p, -1.25)) || doors.some((d) => d.out.holds(...p, -0.7)) || P.mountainY(...p) < y1 + 1.4)) return
    cut(zone, { k: 'strip', p: polar(foot, -0.35, a), q: back, w: 2 * half }, y0, y1)
  }

  /* ---- the hall: a drum, a dome of courses, wells of light, screens towards both moons */
  const H = P.HALL
  cut('hall', { k: 'circle', c: P.CH, r: H.r }, 0, H.h); for (const [r, up] of P.DOME_COURSES) cut('hall', { k: 'circle', c: P.CH, r }, H.h - 0.1, up)
  H.wells.forEach(([x, z]) => { const a = azimuth(P.CH, [x, z]), r = Math.hypot(x - P.CH[0], z - P.CH[1]); cut('hall', { k: 'strip', p: onH(r - H.wellHalf, a), q: onH(r + H.wellHalf, a), w: 2 * H.wellHalf }, H.h - 0.1, SKY) })
  for (const j of P.JALIS) {
    const u = across(j.az), m: Pt = [j.at[0], j.at[2]], strip = (r: number, q: number, w: number, deep: number): Shape => { const p = onH(r, j.az), c: Pt = [p[0] + u[0] * q, p[1] + u[1] * q]; return { k: 'strip', p: polar(c, -deep / 2, j.az), q: polar(c, deep / 2, j.az), w } }
    cut('hall', { k: 'strip', p: onH(H.r - 0.4, j.az), q: onH(H.r + P.JALI.deep + 0.2, j.az), w: 2 * j.half }, P.JALI.y0, arched(m, u, j.half, j.y1, 1.1), { bent: true })
    const n = Math.round((2 * j.half) / P.JALI.pitch); for (let i = 1; i < n; i++) put('hall', strip(H.r + 1.2, -j.half + (2 * j.half * i) / n, 0.13, 0.14), P.JALI.y0, j.y1, KIND.bridge)
    for (let y = P.JALI.y0 + P.JALI.pitch * 0.7; y < j.y1; y += P.JALI.pitch) put('hall', strip(H.r + 1.2, 0, 2 * j.half, 0.14), y - 0.065, y + 0.065, KIND.bridge)
  }
  // blind arches between the stands along the wall, and on the drum's outer face, towards the courts
  for (let k = 0; k < 48; k++) { const a = k * 7.5; if (P.JALIS.some((j) => Math.abs(((a - j.az + 540) % 360) - 180) < 6.5)) continue; niche('hall', 'hall', onH(H.r, a), a, 1.05, 6.4, 0.6, 0.5); if (Math.abs(((a + 180) % 180) - 90) < 50) niche(a < 180 ? 'dawn' : 'moon', a < 180 ? 'dawn' : 'moon', onH(30, a), a + 180, 1.05, 5.8, 0.6, 0.5) }
  P.PILLARS.forEach((p, i) => { const turned = (h: number): Shape => ({ k: 'poly', p: [45, 135, 225, 315].map((a) => polar(p, h * Math.SQRT2, a + (P.PILLAR_TURN[i] * 180) / Math.PI)) }), eight: Shape = { k: 'poly', p: [...Array(8)].map((_, k) => polar(p, 0.74, 22.5 + k * 45 + (P.PILLAR_TURN[i] * 180) / Math.PI)) }
    put('hall', turned(0.86), 0, 0.55); put('hall', turned(0.72), 0.55, 2.1); put('hall', eight, 2.1, 8.7); put('hall', turned(0.86), 8.7, 9.4); put('hall', turned(1.1), 9.4, 10.2) })
  for (const [, r] of H.rings) put('hall', { k: 'ring', c: P.CH, r0: r - 0.42, r1: r + 0.42 }, 10.2, H.h)
  for (let k = 0; k < 16; k++) put('hall', { k: 'strip', p: onH(8.8, 11.25 + k * 22.5), q: onH(H.r - 0.05, 11.25 + k * 22.5), w: 0.55 }, 10.45, H.h)
  for (const [r, a, b] of [[1, 16.9, 17.5], [0.6, 15.9, 16.9], [0.28, 14.9, 15.9]] as const) put('hall', { k: 'circle', c: P.CH, r }, a, b)

  /* ---- the Descent */
  const W = P.WELL, F = P.FALL, C2 = P.C2
  cut('stepwell', { k: 'ring', c: C2, r0: W.half - 0.05, r1: W.r1 }, 0, W.h); cut('stepwell', { k: 'circle', c: C2, r: W.half }, 0, SKY)
  const fine = { bent: true } // small tiles, for between two flights only slivers of a floor are left
  P.TIERS.forEach((t, i) => cut('stepwell', t, -(i + 1) * W.tierH, 0.01, fine)); cut('stepwell', P.DEEP, W.bed, 0.01, fine); cut('stepwell', P.LANE, W.bed, 0.01, fine)
  const RISE = P.FLIGHT.risers, flight: High = (_, z) => P.wellY(0, z); cut('stepwell', box(-W.stair, P.WELL_STAIR.z1 + 0.2, W.stair, P.WELL_STAIR.z0), flight, 0.01, fine)
  put('stepwell', box(-W.stair, P.WELL_STAIR.z1 + 0.2, W.stair, P.WELL_STAIR.z0), W.bed, flight, KIND.floor, true)
  for (const c of P.CROSSINGS) { put('stepwell', { k: 'poly', p: c.top }, c.y1, c.y0, KIND.pillar); for (let k = 1; k < RISE; k++) { const on = (f: number): Pt => [c.p[0] + (c.q[0] - c.p[0]) * f, c.p[1] + (c.q[1] - c.p[1]) * f]; put('stepwell', { k: 'strip', p: on(k > 1 ? (k - 0.5) / RISE : 0), q: on((k + 0.5) / RISE), w: c.w }, c.y1, c.y0 + ((c.y1 - c.y0) * k) / RISE, KIND.pillar) } }
  for (const [x, z] of P.WELL_COLS) { put('stepwell', disc(x, z, 0.56), 0, 0.5); put('stepwell', disc(x, z, 0.38), 0.5, 6.1); put('stepwell', disc(x, z, 0.54), 6.1, 6.7) }
  P.WELL_COLS.forEach((p, i) => { const q = P.WELL_COLS[(i + 1) % P.WELL_COLS.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > 5) return; const m: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], u: Pt = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; put('stepwell', { k: 'strip', p, q, w: 0.8 }, arched(m, u, l / 2 - 0.05, 8.5, 1.8), W.h, KIND.pillar, true) })
  put('stepwell', { k: 'sector', c: C2, r0: W.half - 0.55, r1: W.half + 0.02, a0: 16.5, a1: 343.5 }, W.h + 0.1, W.h + 0.55)
  for (let k = 0; k < 48; k++) { const a = k * 7.5; if (a > 18 && a < 342) cut('stepwell', { k: 'strip', p: on2(W.half - 0.6, a), q: on2(W.half + 0.6, a), w: 2.6 }, W.h + 1.6, arched(C2, across(a), 1.3, W.h + 5.4), { bent: true }); if (!(a > 262 && a < 340)) niche('stepwell', 'stepwell', on2(W.r1, a), a, 1.15, 5.2, 0.75, 0.5) }
  // the ledge over the cloister, its two piers and the tongue that parts the fall
  const ledge = outline(P.LAYOUT.rooms.find((r) => r.id === 'ledge')!.shape), zf = F.z + F.ledge
  cut('stepwell', ledge.shape, F.ledgeY, F.ledgeY + F.h); put('stepwell', { k: 'poly', p: ledge.rings()[0].map(([x, z]): Pt => [x, Math.max(z, F.z - 0.4)]) }, (_, z) => F.ledgeY - 0.75 - 0.5 * Math.max(0, Math.min(1, (zf + F.tongue - z) / F.tongue)), F.ledgeY, KIND.floor, true)
  for (const s of [-1, 1]) put('stepwell', box(s * 7.6 - 1, F.z - 0.4, s * 7.6 + 1, F.z + 2.6), 0, F.ledgeY - 0.7)

  /* ---- reliefs, dark, colossus, stars */
  const R = P.FRIEZE, bay = (R.a1 - R.a0) / R.bays, flat = Math.cos(rad(bay / 2))
  for (const p of P.PANELS) cut('frieze', { k: 'strip', p: polar(p.at, 0.2, p.yaw), q: polar(p.at, -R.hollow, p.yaw), w: 2 * R.panel[0] }, R.panel[1], R.panel[2])
  for (let b = 0; b < R.bays; b++) { const a = R.a0 + b * bay, m = (R.r0 + R.r1) / 2, e = (R.sky.rib / 2 / m) * (180 / Math.PI); cut('frieze', { k: 'strip', p: on2(m, a + e), q: on2(m, a + bay - e), w: 2 * R.sky.half }, R.h - 0.1, SKY) }
  for (let b = 1; b < R.bays; b++) { const a = R.a0 + b * bay; put('frieze', { k: 'strip', p: on2(R.r0 - 0.1, a), q: on2(R.r1 + 0.1, a), w: 0.7 }, R.h - 0.85, R.h); for (const [p, q] of [[R.r0 - 0.1, R.r0 + 0.4], [R.r1 - 0.4, R.r1 + 0.1]]) if (!doors.some((d) => d.out.holds(...on2((p + q) / 2, a), -0.4))) put('frieze', { k: 'strip', p: on2(p, a), q: on2(q, a), w: 0.62 }, 0, R.h) }
  void flat
  for (const [r, top] of P.ANTE.steps) cut('ante', { k: 'poly', p: [...Array(8)].map((_, k) => polar(P.ANTE.c, r, k * 45)) }, P.ANTE.h - 0.1, top)
  cut('ante', { k: 'circle', c: P.ANTE.c, r: P.ANTE.eye }, 6.6, SKY); cut('ante', { k: 'circle', c: P.ANTE.c, r: P.ANTE.mouth }, P.mountainY(...P.ANTE.c) - 1.5, SKY)
  const C = P.COLOSSUS, z = C.zc, tall = C.tall / 15
  cut('colossus', box(C.x0, z - C.half, C.x1, z + C.half), 0, SKY); cut('colossus', box(C.x1 - 0.2, z - C.niche, C.x1 + 0.1, z + C.niche), 0, C.nicheH); cut('colossus', P.NICHE, 0, (_, q) => C.nicheH + 2.5 * Math.sqrt(Math.max(0, 1 - ((q - z) / C.niche) ** 2)), { bent: true })
  for (const x of C.arches.x) for (const s of [-1, 1]) niche('colossus', 'colossus', [x, z + s * C.half], s < 0 ? 0 : 180, C.arches.half, C.arches.h, C.arches.deep); for (let i = 0; i < 12; i++) for (const s of [-1, 1]) high('colossus', [C.x0 + 2 + i * 2.7, z + s * C.half], s < 0 ? 0 : 180, 0.85, 9, 12.4)
  put('colossus', box(C.base, z - C.baseHalf, C.back + 0.5, z + C.baseHalf), 0, C.baseH); put('colossus', box(C.base + 0.6, z - 5.6 * tall, C.base + 6, z + 5.6 * tall), C.baseH, C.baseH + 3.2 * tall, KIND.work); put('colossus', box(C.base + 2.6, z - 3 * tall, C.base + 6, z + 3 * tall), C.baseH + 3.2 * tall, C.baseH + 11 * tall, KIND.work); put('colossus', disc(C.base + 4.2, z, 1.6 * tall), C.baseH + 11 * tall, C.baseH + 15 * tall, KIND.work)
  const S = P.STAR; cut('star', disc(S.x, S.zc, S.r), 0, S.h); for (const [r, up] of P.STAR_COURSES) cut('star', disc(S.x, S.zc, r), S.h - 0.1, up); cut('star', disc(S.x, S.zc, S.eye), S.h + S.rise - 0.3, SKY); cut('star', box(S.x - S.sky[0], S.zc - S.sky[2], S.x + S.sky[1], S.zc + S.sky[3]), P.mountainY(S.x, S.zc) - 0.7, SKY); for (let a = 0; a < 360; a += 20) niche('star', 'star', polar([S.x, S.zc], S.r, a), a, 1.05, 4.2, 0.55, 0.5)

  /* ---- the open courts */
  for (const w of P.WATERS) for (const [m, bed] of w.steps) cut(w.zone, w.shape(m), bed, 0.01, fine)
  for (const id of ['dawn', 'moon'] as const) { const o = rooms.find((r) => r.id === id)!.out, s = id === 'dawn' ? 1 : -1; for (let a = 41; a < 140; a += 6.2) { let r = 31; while (r < 51 && o.holds(...onH(r, s * a))) r += 0.05; niche(id, id, onH(r, s * a), s * a, 1.25, 4.6, 0.75); for (const d of [-1.55, 1.55]) high(id, onH(r, s * (a + d)), s * (a + d), 0.75, 6.6, 9.6) } }
  for (const b of P.BENCHED) cut(b.zone, { k: 'poly', p: b.p }, b.from, SKY)
  // where blocks came out of the Quarry's walls, course over course, none like its neighbour; and blind arches round the Lotus Court
  for (const id of ['quarry', 'lotus'] as const) {
    const o = rooms.find((r) => r.id === id)!.out, ring = o.rings()[0]; let along = 0
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.05) return
      const u: Pt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], k = o.holds(m[0] + u[1] * 0.2, m[1] - u[0] * 0.2) ? -1 : 1, az = azimuth([0, 0], [u[1] * k, -u[0] * k]), at = (s: number): Pt => [a[0] + u[0] * s, a[1] + u[1] * s]
      const step = id === 'quarry' ? 3.24 : 3.4; for (let s = step * (Math.ceil(along / step) + 0.5) - along; s < l - 0.2; s += step) {
        const n = Math.round((along + s) / step)
        if (id === 'lotus') { niche(id, id, at(s), az, 1.15, 4.4, 0.6, 0.45); high(id, at(s), az, 0.8, 6.4, 9) } else for (const [j, y, h] of [[0, 0.35, 2.5], [1, 2.85, 2.4], [2, 5.9, 2.8], [3, 8.7, 2.6], [4, 11.9, 2.4]] as const) { const pick = (n * 5 + j * 3 + (n >> 2)) % 7; if (pick > 4) continue; bite(id, at(s), az, 1.62, y, y + h + 0.02, [0.5, 0.95, 0.3, 1.3, 0.7][pick]) }
      }
      along += l
    })
  }
  for (const b of P.BEDS) put('quarry', P.bedShape(b), 0, b.h)
  // (cut in leaves of ten centimetres, whose edge may come out by one: so it begins a little further back than the stone does, clear of the stands)
  for (const a of P.CELLS) put('cells', { k: 'strip', p: on2(P.CELL.shelf + 0.03, a), q: on2(P.CELL.r1 + 0.1, a), w: P.CELL.w + 0.1 }, 0, P.CELL.shelfH)
  put('lotus', disc(...P.LOTUS.c, P.LOTUS.flower), -1, 0.35, KIND.bridge); put('lotus', disc(...P.LOTUS.c, 0.5), 0.35, 0.75, KIND.bridge)
  for (const t of P.TREES) { put(t.zone, disc(t.x, t.z, 0.72), 0, 0.42); put(t.zone, disc(t.x, t.z, 0.2), 0.42, 3) }
  void block
}
