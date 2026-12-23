/**
 * The proposed plan in numbers. Nothing in the museum reads this yet: check.mjs tests it, draw.mjs draws it (docs/ARCHITECTURE.md).
 * Metres; +x east, +y up, -z north. An azimuth is measured from north, clockwise, about a centre.
 */
import * as P from '../../src/stone/world/plan.ts'

export const rad = (a) => (a * Math.PI) / 180
export const at = (c, r, az) => [c[0] + r * Math.sin(rad(az)), c[1] - r * Math.cos(rad(az))]
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** The one figure: a square turned about its centre `turns` times. 4 gives sixteen points, 2 gives eight. Every point is a right angle. */
export const starIn = (R, turns) => (R * Math.SQRT1_2) / Math.cos(rad(45 - 45 / turns))
export const star = (c, R, turns, off = 0) => { const n = turns * 4, r = starIn(R, turns), q = []; for (let k = 0; k < n; k++) q.push(at(c, R, off + (k * 360) / n), at(c, r, off + ((k + 0.5) * 360) / n)); return q }
export const arc = (c, r, a0, a1, n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 2.5))) => [...Array(n + 1)].map((_, k) => at(c, r, a0 + ((a1 - a0) * k) / n))
export const circle = (c, r, n = 96) => arc(c, r, 0, 360, n).slice(0, -1)
export const sector = (c, r0, r1, a0, a1, n) => [...arc(c, r1, a0, a1, n), ...arc(c, r0, a1, a0, n)]
/** A straight strip from a to b, `w` wide. */
export const strip = (a, b, w) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [((b[1] - a[1]) / L) * (w / 2), (-(b[0] - a[0]) / L) * (w / 2)]; return [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]] }
const box = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]

/* ---------------------------------------------------------------- the three centres, all on x = 0 */
export const C1 = [0, P.MONO.z], CH = [0, -83], C2 = [0, -154]
export const COURT = { R: 42, turns: 4, wall: 36, /** points with no door: their north-facing sides carry the map of India and the partners' slab */ shut: [135, 225] }
export const MOAT = { out: 15 * Math.SQRT2, in: 10.5 * Math.SQRT2, water: P.MONO.water, bed: P.MONO.bed }
/** The two thin falls run off the first folds either side of the north point, into bowls a step in front of them. */
export const COURT_FALLS = [-11.25, 11.25].map((a) => at(C1, 33.4, a))
export const RING = { r0: 43.5, r1: 49.5, h: 6.4, up: 8.2, uh: 5.6 }
export const HALL = { r: 27, h: 11, rings: [[12, 8.8], [20, 15.4], [32, 22.2]], dome: 8.1, crown: 17.6, wells: 18.8 }
export const WELL = { R: 30, turns: 2, inset: 2.8, tiers: 5, tierH: 3, r0: 35, r1: 41, h: 9, wall: 17, water: P.WELL.water, bed: P.WELL.bed, stair: 2.6, run: 21, lip: 46 }
WELL.tierR = (t) => WELL.R - t * WELL.inset * Math.SQRT2
export const NAVE = { x0: 52, x1: 108, zc: C1[1] - COURT.R * Math.cos(rad(67.5)), half: 7.4 }
export const MARBLE = { r0: 55.5, r1: 68.5, a0: 250, a1: 300, h: 10 }, DOME = { c: at(C1, 64, 309), r: 10 }
export const WING = { t0: 53, t1: 89, half: 8, h: 8.6, work: 125, shop: 235 }
export const RELIEF = { r0: 45, r1: 57, a0: 40, a1: 112, bays: 9, h: 8.6 }
/** Flat faces for carved panels: [radius, azimuth of its middle], every bay of both walls that no door cuts. Found from DOORS, below. */
export const panelBays = () => [RELIEF.r0, RELIEF.r1].flatMap((r) => [...Array(RELIEF.bays)].map((_, b) => [r, RELIEF.a0 + ((b + 0.5) * (RELIEF.a1 - RELIEF.a0)) / RELIEF.bays]).filter(([, a]) => r === RELIEF.r1 || !DOORS.some((d) => { if (![d.a, d.b].includes('frieze') || ![d.a, d.b].includes('stepwell')) return false; const c = (Math.atan2(d.q[0] - C2[0], C2[1] - d.q[1]) * 180) / Math.PI; return Math.abs(((c - a + 540) % 360) - 180) < (RELIEF.a1 - RELIEF.a0) / RELIEF.bays / 2 + (Math.atan(d.w / 2 / r) * 180) / Math.PI })))
export const ANTE = { c: [49, -113], r: 5, h: 5 }
export const COL = { x0: 58, x1: 92, back: 98, zc: -113, half: 14, niche: 8.2, nicheH: 19, base: 88.5, baseH: 1.6, tall: 15 }
export const STAR = { c: at(C2, 57, 245), r: 12 }
export const CELLS = [...Array(9)].map((_, k) => 275 + k * 6.25)
export const RIM = P.RIM
/** A wing's own axes: t outward from the tower, n across it, to the side of the wedge court beyond. */
export const wing = (az) => { const u = [Math.sin(rad(az)), -Math.cos(rad(az))], s = az < 180 ? 1 : -1, n = [-u[1] * s * -1, u[0] * s * -1]; return (t, q) => [C1[0] + u[0] * t + n[0] * q, C1[1] + u[1] * t + n[1] * q] }
export const W1 = wing(WING.work), W2 = wing(WING.shop)

/** A moon court: the space hugging the hall, kept three metres and more from either ring. */
const moon = (s) => { const out = [], inn = []; for (let a = 38; a <= 142; a += 2) { let r = 50; const free = (q) => { const p = at(CH, q, a); return Math.hypot(p[0] - C1[0], p[1] - C1[1]) > RING.r1 + 3 && Math.hypot(p[0] - C2[0], p[1] - C2[1]) > WELL.r1 + 3 }; while (r > 31 && !free(r)) r -= 0.1; out.push(at(CH, r, a)); inn.push(at(CH, 30, a)) } return [...out, ...inn.reverse()].map(([x, z]) => [s * x, z]) }
const cleft = () => { const l = [], r = []; for (let z = P.CLEFT.z0; z >= 47; z -= 2) { l.push([P.cleftX(z) - P.cleftHalf(z), z]); r.unshift([P.cleftX(z) + P.cleftHalf(z), z]) } return [...l, ...r] }

/**
 * Every space cut out of the mountain. h: clear height; none = open to the sky. was: the present zone it carries on. y: its floor.
 */
export const VOIDS = [
  { id: 'cleft', was: 'cleft', name: 'The Cleft', poly: cleft() },
  { id: 'court', was: 'court', name: 'Court of the Monolith', poly: star(C1, COURT.R, COURT.turns) },
  { id: 'ring', name: 'The Ambulatory', poly: circle(C1, RING.r1, 144), hole: circle(C1, RING.r0, 144), h: RING.h },
  { id: 'hall', was: 'hall', name: 'Hall of Pillars', poly: circle(CH, HALL.r), h: HALL.h, top: HALL.crown },
  { id: 'nave', was: 'nave', name: 'The Nave', poly: box(NAVE.x0, NAVE.zc - NAVE.half, NAVE.x1, NAVE.zc + NAVE.half), h: 14.9 },
  { id: 'marble', was: 'marble', name: 'The White Gallery', poly: sector(C1, MARBLE.r0, MARBLE.r1, MARBLE.a0, MARBLE.a1), h: MARBLE.h },
  { id: 'dome', was: 'marble', name: 'The White Gallery', poly: circle(DOME.c, DOME.r, 64), h: 16.6 },
  { id: 'workshop', was: 'workshop', name: 'The Workshop', poly: [W1(WING.t0, -8), W1(WING.t1, -8), W1(WING.t1, 8), W1(WING.t0, 8)], h: WING.h },
  { id: 'bazaar', was: 'bazaar', name: 'The Bazaar', poly: [W2(WING.t0, -8), W2(WING.t1, -8), W2(WING.t1, 8), W2(WING.t0, 8)], h: WING.h },
  { id: 'quarry', name: 'The Quarry', poly: [...arc(C1, 56, 111, 94), at(C1, 100, 94), W1(95, 11), W1(57, 11)] },
  { id: 'lotus', name: 'The Lotus Court', poly: [...arc(C1, 71.5, 244, 264), at(C1, 94, 264), W2(94, 11)] },
  { id: 'dawn', name: 'Court of the Morning', poly: moon(1) },
  { id: 'moon', name: 'Court of the Moon', poly: moon(-1) },
  { id: 'stepwell', was: 'stepwell', name: 'The Descent', poly: circle(C2, WELL.r1, 120) },
  { id: 'frieze', was: 'frieze', name: 'The Gallery of Reliefs', poly: sector(C2, RELIEF.r0, RELIEF.r1, RELIEF.a0, RELIEF.a1, RELIEF.bays), h: RELIEF.h },
  { id: 'ante', was: 'colossus', name: 'The Dark Room', poly: circle(ANTE.c, ANTE.r, 8), h: ANTE.h },
  { id: 'colossus', was: 'colossus', name: 'Court of the Colossus', poly: [...box(COL.x0, COL.zc - COL.half, COL.x1, COL.zc + COL.half).slice(0, 2), ...[...Array(17)].map((_, k) => { const a = (k / 16) * Math.PI; return [COL.x1 + Math.sin(a) * (COL.back - COL.x1), COL.zc - Math.cos(a) * COL.niche] }), [COL.x1, COL.zc + COL.half], [COL.x0, COL.zc + COL.half]] },
  { id: 'star', was: 'star', name: 'The Star Chamber', poly: circle(STAR.c, STAR.r, 72), h: 12.6 },
  ...CELLS.map((a, k) => ({ id: `cell${k + 1}`, name: 'The Nine Cells', poly: strip(at(C2, 42.4, a), at(C2, 45.6, a), 2.7), h: 3.4 })),
]
const door = (a, b, p, q, w, h, o = {}) => ({ a, b, p, q, w, h, poly: strip(p, q, w), ...o })
const POINTS = [...Array(16)].map((_, k) => k * 22.5)
/** Every way from one space to another at floor level. */
export const DOORS = [
  door('cleft', 'ring', [P.cleftX(49), 49], [0, 44.8], 4.2, 7),
  ...POINTS.filter((a) => !COURT.shut.includes(a)).map((a) => { const g = a % 90 === 0; return door('court', 'ring', at(C1, g ? 38.6 : 40.2, a), at(C1, 44.2, a), g ? 5.4 : 3, g ? 6.4 : 5.2, { point: a }) }),
  door('ring', 'hall', [0, -52.8], [0, -57.2], 7, 6.4), door('hall', 'stepwell', [0, -109.2], [0, -114], 6, 6.4),
  door('hall', 'dawn', at(CH, 26.4, 90), at(CH, 30.8, 90), 3.4, 4.6), door('hall', 'moon', at(CH, 26.4, 270), at(CH, 30.8, 270), 3.4, 4.6),
  door('ring', 'dawn', at(C1, 49, 36), at(C1, 54, 36), 3.2, 4.6), door('ring', 'moon', at(C1, 49, 324), at(C1, 54, 324), 3.2, 4.6),
  door('ring', 'nave', [46, NAVE.zc], [52.6, NAVE.zc], 4, 5), door('nave', 'quarry', [97, -13.4], [97, 4.2], 3, 4.6),
  door('ring', 'workshop', at(C1, 49, 125), at(C1, 53.6, 125), 3.8, 4.6), door('quarry', 'workshop', W1(86, 11.8), W1(86, 7.4), 2.6, 4.6),
  door('ring', 'bazaar', at(C1, 49, 235), at(C1, 53.6, 235), 3.8, 4.6), door('bazaar', 'marble', W2(60.5, 7.4), W2(60.5, 16.8), 3, 4.6), door('bazaar', 'lotus', W2(78.5, 7.4), W2(78.5, 12.6), 3, 4.6),
  door('lotus', 'marble', at(C1, 72.2, 257), at(C1, 68, 257), 3, 4.6), door('ring', 'marble', at(C1, 49, 270), at(C1, 56, 270), 6, 6.4),
  door('marble', 'dome', at(C1, 62, 299), [DOME.c[0] - 1.6, DOME.c[1] + 7], 7.4, 9), door('dome', 'moon', [-43, -50.6], [-38, -55.2], 3.2, 4.6),
  door('moon', 'star', [-34.4, -118.4], [-42.2, -123.6], 3.2, 4.6), door('star', 'stepwell', at(C2, 45.8, 245), at(C2, 40.4, 245), 3.8, 4.6),
  door('stepwell', 'frieze', at(C2, 40.4, 44), at(C2, 46, 44), 3.8, 4.6), door('stepwell', 'frieze', at(C2, 40.4, 100), at(C2, 46, 100), 3, 4.6),
  door('frieze', 'ante', at(C2, 50.4, 110.4), [48.7, -116.4], 4.4, 4.6), door('ante', 'colossus', [53.2, COL.zc], [58.4, COL.zc], 5, 5), door('ante', 'dawn', at(CH, 54, 58.5), at(CH, 48.4, 58.5), 3, 4.6),
  door('colossus', 'dawn', [58.6, -102.6], [47.4, -98.6], 3, 4.6),
  ...CELLS.map((a, k) => door('stepwell', `cell${k + 1}`, at(C2, 40.6, a), at(C2, 42.8, a), 1.5, 2.4)),
]
/** Ways up: turning stairs cut inside solid rock. y0 -> y1; every riser is the same. */
const turn = (id, name, c, r, y0, y1, to, secret = false) => { const steps = Math.ceil((y1 - y0) / 0.18); return { id, name, c, r, y0, y1, steps, riser: (y1 - y0) / steps, to, secret } }
export const STAIRS = [
  ...[33.75, 146.25, 213.75, 326.25].map((a, k) => turn(`up${k + 1}`, 'to the Upper Walk', at(C1, 39.7, a), 2, 0, RING.up, ['ring', 'upper'])),
  turn('rim-up', 'to the Rim', at(C1, 53.6, 152), 2.1, RING.up, RIM.y, ['upper', 'rim']), turn('rim-down', 'from the Rim to the bridge over the cleft', at(C1, 53.6, 168), 2.1, RING.up, RIM.y, ['upper', 'rim']),
  turn('tower', 'inside the tower', [0, -10.35], 1.5, 0, 7.3, ['sanctum', 'terrace'], true),
  turn('ledge', 'to the ledge behind the fall', at(C2, 43.6, 14), 1.7, 0, 9.5, ['stepwell', 'ledge'], true),
]
export const BRIDGE = { w: 2.6, z0: C1[1] - COURT.R, z1: C1[1] - 9, y0: RING.up, y1: 7.3, piers: [-23.5, -34.5], /** the tower's first ledge grows into a corbelled balcony, this far from its middle */ ledge: 10.8 }
/** What joins what, above and below ground level, beside DOORS. */
export const LINKS = [['court', 'sanctum'], ...STAIRS.map((s) => s.to), ['terrace', 'upper'], ['ledge', 'stepwell']]

export const PILLARS = HALL.rings.flatMap(([n, r]) => [...Array(n)].map((_, k) => at(CH, r, ((k + 0.5) * 360) / n)))
/** The ring of 32 stands so that both great doors and the side doors fall between two pillars. */
export const HALL_WELLS = [...Array(8)].map((_, k) => at(CH, HALL.wells, 22.5 + k * 45))
export const NAVE_COLS = P.NAVE_COLS.map(([x, z]) => [x + NAVE.x0 - P.NAVE.x0, z + NAVE.zc - P.NAVE.zc])
export const STUPA = { x: P.STUPA.x + NAVE.x0 - P.NAVE.x0, z: NAVE.zc, r: P.STUPA.r }
export const WELL_COLS = [...Array(48)].map((_, k) => at(C2, 35.6, 3.75 + k * 7.5)).filter(([x, z]) => !(z < C2[1] && Math.abs(x) < 8))
export const FALL = { z: C2[1] - 35, half: 6.5 }

/** Height of the mountain's skin, for the sections and the check on how much rock lies over each room. */
const n2 = (x, z) => 0.5 * Math.sin(x * 0.061 + 1.7 * Math.sin(z * 0.023)) + 0.32 * Math.sin(z * 0.083 + 1.3 * Math.sin(x * 0.041 + 1)) + 0.18 * Math.sin(x * 0.17 + z * 0.13)
export const ROOF = 2.6
export function skin(x, z) {
  const r = Math.hypot(x - C1[0], z - C1[1]), b = Math.hypot(x, z - C2[1]), ax = Math.abs(x)
  let h = 17 + 19 * (1 - smooth(50, 88, r)); h -= 8 * smooth(60, 118, z); h = P.CLEFT.y0 + (h - P.CLEFT.y0) * (1 - smooth(120, 150, z))
  const front = FALL.z - 2 * smooth(9, 40, ax) - 26 * smooth(36, 90, ax)
  h += (WELL.lip - 17 + 2.4 * smooth(6, 12, ax)) * smooth(front + 1.5, front - 1, z) * (1 - smooth(48, 125, ax)) * (b > WELL.r0 - 0.3 ? 1 : 0)
  const calm = smooth(50, 74, r) * smooth(42, 60, b)
  h += n2(x, z) * 5 * calm
  // the evening gate: the skin west of the colossus is held under the line of the low sun to the figure's feet
  if (Math.abs(z - COL.zc) < 22 && x < COL.x0 + 1) { const line = COL.baseH + (COL.base - x) * Math.tan(rad(19.1)) - 0.6, w = 1 - smooth(10, 22, Math.abs(z - COL.zc)); if (h > line) h = h * (1 - w) + line * w }
  for (const v of VOIDS) if (v.h && v.top !== undefined) { const d = Math.hypot(x - CH[0], z - CH[1]); h = Math.max(h, 14.4 - 6 * smooth(27, 40, d), HALL.crown + 2.9 - 8 * smooth(9, 24, d)) }
  const over = (d, top) => { h = Math.max(h, top - 3 * smooth(0, 10, d) - 30 * smooth(8, 26, d)) }
  over(Math.max(NAVE.x0 - x, x - NAVE.x1 - 1, Math.abs(z - NAVE.zc) - 5, 0), 17.8); over(Math.max(0, Math.hypot(x - DOME.c[0], z - DOME.c[1]) - 6), 19.4); over(Math.max(0, Math.hypot(x - STAR.c[0], z - STAR.c[1]) - 6), 15.4)
  over(Math.max(COL.x1 - 1 - x, x - COL.back - 1.5, Math.abs(z - COL.zc) - 10, 0), COL.nicheH + 3)
  const t = Math.max(RIM.x0 - x, x - RIM.x1, RIM.z0 - z, z - RIM.z1), flat = 1 - smooth(1, 14, t); return h * (1 - flat) + RIM.y * flat
}

/* ---------------------------------------------------------------- the works: every slot of today, under its own name, in its new place */
const S = (id) => P.SLOT_BY_ID[id], many = (re) => P.SLOTS.filter((s) => re.test(s.id))
export const PLACES = []
const put = (s, x, z, yaw = s.yaw) => PLACES.push({ ...s, x, z, yaw: ((yaw % 360) + 360) % 360 })
const face = (from, to) => (Math.atan2(to[0] - from[0], -(to[1] - from[1])) * 180) / Math.PI
put(S('sanctum-1'), S('sanctum-1').x, S('sanctum-1').z)
{ const p = { 'court-axis': [0, 24], 'court-sw': [-20, 20], 'court-se': [20, 20], 'court-nw': [-20.5, -28], 'court-ne': [20.5, -28], 'court-w': [-27, 6], 'court-e': [27, 6] }; for (const k in p) put(S(k), ...p[k]) }
{ const az = [11.25, 56.25, 82, 105, 140, 157.5, 168.75]; for (const [s, e] of [[1, 'e'], [-1, 'w']]) many(new RegExp(`^cloister-${e}`)).forEach((q, i) => { const a = az[i] ?? 24, p = at(C1, 48.4, s * a); if (s < 0 && a === 82) { const b = at(C1, 48.4, 281); put(q, ...b, face(b, C1)) } else put(q, ...p, face(p, C1)) }) }
{ const list = many(/^hall-/), axis = { 'hall-axis-1': CH, 'hall-axis-2': [0, CH[1] - 12.1], 'hall-axis-3': [0, CH[1] + 12.1] }, rest = list.filter((s) => !axis[s.id]).sort((a, b) => b.r - a.r)
  for (const k in axis) put(S(k), ...axis[k]); const outer = [18, 34, 50, 74, 106, 130, 146, 162].flatMap((a) => [a, -a]), inner = [11.25, 33.75, 56.25, 78.75, 101.25, 123.75].flatMap((a) => [a, -a])
  rest.forEach((s, i) => { const p = i < 16 ? at(CH, 25.5, outer[i]) : at(CH, 18.8, inner[i - 16]); put(s, ...p, face(p, CH)) }) }
for (const s of many(/^nave-/)) put(s, s.x + NAVE.x0 - P.NAVE.x0, s.z + NAVE.zc - P.NAVE.zc)
{ const wall = many(/^marble-[ns]/), outer = [252, 260.6, 264.2, 267.8, 271.4, 275, 278.6, 282.2, 285.8, 289.4, 293, 296.6], inner = [257.5, 261.5, 278.5, 282, 285.5, 289, 292.5, 296], mid = [259, 264, 276, 282, 287.5, 293]
  wall.forEach((s, i) => { const o = i < 12, a = o ? outer[i] : i < 20 ? inner[i - 12] : mid[i - 20], p = at(C1, o ? 67.4 : i < 20 ? 56.6 : 62, a); put(s, ...p, o ? a + 180 : a) })
  put(S('marble-dome'), ...DOME.c); for (const s of many(/^marble-d\d/)) { const p = [DOME.c[0] + s.x - P.MARBLE.domeX, DOME.c[1] + s.z - P.MARBLE.zc]; put(s, p[0], s.id === 'marble-d1' ? p[1] - 3.4 : p[1]) } }
for (const [re, w, az, e] of [[/^workshop-/, W1, WING.work, 1], [/^bazaar-/, W2, WING.shop, -1]]) for (const s of many(re)) { const t = Math.abs(s.x) - P.SIDE.x0 + WING.t0, q = -(s.z - P.SIDE.zc); put(s, ...w(t, q), e > 0 ? s.yaw + az - 90 : s.yaw + az - 270) }
{ const bays = [67.5, 112.5, 157.5, 202.5, 247.5, 292.5].flatMap((a) => [[29.2, a - 5], [29.2, a + 5]]), wall = [60, 72, 84, 112, 126, 140, 154, 206, 220, 262], rest = many(/^well-/).filter((s) => !/^well-n/.test(s.id)); put(S('well-north'), -16.5, C2[1] - 27); put(S('well-n2'), 16.5, C2[1] - 27)
  rest.forEach((s, i) => { const p = i < 12 ? at(C2, ...bays[i]) : at(C2, 39.4, wall[i - 12]); put(s, ...p, face(p, C2)) }) }
for (const [i, a] of [58, 76, 88].entries()) put(S(`frieze-c${i + 1}`), ...at(C2, 51, a), a + 270)
for (const s of many(/^star-/)) put(s, s.x - P.STAR.x + STAR.c[0], s.z - P.STAR.zc + STAR.c[1])
for (const s of many(/^rim-/)) put(s, s.x, s.z)
/** Every station of today, under its own name: demonstrations, games, the market. */
const go = { workshop: (q) => W1(Math.abs(q.x) - P.SIDE.x0 + WING.t0, P.SIDE.zc - q.z), bazaar: (q) => W2(Math.abs(q.x) - P.SIDE.x0 + WING.t0, P.SIDE.zc - q.z), court: () => [7, 27], nave: (q) => [q.x + NAVE.x0 - P.NAVE.x0, q.z + NAVE.zc - P.NAVE.zc], marble: (q) => [DOME.c[0] + q.x - P.MARBLE.domeX, DOME.c[1] + q.z - P.MARBLE.zc], stepwell: () => at(C2, 32, 158) }
export const STATIONS = P.STATIONS.map((q) => { const [x, z] = go[q.zone](q); return { ...q, x, z } })
/** Stands that are new, so that the collection can grow. */
export const MORE = [...CELLS.map((a, k) => ({ id: `cell-${k + 1}`, x: at(C2, 44.4, a)[0], z: at(C2, 44.4, a)[1], r: 0.45, zone: 'cell' })), ...[54, 58, 62, 66, 74].map((t, i) => ({ id: `quarry-${i}`, x: W1(t + 6, 13.4)[0], z: W1(t + 6, 13.4)[1], r: 0.8, zone: 'quarry' })), ...[1, -1].flatMap((s) => [52, 76, 104].map((a, i) => ({ id: `sky-${s > 0 ? 'e' : 'w'}${i}`, x: s * at(CH, 32, a)[0], z: at(CH, 32, a)[1], r: 0.7, zone: s > 0 ? 'dawn' : 'moon' }))), ...[11.25, 56.25, 101.25, 168.75, 191.25, 258.75, 281.25, 303.75, 348.75].map((a, i) => ({ id: `upper-${i}`, x: at(C1, 48.4, a)[0], z: at(C1, 48.4, a)[1], r: 0.6, zone: 'upper' }))]

/* ---------------------------------------------------------------- the walk */
const ringAt = (a, r = 46.5) => at(C1, r, a), hop = (c, r, a0, a1) => arc(c, r, a0, a1, Math.ceil(Math.abs(a1 - a0) / 6))
/** The day's walk, sunwise round the tower and round the well. `n` marks the turns that docs/ARCHITECTURE.md describes. */
export const ROUTE = [
  ...[...Array(17)].map((_, k) => { const z = 130 - k * 5; return [P.cleftX(z), z] }), [0, 46.5], [0, 34], [0, 14], [0, 0.8], [0, 14], [-10, 27], at(C1, 40, 202.5), ringAt(202.5), ...hop(C1, 46.5, 205, 235), W2(56, 0), W2(70, 0), W2(78.5, 2), W2(78.5, 13), at(C1, 76, 257), at(C1, 66, 257), ...hop(C1, 62, 259, 296),
  [DOME.c[0], DOME.c[1] + 6], [-43, -50.6], [-38.6, -56], ...hop(CH, 40, 316, 272), at(CH, 24, 270), [0, -83], [0, -106], [0, -118], [0, -124], [0, -146], [0, -124], ...hop(C2, 37.6, 182, 242), at(C2, 50, 245), at(C2, 38, 247), ...hop(C2, 38.4, 252, 404), at(C2, 47.5, 44), ...hop(C2, 51, 47, 108), [48.7, -117], [49, -113], [58, -113], [80, -113], [60, -103.2], [46, -98], ...hop(CH, 40, 66, 140),
  at(C1, 53, 36), ringAt(36), ...hop(C1, 46.5, 40, 70), [54, NAVE.zc], [97, NAVE.zc], [97, 6], [90, 10], W1(86, 12), W1(86, 5), W1(70, 0), W1(54, 0), ringAt(125), ...hop(C1, 46.5, 128, 146),
]
/** The upper half of it, one storey up: round the court, over the cleft, across to the tower, and to the Rim. */
export const ROUTE_UP = [at(C1, 39.7, 146.25), ringAt(150), ...hop(C1, 46.5, 155, 358), [0, -46], [0, -14], [-9.9, -14], [-9.9, 5.9], [9.9, 5.9], [9.9, -14], [0, -14], [0, -46], ...hop(C1, 46.5, 2, 150), at(C1, 53.6, 152), [21, 49]]
