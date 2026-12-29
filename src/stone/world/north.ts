/**
 * The northern half of the plan: the round Hall of Pillars between two moon-shaped courts, the Descent (a star that sinks, with a cloister and nine
 * cells round it), the Gallery of Reliefs, the Dark Room, the Court of the Colossus and the Star Chamber, all on the axis of the second centre; and the
 * two open wedges beside the wings, the Quarry and the Lotus Court. Pure numbers, like plan.ts, which takes them in and hands them on.
 * The approved drawing (docs/architecture, scripts/architecture/design.mjs) is the least each of them may be.
 */
import { C1, inWing, RING, type Vec3, type ZoneId } from './base'
import type { Door, Land, Room, Solid, Stair } from './layout'
import { arc, azimuth, box, disc, outline, polar, rad, starPoints, type Outline, type Pt, type Shape } from './outline'

/** The middle of the hall, and that of the star that sinks. All three centres lie on one line. */
export const CH: Pt = [0, -83], C2: Pt = [0, -154]
const onH = (r: number, az: number) => polar(CH, r, az), on2 = (r: number, az: number) => polar(C2, r, az), on1 = (r: number, az: number) => polar(C1, r, az)
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** An outline moved outward by `m`, corner by corner. */
export function swell(p: readonly Pt[], m: number): Pt[] {
  const area = p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0), k = area > 0 ? 1 : -1, n = p.length, clean = p.filter((a, i) => Math.hypot(a[0] - p[(i + 1) % n][0], a[1] - p[(i + 1) % n][1]) > 1e-6)
  return clean.map((b, i): Pt => { const a = clean[(i + clean.length - 1) % clean.length], c = clean[(i + 1) % clean.length], u = Math.hypot(b[0] - a[0], b[1] - a[1]), v = Math.hypot(c[0] - b[0], c[1] - b[1]), n1 = [(k * (b[1] - a[1])) / u, (-k * (b[0] - a[0])) / u], n2 = [(k * (c[1] - b[1])) / v, (-k * (c[0] - b[0])) / v], d = Math.max(0.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]); return [b[0] + ((n1[0] + n2[0]) * m) / d, b[1] + ((n1[1] + n2[1]) * m) / d] })
}

/* ------------------------------------------------------------------ the hall */

/** A drum of 64 pillars in three rings under a corbelled dome. x, z0 and z1 are the box it fits in. Its light wells stand between the two outer rings, turned to the middle. */
export const HALL = {
  c: CH, r: 27, x: 27, z0: CH[1] + 27, z1: CH[1] - 27, h: 11, pitch: 6, rings: [[12, 8.8], [20, 15.4], [32, 22.2]] as const, dome: { r: 8.1, top: 17.6 },
  wells: [...Array(8)].map((_, k): [number, number] => [...onH(18.8, 22.5 + k * 45)] as [number, number]), wellHalf: 1.5, wellR: 1.5,
}
/** Within the hall's walls, or `more` metres beyond them. */
export const inHall = (x: number, z: number, more = 0) => Math.hypot(x - CH[0], z - CH[1]) < HALL.r + more
/** The ring of 32 stands so that both great doors and the side doors fall between two pillars. */
export const PILLARS: [number, number][] = HALL.rings.flatMap(([n, r]) => [...Array(n)].map((_, k) => [...onH(r, ((k + 0.5) * 360) / n)] as [number, number]))
/** Each is turned to the middle: radians, sunwise. */
export const PILLAR_TURN: number[] = PILLARS.map((p) => rad(azimuth(CH, p)))
/** The dome's courses, each corbelled a little further in: [how far from the middle it is open, how high]. */
const courses = (r: number, h: number, top: number, n: number): [number, number][] => [...Array(n)].map((_, i) => [r * Math.cos((((i / n) * Math.PI) / 2) / 1.1), h + ((top - h) * (i + 1)) / n])
const under = (l: readonly [number, number][], h: number, d: number) => l.reduce((y, [r, up]) => (d < r ? Math.max(y, up) : y), h)
export const DOME_COURSES = courses(HALL.dome.r, HALL.h, HALL.dome.top, 9)
/** How high the hall is over a place: the dome's courses close over the middle. */
export const hallTop = (x: number, z: number) => under(DOME_COURSES, HALL.h, Math.hypot(x - CH[0], z - CH[1]))
/** Pierced screens in the hall's wall, two on either side of the way to each moon court: real daylight behind them. `at` is the middle of the foot on the hall's side, `out` the way to the light. z, half, y0, y1 say the same of the screens of the square hall. */
export const JALI = { z: [-74, -92], half: 1.5, y0: 1.6, y1: 5.8, pitch: 0.62, bar: 0.17, slope: 0.62, deep: 3 }
export const JALIS = [1, -1].flatMap((s) => [62, 71, 109, 118].map((a) => { const az = s * a, [x, z] = onH(HALL.r, az); return { az, at: [x, JALI.y0, z] as Vec3, out: [Math.sin(rad(az)), -Math.cos(rad(az))] as Pt, half: JALI.half, y1: JALI.y1 } }))

/* --------------------------------------------------------- the Descent */

/** Two squares turned about C2, five tiers, water at the bottom; round it a terrace, and round that a cloister with a wall of rock above. half and pit are its sizes along the axes, inset what each tier takes along them (2.8 m across). */
export const WELL = { zc: C2[1], half: 35, r1: 41, h: 9, pit: 30, turns: 2, tiers: 5, tierH: 3, inset: 2.8 * Math.SQRT2, tread: 2.8, stair: 2.6, wall: 17, /** top of the pool's water, and its bed: deep enough to dive into from the lip of the fall; the shelf round the deep one can stand on */ water: -14.2, bed: -20, shelf: -15 }
export const tierR = (t: number) => WELL.pit - t * WELL.inset
const tierStar = (t: number): Shape => ({ k: 'star', c: C2, r: tierR(t), turns: WELL.turns })
/** The edges of its terraces, from the top one down; and the edge of the deep water. */
export const TIERS: Shape[] = [...Array(WELL.tiers)].map((_, t) => tierStar(t)), DEEP: Shape = tierStar(WELL.tiers)
/** Under the ledge the deep water reaches as far as the wall: whoever jumps from up there comes down in it. */
export const LANE: Shape = { k: 'poly', p: [[0, C2[1] - tierR(4)], [2.4, C2[1] - tierR(4) + 2.4], [2.4, C2[1] - 6], [-2.4, C2[1] - 6], [-2.4, C2[1] - tierR(4) + 2.4]] }
/** The main flight runs north from the hall's side to the water. */
export const WELL_STAIR = { z0: WELL.zc + WELL.pit, z1: WELL.zc + WELL.pit - 21, drop: WELL.tiers * WELL.tierH - 0.6 }
const flight = (_: number, z: number) => -WELL_STAIR.drop * Math.min(1, Math.max(0, (WELL_STAIR.z0 - z) / (WELL_STAIR.z0 - WELL_STAIR.z1)))

/**
 * Crossing stairs on the faces of the well, as at Chand Baori: every flight lies flat against its wall and is like every other, thirteen risers and twelve treads, so wide, and open towards the well: its face ends in the steps.
 * On the upper three terraces two go down each face towards one another, one from the landing in the star's point and one from the landing round its inner corner, the same on either side of the
 * face's middle, with bare wall between their feet. The lower two terraces are too short for that: there one goes down each face, from the landing in the point, so that the two of a point are each other's
 * mirror. Beside the main flight, where a face has only part of its length, one goes down away from it, and none where there is no room for a whole one.
 */
export const FLIGHT = { w: 1.05, /** so far its treads go on beyond what one walks on */ kerb: 0.12, /** how far a landing and a flight with its margin stand out from the wall */ deep: 1.17, risers: 13, tread: 0.25 }
export interface Crossing { tier: number; face: number; /** where it begins: in the star's point, at its inner corner, or beside the main flight */ from: 'point' | 'corner' | 'main'; /** the landing at the top, level with the terrace it leaves: as far as the first step */ top: readonly Pt[]; /** where it meets the terrace, and the way out over the edge */ lip: readonly [Pt, Pt]; out: Pt; /** the slope one walks on: it begins half a tread before the landing's edge and ends half a tread beyond the last step, so that it goes through the middle of every tread */ p: Pt; q: Pt; w: number; y0: number; y1: number }
export const CROSSINGS: Crossing[] = (() => {
  const out: Crossing[] = [], { w, deep: D, risers, tread } = FLIGHT, run = (risers - 1) * tread, E = 0.05, T = Math.tan(rad(22.5))
  for (let t = 0; t < WELL.tiers; t++) { const v = starPoints(C2, tierR(t), WELL.turns); for (let e = 0; e < 16; e++) {
    const pt = e % 2 ? (e + 1) % 16 : e, A = v[pt], B = v[e % 2 ? e : e + 1], L = Math.hypot(B[0] - A[0], B[1] - A[1]), u: Pt = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], m: Pt = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]
    let n: Pt = [-u[1], u[0]]; if ((C2[0] - m[0]) * n[0] + (C2[1] - m[1]) * n[1] < 0) n = [-n[0], -n[1]]
    /** s metres from the star's point along the wall, d out from it */
    const at = (s: number, d: number): Pt => [A[0] + u[0] * s + n[0] * d, A[1] + u[1] * s + n[1] * d], y0 = -t * WELL.tierH, y1 = y0 - WELL.tierH, south = pt === 8, beside = 5.3, pair = L >= 2 * (D + run) + 0.8
    const go = (from: Crossing['from'], s: number, k: 1 | -1, top: Pt[]) => out.push({ tier: t, face: e, from, top, lip: [top[0], top[1]], out: n, p: at(s - (k * tread) / 2, w / 2), q: at(s + k * (run + tread / 2), w / 2), w, y0, y1 })
    // in the star's point the landing is half of a square, up to the line that halves the point: the other half is that of the next face
    const point = () => go('point', D, 1, [at(-E, -E), at(D, -E), at(D, D)])
    // round the inner corner it is half of a nose, up to the line that halves the corner; where the next face has none, it ends square to its own wall
    const corner = (whole: boolean) => { const g = whole ? T : 0; go('corner', L - D, -1, [at(L - E * g, -E), at(L - D, -E), at(L - D, D), at(L + D * g, D)]) }
    const alone = e === 6 || e === 9 // their neighbours stand beside the main flight and go down the other way, or there is none
    if (south) { if (L - beside >= D + run + 0.9) go('main', beside + D, 1, [at(beside, -E), at(beside + D, -E), at(beside + D, D), at(beside, D)]) }
    else if (pair) { point(); corner(!alone) } else if (!(pt === 0 && t === WELL.tiers - 1)) point() // none beside the lane of the dive: there is no floor for its landing
  } }
  return out
})()
const strips = CROSSINGS.map((c) => ({ c, way: outline({ k: 'strip', p: c.p, q: c.q, w: c.w }), top: outline({ k: 'poly', p: c.top }), l: Math.hypot(c.q[0] - c.p[0], c.q[1] - c.p[1]) })), byTier = [...Array(WELL.tiers)].map((_, t) => strips.filter((s) => s.c.tier === t))
export const along = (c: Crossing, x: number, z: number) => { const dx = c.q[0] - c.p[0], dz = c.q[1] - c.p[1]; return Math.max(0, Math.min(1, ((x - c.p[0]) * dx + (z - c.p[1]) * dz) / (dx * dx + dz * dz))) }
const stars = [...TIERS, DEEP].map(outline), lane = outline(LANE)
/** The floor of the well at a place: terrace, tier, crossing stair or main flight, and under the water the shelf and the deep. */
export function wellY(x: number, z: number): number {
  if (Math.abs(x) < WELL.stair && z > WELL_STAIR.z1 && z < WELL_STAIR.z0) return flight(x, z)
  let t = 0; while (t < WELL.tiers && stars[t].holds(x, z)) t++
  if (!t) return 0
  let y = -t * WELL.tierH
  for (const s of byTier[t - 1]) if (s.top.holds(x, z)) return s.c.y0; else if (s.way.holds(x, z)) y = Math.max(y, s.c.y0 + (s.c.y1 - s.c.y0) * along(s.c, x, z))
  return t === WELL.tiers && y <= WELL.shelf + 1e-6 && (stars[WELL.tiers].holds(x, z) || lane.holds(x, z)) ? WELL.bed : y
}
/** The arcade of the cloister, a pillar every seven and a half degrees, open where the great fall comes down. */
export const WELL_COLS: [number, number][] = [...Array(48)].map((_, k) => [...on2(35.6, 3.75 + k * 7.5)] as [number, number]).filter(([x, z]) => !(z < C2[1] && Math.abs(x) < 8))
/** The great fall: from the lip of the crag, past a ledge, into the pool. The ledge lies in a hollow over the cloister, `back` deep and `h` high; from its middle a tongue of rock parts the water, `tongue` metres farther out, and from its end one can dive. */
export const FALL = { x: 0, half: 6.5, top: 46, z: C2[1] - WELL.half, ledgeY: 9.5, ledge: 3.2, wide: 9, back: 3, h: 4, tongue: 8, foot: WELL.water }
/** Nine cells for one work each, cut into the cloister's wall. */
export const CELLS = [...Array(9)].map((_, k) => 275 + k * 6.25), CELL = { w: 3.2, r0: 42.4, r1: 45.6, h: 3.4, door: 1.5, doorH: 2.4, /** the shelf along the back wall, on which its frame stands: from how far out, how high. With it nobody gets caught behind the work */ shelf: 44.92, shelfH: 0.54 }

/* --------------------------------------------- reliefs, dark, colossus, stars */

/** A crescent about C2 of nine flat bays a side. panel: half-width, foot and head of a carved slab; sky: half the width of the long skylight, and the rib of rock left between two bays. The rest is the box it fits in. */
export const FRIEZE = { c: C2, r0: 45, r1: 57, a0: 40, a1: 112, bays: 9, /** of the straight gallery, until the shader knows PANELS */ bay: 6, h: 8.6, panel: [2.2, 1.0, 6.4] as const, hollow: 0.35, sky: { half: 1.1, rib: 1.1 }, x0: on2(45, 40)[0], x1: C2[0] + 57, zc: (on2(57, 40)[1] + on2(57, 112)[1]) / 2, half: (on2(57, 112)[1] - on2(57, 40)[1]) / 2, door: 1.9, doorH: 4.6 }
const BAY = (FRIEZE.a1 - FRIEZE.a0) / FRIEZE.bays
/** The flat faces that carry the sixteen panels, in the order of RELIEFS: seven of the inner wall, all nine of the outer. `at` is the middle of the wall's foot, `yaw` the way the slab faces. */
export const PANELS = [...[0.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5].map((b) => [FRIEZE.r0, b] as const).filter(([, b]) => b !== 0.5 && b !== 7.5), ...[...Array(9)].map((_, b) => [FRIEZE.r1, b + 0.5] as const)].map(([r, b]) => { const az = FRIEZE.a0 + b * BAY, inner = r === FRIEZE.r0; return { az, at: on2(r * Math.cos(rad(BAY / 2)), az), yaw: inner ? az : az + 180, inner } })
/** The Dark Room: eight sides, no lamp but one, so that the eye opens before the Colossus. Its ceiling steps in twice. */
export const ANTE = { c: [49, -113] as Pt, r: 5, h: 5, steps: [[3.5, 5.9], [2, 6.7]] as const, /** one hole through the rock over its middle, so wide, and so wide where it comes out */ eye: 0.62, mouth: 1.5 }
/** The court is open to the sky; the figure sits in a rounded niche beyond x1 and faces west, to the evening sun. arches: blind arcades along both walls, their half-width, height and depth. */
export const COLOSSUS = { x0: 58, x1: 92, zc: -113, half: 14, /** the niche: half-width, height, back wall */ niche: 8.2, nicheH: 19, back: 98, /** the base's front edge, its height, half-width; then the figure */ base: 88.5, baseH: 1.6, baseHalf: 6.6, tall: 15, of: 'gandhara-buddha', arches: { x: [62.4, 68.8, 75.2, 81.6, 88], half: 2.1, h: 7.2, deep: 1.1 }, channel: [61, 80, 3.4] as const }
const APSE: Pt[] = [...Array(17)].map((_, k) => { const a = (k / 16) * Math.PI; return [COLOSSUS.x1 + Math.sin(a) * (COLOSSUS.back - COLOSSUS.x1), COLOSSUS.zc - Math.cos(a) * COLOSSUS.niche] })
export const NICHE: Shape = { k: 'poly', p: APSE }
export const STAR = { x: on2(57, 245)[0], zc: on2(57, 245)[1], r: 12, h: 6, rise: 6.6, door: 1.9, doorH: 4.6,
  /** The eye of its dome, and the shaft above it: how far it opens at the top to the west, east, north and south. It leans to the midday sun, so that the beam reaches the sun god. */
  eye: 1.5, sky: [4.4, 2.4, 2.4, 6] }
/** Ring within ring, up to the eye. */
export const STAR_COURSES = courses(STAR.r, STAR.h, STAR.h + STAR.rise, 11)
const starTop = (x: number, z: number) => under(STAR_COURSES, STAR.h, Math.hypot(x - STAR.x, z - STAR.zc))

/* ------------------------------------------------------------ open courts */

/** A moon court hugs the hall and keeps three metres and more from the Ambulatory and the well. s: 1 the morning's, -1 the evening's. */
export const moonShape = (s: 1 | -1): Pt[] => { const out: Pt[] = [], inn: Pt[] = []; for (let a = 38; a <= 142; a += 2) { let r = 50; const free = (q: number) => { const p = onH(q, a); return Math.hypot(p[0] - C1[0], p[1] - C1[1]) > RING.r1 + 3 && Math.hypot(p[0] - C2[0], p[1] - C2[1]) > WELL.r1 + 3 }; while (r > 31 && !free(r)) r -= 0.1; out.push(onH(r, a)); inn.push(onH(30, a)) } return [...out, ...inn.reverse()].map(([x, z]): Pt => [s * x, z]) }
/** Its water is a moon too: `m` metres in from the edge. */
export const crescent = (s: 1 | -1, m = 0): Pt[] => { const a0 = 60 + m * 2.6, a1 = 121 - m * 2.6, at = (r: number, a: number): Pt => { const [x, z] = onH(r, a); return [s * x, z] }, r = 38.2 + m, d = 5 - 2 * m; return [...[...Array(31)].map((_, i) => at(r, a0 + ((a1 - a0) * i) / 30)), ...[...Array(29)].map((_, i) => { const t = (i + 1) / 30; return at(r + d * Math.sin(Math.PI * t), a1 - (a1 - a0) * t) })] }
const WEDGE_E: Pt[] = [...arc(C1, 56, 111, 94), on1(100, 94), inWing('workshop', 95, 11), inWing('workshop', 57, 11)], WEDGE_W: Pt[] = [...arc(C1, 71.5, 244, 264), on1(94, 264), inWing('bazaar', 94, 11)]
/** The sledge that was to fetch the next block, its nose towards the Nave's door: its place, its turn, and the block on it: half its length and breadth, its foot, its height. */
export const SLEDGE = { c: [88.5, 11.4] as Pt, turn: rad(55), half: [1.02, 0.84] as const, y0: 0.43, h: 0.86 }
/** Blocks of the Quarry, cut and never fetched: half their length out along the room and across, their height, all by the Workshop's axes. */
export const BEDS = (() => { const q = outline({ k: 'poly', p: WEDGE_E }), l: { c: Pt; hx: number; hz: number; h: number }[] = []
  for (let i = 0; i < 9; i++) for (let j = 1; j < 4; j++) { const x = 63 + i * 3.6, a = 16.2 + j * 3.4, b = 16 + (j + 1) * 3.4 - 0.3, t = (i * 7 + j * 5) % 5, c = inWing('workshop', x, (a + b) / 2); if (t < 3 && ([[x - 1.6, a], [x + 1.6, a], [x + 1.6, b], [x - 1.6, b]] as Pt[]).every(([o, n]) => q.holds(...inWing('workshop', o, n), 0.9)) && Math.hypot(c[0] - 97, c[1] - 4) > 6.5) l.push({ c, hx: 1.6, hz: (b - a) / 2, h: [1.15, 2.3, 3.1][t] }) }
  // and in the middle of the floor, where one comes in: a block on its sledge, a pillar half brought to the round, a stone just marked out, some dressed ones
  l.push({ c: SLEDGE.c, hx: 1.1, hz: 1.8, h: 1.35 }, { c: [79.4, 10.6], hx: 3.2, hz: 0.85, h: 1.5 }, { c: [83.2, 5.4], hx: 1.8, hz: 1.05, h: 1 }, { c: [92.2, 17.2], hx: 1.15, hz: 0.9, h: 0.8 }); return l })()
export const bedShape = (b: { c: Pt; hx: number; hz: number }, m = 0): Shape => { const [o, n] = [rad(125), 0], u: Pt = [Math.sin(o + n), -Math.cos(o + n)], v: Pt = [u[1], -u[0]], at = (x: number, z: number): Pt => [b.c[0] + u[0] * x + v[0] * z, b.c[1] + u[1] * x + v[1] * z]; return { k: 'poly', p: [at(-b.hx + m, -b.hz + m), at(b.hx - m, -b.hz + m), at(b.hx - m, b.hz - m), at(-b.hx + m, b.hz - m)] } }
/** The Lotus Court's water: an eight-pointed star, and the lotus of stone in it. */
export const LOTUS = { c: [-79.5, 16.4] as Pt, r: 5.4, kerb: 6.4, flower: 1.15 }
/** Where the rock over the two wedges steps back in benches, away from every neighbour: [the edge along which, how far, from what height]. */
export const BENCHED: { zone: ZoneId; p: Pt[]; from: number }[] = ([['quarry', on1(58, 94), on1(100, 94), inWing('workshop', 95, 11)], ['lotus', on1(75, 264), on1(94, 264), inWing('bazaar', 94, 11)]] as const).flatMap(([zone, a, b, c]) => ([[1.3, 5.4], [2.9, 8.8], [4.8, 12.4]] as const).map(([d, from]) => { const all = zone === 'quarry' ? WEDGE_E : WEDGE_W, big = swell(all, d), at = (p: Pt) => big.reduce((m, q) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(m[0] - p[0], m[1] - p[1]) ? q : m)), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Pt = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], s = outline({ k: 'poly', p: all }).holds(a[0] + (b[0] - a[0]) / 2 + n[0] * 0.3, a[1] + (b[1] - a[1]) / 2 + n[1] * 0.3) ? -1 : 1; return { zone, from, p: [a, [a[0] + n[0] * s * d, a[1] + n[1] * s * d] as Pt, at(b), at(c), c, b] } }))
/** Trees in the open courts: x, z, half the width of the crown. */
export const TREES: { zone: ZoneId; x: number; z: number; r: number }[] = [
  ...([1, -1] as const).flatMap((s) => { const o = outline({ k: 'poly', p: moonShape(s) }); return ([[45.6, 58, 1.9], [47.3, 68, 1.6], [47.4, 112, 1.7], [45.3, 124, 2]] as const).map(([r, a, q]) => { let d = r, p = onH(d, a); while (!o.holds(s * p[0], p[1], 1.3) && d > 32) { d -= 0.1; p = onH(d, a) } return { zone: (s > 0 ? 'dawn' : 'moon') as ZoneId, x: s * p[0], z: p[1], r: q } }) }),
  ...([[-88.5, 9.4, 1.9], [-90.4, 14.6, 1.6]] as const).map(([x, z, r]) => ({ zone: 'lotus' as ZoneId, x, z, r })),
]

/* ------------------------------------------------------------------ water */

/** Water of the north beside the pool: its edge, and steps down into it, so that one can walk out again anywhere. */
export interface Water { id: 'basin' | 'dawn' | 'moon' | 'channel' | 'lotus'; zone: ZoneId; shape: (m: number) => Shape; y: number; /** [metres in from the edge, bed] */ steps: readonly (readonly [number, number])[] }
export const WATERS: Water[] = [
  { id: 'basin', zone: 'stepwell', shape: (m) => ({ k: 'sector', c: C2, r0: 30.8 + m, r1: 34.8 - m, a0: -14 + m * 2, a1: 14 - m * 2 }), y: -0.06, steps: [[0, -0.38], [0.8, -0.72]] },
  ...([1, -1] as const).map((s): Water => ({ id: s > 0 ? 'dawn' : 'moon', zone: s > 0 ? 'dawn' : 'moon', shape: (m) => ({ k: 'poly', p: crescent(s, m) }), y: -0.08, steps: [[0, -0.4], [0.5, -0.8], [1, -1.2]] })),
  { id: 'channel', zone: 'colossus', shape: (m) => box(COLOSSUS.channel[0] + m, COLOSSUS.zc - COLOSSUS.channel[2] + m, COLOSSUS.channel[1] - m, COLOSSUS.zc + COLOSSUS.channel[2] - m), y: -0.08, steps: [[0, -0.4], [0.7, -0.8]] },
  { id: 'lotus', zone: 'lotus', shape: (m) => ({ k: 'star', c: LOTUS.c, r: LOTUS.r - m * 1.2, turns: 2 }), y: -0.08, steps: [[0, -0.4], [0.8, -0.8]] },
]

/* ------------------------------------------------------------------ rooms and ways */

const PAD = 0.45, turning = (c: Pt, r: number, n: number, off = 0): Pt[] => [...Array(n)].map((_, k) => polar(c, r, off + (k * 360) / n))
const WEDGE = (id: 'quarry' | 'lotus'): Room<ZoneId> => ({ id, zone: id, shape: { k: 'poly', p: id === 'quarry' ? WEDGE_E : WEDGE_W } })
const cellShape = (a: number): Shape => ({ k: 'strip', p: on2(CELL.r0, a), q: on2(CELL.r1, a), w: CELL.w })
/** A strip's ends are walls here, so it is written with its corners. */
const closed = (s: Shape): Shape => ({ k: 'poly', p: outline(s).rings()[0] })
const F = FALL, LEDGE: Shape = { k: 'poly', p: [[-F.wide, F.z - F.back], [F.wide, F.z - F.back], [F.wide, F.z + F.ledge], [1.5, F.z + F.ledge], [1.1, F.z + F.ledge + F.tongue], [-1.1, F.z + F.ledge + F.tongue], [-1.5, F.z + F.ledge], [-F.wide, F.z + F.ledge]] }
export const NORTH_ROOMS: Room<ZoneId>[] = [
  { id: 'hall', zone: 'hall', shape: { k: 'circle', c: CH, r: HALL.r }, h: HALL.h, clear: (x, z) => hallTop(x, z) - 0.8 /* under the beams */ },
  { id: 'dawn', zone: 'dawn', shape: { k: 'poly', p: moonShape(1) } }, { id: 'moon', zone: 'moon', shape: { k: 'poly', p: moonShape(-1) } },
  WEDGE('quarry'), WEDGE('lotus'),
  { id: 'stepwell', zone: 'stepwell', shape: { k: 'circle', c: C2, r: WELL.r1 }, y: wellY, roof: { over: { k: 'ring', c: C2, r0: WELL.half, r1: WELL.r1 }, h: WELL.h }, clear: (x, z) => (Math.hypot(x, z - C2[1]) > WELL.half ? WELL.h - 0.6 : 40) },
  { id: 'flight', zone: 'stepwell', shape: box(-WELL.stair, WELL_STAIR.z1 + 0.2, WELL.stair, WELL_STAIR.z0 + 1), y: flight, pad: 0.3, within: 'stepwell' },
  { id: 'ledge', zone: 'stepwell', level: 'upper', within: 'stepwell', shape: LEDGE, y: F.ledgeY, h: F.h, pad: 0.3, drawn: LEDGE },
  ...CELLS.map((a, k): Room<ZoneId> => ({ id: `cell${k + 1}`, zone: 'cells', shape: closed(cellShape(a)), h: CELL.h })),
  { id: 'frieze', zone: 'frieze', shape: { k: 'poly', p: [...arc(C2, FRIEZE.r1, FRIEZE.a0, FRIEZE.a1, FRIEZE.bays), ...arc(C2, FRIEZE.r0, FRIEZE.a1, FRIEZE.a0, FRIEZE.bays)] }, h: FRIEZE.h, clear: () => FRIEZE.h - 1 },
  { id: 'ante', zone: 'ante', shape: { k: 'poly', p: turning(ANTE.c, ANTE.r, 8) }, h: ANTE.h },
  { id: 'colossus', zone: 'colossus', shape: { k: 'poly', p: [[COLOSSUS.x0, COLOSSUS.zc - COLOSSUS.half], [COLOSSUS.x1, COLOSSUS.zc - COLOSSUS.half], ...APSE, [COLOSSUS.x1, COLOSSUS.zc + COLOSSUS.half], [COLOSSUS.x0, COLOSSUS.zc + COLOSSUS.half]] }, roof: { over: NICHE, h: COLOSSUS.nicheH } },
  { id: 'star', zone: 'star', shape: disc(STAR.x, STAR.zc, STAR.r), h: STAR.h + STAR.rise, clear: starTop },
]
const way = (a: string, b: string, p: Pt, q: Pt, w: number, h: number, o: Partial<Door> = {}): Door => ({ a, b, p, q, w, h, pad: 0.35, ...o })
export const NORTH_DOORS: Door[] = [
  way('ring', 'hall', [0, -52.8], [0, -57.2], 7, 6.4), way('hall', 'stepwell', [0, -109.2], [0, -114], 6, 6.4),
  way('hall', 'dawn', onH(26.4, 90), onH(30.8, 90), 3.4, 4.6), way('hall', 'moon', onH(26.4, 270), onH(30.8, 270), 3.4, 4.6),
  way('ring', 'dawn', on1(49, 36), on1(54, 36), 3.2, 4.6), way('ring', 'moon', on1(49, 324), on1(54, 324), 3.2, 4.6),
  way('nave', 'quarry', [97, -13.4], [97, 4.2], 3, 4.6), way('quarry', 'workshop', inWing('workshop', 86, 11.8), inWing('workshop', 86, 7.4), 2.6, 4.6),
  way('bazaar', 'lotus', inWing('bazaar', 78.5, 7.4), inWing('bazaar', 78.5, 12.6), 3, 4.6), way('lotus', 'marble', on1(72.2, 257), on1(68, 257), 3, 4.6),
  way('dome', 'moon', [-43, -50.6], [-38, -55.2], 3.2, 4.6), way('moon', 'star', [-34.4, -118.4], [-42.2, -123.6], 3.2, 4.6), way('star', 'stepwell', on2(45.8, 245), on2(40.4, 245), 3.8, 4.6),
  way('stepwell', 'frieze', on2(40.4, 44), on2(46, 44), 3.8, 4.6), way('stepwell', 'frieze', on2(40.4, 100), on2(46, 100), 3, 4.6),
  way('frieze', 'ante', on2(50.4, 110.4), [48.7, -116.4], 4.4, 4.6), way('ante', 'colossus', [53.2, COLOSSUS.zc], [58.4, COLOSSUS.zc], 5, 5), way('ante', 'dawn', onH(54, 58.5), onH(48.4, 58.5), 3, 4.6),
  way('colossus', 'dawn', [58.6, -102.6], [47.4, -98.6], 3, 4.6),
  ...CELLS.map((a, k) => way('stepwell', `cell${k + 1}`, on2(40.6, a), on2(42.8, a), CELL.door, CELL.doorH, { pad: 0.3 })),
]
const LEDGE_STAIR = on2(43.6, 14)
/** Hidden behind the great fall: up to the ledge from which one can dive. */
export const NORTH_STAIRS: Stair[] = [{ id: 'ledge', a: 'stepwell', b: 'ledge', c: LEDGE_STAIR, r: 1.7, y0: 0, y1: F.ledgeY, foot: azimuth(LEDGE_STAIR, C2), head: azimuth(LEDGE_STAIR, [6, F.z + 1.6]) }]

/** From the terrace on to a landing: a way over the lip as wide as the landing. */
const over = ({ lip: [a, b], out: n }: Crossing): Shape => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u: Pt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], e = (p: Pt, d: number, s: number): Pt => [p[0] + n[0] * d + u[0] * s, p[1] + n[1] * d + u[1] * s]; return { k: 'poly', p: [e(a, -0.5, 0), e(b, -0.5, 0.05), e(b, 0.04, 0.05), e(a, 0.04, 0)] } }
/** The lip of a tier and the foot of its wall: one steps over it on the stairs alone. */
const lips: Solid[] = TIERS.map((s, t) => { const o = outline(s).rings()[0]; return { in: 'stepwell', shape: { k: 'poly', p: o, holes: [swell(o, -0.02)] }, gap: 0.36, but: CROSSINGS.filter((c) => c.tier === t).flatMap((c) => [[over(c), 0] as const, [{ k: 'poly', p: c.top } as Shape, 0] as const]) } })
/** Beside a landing and its flight there is no room for the shoulders, except where the lowest steps are no higher than a stride. */
const cheeks: Solid[] = CROSSINGS.flatMap((c): Solid[] => {
  const on = (k: number): Pt => [c.p[0] + (c.q[0] - c.p[0]) * k, c.p[1] + (c.q[1] - c.p[1]) * k], top: Shape = { k: 'poly', p: c.top }, but = [[{ k: 'strip', p: on(-0.02), q: on(1.4), w: c.w } as Shape, 0], [over(c), 0], ...CROSSINGS.filter((o) => o.tier === c.tier).map((o) => [{ k: 'poly', p: o.top } as Shape, 0.05] as const)] as const
  return [{ in: 'stepwell', shape: closed({ k: 'strip', p: c.p, q: on(1 - 0.42 / WELL.tierH), w: c.w }), gap: 0.3, but }, { in: 'stepwell', shape: top, gap: 0.3, but }]
})
export const NORTH_SOLIDS: Solid[] = [
  ...lips, ...cheeks, ...CELLS.map((a, k): Solid => ({ in: `cell${k + 1}`, shape: closed({ k: 'strip', p: on2(CELL.shelf, a), q: on2(CELL.r1 + 0.1, a), w: CELL.w }), gap: 0.3 })),
  // the deep water; the main flight is a floor of its own, and one crosses it where a tier comes level with it
  { in: 'stepwell', shape: DEEP, gap: PAD }, { in: 'stepwell', shape: LANE, gap: 0.2 },
  { in: 'stepwell', shape: box(-WELL.stair, WELL_STAIR.z1, WELL.stair, WELL_STAIR.z0 + 0.1), gap: 0.3 },
  ...WATERS.map((w): Solid => ({ in: w.zone, shape: w.shape(0), gap: PAD })),
  ...[-1, 1].map((s): Solid => ({ in: 'stepwell', shape: box(s * 7.6 - 1, F.z - 0.6, s * 7.6 + 1, F.z + 2.6), gap: PAD })),
  ...PILLARS.map(([x, z]): Solid => ({ in: 'hall', shape: disc(x, z, 1.16), gap: PAD * 0.7 })), ...WELL_COLS.map(([x, z]): Solid => ({ in: 'stepwell', shape: disc(x, z, 0.6), gap: PAD * 0.7 })),
  // the piers between two bays of the reliefs
  ...[...Array(FRIEZE.bays - 1)].flatMap((_, k) => [[FRIEZE.r0 - 0.1, FRIEZE.r0 + 0.4], [FRIEZE.r1 - 0.4, FRIEZE.r1 + 0.1]].map(([p, q]): Solid => ({ in: 'frieze', shape: closed({ k: 'strip', p: on2(p, FRIEZE.a0 + (k + 1) * BAY), q: on2(q, FRIEZE.a0 + (k + 1) * BAY), w: 0.62 }), gap: 0.3 }))),
  // a lamp on its foot in the loggia of the Lotus Court
  { in: 'lotus', shape: disc(...inWing('bazaar', 75, 12.2), 0.22), gap: 0.3 },
  // the giant pilasters beside the niche of the Colossus
  ...[-1, 1].map((s): Solid => ({ in: 'colossus', shape: box(COLOSSUS.x1 - 1.36, COLOSSUS.zc + s * (COLOSSUS.niche + 0.84) - 1.15, COLOSSUS.x1 + 0.1, COLOSSUS.zc + s * (COLOSSUS.niche + 0.84) + 1.15), gap: 0.3 })),
  { in: 'colossus', shape: box(COLOSSUS.base, COLOSSUS.zc - COLOSSUS.baseHalf, COLOSSUS.back + 0.5, COLOSSUS.zc + COLOSSUS.baseHalf), gap: PAD },
  ...BEDS.map((b): Solid => ({ in: 'quarry', shape: bedShape(b), gap: PAD * 0.8 })), ...TREES.map((t): Solid => ({ in: t.zone, shape: disc(t.x, t.z, 0.75), gap: 0.35 })),
]
/** Whose ground a spot is, half way into the rock round every room. */
export const NORTH_LANDS: Land<ZoneId>[] = [
  ...CELLS.map((a): Land<ZoneId> => ({ zone: 'cells', shape: { k: 'strip', p: on2(CELL.r0 - 0.6, a), q: on2(CELL.r1 + 1, a), w: CELL.w + 0.6 } })),
  ...(['ante', 'colossus', 'frieze', 'star', 'dawn', 'moon', 'quarry', 'lotus'] as const).map((id): Land<ZoneId> => { const s = NORTH_ROOMS.find((r) => r.id === id)!.shape; return { zone: id, shape: s.k === 'circle' ? { ...s, r: s.r + 2 } : { k: 'poly', p: swell(outline(s).rings()[0], id === 'ante' ? 1.2 : id === 'quarry' || id === 'lotus' ? 0.75 : 1.5) } } }),
]
/** In a doorway one is still in the room on whose side of the middle one stands. */
export const NORTH_WAYS: Land<ZoneId>[] = NORTH_DOORS.flatMap((d) => { const zone = (id: string) => NORTH_ROOMS.find((r) => r.id === id)?.zone ?? (id === 'dome' ? 'marble' : (id as ZoneId)), m: Pt = [(d.p[0] + d.q[0]) / 2, (d.p[1] + d.q[1]) / 2]; return [{ zone: zone(d.a), shape: { k: 'strip' as const, p: d.p, q: m, w: d.w + 1 } }, { zone: zone(d.b), shape: { k: 'strip' as const, p: m, q: d.q, w: d.w + 1 } }] })
/** Everything else behind the hall belongs to the Descent. */
export const NORTH_LANDS_LAST: Land<ZoneId>[] = [
  { zone: 'hall', shape: { k: 'circle', c: CH, r: HALL.r + 1.5 } }, { zone: 'stepwell', shape: { k: 'circle', c: C2, r: WELL.r1 + 4.5 }, y: wellY },
  { zone: 'stepwell', shape: box(-Infinity, -Infinity, Infinity, HALL.z1 - 1.5) }, { zone: 'hall', shape: box(-HALL.x - 1, -Infinity, HALL.x + 1, HALL.z0 + 2) },
]

/* ------------------------------------------------------------------ lamps, benches, stands */

export interface Lit { p: Vec3; power: number; hang?: number }
const high = ([x, z]: Pt, y: number): Vec3 => [x, y, z]
export const NORTH_LAMPS: Lit[] = [
  ...[-1, 1].flatMap((s) => [42, 90, 138].map((a) => ({ p: high(onH(12.1, s * a), 3.4), power: 26 }))), ...[0, 180].map((a) => ({ p: high(onH(12.1, a), 6.4), power: 26, hang: HALL.h })),
  ...[45, 135, 225, 315].map((a) => ({ p: high(on2(31.4, a), 3.2), power: 16 })), ...[78, 163, 197, 262, 288, 313].map((a) => ({ p: high(on2(38.2, a), 5.4), power: 12, hang: WELL.h })), { p: high(on2(38.4, 16), 5.4), power: 10, hang: WELL.h }, { p: high(on2(38.4, 344), 5.4), power: 10, hang: WELL.h },
  ...[56, 72, 88, 104].flatMap((a) => [{ p: high(on2(FRIEZE.r0 + 1.1, a), 3), power: 13 }, { p: high(on2(FRIEZE.r1 - 1.2, a), 3), power: 13 }]),
  { p: [ANTE.c[0] - 3, 1.5, ANTE.c[1] + 1.4], power: 4 },
  ...[-1, 1].map((s) => ({ p: [COLOSSUS.base - 1, 3.2, COLOSSUS.zc + s * 8.4] as Vec3, power: 24 })), ...[-1, 1].map((s) => ({ p: [COLOSSUS.x0 + 1.2, 3.2, COLOSSUS.zc + s * 5] as Vec3, power: 12 })),
  ...[6, 54, 126, 174, 222, 270, 318].map((a) => ({ p: high(polar([STAR.x, STAR.zc], STAR.r - 1.2, a), 3), power: 15 })),
  ...([1, -1] as const).flatMap((s) => [84, 96].map((a) => ({ p: high(onH(31, s * a), 2.8), power: 10 }))),
  { p: high(inWing('workshop', 82.5, 12.4), 2.8), power: 10 }, { p: high([93.6, 1.4], 2.8), power: 10 }, { p: high(inWing('bazaar', 75, 12.2), 2.8), power: 10 }, { p: high(on1(73, 252), 2.8), power: 10 },
  ...CELLS.map((a) => ({ p: high(on2(CELL.r0 + 0.5, a + 1.25), 2.1), power: 4 })),
]
/** Oil lamps along the edges of the upper four tiers, clear of the stairs and of the water that runs down between them. */
export const TIER_DIYAS: Vec3[] = TIERS.slice(0, 4).flatMap((s, t) => {
  const q = swell(outline(s).rings()[0], 0.35), tops = byTier[t], out: Vec3[] = []
  q.forEach((a, i) => { const b = q[(i + 1) % q.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / (t ? 1.5 : 1.1))); for (let k = 0; k < n; k++) { const f = (k + 0.5) / n, x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f; if ((z > C2[1] && Math.abs(x) < WELL.stair + 0.5) || (z < C2[1] && Math.abs(x) < 4.4) || tops.some((c) => c.top.holds(x, z, -0.55)) || (t && strips.some((c) => c.c.tier === t - 1 && c.way.holds(x, z, -0.2)))) continue; out.push([x, -t * WELL.tierH, z]) } })
  return out
})
/** And where two crossing stairs share a landing: on the terrace in the angle under each of the star's points, and on a bracket round each inner corner, on the string halfway up (`bracket`: where that stands); and beside the main flight one at the foot of each wall, under the landing or, where a face has none, close to the steps. */
export const FLANK_DIYAS: { at: Vec3; bracket?: Vec3 }[] = [...CROSSINGS.flatMap((c, i): { at: Vec3; bracket?: Vec3 }[] => {
  if (c.from === 'main') { const [, , a, b] = c.top as [Pt, Pt, Pt, Pt]; return [{ at: [(a[0] + b[0]) / 2 + c.out[0] * 0.38, c.y1, (a[1] + b[1]) / 2 + c.out[1] * 0.38] }] }
  const J = c.top.at(-1)!, mate = c.tier < WELL.tiers - 1 && CROSSINGS.find((o, k) => k > i && o.tier === c.tier && o.from === c.from && Math.hypot(o.top.at(-1)![0] - J[0], o.top.at(-1)![1] - J[1]) < 0.01); if (!mate) return []
  const b = [c.out[0] + mate.out[0], c.out[1] + mate.out[1]], l = Math.hypot(b[0], b[1]), on = (d: number, y: number): Vec3 => [J[0] + (b[0] / l) * d, y, J[1] + (b[1] / l) * d]
  if (c.from === 'point' && Math.abs(J[0]) < 0.5 && J[1] < C2[1]) return [] // there the water comes down
  const fans: { at: Vec3 }[] = []
  // and two at the foot of each side of the blocks round the inner corners, whose light stands on them like a fan
  if (c.from === 'corner') for (const x of [c, mate]) { const l = Math.hypot(x.q[0] - x.p[0], x.q[1] - x.p[1]), D = [(x.q[0] - x.p[0]) / l, (x.q[1] - x.p[1]) / l]; for (const s of [-0.75, 0.85]) fans.push({ at: [x.p[0] + D[0]! * s + x.out[0] * (x.w / 2 + FLIGHT.kerb + 0.4), c.y1, x.p[1] + D[1]! * s + x.out[1] * (x.w / 2 + FLIGHT.kerb + 0.4)] }) }
  return [...fans, c.from === 'point' ? { at: on(0.42, c.y1) } : { at: on(0.12, c.y0 - 1.245), bracket: on(0.04, c.y0 - 1.25) }]
}), ...[2, 3].flatMap((t) => [-1, 1].map((k): { at: Vec3 } => { const [x, z] = starPoints(C2, tierR(t), WELL.turns)[8]!, s = 4.6 * Math.SQRT1_2, d = 0.34 * Math.SQRT1_2; return { at: [x + k * (s - d), -(t + 1) * WELL.tierH, z - s - d] } }))]

export interface Seat { id: string; zone: ZoneId; at: Pt; yaw: number }
export const NORTH_BENCHES: Seat[] = [
  ...[-1, 1].map((s, i) => ({ id: `hall-${i + 1}`, zone: 'hall' as ZoneId, at: onH(HALL.r - 0.4, s * 62), yaw: s * 62 + 180 })),
  ...[-1, 1].map((s, i) => ({ id: `stepwell-${i + 1}`, zone: 'stepwell' as ZoneId, at: on2(WELL.r1 - 0.42, s * 93), yaw: s * 93 + 180 })), ...[-1, 1].map((s, i) => ({ id: `stepwell-${i + 3}`, zone: 'stepwell' as ZoneId, at: on2(WELL.r1 - 0.42, s * 24), yaw: s * 24 + 180 })),
  { id: 'frieze-1', zone: 'frieze', at: on2(51, 66), yaw: 66 }, { id: 'frieze-2', zone: 'frieze', at: on2(51, 82), yaw: 262 },
  ...[-1, 1].map((k, i) => ({ id: `colossus-${i + 1}`, zone: 'colossus' as ZoneId, at: [COLOSSUS.x0 + 0.4, COLOSSUS.zc + k * 6.6] as Pt, yaw: 90 })), ...[-1, 1].map((k, i) => ({ id: `colossus-${i + 3}`, zone: 'colossus' as ZoneId, at: [72, COLOSSUS.zc + k * 6.2] as Pt, yaw: k < 0 ? 180 : 0 })),
  { id: 'star-1', zone: 'star', at: [STAR.x, STAR.zc + 5], yaw: 0 }, { id: 'star-2', zone: 'star', at: [STAR.x, STAR.zc - 5], yaw: 180 },
  ...([1, -1] as const).flatMap((s) => [66.5, 113.5].map((a, i) => ({ id: `${s > 0 ? 'dawn' : 'moon'}-${i + 1}`, zone: (s > 0 ? 'dawn' : 'moon') as ZoneId, at: onH(30.42, s * a), yaw: s * a }))),
  { id: 'lotus-1', zone: 'lotus', at: polar(LOTUS.c, 7.6, 300), yaw: 120 }, { id: 'lotus-2', zone: 'lotus', at: polar(LOTUS.c, 7.6, 30), yaw: 210 },
]

/** What stood in the hall, round the well, among the reliefs and under the stars, each on the stand it had: its name, its kind, half its width. */
const STOOD = `hall-axis-1:p:.7 hall-axis-2:p:.7 hall-axis-3:l:.8 hall-w1:p:.55 hall-e1:p:.55 hall-w2:p:.55 hall-e2:p:.55 hall-w3:p:.55 hall-e3:p:.55 hall-w4:p:.55 hall-e4:p:.55 hall-ww1:l:.8 hall-ee1:l:.8 hall-ww2:l:.8 hall-ee2:l:.8 hall-ww3:l:.8 hall-ee3:l:.8 hall-well-1:p:.55 hall-well-2:p:.55 well-north:f:1.5 well-w1:l:.9 well-e1:l:.9 well-w2:l:.9 well-e2:l:.9 well-w3:l:.9 well-e3:l:.9 well-w4:l:.9 well-e4:l:.9 hall-w5:p:.6 hall-e5:p:.6 hall-w6:p:.6 well-w5:p:.6 well-e5:p:.6 well-w6:p:.6 well-e6:p:.6 well-w7:p:.6 well-e7:p:.6 well-s1:p:.5 well-s2:p:.5 well-n2:p:.6 hall-w7:p:.55 hall-w8:p:.55 hall-w9:p:.55 hall-w10:p:.55 well-w8:p:.6 well-w9:p:.6 hall-e7:p:.55 hall-e8:p:.55 hall-e9:p:.55 hall-e10:p:.55 well-e8:p:.6 well-e9:p:.6 hall-e6:p:.6 well-s3:p:.5 well-s4:p:.5 frieze-c1:p:.6 frieze-c2:p:.6 frieze-c3:p:.6 star-c:p:.8 star-1:p:.55 star-2:p:.55 star-3:p:.55 star-4:p:.55 star-5:p:.55 star-6:p:.55 star-7:p:.55 star-8:p:.55`
  .split(' ').map((s) => { const [id, k, r] = s.split(':'); return { id, stand: ({ p: 'plinth', l: 'low', f: 'floor' } as const)[k as 'p' | 'l' | 'f'], r: +r } })
export interface Placed { id: string; zone: ZoneId; x: number; z: number; yaw: number; stand: 'plinth' | 'low' | 'floor' | 'wall'; r: number; /** top of the stand, where it is not the usual one */ y?: number }
/** The sill for three friezes in the Court of the Morning: how far out from the hall's middle, how high, and where on it each of them has its middle, from north to south. */
export const FRIEZE_SILL = { r: 49.86, y: 1.31, half: 1.8 }, FRIEZE_ROW = [-1.19, 0, 1.175]
/** The place of honour in the Lotus Court, before the middle of its western wall. */
export const HONOUR: { at: Pt; yaw: number } = (() => { const a = WEDGE_W.at(-1)!, b = on1(94, 264), l = Math.hypot(a[0] - b[0], a[1] - b[1]), n: Pt = [(a[1] - b[1]) / l, -(a[0] - b[0]) / l]; return { at: [(a[0] + b[0]) / 2 + n[0] * 0.95, (a[1] + b[1]) / 2 + n[1] * 0.95], yaw: azimuth([0, 0], n) } })()
export const NORTH_SLOTS: Placed[] = (() => {
  const put = (s: (typeof STOOD)[number], zone: ZoneId, [x, z]: Pt, yaw: number): Placed => ({ ...s, zone, x, z, yaw: ((yaw % 360) + 360) % 360 }), of = (re: RegExp) => STOOD.filter((s) => re.test(s.id)), out: Placed[] = []
  // the hall: three on its axis, the large ones against the wall, the others under the light wells, all turned to the middle
  const axis: Record<string, Pt> = { 'hall-axis-1': CH, 'hall-axis-2': [0, CH[1] - 12.1], 'hall-axis-3': [0, CH[1] + 12.1] }, outer = [18, 34, 50, 74, 106, 130, 146, 162].flatMap((a) => [a, -a]), inner = [11.25, 33.75, 56.25, 78.75, 101.25, 123.75].flatMap((a) => [a, -a])
  for (const s of of(/^hall-axis/)) out.push(put(s, 'hall', axis[s.id], 180))
  of(/^hall-/).filter((s) => !axis[s.id]).sort((a, b) => b.r - a.r).forEach((s, i) => { const p = i < 16 ? onH(25.5, outer[i]) : onH(18.8, inner[i - 16]); out.push(put(s, 'hall', p, azimuth(p, CH))) })
  // the well: two by the fall, twelve in the notches of the star, ten against the cloister's wall
  const bays = [67.5, 112.5, 157.5, 202.5, 247.5, 292.5].flatMap((a) => [a - 5, a + 5]), wall = [60, 72, 84, 112, 126, 140, 154, 206, 220, 262]
  for (const s of of(/^well-n/)) out.push(put(s, 'stepwell', [s.id === 'well-north' ? -16.5 : 16.5, C2[1] - 27], 180))
  of(/^well-[^n]/).forEach((s, i) => { const p = i < 12 ? on2(29.2, bays[i]) : on2(39.4, wall[i - 12]); out.push(put(s, 'stepwell', p, azimuth(p, C2))) })
  of(/^frieze-c/).forEach((s, i) => { const a = [58, 76, 88][i]; out.push(put(s, 'frieze', on2(51, a), a + 270)) })
  const sky: Pt = [STAR.x, STAR.zc]; for (const s of of(/^star-c/)) out.push(put(s, 'star', sky, 90))
  of(/^star-\d/).forEach((s, i) => { const a = [28, 138, 354, 186, 306, 234, 282, 258][i]; out.push(put(s, 'star', polar(sky, STAR.r - (i ? 1.7 : 2), a), a + 180)) }) // the first, the sun god, stands where the midday sun comes down
  // new, and empty: one in each cell, five blocks of the Quarry, three under the open sky in either moon court
  const more = (id: string, zone: ZoneId, p: Pt, yaw: number, r: number, stand: Placed['stand'] = 'plinth', y?: number) => out.push({ ...put({ id, stand: stand === 'wall' ? 'low' : stand, r }, zone, p, yaw), stand, ...(y === undefined ? {} : { y }) })
  CELLS.forEach((a, k) => more(`cell-${k + 1}`, 'cells', on2(44.4, a), a + 180, 0.45)); [54, 58, 62, 66, 74].forEach((t, i) => more(`quarry-${i + 1}`, 'quarry', inWing('workshop', t + 6, 13.4), 35, i < 3 ? 1 : 0.8, i === 3 ? 'floor' : 'low'))
  for (const s of [1, -1] as const) [52, 76, 104].forEach((a, i) => more(`${s > 0 ? 'dawn' : 'moon'}-${i + 1}`, s > 0 ? 'dawn' : 'moon', onH(32, s * a), s * a, 0.7, 'low'))
  // three friezes on one sill in the wall of shrines of the morning; a drum's slab and its frieze back to back; one before the deep niche of the Lotus Court; an old stone under the sky
  FRIEZE_ROW.forEach((d, i) => more(`dawn-${i + 4}`, 'dawn', onH(FRIEZE_SILL.r, 90 + (d / FRIEZE_SILL.r) * (180 / Math.PI)), 270, 0.55, 'wall', FRIEZE_SILL.y))
  more('frieze-c4', 'frieze', on2(51, 93.7), 94 + 270, 0.6, 'low'); more('frieze-c5', 'frieze', on2(51, 94.3), 94 + 90, 1.05, 'low', 1.12)
  more('lotus-1', 'lotus', HONOUR.at, HONOUR.yaw, 0.55, 'plinth', 0.7); more('moon-4', 'moon', onH(41, -48), 132, 0.75, 'low')
  return out
})()
/** Works that share one bed: a row on a sill in the wall, two back to back against one slab. The floor each bed takes, as circles. */
export const SHARED: { ids: string[]; rounds: { x: number; z: number; r: number }[] }[] = [
  { ids: ['dawn-4', 'dawn-5', 'dawn-6'], rounds: [...Array(13)].map((_, i) => { const [x, z] = onH(FRIEZE_SILL.r - 0.01, 90 + (((i / 6 - 1) * (FRIEZE_SILL.half - 0.13)) / FRIEZE_SILL.r) * (180 / Math.PI)); return { x, z, r: 0.13 * 1.15 } }) },
  { ids: ['frieze-c4', 'frieze-c5'], rounds: [-0.85, 0, 0.85].map((d) => { const [x, z] = on2(51 + d, 94); return { x, z, r: 0.42 * 1.15 } }) },
]
/** Stands of the plan that wait for a work. */
export const EMPTY_NORTH = NORTH_SLOTS.filter((s) => ['cells', 'quarry', 'dawn', 'moon', 'lotus'].includes(s.zone) || s.id === 'frieze-c4' || s.id === 'frieze-c5').map((s) => s.id)

/* ------------------------------------------------------------------ the mountain over it */

const far = (o: Outline) => (x: number, z: number) => -o.depth(x, z), OPEN = (['dawn', 'moon', 'quarry', 'lotus'] as const).map((id) => far(outline(NORTH_ROOMS.find((r) => r.id === id)!.shape)))
/** Metres from the crescent of the reliefs. */
export const reliefGap = (x: number, z: number) => { const h = Math.hypot(x - C2[0], z - C2[1]), a = azimuth(C2, [x, z]), off = Math.max(FRIEZE.a0 - a, a - FRIEZE.a1); return Math.max(FRIEZE.r0 - h, h - FRIEZE.r1, off > 0 && off < 180 ? h * Math.sin(rad(Math.min(90, off))) : -1) }
/** 0 at the openings, 1 where the rock may do as it likes. */
export const northCalm = (x: number, z: number) => Math.min(
  smooth(3, 16, Math.hypot(x - C2[0], z - C2[1]) - WELL.half), smooth(3, 12, Math.hypot(x - CH[0], z - CH[1]) - HALL.r), smooth(2, 12, Math.max(COLOSSUS.x0 - x, x - COLOSSUS.back, Math.abs(z - COLOSSUS.zc) - COLOSSUS.half)),
  smooth(2, 10, reliefGap(x, z)), smooth(2, 10, Math.hypot(x - STAR.x, z - STAR.zc) - 3), ...OPEN.map((d) => smooth(1, 9, d(x, z))))
/** Never thinner than the rock the rooms need above them. */
export function northRoof(x: number, z: number) {
  const bump = (d: number, top: number) => top - 4 * smooth(0, 14, d) - 30 * smooth(10, 30, d), d = Math.hypot(x - CH[0], z - CH[1])
  return Math.max(bump(d - HALL.r, HALL.h + 3.4), d < 26 ? HALL.dome.top + 2.9 - 8 * smooth(9, 24, d) : -99, bump(reliefGap(x, z), FRIEZE.h + 2.6), bump(Math.hypot(x - STAR.x, z - STAR.zc) - 6, STAR.h + STAR.rise + 2.8), bump(Math.hypot(x - ANTE.c[0], z - ANTE.c[1]) - 5, 9.2), bump(Math.max(COLOSSUS.x1 - 1 - x, x - COLOSSUS.back - 1.5, Math.abs(z - COLOSSUS.zc) - 10, 0), COLOSSUS.nicheH + 5))
}
/** The evening gate: west of the Colossus the skin is held under the line of the low sun to the figure's feet. */
export function eveningGate(x: number, z: number, h: number) {
  const off = Math.abs(z - COLOSSUS.zc); if (off > 22 || x > COLOSSUS.x0 + 1) return h
  const line = COLOSSUS.baseH + (COLOSSUS.base - x) * Math.tan(rad(19.1)) - 0.6; return h > line ? h + (line - h) * (1 - smooth(10, 22, off)) : h
}
/** Holes in the skin: no boulder lies and no bush grows there. */
export const NORTH_SKIES: { shape: Shape; grow: number }[] = [
  { shape: disc(...C2, WELL.half), grow: 1 }, ...(['dawn', 'moon', 'quarry', 'lotus', 'colossus'] as const).map((id) => ({ shape: NORTH_ROOMS.find((r) => r.id === id)!.shape, grow: 1 })), ...BENCHED.filter((b) => b.from > 12).map((b) => ({ shape: { k: 'poly', p: b.p } as Shape, grow: 1 })),
  ...HALL.wells.map(([x, z]) => ({ shape: disc(x, z, 3), grow: 1 })), { shape: { k: 'sector', c: C2, r0: 49, r1: 53, a0: FRIEZE.a0, a1: FRIEZE.a1 }, grow: 1 }, { shape: disc(STAR.x, STAR.zc, 5), grow: 1 }, { shape: disc(ANTE.c[0], ANTE.c[1], ANTE.mouth), grow: 1 },
]
