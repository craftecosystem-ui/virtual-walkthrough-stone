/** THE PLAN AS IT WAS before stage 3 of docs/ARCHITECTURE.md moved the rooms (11f8609), kept word for word: the proposal's numbers are measured from it, and tests/unit/stone-stage3.test.ts counts today's works against it. Nothing in the museum reads it. */
/**
 * THE PLAN: one mountain, thirteen places, nothing built, only removed.
 * Pure data and maths (no three.js, no DOM): the geometry generator, the light bake, walking, the
 * minimap, the plan drawing in docs/ and the curator's studio all read this file, so they cannot disagree.
 * 1 unit = 1 metre; +x east, +y up, -z north. The visitor enters from the south, facing north.
 * The rooms, their doors and what stands in them are written down as LAYOUT, near the end; layout.ts says what can be asked of it (docs/PLAN.md).
 */
import { lay, type Air, type Land, type Layout } from '../../src/stone/world/layout.ts'
import { block, box, disc, outline, type Shape } from '../../src/stone/world/outline.ts'

export type Vec3 = [number, number, number]
export type ZoneId = 'cleft' | 'court' | 'sanctum' | 'hall' | 'nave' | 'marble' | 'stepwell' | 'rim' | 'workshop' | 'bazaar' | 'frieze' | 'colossus' | 'star'

export interface Zone {
  id: ZoneId
  name: string
  line: string
  /** Where "go to this room" puts the visitor: x, z, yaw (degrees, 0 = north, 90 = east). */
  arrive: [number, number, number]
  /** Height of the floor there. */
  floor: number
}

export const ZONES: Zone[] = [
  { id: 'cleft', name: 'The Cleft', line: 'The mountain opens', arrive: [0, 122, 0], floor: 5.9 },
  { id: 'court', name: 'Court of the Monolith', line: 'A tower with no foundations, because it was never put there', arrive: [0, 33, 0], floor: 0 },
  { id: 'sanctum', name: 'The Sanctum', line: 'One flame, one figure', arrive: [0, 0.6, 0], floor: 0 },
  { id: 'hall', name: 'Hall of Pillars', line: 'Sixty-four pillars left standing in the dark', arrive: [0, -48.5, 0], floor: 0 },
  { id: 'nave', name: 'The Nave', line: 'Stone that remembers being timber', arrive: [43, -4, 90], floor: 0 },
  { id: 'marble', name: 'The White Gallery', line: 'From the Nile to the Atlantic', arrive: [-43, -4, 270], floor: 0 },
  { id: 'workshop', name: 'The Workshop', line: 'How a block becomes a figure', arrive: [41.5, 18.9, 90], floor: 0 },
  { id: 'bazaar', name: 'The Bazaar', line: 'The workshop’s own collection', arrive: [-41.5, 18.9, 270], floor: 0 },
  { id: 'stepwell', name: 'The Descent', line: 'Down to the water, across the ocean', arrive: [0, -108, 0], floor: 0 },
  { id: 'frieze', name: 'The Gallery of Reliefs', line: 'Two walls that tell their stories in shadow', arrive: [40, -124.5, 90], floor: 0 },
  { id: 'colossus', name: 'Court of the Colossus', line: 'A figure as tall as a house, turned to the evening sun', arrive: [92, -124.5, 90], floor: 0 },
  { id: 'star', name: 'The Star Chamber', line: 'A sky of stone, ring within ring', arrive: [-43.5, -124.5, 270], floor: 0 },
  { id: 'rim', name: 'The Rim', line: 'The whole mountain, and the country it was cut from', arrive: [20, 45, 332], floor: 43 },
]

export const CLEFT = { z0: 134, z1: 40, y0: 6 }
export const COURT = { x: 34, z: 40, wall: 36 }
export const MONO = { z: -4, half: 9, h: 31, moatIn: 10.5, moatOut: 15, bridge: 2.2, /** top of the moat's water, and its bed */ water: -0.32, bed: -3.4, cella: 3.6, cellaH: 6.5, doorW: 1.3, doorH: 4.4 }
export const HALL = { x: 27, z0: -46, z1: -100, h: 11, pitch: 6, wells: [[0, -60], [0, -78], [-18, -54], [18, -54], [-18, -72], [18, -72], [-12, -90], [12, -90]] as [number, number][], wellHalf: 1.5 }
export const NAVE = { x0: 40, x1: 96, zc: -4, half: 7.4, spring: 10.2, col: 4.7, windowY: 11, windowR: 3.4 }
export const MARBLE = { x0: -40, x1: -100, zc: -4, half: 7, h: 10, slot: 1.3, domeR: 10, domeX: -109 }
export const WELL = { zc: -138, half: 32, pit: 24, tiers: 5, tierH: 3, inset: 3.2, stair: 2.6, wall: 17, /** top of the pool's water, and its bed: deep enough to dive into from the lip of the fall */ water: -14.2, bed: -20 }
/** Two later rooms, one either side of the court, each entered between two pillars of the cloister. Same size, mirrored. */
export const SIDE = { x0: 40, x1: 76, zc: 18.9, half: 8, h: 8.6, door: 1.9, doorH: 4.6, /** the long skylight: centre, half-length, half-width, and half-width where it reaches the mountain's skin */ sky: [58, 11.5, 1.5, 5.4] as const }
/** The third cutting, either side of the Descent and entered through its arcade: a hall of relief, a court open to the sky for one great figure, and a domed chamber. */
export const FRIEZE = { x0: 38, x1: 86, zc: WELL.zc + 13.5, half: 7, h: 8.6, door: 1.9, doorH: 4.6, /** to the colossus */ gate: 3, gateH: 7, bays: 8, bay: 6, /** half-size of a carved panel, and its foot and head */ panel: [2.2, 1.0, 6.4] as const, /** skylight: centre, half-length, half-width, half-width at the mountain's skin */ sky: [62, 19, 1.1, 4] as const }
/** The great wall panels, north wall from the west and then south wall from the west: which sculpture of the collection each one is carved after. */
export const RELIEFS = ['harihara', 'durga', 'uma-maheshvara', 'shiva', 'pala-vishnu', 'ganesha-arch', 'ravana-kailasa', 'harihara-slab', 'amaravati', 'pala-buddha', 'great-departure', 'buddha-earth', 'birth-of-buddha', 'tang-stele', 'yaxchilan-lintel', 'rahu'] as const
/** The court is open to the sky; the figure sits in a niche beyond x1 and faces west, to the evening sun. */
export const COLOSSUS = { x0: 90, x1: 113, zc: FRIEZE.zc, half: 13, /** the niche: half-width, height, back wall */ niche: 8.2, nicheH: 19, back: 119, /** the base's front edge, its height, half-width; then the figure */ base: 109.5, baseH: 1.6, baseHalf: 6.6, tall: 15, of: 'gandhara-buddha' }
export const STAR = { x: -54, zc: FRIEZE.zc, r: 12, h: 6, rise: 6.6, door: 1.9, doorH: 4.6,
  /** The eye of its dome, and the shaft above it: how far it opens at the top to the west, east, north and south. It leans to the midday sun, so that the beam reaches the sun god. */
  eye: 1.5, sky: [4.4, 2.4, 2.4, 6] }
export const EYE = 1.66

/** Winding centre line and half-width of the cleft. */
export const cleftX = (z: number) => {
  const t = Math.min(1, Math.max(0, (z - CLEFT.z1) / (CLEFT.z0 - CLEFT.z1)))
  return Math.sin(t * Math.PI * 2.5) * 7.5 * Math.sin(t * Math.PI)
}
export const cleftHalf = (z: number) => {
  const t = Math.min(1, Math.max(0, (z - CLEFT.z1) / (CLEFT.z0 - CLEFT.z1)))
  return 2.1 + 0.8 * Math.sin(t * 17) * Math.sin(t * Math.PI) + 5 * Math.max(0, t - 0.86) * 4
}
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** The main flight of the stepwell runs north from the south rim to the water. */
export const WELL_STAIR = { z0: WELL.zc + WELL.pit, z1: WELL.zc + WELL.pit - 21, drop: WELL.tiers * WELL.tierH - 0.6 }

/** The edges of its terraces, from the top one down. */
export const TIERS: Shape[] = [...Array(WELL.tiers)].map((_, t) => block(0, WELL.zc, WELL.pit - t * WELL.inset))

/** A paved terrace on the mountain's skin, above the court's south-east corner. Reached by the stair door in the cloister below it. */
export const RIM = { x0: 9, x1: 33, z0: 40.4, z1: 58, y: 43, door: [COURT.x - 1.6, 36.6] as [number, number] }

/* ------------------------------------------------------------------ what stands in the rooms */

const M = MONO
/** Two thin falls either side of the court's north portal, each into its own stone bowl. */
export const COURT_FALLS = [-7.5, 7.5].map((x) => ({ x, z: -COURT.z + 2.5, r: 1.75 }))

export const PILLARS: [number, number][] = []
for (let i = -4; i < 4; i++) for (let j = 0; j < 8; j++) PILLARS.push([i * HALL.pitch + 3, HALL.z0 - 6 - j * HALL.pitch])
export const NAVE_COLS: [number, number][] = []
for (let i = 0; i < 13; i++) for (const s of [-1, 1]) NAVE_COLS.push([NAVE.x0 + 3.5 + i * 3.7, NAVE.zc + s * NAVE.col])
export const CLOISTER: [number, number][] = []
for (const s of [-1, 1]) for (let i = 0; i < 12; i++) {
  const z = -35.5 + i * 6.4
  if (Math.abs(z - NAVE.zc) > 4) CLOISTER.push([s * (COURT.x - 5), z])
}
export const STUPA = { x: NAVE.x1 - 3.2, z: NAVE.zc, r: 2.5 }

/** The two giant pillars of the court's north portal. */
export const PORTAL: [number, number][] = [-1, 1].map((s) => [s * 3.1, -COURT.z + 1.2])

/** What can be seen from each room (portal culling, checked by tests/unit/stone-plan.test.ts). */
export const SEES: Record<ZoneId, ZoneId[]> = {
  cleft: ['cleft', 'court', 'hall'],
  court: ['court', 'cleft', 'sanctum', 'hall', 'nave', 'marble', 'stepwell', 'workshop', 'bazaar'],
  sanctum: ['sanctum', 'court', 'cleft'],
  hall: ['hall', 'court', 'stepwell', 'sanctum'],
  nave: ['nave', 'court', 'marble'],
  marble: ['marble', 'court', 'nave'],
  stepwell: ['stepwell', 'hall', 'court', 'frieze', 'star', 'colossus'],
  frieze: ['frieze', 'colossus', 'stepwell', 'star'],
  colossus: ['colossus', 'frieze', 'stepwell'],
  star: ['star', 'stepwell', 'frieze'],
  workshop: ['workshop', 'court', 'bazaar'],
  bazaar: ['bazaar', 'court', 'workshop'],
  rim: ['rim', 'court', 'cleft', 'stepwell', 'sanctum', 'hall', 'nave', 'marble', 'workshop', 'bazaar', 'colossus', 'frieze', 'star'],
}

/** The openings between rooms, a little larger than they are: [x0, y0, z0, x1, y1, z1]. A room is drawn only while one is in view (engine.show). */
type Box6 = readonly [number, number, number, number, number, number]
const NORTH: Box6 = [-7.5, -1, HALL.z0 - 1, 7.5, 13, -COURT.z + 1.5], SOUTH: Box6 = [-9, -2, HALL.z1 - 8, 9, 13, HALL.z1 + 2], EAST: Box6 = [COURT.x - 1.5, -1, NAVE.zc - NAVE.windowR - 0.8, NAVE.x0 + 1.5, NAVE.windowY + NAVE.windowR + 0.8, NAVE.zc + NAVE.windowR + 0.8], WEST: Box6 = [MARBLE.x0 - 1.5, -1, MARBLE.zc - 4, -COURT.x + 1.5, 8, MARBLE.zc + 4]
const SHOP: Box6 = [-SIDE.x0 - 1.5, -1, SIDE.zc - SIDE.door - 1, -COURT.x + 1.5, SIDE.doorH + 1.2, SIDE.zc + SIDE.door + 1], WORK: Box6 = [COURT.x - 1.5, -1, SIDE.zc - SIDE.door - 1, SIDE.x0 + 1.5, SIDE.doorH + 1.2, SIDE.zc + SIDE.door + 1]
const LEFT: Box6 = [WELL.half - 1.5, -1, FRIEZE.zc - FRIEZE.door - 1, FRIEZE.x0 + 1.5, FRIEZE.doorH + 1.2, FRIEZE.zc + FRIEZE.door + 1], GATE: Box6 = [FRIEZE.x1 - 1.5, -1, FRIEZE.zc - FRIEZE.gate - 1, COLOSSUS.x0 + 1.5, FRIEZE.gateH + 1.2, FRIEZE.zc + FRIEZE.gate + 1], RIGHT: Box6 = [STAR.x + STAR.r - 2, -1, STAR.zc - STAR.door - 1, -WELL.half + 1.5, STAR.doorH + 1.2, STAR.zc + STAR.door + 1]
const only = (to: ZoneId[], b: Box6) => Object.fromEntries(to.map((z) => [z, b]))
export const OPENINGS: Partial<Record<ZoneId, Partial<Record<ZoneId, Box6>>>> = {
  court: { hall: NORTH, stepwell: NORTH, nave: EAST, marble: WEST, workshop: WORK, bazaar: SHOP },
  hall: { court: NORTH, sanctum: NORTH, stepwell: SOUTH }, stepwell: { hall: SOUTH, court: SOUTH, frieze: LEFT, colossus: LEFT, star: RIGHT },
  frieze: { stepwell: LEFT, star: LEFT, colossus: GATE }, colossus: { frieze: GATE, stepwell: GATE }, star: only(['stepwell', 'frieze'], RIGHT),
  nave: only(['court', 'marble'], EAST), marble: only(['court', 'nave'], WEST), workshop: only(['court', 'bazaar'], WORK), bazaar: only(['court', 'workshop'], SHOP),
}

/* ------------------------------------------------------------------ light */

export const sunDir = (azDeg: number, elDeg: number): Vec3 => {
  const a = (azDeg * Math.PI) / 180, e = (elDeg * Math.PI) / 180
  return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)]
}
/** Directions TOWARDS the light (azimuth from north, clockwise). Both suns are baked. */
export const SUN_DAY = sunDir(208, 47.9)
/** Low and due west of the nave's window, so it reaches the stupa at the far end. */
export const SUN_GOLD = sunDir(270, 19.1)

export interface Lamp { p: Vec3; power: number; /** standing lamp, or a hanging ring of flames */ hang?: number }
export const LAMPS: Lamp[] = [
  { p: [1.95, 2.6, M.z - 1.5], power: 9 },
  ...[-22.6, -12.4, -8].map((x) => ({ p: [x, 2.6, COURT.z - 1.7] as Vec3, power: 12 })), // before the map wall
  ...[-1, 1].flatMap((s) => [[-55], [-73], [-91]].map(([z]) => ({ p: [s * 12, 3.4, z] as Vec3, power: 26 }))),
  ...[-1, 1].flatMap((s) => [50, 64.8, 79.6].map((x) => ({ p: [x, 3.2, NAVE.zc + s * 6.4] as Vec3, power: 11 }))),
  { p: [NAVE.x1 - 7.5, 5.6, NAVE.zc], power: 18, hang: 14.4 },
  ...[-52, -68, -84].map((x) => ({ p: [x, 5.6, MARBLE.zc] as Vec3, power: 22, hang: 10 })),
  { p: [MARBLE.domeX, 8.2, MARBLE.zc], power: 40, hang: 16.4 },
  ...[-69, -87].map((z) => ({ p: [0, 6.4, z] as Vec3, power: 26, hang: 11 })),
  ...[-1, 1].flatMap((s) => [-22, 14].map((z) => ({ p: [s * (COURT.x - 2.2), 3.2, z] as Vec3, power: 16 }))),
  ...[-1, 1].flatMap((s) => [53.5, 62.5].map((x) => ({ p: [s * x, 5.0, SIDE.zc] as Vec3, power: 24, hang: SIDE.h - 0.7 }))),
  ...[-1, 1].flatMap((s) => [-1, 1].map((t) => ({ p: [s * 28.5, 3.2, WELL.zc + t * 20] as Vec3, power: 16 }))),
  ...[-1, 1].flatMap((s) => [44, 56, 68, 80].map((x) => ({ p: [x, 3.0, FRIEZE.zc + s * (FRIEZE.half - 1.3)] as Vec3, power: 13 }))),
  ...[-1, 1].map((s) => ({ p: [COLOSSUS.base - 1, 3.2, COLOSSUS.zc + s * 7.6] as Vec3, power: 24 })),
  ...[6, 54, 126, 174, 222, 270, 318].map((a) => ({ p: [STAR.x + Math.sin((a * Math.PI) / 180) * (STAR.r - 1.2), 3.0, STAR.zc - Math.cos((a * Math.PI) / 180) * (STAR.r - 1.2)] as Vec3, power: 15 })),
]

/** Every flame: the lamps, the rings of the chandeliers, and the oil lamps set along the stepwell's terraces. [x, y, z, size] */
export const FLAMES: [number, number, number, number][] = []
export const CHANDELIER_R = 0.95
for (const l of LAMPS) {
  if (!l.hang) FLAMES.push([...l.p, 1])
  else for (let k = 0; k < 12; k++) FLAMES.push([l.p[0] + Math.sin((k * Math.PI) / 6) * CHANDELIER_R, l.p[1], l.p[2] + Math.cos((k * Math.PI) / 6) * CHANDELIER_R, 0.62])
}
export const DIYAS: Vec3[] = []
for (let t = 0; t < WELL.tiers - 1; t++) {
  const r = WELL.pit - t * WELL.inset - (t ? 0.35 : -0.35), y = -t * WELL.tierH, n = Math.floor((2 * r) / 2.1)
  for (let k = 0; k <= n; k++) { const q = -r + (2 * r * k) / n; for (const s of [-1, 1]) { DIYAS.push([s * r, y, WELL.zc + q]); if (k > 0 && k < n && !(s > 0 && Math.abs(q) < WELL.stair + 0.8) && !(s < 0 && Math.abs(q) < 8)) DIYAS.push([q, y, WELL.zc + s * r]) } }
}
for (const s of [-1, 1]) for (let k = 0; k < 16; k++) DIYAS.push([s * (MONO.moatIn - 0.3), 0, MONO.z - MONO.moatIn + 0.5 + k * ((2 * MONO.moatIn - 1) / 15)])
for (const d of DIYAS) FLAMES.push([d[0], d[1] + 0.13, d[2], 0.42])

/* ------------------------------------------------------------------ where pieces stand */

export type Stand = 'plinth' | 'low' | 'floor' | 'wall' | 'altar'
export interface Slot { id: string; zone: ZoneId; x: number; z: number; yaw: number; stand: Stand; /** top of the stand */ y: number; /** half-width of the stand */ r: number }
export const SLOTS: Slot[] = []
const slot = (id: string, zone: ZoneId, x: number, z: number, yaw: number, stand: Stand = 'plinth', r = 0.42, y = stand === 'plinth' ? 1.0 : stand === 'low' ? 0.45 : stand === 'altar' ? 1.1 : stand === 'wall' ? 1.15 : 0.12) =>
  SLOTS.push({ id, zone, x, z, yaw, stand, y, r })
// yaw = the way the piece faces: 0 north, 90 east, 180 south, 270 west
slot('sanctum-1', 'sanctum', 0, M.z - 1.9, 180, 'altar', 0.8)
slot('court-axis', 'court', 0, 20.5, 0, 'low', 1.5)
slot('court-sw', 'court', -20, 20, 135, 'low', 1.0)
slot('court-se', 'court', 20, 20, 225, 'low', 1.0)
slot('court-nw', 'court', -20, -29, 45, 'low', 1.0)
slot('court-ne', 'court', 20, -29, 315, 'low', 1.0)
for (const [i, z] of [-32.3, -19.5, 11.8, 24.6].entries()) {
  slot(`cloister-w${i + 1}`, 'court', -COURT.x + 1.5, z, 90, 'low', 0.75)
  slot(`cloister-e${i + 1}`, 'court', COURT.x - 1.5, z, 270, 'low', 0.75)
}
// the hall: the axis under its two light wells, then a double row down each side aisle
slot('hall-axis-1', 'hall', 0, -60, 180, 'plinth', 0.7)
slot('hall-axis-2', 'hall', 0, -78, 180, 'plinth', 0.7)
slot('hall-axis-3', 'hall', 0, -69, 180, 'low', 0.8)
for (const [i, z] of [-55, -67, -79, -91].entries()) {
  slot(`hall-w${i + 1}`, 'hall', -6, z, 90, 'plinth', 0.55)
  slot(`hall-e${i + 1}`, 'hall', 6, z, 270, 'plinth', 0.55)
}
for (const [i, z] of [-55, -73, -91].entries()) {
  slot(`hall-ww${i + 1}`, 'hall', -HALL.x + 1.3, z, 90, 'low', 0.8)
  slot(`hall-ee${i + 1}`, 'hall', HALL.x - 1.3, z, 270, 'low', 0.8)
}
slot('hall-well-1', 'hall', -18, -72, 90, 'plinth', 0.55)
slot('hall-well-2', 'hall', 18, -72, 270, 'plinth', 0.55)
for (let i = 0; i < 6; i++) {
  const x = NAVE.x0 + 5.35 + i * 7.4
  slot(`nave-n${i + 1}`, 'nave', x, NAVE.zc - NAVE.half + 0.75, 180, 'plinth', 0.5)
  slot(`nave-s${i + 1}`, 'nave', x, NAVE.zc + NAVE.half - 0.75, 0, 'plinth', 0.5)
}
slot('nave-apse', 'nave', NAVE.x1 - 7.6, NAVE.zc, 270, 'altar', 0.7)
for (let i = 0; i < 7; i++) {
  const x = MARBLE.x0 - 5 - i * 8
  slot(`marble-n${i + 1}`, 'marble', x, MARBLE.zc - MARBLE.half + 1.1, 180, 'plinth', 0.55)
  slot(`marble-s${i + 1}`, 'marble', x, MARBLE.zc + MARBLE.half - 1.1, 0, 'plinth', 0.55)
}
slot('marble-dome', 'marble', MARBLE.domeX, MARBLE.zc, 90, 'plinth', 0.8)
for (const [i, a] of [215, 325, 270].entries()) {
  const t = (a * Math.PI) / 180
  slot(`marble-d${i + 1}`, 'marble', MARBLE.domeX + Math.sin(t) * 8, MARBLE.zc - Math.cos(t) * 8, (a + 180) % 360, 'low', 0.9)
}
slot('well-north', 'stepwell', -15.5, WELL.zc - 28, 180, 'floor', 1.5)
for (const [i, z] of [WELL.zc + 18, WELL.zc + 6, WELL.zc - 6, WELL.zc - 18].entries()) {
  slot(`well-w${i + 1}`, 'stepwell', -28.6, z, 90, 'low', 0.9)
  slot(`well-e${i + 1}`, 'stepwell', 28.6, z, 270, 'low', 0.9)
}
// second gathering: in the bays the first left open, always clear of the middle of a room and of its doors
slot('court-w', 'court', -22, 8, 90, 'low', 1.1)
slot('court-e', 'court', 22, 8, 270, 'low', 1.1)
slot('hall-w5', 'hall', -12, -61, 90, 'plinth', 0.6)
slot('hall-e5', 'hall', 12, -61, 270, 'plinth', 0.6)
slot('hall-w6', 'hall', -12, -79, 90, 'plinth', 0.6)
for (const [i, x] of [56.45, 71.25].entries()) {
  slot(`nave-n${i + 7}`, 'nave', x, NAVE.zc - NAVE.half + 0.75, 180, 'plinth', 0.5)
  slot(`nave-s${i + 7}`, 'nave', x, NAVE.zc + NAVE.half - 0.75, 0, 'plinth', 0.5)
}
for (let i = 0; i < 6; i++) {
  slot(`marble-n${i + 8}`, 'marble', MARBLE.x0 - 9 - i * 8, MARBLE.zc - MARBLE.half + 1.1, 180, 'plinth', 0.5)
  slot(`marble-s${i + 8}`, 'marble', MARBLE.x0 - 9 - i * 8, MARBLE.zc + MARBLE.half - 1.1, 0, 'plinth', 0.5)
}
for (const [i, z] of [WELL.zc + 9, WELL.zc, WELL.zc - 12].entries()) { // the first stood where the doors of the third cutting are now
  slot(`well-w${i + 5}`, 'stepwell', -28.6, z, 90, 'plinth', 0.6)
  slot(`well-e${i + 5}`, 'stepwell', 28.6, z, 270, 'plinth', 0.6)
}
slot('well-s1', 'stepwell', -14, WELL.zc + 28.6, 0, 'plinth', 0.5)
slot('well-s2', 'stepwell', 14, WELL.zc + 28.6, 0, 'plinth', 0.5)
slot('well-n2', 'stepwell', 15.5, WELL.zc - 28, 180, 'plinth', 0.6)
// third gathering, with the two later rooms
for (const [i, x] of [44.5, 50.5, 56.5, 62.5, 68.5, 73.5].entries()) {
  slot(`bazaar-n${i + 1}`, 'bazaar', -x, SIDE.zc - SIDE.half + 1.3, 180, 'plinth', 0.5)
  slot(`bazaar-s${i + 1}`, 'bazaar', -x, SIDE.zc + SIDE.half - 1.3, 0, 'plinth', 0.5)
}
for (const s of [-1, 1]) {
  const d = s < 0 ? 'w' : 'e', yaw = s < 0 ? 90 : 270
  for (const [i, z] of [-67, -85].entries()) slot(`hall-${d}${i + 7}`, 'hall', s * 12, z, yaw, 'plinth', 0.55)
  for (const [i, z] of [-61, -85].entries()) slot(`hall-${d}${i + 9}`, 'hall', s * 18, z, yaw, 'plinth', 0.55)
  for (const [i, z] of [-25.9, -13.1, 31.7].entries()) slot(`cloister-${d}${i + 5}`, 'court', s * (COURT.x - 1.5), z, yaw, 'low', 0.7)
  for (const [i, z] of [WELL.zc + 24.3, WELL.zc - 24.3].entries()) /* clear of the pavilions' steps */ slot(`well-${d}${i + 8}`, 'stepwell', s * 28.6, z, yaw, 'plinth', 0.6)
}
slot('hall-e6', 'hall', 12, -79, 270, 'plinth', 0.6)
// fourth: two in the middle of the Bazaar, which holds the workshop's own collection, and room for what stood there before
slot('bazaar-c1', 'bazaar', -53.5, SIDE.zc, 90, 'plinth', 0.6)
slot('bazaar-c2', 'bazaar', -63.5, SIDE.zc, 90, 'plinth', 0.6)
slot('cloister-w8', 'court', -COURT.x + 1.5, 5.2, 90, 'low', 0.7)
slot('well-s3', 'stepwell', -20, WELL.zc + 28.6, 0, 'plinth', 0.5)
slot('well-s4', 'stepwell', 20, WELL.zc + 28.6, 0, 'plinth', 0.5)
// fifth: the workshop's own pieces stand in the galleries too, as well as on their stands in the Bazaar (twins.ts)
for (const [i, x] of [43.9, 53, 63].entries()) slot(`workshop-n${i + 1}`, 'workshop', x, SIDE.zc - SIDE.half + 1.3, 180, 'plinth', 0.5)
for (const [i, x] of [48.5, 57.5, 68.5].entries()) slot(`workshop-s${i + 1}`, 'workshop', x, SIDE.zc + SIDE.half - 1.3, 0, 'plinth', 0.5)
for (const [i, x] of [12.5, 21, 29.5].entries()) slot(`rim-${i + 1}`, 'rim', x, RIM.z1 - 2, i < 2 ? 90 : 0, 'plinth', 0.5, RIM.y + 1) // the elephant and the peacock show their long side
slot('bazaar-c3', 'bazaar', -58.5, SIDE.zc, 90, 'plinth', 0.6)
// sixth: the third cutting
for (const [i, x] of [50, 62, 74].entries()) slot(`frieze-c${i + 1}`, 'frieze', x, FRIEZE.zc, 270, 'plinth', 0.6)
slot('star-c', 'star', STAR.x, STAR.zc, 90, 'plinth', 0.8)
for (const [i, a] of [28, 138, 354, 186, 306, 234, 282, 258].entries()) { const t = (a * Math.PI) / 180, r = STAR.r - (i ? 1.7 : 2); // the first, the sun god, stands where the midday sun comes down
  slot(`star-${i + 1}`, 'star', STAR.x + Math.sin(t) * r, STAR.zc - Math.cos(t) * r, (a + 180) % 360, 'plinth', 0.55) }
export const SLOT_BY_ID: Record<string, Slot> = Object.fromEntries(SLOTS.map((s) => [s.id, s]))

/* ------------------------------------------------------------------ things to do */

/** A place where something happens: a demonstration, a game, the market. Walk up to it and Enter opens it. */
export interface Station { id: string; kind: 'making' | 'game' | 'market'; zone: ZoneId; x: number; z: number; /** height of the floor it stands on */ y: number; /** the way its front faces */ yaw: number; /** radius kept clear */ r: number; name: string; line: string }
const at = (id: string, kind: Station['kind'], zone: ZoneId, x: number, z: number, yaw: number, r: number, name: string, line: string, y = 0): Station => ({ id, kind, zone, x, z, y, yaw, r, name, line })
export const STATIONS: Station[] = [
  at('making-quarry', 'making', 'workshop', 48, SIDE.zc - 4.9, 180, 1.7, 'Splitting the rock', 'A row of wedges and a great deal of patience'),
  at('making-figure', 'making', 'workshop', 58, SIDE.zc - 4.9, 180, 1.7, 'Block to figure', 'Everything that is not the sculpture is taken away'),
  at('making-jali', 'making', 'workshop', 68, SIDE.zc - 4.9, 180, 1.7, 'The pierced screen', 'A slab becomes lace'),
  at('making-lathe', 'making', 'workshop', 52, SIDE.zc + 4.9, 0, 1.7, 'The turned vessel', 'Stone on a lathe'),
  at('making-inlay', 'making', 'workshop', 63, SIDE.zc + 4.9, 0, 1.7, 'Stone set in stone', 'Flowers cut from carnelian and lapis'),
  at('making-gold', 'making', 'workshop', 44.6, SIDE.zc + 4.9, 0, 1.7, 'Gold set in stone', 'A jade cup, rubies and pure gold'),
  at('game-carve', 'game', 'workshop', 73.2, SIDE.zc + 2.6, 270, 0.8, 'Carve', 'Take up the chisel yourself'),
  at('game-hunt', 'game', 'court', 7, 31, 180, 0.7, 'The Mason’s Eye', 'Find a sculpture from one small detail'),
  at('game-mend', 'game', 'nave', 82.6, -1.4, 0, 0.8, 'Mend', 'Put a broken sculpture back together'),
  at('game-inlay', 'game', 'marble', -105.2, -0.2, 45, 0.8, 'The Inlay Table', 'Design a flower in coloured stone'),
  at('game-atlas', 'game', 'stepwell', 7.5, -109, 180, 0.8, 'Where in the World', 'Send each sculpture home'),
  at('market-desk', 'market', 'bazaar', -73.4, SIDE.zc, 90, 0.9, 'The Bazaar', 'Browse, and ask the workshop'),
]

export const STATION_BY_ID: Record<string, Station> = Object.fromEntries(STATIONS.map((s) => [s.id, s]))
/** Height of the floor a station's things stand on: the round platform of a demonstration, the top of a game's table, the counter. */
export const STATION_TOP = { making: 0.35, game: 1, market: 1.06 }
/** Rough blocks waiting in the Workshop's corners: centre x and z, half-width, half-depth, height, turn. */
export const BLOCKS: [number, number, number, number, number, number][] = [[74.6, 12.3, 0.85, 0.6, 1.25, 0.12], [72.6, 12.0, 0.55, 0.5, 0.75, -0.3], [74.8, 25.5, 0.7, 0.7, 0.95, 0.2], [41.3, 12.2, 0.6, 0.55, 0.8, 0.25], [41.4, 25.6, 0.7, 0.6, 1.1, -0.15]]

/* ------------------------------------------------------------------ analytic beams (shared by bake and shader) */

/** The evening beam through the nave's horseshoe window: nearly level, so it runs the whole room to the stupa. */
export const NAVE_BEAM: Vec3 = sunDir(270, 7.2)
/** Carved screens in the hall's side walls: light falls through them on to the floor. */
export const JALI = { z: [-64, -82], half: 2.3, y0: 1.5, y1: 7.1, pitch: 0.62, bar: 0.17, slope: 0.62 }

/** The great fall: from the lip of the crag, past a ledge, into the pool. */
export const FALL = { x: 0, half: 6.5, top: 46, z: WELL.zc - WELL.half, ledgeY: 9.5, ledge: 3.2, foot: -14.2 }

/** Water one can get into. `inside` is the outline seen from above. */
export interface Pool { id: 'moat' | 'pool' | 'bowl-w' | 'bowl-e'; y: number; bed: number; x: number; z: number; /** half-width of the square it fits in */ half: number; inside: (x: number, z: number) => boolean; /** the outline, as it is drawn */ shape: Shape }
const pool = (id: Pool['id'], y: number, bed: number, x: number, z: number, half: number, shape: Shape, /** what crosses it */ over?: Shape): Pool => { const o = outline(shape), b = over && outline(over); return { id, y, bed, x, z, half, shape, inside: (px, pz) => o.holds(px, pz) && !b?.holds(px, pz) } }
const POOL = WELL.pit - (WELL.tiers - 1) * WELL.inset
export const POOLS: Pool[] = [
  pool('moat', MONO.water, MONO.bed, 0, MONO.z, MONO.moatOut, { k: 'frame', c: [0, MONO.z], r0: MONO.moatIn, r1: MONO.moatOut }, box(-MONO.bridge, MONO.z, MONO.bridge, Infinity)),
  pool('pool', WELL.water, WELL.bed, 0, WELL.zc, POOL, block(0, WELL.zc, POOL)),
  ...COURT_FALLS.map((f, i) => pool(i ? 'bowl-e' : 'bowl-w', 0.6, 0.22, f.x, f.z, f.r, disc(f.x, f.z, f.r - 0.12))),
]
/** The water under or over a place: none if a floor, a bridge say, lies between. */
export const poolAt = (x: number, z: number, y: number): Pool | null => { for (const p of POOLS) if (p.inside(x, z)) return MUSEUM.between(x, z, p.y, y) ? null : p; return null }

/** The country one can roam: the mountain's own skin, up to where the surveyed far country takes over. */
export const COUNTRY = { x: 146, z0: -221, z1: 151 }

const hash2 = (i: number, j: number) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s) }
const noise2 = (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash2(i, j) * (1 - a) + hash2(i + 1, j) * a) * (1 - b) + (hash2(i, j + 1) * (1 - a) + hash2(i + 1, j + 1) * a) * b }
/** Bare sandstone the way wind and water leave it: broad whalebacks, crested where two meet, with beds standing out as low ledges. About -1 to 1. */
function slickrock(x: number, z: number): number {
  const wx = x + 26 * (noise2(x * 0.017 + 5, z * 0.017) - 0.5), wz = z + 26 * (noise2(x * 0.017, z * 0.017 + 9) - 0.5)
  const back = noise2(wx * 0.011, wz * 0.016 + 3), ridge = 1 - Math.abs(2 * noise2(wx * 0.026 + 11, wz * 0.019) - 1), fine = noise2(wx * 0.075, wz * 0.06 + 7)
  const h = 1.5 * (back - 0.5) + 0.75 * (ridge * ridge - 0.45) + 0.22 * (fine - 0.5), bed = h * 5.5, k = Math.floor(bed), f = bed - k
  return (0.45 * bed + 0.55 * (k + smooth(0.55, 0.95, f))) / 5.5
}

/** Height of the mountain's skin. Every wall that reaches the sky ends exactly here. */
export function mountainY(x: number, z: number): number {
  const inCourt = Math.max(Math.abs(x) - COURT.x, Math.max(-z - COURT.z, 0))
  let h = 17 + (COURT.wall - 17) * (1 - smooth(1, 15 + (x > 0 ? 34 + 34 * noise2(z * 0.031, 4.2) : 0) * smooth(-44, -26, z), inCourt))
  h -= 8 * smooth(60, 118, z)
  h = CLEFT.y0 + (h - CLEFT.y0) * (1 - smooth(124, 146, z + 15 * (1 - smooth(11, 30, Math.abs(x - cleftX(CLEFT.z0))))))
  // the crag the great fall drops from
  const ax = Math.abs(x), away = smooth(WELL.half - 1, WELL.half + 55, ax), front = FALL.z + 0.05 - 2.6 * smooth(WELL.half - 11, WELL.half - 0.5, ax) - 48 * away - 5 * away * Math.sin(x * 0.13)
  h += (FALL.top - 17 + (5 * Math.sin(x * 0.083 + 1.1) + 2.6 * Math.sin(x * 0.23 + z * 0.05)) * smooth(9, 26, ax) + 1.9 * smooth(FALL.half - 0.8, FALL.half + 2.2, ax)) * smooth(front + 2.45 + 22 * away, front, z) * (1 - smooth(44, 125, ax))
  // relief away from the openings
  const n = slickrock(x, z)
  const calm = Math.min(smooth(3, 22, Math.max(Math.abs(x) - COURT.x, Math.abs(z) - COURT.z)), smooth(3, 16, Math.max(Math.abs(x) - WELL.half, Math.abs(z - WELL.zc) - WELL.half)), smooth(3, 12, Math.max(Math.abs(x) - HALL.x, z - HALL.z0, HALL.z1 - z)), smooth(2, 12, Math.max(COLOSSUS.x0 - x, x - COLOSSUS.back, Math.abs(z - COLOSSUS.zc) - COLOSSUS.half)), smooth(2, 10, Math.max(Math.abs(x - FRIEZE.sky[0]) - FRIEZE.sky[1], Math.abs(z - FRIEZE.zc) - FRIEZE.sky[3])), smooth(2, 10, Math.hypot(x - STAR.x, z - STAR.zc) - 3), smooth(3, 12, Math.max(Math.abs(z - MARBLE.zc) - 12, x - MARBLE.x0, -122 - x)), z > CLEFT.z1 ? smooth(4, 20, Math.abs(x - cleftX(z))) : 1)
  // never thinner than the rock the rooms need above them
  const over = (x0: number, x1: number, z0: number, z1: number, top: number) => { const d = Math.max(x0 - x, x - x1, z0 - z, z - z1, 0); return top - 4 * smooth(0, 14, d) - 30 * smooth(10, 30, d) }
  const roof = Math.max(over(NAVE.x0, NAVE.x1 + 2, NAVE.zc - NAVE.half, NAVE.zc + NAVE.half, NAVE.spring + NAVE.col + 2.6), over(-HALL.x, HALL.x, HALL.z1, HALL.z0, HALL.h + 3.4), over(MARBLE.x1, MARBLE.x0, MARBLE.zc - MARBLE.half, MARBLE.zc + MARBLE.half, MARBLE.h + 3.4), over(FRIEZE.x0, FRIEZE.x1, FRIEZE.zc - FRIEZE.half, FRIEZE.zc + FRIEZE.half, FRIEZE.h + 3), over(STAR.x - 7, STAR.x + 7, STAR.zc - 7, STAR.zc + 7, STAR.h + STAR.rise + 2.4), over(COLOSSUS.x1 - 1, COLOSSUS.back + 1.5, COLOSSUS.zc - 10, COLOSSUS.zc + 10, COLOSSUS.nicheH + 3))
  // level ground for the rim terrace
  const t = Math.max(RIM.x0 - x, x - RIM.x1, RIM.z0 - z, z - RIM.z1), flat = 1 - smooth(1, 14, t)
  if (flat > 0) h = h * (1 - flat) + (RIM.y - 0.06) * flat
  return Math.max(roof, h + n * 5.5 * calm * (1 - flat) * (1 - 0.75 * smooth(110, 200, Math.max(Math.abs(x), Math.abs(z)))))
}

/* ------------------------------------------------------------------ the rooms */

const PAD = 0.45
const cleft = (z0: number, z1: number): Shape => ({ k: 'cut', z0, z1, mid: cleftX, half: cleftHalf })
/** The floor of the cleft falls to the court; the main flight of the stepwell goes down to the water. */
const slope = (_: number, z: number) => CLEFT.y0 * smooth(CLEFT.z1 + 4, CLEFT.z0 - 6, z), flight = (_: number, z: number) => -WELL_STAIR.drop * Math.min(1, Math.max(0, (WELL_STAIR.z0 - z) / (WELL_STAIR.z0 - WELL_STAIR.z1)))
const vault = (_: number, z: number) => (Math.abs(z - NAVE.zc) < NAVE.col ? NAVE.spring + Math.sqrt(Math.max(0, NAVE.col ** 2 - (z - NAVE.zc) ** 2)) - 0.4 : 7.2)
const inner = MONO.moatIn - 0.3

/** Every room, door and thing in the way. The drawing on the map follows the order of the rooms. */
export const LAYOUT: Layout<ZoneId> = {
  rooms: [
    { id: 'cleft', zone: 'cleft', shape: cleft(CLEFT.z1 - 1.5, CLEFT.z0 - 3), y: slope, drawn: cleft(CLEFT.z1, CLEFT.z0) },
    { id: 'court', zone: 'court', shape: box(-COURT.x, -COURT.z, COURT.x, COURT.z), clear: (x) => (Math.abs(x) > COURT.x - 5 ? 6.2 : Infinity) /* the cloister */ },
    { id: 'hall', zone: 'hall', shape: box(-HALL.x, HALL.z0, HALL.x, HALL.z1), h: HALL.h, clear: () => HALL.h - 0.8 /* under the beams */ },
    { id: 'nave', zone: 'nave', shape: box(NAVE.x0, NAVE.zc - NAVE.half, NAVE.x1, NAVE.zc + NAVE.half), h: NAVE.spring + NAVE.col, clear: vault },
    { id: 'dome', zone: 'marble', shape: disc(MARBLE.domeX, MARBLE.zc, MARBLE.domeR), h: MARBLE.h + MARBLE.domeR * 0.8, clear: (x, z) => MARBLE.h + Math.sqrt(Math.max(0, MARBLE.domeR ** 2 - Math.hypot(x - MARBLE.domeX, z - MARBLE.zc) ** 2)) * 0.8 },
    { id: 'marble', zone: 'marble', shape: box(MARBLE.x0, MARBLE.zc - MARBLE.half, MARBLE.x1, MARBLE.zc + MARBLE.half), h: MARBLE.h },
    { id: 'workshop', zone: 'workshop', shape: box(SIDE.x0, SIDE.zc - SIDE.half, SIDE.x1, SIDE.zc + SIDE.half), h: SIDE.h, clear: () => SIDE.h - 1 },
    { id: 'bazaar', zone: 'bazaar', shape: box(-SIDE.x0, SIDE.zc - SIDE.half, -SIDE.x1, SIDE.zc + SIDE.half), h: SIDE.h, clear: () => SIDE.h - 1 },
    { id: 'stepwell', zone: 'stepwell', shape: box(-WELL.half, WELL.zc - WELL.half, WELL.half, WELL.zc + WELL.half) },
    { id: 'flight', zone: 'stepwell', shape: box(-WELL.stair, WELL_STAIR.z1 + 0.2, WELL.stair, WELL_STAIR.z0 + 2), y: flight, pad: 0.3, within: 'stepwell' },
    { id: 'rim', zone: 'rim', level: 'rim', shape: box(RIM.x0, RIM.z0, RIM.x1, RIM.z1), y: RIM.y },
    { id: 'sanctum', zone: 'sanctum', shape: block(0, MONO.z, MONO.cella), h: MONO.cellaH, within: 'court', drawn: block(0, MONO.z, MONO.half) },
    { id: 'bridge', zone: 'court', shape: box(-MONO.bridge, MONO.z + MONO.half, MONO.bridge, MONO.z + MONO.moatOut + 1), within: 'court' },
    { id: 'frieze', zone: 'frieze', shape: box(FRIEZE.x0, FRIEZE.zc - FRIEZE.half, FRIEZE.x1, FRIEZE.zc + FRIEZE.half), h: FRIEZE.h, clear: () => FRIEZE.h - 1 },
    { id: 'colossus', zone: 'colossus', shape: box(COLOSSUS.x0, COLOSSUS.zc - COLOSSUS.half, COLOSSUS.x1, COLOSSUS.zc + COLOSSUS.half) },
    { id: 'star', zone: 'star', shape: disc(STAR.x, STAR.zc, STAR.r), h: STAR.h + STAR.rise, clear: (x, z) => STAR.h + STAR.rise * Math.sqrt(Math.max(0, 1 - (Math.hypot(x - STAR.x, z - STAR.zc) / STAR.r) ** 2)) * 0.7 },
  ],
  doors: [
    { a: 'court', b: 'hall', p: [0, -COURT.z], q: [0, HALL.z0], w: 10, h: 8, over: 1, seen: { w: 8 } },
    { a: 'court', b: 'nave', p: [COURT.x, NAVE.zc], q: [NAVE.x0, NAVE.zc], w: 4, h: 5, over: 1 },
    { a: 'court', b: 'marble', p: [-COURT.x, MARBLE.zc], q: [MARBLE.x0, MARBLE.zc], w: 6, h: 7, over: 1 },
    { a: 'marble', b: 'dome', p: [MARBLE.x1, MARBLE.zc], q: [MARBLE.x1 - 1, MARBLE.zc], w: 2 * MARBLE.half, h: MARBLE.h, over: [1, -PAD], pad: PAD, seen: false },
    { a: 'court', b: 'workshop', p: [COURT.x, SIDE.zc], q: [SIDE.x0, SIDE.zc], w: 2 * SIDE.door, h: SIDE.doorH, over: 1 },
    { a: 'court', b: 'bazaar', p: [-COURT.x, SIDE.zc], q: [-SIDE.x0, SIDE.zc], w: 2 * SIDE.door, h: SIDE.doorH, over: 1 },
    { a: 'hall', b: 'stepwell', p: [0, HALL.z1], q: [0, WELL.zc + WELL.half], w: 6, h: 7, over: 1 },
    { a: 'court', b: 'sanctum', p: [0, MONO.z + MONO.half], q: [0, MONO.z + MONO.cella], w: 2 * (MONO.doorW - 0.25), h: MONO.doorH, over: [2, 1], seen: false },
    { a: 'stepwell', b: 'frieze', p: [WELL.half, FRIEZE.zc], q: [FRIEZE.x0, FRIEZE.zc], w: 2 * FRIEZE.door, h: FRIEZE.doorH, over: 1, seen: { over: [0, 0.4] } },
    { a: 'frieze', b: 'colossus', p: [FRIEZE.x1, FRIEZE.zc], q: [COLOSSUS.x0, FRIEZE.zc], w: 2 * FRIEZE.gate, h: FRIEZE.gateH, over: 1, seen: { w: 2 * FRIEZE.door, over: [0.4, 0], by: 'a' } },
    { a: 'stepwell', b: 'star', p: [-WELL.half, STAR.zc], q: [STAR.x + STAR.r, STAR.zc], w: 2 * STAR.door, h: STAR.doorH, over: [1, 1.2], seen: { over: [0, 0.4] } },
  ],
  meets: [['cleft', 'court'], ['bridge', 'court'], ['flight', 'stepwell']],
  solids: [
    // the monolith and its moat; the bridge and the cella are floors of their own
    { in: 'court', shape: { k: 'frame', c: [0, MONO.z], r0: inner + PAD, r1: MONO.moatOut }, gap: PAD },
    { in: 'court', shape: block(0, MONO.z, MONO.half), gap: PAD },
    // the pit: only the main flight goes down
    { in: 'stepwell', shape: block(0, WELL.zc, WELL.pit), gap: PAD },
    // the great fall's basin on the terrace, and the piers of its ledge; the passage behind stays open
    { in: 'stepwell', shape: box(-10.6 - PAD, WELL.zc - WELL.half + 3.9, 10.6 + PAD, WELL.zc - 23), but: [[box(6.6, -Infinity, 8.6, Infinity), PAD], [box(-8.6, -Infinity, -6.6, Infinity), PAD]] },
    { in: 'colossus', shape: box(COLOSSUS.base, COLOSSUS.zc - COLOSSUS.baseHalf, COLOSSUS.back, COLOSSUS.zc + COLOSSUS.baseHalf), gap: PAD },
    { in: 'rim', shape: disc(RIM.x1 - 4, RIM.z1 - 4, 0.4) },
    ...COURT_FALLS.map((f) => ({ shape: disc(f.x, f.z, f.r + 0.25), gap: PAD })),
    ...PORTAL.map(([x, z]) => ({ shape: block(x, z, 0.9), gap: PAD })),
    ...PILLARS.map(([x, z]) => ({ shape: block(x, z, 1.05), gap: PAD * 0.7 })),
    ...NAVE_COLS.map(([x, z]) => ({ shape: disc(x, z, 0.62), gap: PAD * 0.7 })),
    { shape: disc(STUPA.x, STUPA.z, STUPA.r), gap: 0.5 },
    ...CLOISTER.map(([x, z]) => ({ shape: block(x, z, 0.75), gap: PAD })),
    ...BLOCKS.map((b) => ({ shape: disc(b[0], b[1], Math.max(b[2], b[3])), gap: 0.45 })),
    ...STATIONS.map((s) => ({ shape: disc(s.x, s.z, s.r), gap: 0.3 })),
  ],
  lands: [
    { zone: 'rim', shape: box(RIM.x0 - 0.5, RIM.z0 - 0.5, RIM.x1 + 0.5, RIM.z1 + 0.5), y: RIM.y, over: RIM.y - 2 },
    { zone: 'cleft', shape: box(-Infinity, CLEFT.z1, Infinity, Infinity), y: slope },
    { zone: 'stepwell', shape: box(-WELL.stair - 0.1, WELL.zc - WELL.pit, WELL.stair + 0.1, WELL_STAIR.z0), y: flight },
    { zone: 'colossus', shape: box(COLOSSUS.x0 - 1.5, -Infinity, Infinity, HALL.z1 - 1) },
    { zone: 'frieze', shape: box(WELL.half + 1, -Infinity, Infinity, HALL.z1 - 1) },
    { zone: 'star', shape: box(-Infinity, -Infinity, -WELL.half - 1, HALL.z1 - 1) },
    { zone: 'stepwell', shape: box(-Infinity, -Infinity, Infinity, HALL.z1 - 1) },
    { zone: 'hall', shape: box(-HALL.x - 1, -Infinity, HALL.x + 1, -COURT.z - 1) },
    { zone: 'workshop', shape: box(COURT.x + 1, 7, Infinity, Infinity) },
    { zone: 'nave', shape: box(COURT.x + 1, -Infinity, Infinity, Infinity) },
    { zone: 'bazaar', shape: box(-Infinity, 7, -COURT.x - 1, Infinity) },
    { zone: 'marble', shape: box(-Infinity, -Infinity, -COURT.x - 1, Infinity) },
    { zone: 'sanctum', shape: block(0, MONO.z, MONO.cella + 0.2, MONO.half) },
    { zone: 'court', shape: box(-Infinity, -Infinity, Infinity, Infinity) },
  ] satisfies Land<ZoneId>[],
}
export const MUSEUM = lay(LAYOUT)
/**
 * Where one can stand, how high the floor is there, and whose room it is. Each is told a height, and answers for the floor near it, of the
 * two or three that may lie over one another.
 */
export const { walkable, groundY, zoneAt, zoneUnder, parted, floorsAt } = MUSEUM
/** The same without a height, for the one floor the plan means there. Who may ask is written down in tests/unit/stone-heights.test.ts. */
export const MEANT = MUSEUM.meant
/** The lamps that hang or stand in a room. */
export const lampsIn = (zone: ZoneId) => LAMPS.filter((l) => zoneUnder(l.p[0], l.p[2], l.p[1]) === zone)
/** What the rooms take up together, and the heights of the floors above the ground: how far the robots look, and where they climb. */
export const REACH = MUSEUM.spaces.reduce((b, { out: { box: q } }) => ({ x0: Math.min(b.x0, q.x0), x1: Math.max(b.x1, q.x1), z0: Math.min(b.z0, q.z0), z1: Math.max(b.z1, q.z1) }), { x0: 0, x1: 0, z0: 0, z1: 0 })
export const LEVELS: number[] = [...new Set(LAYOUT.rooms.flatMap((r) => (r.level && typeof r.y === 'number' ? [r.y] : [])))]

/** Holes in the mountain's skin, seen from above: no boulder lies and no bush grows there, nor within `grow` times the margin asked for. */
const SKIES: { shape: Shape; grow: number }[] = [
  { shape: block(0, 0, COURT.x, COURT.z), grow: 1 }, { shape: block(0, WELL.zc, WELL.half), grow: 1 }, { shape: cleft(COURT.z, CLEFT.z0 + 4), grow: 0.6 },
  ...[-1, 1].map((s) => ({ shape: block(s * SIDE.sky[0], SIDE.zc, SIDE.sky[1] + 1, SIDE.sky[3]), grow: 1 })), ...HALL.wells.map(([x, z]) => ({ shape: disc(x, z, 5), grow: 1 })), { shape: box(MARBLE.domeX - 4.8, MARBLE.zc - 5, MARBLE.x0, MARBLE.zc + 5), grow: 1 },
]
const skies = SKIES.map(({ shape, grow }) => ({ out: outline(shape), grow }))
export const underSky = (x: number, z: number, margin = 0) => skies.some((s) => s.out.holds(x, z, -margin * s.grow))

const skin = (under: number) => (x: number, z: number) => mountainY(x, z) - under
/** The rooms open to the sky, and how far up each is still that room. */
const AIRS = ([
  { zone: 'cleft', shape: box(-Infinity, CLEFT.z0 - 4, Infinity, Infinity), top: Infinity },
  { zone: 'cleft', shape: cleft(CLEFT.z1, Infinity), pad: -1, top: skin(1.5) },
  { zone: null, shape: block(0, 0, COURT.x, COURT.z), top: COURT.wall - 1 },
  { zone: 'stepwell', shape: block(0, WELL.zc, WELL.half), top: WELL.wall - 1 },
  { zone: 'colossus', shape: box(COLOSSUS.x0, COLOSSUS.zc - COLOSSUS.half, COLOSSUS.x1, COLOSSUS.zc + COLOSSUS.half), top: skin(1) },
] satisfies Air<ZoneId>[] as Air<ZoneId>[]).map((a) => ({ ...a, out: outline(a.shape) }))
const terrace = outline(LAYOUT.lands![0].shape)
/** The room a body is in, by height as well as place: over the mountain's skin it is under the sky, whatever is cut below. */
export function zoneIn(x: number, y: number, z: number): ZoneId {
  const flat = zoneAt(x, z, y); if (y < 8 || terrace.holds(x, z) || MUSEUM.raisedAt(x, z, y)) return flat
  for (const a of AIRS) if (a.out.holds(x, z, a.pad)) return y < (typeof a.top === 'function' ? a.top(x, z) : a.top) ? (a.zone ?? flat) : 'rim'
  return y > mountainY(x, z) - 1.5 ? 'rim' : flat
}
