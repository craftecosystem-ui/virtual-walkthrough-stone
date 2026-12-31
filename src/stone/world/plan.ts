/**
 * THE PLAN: one mountain, twenty-one places, nothing built, only removed.
 * Pure data and maths (no three.js, no DOM): the geometry generator, the light bake, walking, the
 * minimap, the plan drawing in docs/ and the curator's studio all read this file, so they cannot disagree.
 * 1 unit = 1 metre; +x east, +y up, -z north. The visitor enters from the south, facing north.
 * The rooms, their doors and what stands in them are written down as LAYOUT, near the end; layout.ts says what can be asked of it (docs/PLAN.md).
 */
import { lay, turning, type Air, type Door, type Land, type Layout, type Room, type Stair } from './layout'
import { C1, COURT, DOME, inWing, MARBLE, NAVE, ofWing, RING, SIDE, type Vec3, type Wing, type ZoneId } from './base'
import { CROSSINGS, BENCHED, eveningGate, FALL, NORTH_BENCHES, NORTH_DOORS, NORTH_LAMPS, NORTH_LANDS, NORTH_LANDS_LAST, NORTH_ROOMS, NORTH_SKIES, NORTH_SLOTS, NORTH_SOLIDS, NORTH_STAIRS, NORTH_WAYS, northCalm, northRoof, reliefGap, STAR, swell, FLANK_DIYAS, TIER_DIYAS, TIERS, WATERS, WELL } from './north'
import { NIGHT_BOWLS } from './nightbowls'
import { azimuth, block, box, disc, outline, polar, rad, starPoints, type Pt, type Shape } from './outline'

export * from './base'
export * from './north'
export { NIGHT_BOWLS } from './nightbowls'

export interface Zone {
  id: ZoneId
  name: string
  line: string
  /** Where "go to this room" puts the visitor: x, z, yaw (degrees, 0 = north, 90 = east). */
  arrive: [number, number, number]
  /** Height of the floor there. */
  floor: number
}

const on1 = (r: number, az: number) => polar(C1, r, az), tenth = ([x, z]: Pt): Pt => [+x.toFixed(2), +z.toFixed(2)], stood = (p: Pt, yaw: number): [number, number, number] => [...tenth(p), yaw] as [number, number, number]

export const CLEFT = { z0: 134, /** where its winding is measured to */ z1: 40, y0: 6, /** where it ends today, at the Ambulatory */ end: 47 }
/** Half the sides of the squares the moat's two edges are turned from are moatIn and moatOut: two squares each, eight points. */
export const MONO = { z: C1[1], half: 9, h: 31, moatIn: 10.5, moatOut: 15, moatTurns: 2, bridge: 2.2, /** top of the moat's water, and its bed */ water: -0.32, bed: -3.4, cella: 3.6, cellaH: 6.5, doorW: 1.3, doorH: 4.4 }
/** An edge of the moat, by half the sides of its squares. */
export const moat = (half: number): Pt[] => starPoints(C1, half * Math.SQRT2, MONO.moatTurns)
/** The way through the air from the Upper Walk to the terrace on the tower's first ledge, `ledge` from its middle. The piers stand in the court and in the moat. */
export const BRIDGE = { w: 2.6, y0: RING.up, y1: 7.3, ledge: 10.8, /** where it leaves the balcony */ from: 38.2, deck: 0.42, piers: [-34.5, -23.5], pier: [0.42, 0.34] as const }
/** The market street: from its middle to its pillars; the niches behind the stands, how far they go to the right and, towards the Lotus Court, to the left, how high, half their width and behind which stands; the rise of its vault; and the eight-sided crossing: its middle, half its width, and where its dome begins. */
export const STREET = { half: 5.4, deep: 10, near: 9.4, niche: 6.2, shop: 1.5, behind: [[69.5, 86.5], [57.5, 63.5, 69.5, 75.5, 81.5, 86.5]] as const, rise: 3, mid: 71.5, cross: 7.5, drum: 10.6 }
/** The quarry's benches: how far from the middle each step of the uncut rock begins, and how high it stands: one to the left, where the room is less deep, three to the right. None is shallower than somebody standing on it. */
export const STEPS = { left: [[8.15, 0.85]], right: [[8.15, 0.85], [9.2, 1.75], [10.2, 2.8]] } as const
/** Where the light falls in, in a wing's own axes: [out, left, half along, half across]. Over the quarry's stations a shaft each; over the street two slots and the eye of the dome. */
export const WING_SKY = {
  workshop: [[61, 4.6, 1.4, 1.3], [71, 4.6, 1.8, 1], [81, 4.6, 1.4, 1.5], [57.55, -4.6, 0.8, 1.4], [65, -4.6, 1.4, 1.2], [76.2, -4.6, 1.3, 1.4]],
  bazaar: [[59.6, 0, 4.4, 1], [STREET.mid, 0, 1.5, 1.5], [83.6, 0, 3.6, 1]],
} as const satisfies Record<string, readonly (readonly [number, number, number, number])[]>
/** What the rooms of the plan before (both lay due east or west) call a direction, turned with the wing. */
const turned = (w: Wing, yaw: number) => (yaw + SIDE[w] - (w === 'workshop' ? 90 : 270) + 360) % 360
/** The great wall panels, seven on the inner wall and nine on the outer, sunwise (PANELS): which sculpture of the collection each one is carved after. */
export const RELIEFS = ['harihara', 'durga', 'uma-maheshvara', 'shiva', 'pala-vishnu', 'ganesha-arch', 'ravana-kailasa', 'harihara-slab', 'amaravati', 'pala-buddha', 'great-departure', 'buddha-earth', 'birth-of-buddha', 'tang-stele', 'yaxchilan-lintel', 'rahu'] as const
export const EYE = 1.66

export const ZONES: Zone[] = [
  { id: 'cleft', name: 'The Cleft', line: 'The mountain opens', arrive: [3.2, 129, 358], floor: 6 },
  { id: 'court', name: 'Court of the Monolith', line: 'A tower with no foundations, because it was never put there', arrive: [0, 31, 0], floor: 0 },
  { id: 'sanctum', name: 'The Sanctum', line: 'One flame, one figure', arrive: [0, 0.6, 0], floor: 0 },
  { id: 'ring', name: 'The Ambulatory', line: 'Once round the tower, always turning', arrive: stood(on1(46.5, 197), 287), floor: 0 },
  { id: 'upper', name: 'The Upper Walk', line: 'The same circle, one storey nearer the sky', arrive: stood(on1(45, 180), 0), floor: RING.up },
  { id: 'hall', name: 'Hall of Pillars', line: 'Sixty-four pillars left standing in the dark', arrive: [0, -58.5, 0], floor: 0 },
  { id: 'nave', name: 'The Nave', line: 'Stone that remembers being timber', arrive: stood([55, NAVE.zc], 90), floor: 0 },
  { id: 'marble', name: 'The White Gallery', line: 'From the Nile to the Atlantic', arrive: stood(on1(61, 267.5), 4), floor: 0 },
  { id: 'workshop', name: 'The Workshop', line: 'How a block becomes a figure', arrive: stood(inWing('workshop', 54.5), SIDE.workshop), floor: 0 },
  { id: 'bazaar', name: 'The Bazaar', line: 'The workshop’s own collection', arrive: stood(inWing('bazaar', 54.5), SIDE.bazaar), floor: 0 },
  { id: 'stepwell', name: 'The Descent', line: 'Down to the water, across the ocean', arrive: [0, -118, 0], floor: 0 },
  { id: 'frieze', name: 'The Gallery of Reliefs', line: 'Two walls that tell their stories in shadow', arrive: stood(polar([0, -154], 51, 44), 124), floor: 0 },
  { id: 'colossus', name: 'Court of the Colossus', line: 'A figure as tall as a house, turned to the evening sun', arrive: [60, -113, 90], floor: 0 },
  { id: 'star', name: 'The Star Chamber', line: 'A sky of stone, ring within ring', arrive: stood(polar([STAR.x, STAR.zc], 9.5, 65), 245), floor: 0 },
  { id: 'dawn', name: 'Court of the Morning', line: 'A moon of water that has the light first', arrive: [32, -83, 90], floor: 0 },
  { id: 'moon', name: 'Court of the Moon', line: 'Its twin, for the evening and the night', arrive: [-32, -83, 270], floor: 0 },
  { id: 'quarry', name: 'The Quarry', line: 'Blocks that were cut and never fetched', arrive: [94.4, 5.4, 215], floor: 0 },
  { id: 'lotus', name: 'The Lotus Court', line: 'A star of water, and one flower of stone', arrive: stood(inWing('bazaar', 78.5, 13.6), 325), floor: 0 },
  { id: 'cells', name: 'The Nine Cells', line: 'Nine small rooms, each for one thing', arrive: stood(polar([0, -154], 43.2, 300), 300), floor: 0 },
  { id: 'ante', name: 'The Dark Room', line: 'Wait here until you can see', arrive: [46.4, -113, 60], floor: 0 },
  { id: 'rim', name: 'The Rim', line: 'The whole mountain, and the country it was cut from', arrive: [13.1, 35.94, 340], floor: 43 },
]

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

/** A paved terrace on the mountain's skin, above the court's south-east. Two turning stairs climb to it from the Upper Walk; the door in the Ambulatory below takes one there at once. */
export const RIM = { x0: 9, x1: 33, z0: 40.4, z1: 58, y: 43, door: [...tenth(on1(48.2, 149.5))] as [number, number] }
/** The look-out: from the terrace a tongue of stone runs out towards the brink of the court. From its prow the court lies open at one's feet, the tower stands in it, and the great fall behind. */
export const LOOKOUT = { x: 12.5, half: 2.3, z: 35.3, shape: { k: 'poly', p: [[10.2, 41], [10.2, 37], [11.5, 35.3], [13.5, 35.3], [14.8, 37], [14.8, 41]] } as const }

/* ------------------------------------------------------------------ what stands in the rooms */

const M = MONO
/** Two thin falls off the first folds either side of the court's north point, each into its own stone bowl a step in front of the wall. */
export const COURT_FALLS = [-11.25, 11.25].map((az) => { const [x, z] = on1(33.4, az); return { x, z, r: 1.75 } })
/** The compass ways of the sixteen points, and of those with a door below and a balcony above. */
export const POINTS = [...Array(16)].map((_, k) => k * 22.5)
export const OPEN_POINTS = POINTS.filter((az) => !COURT.shut.includes(az))
/** The openings to the court, below and above: the four on the axes are the great ones. */
export const portal = (az: number) => (az % 90 === 0 ? { w: 5.4, h: 6.4, up: 5, r: 38.6 } : { w: 3, h: 5.2, up: 4.4, r: 40.2 })

export const NAVE_COLS: [number, number][] = []
for (let i = 0; i < 13; i++) for (const s of [-1, 1]) NAVE_COLS.push([NAVE.x0 + 3.5 + i * 3.7, NAVE.zc + s * NAVE.col])
/** Half-pillars on the Ambulatory's inner wall, either side of every way out to the court. */
export const CLOISTER: [number, number][] = OPEN_POINTS.flatMap((az) => [-1, 1].map((s): [number, number] => { const [x, z] = on1(RING.r0 + 0.2, az), d = s * (portal(az).w / 2 + 0.6); return [x + Math.cos(rad(az)) * d, z + Math.sin(rad(az)) * d] }))
export const STUPA = { x: NAVE.x1 - 3.2, z: NAVE.zc, r: 2.5 }

/** The folds of rock between the star's points that the Upper Walk is opened through. The others hold its stairs; behind the two thin falls one looks out through the water. */
export const FOLDS = POINTS.map((az) => az + 11.25).filter((az) => ![33.75, 146.25, 213.75, 326.25].includes(az))
/** The folds whose prow carries a balcony over the court. */
export const PROWS = [56.25, 123.75, 236.25, 303.75]
const FOLD_R = (COURT.r * Math.SQRT1_2) / Math.cos(rad(45 - 45 / COURT.turns))
/** A place on the court's wall: `t` of the way from a fold's prow (0) to the next point on that side (1). */
const onFold = (az: number, side: number, t: number): Pt => { const a = on1(FOLD_R, az), b = on1(COURT.r, az + side * 11.25); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] }
/** Beside the stairs a window each way, but none over the map of India or the partners' slab. */
export const WINDOWS = [[33.75, -1], [33.75, 1], [146.25, 1], [213.75, -1], [326.25, -1], [326.25, 1]].map(([az, side]) => {
  const a = onFold(az, side, 0.38), b = onFold(az, side, 0.66), th = rad(az), back = ([x, z]: Pt): Pt => { const q = (x - C1[0]) * Math.cos(th) + (z - C1[1]) * Math.sin(th), [u, v] = on1(Math.sqrt((RING.r0 + 1.1) ** 2 - q * q), az); return [u + Math.cos(th) * q, v + Math.sin(th) * q] }
  return { id: `window-${az}-${side < 0 ? 'w' : 'e'}`, shape: { k: 'poly', p: [a, b, back(b), back(a)] } as Extract<Shape, { k: 'poly' }>, edge: [a, b] }
})
/** An open bay of the Upper Walk, cut through a fold: its floor, and the edge towards the court, where the parapet runs. */
export function fold(az: number): { shape: Extract<Shape, { k: 'poly' }>; edge: Pt[]; pillars: Pt[] } {
  const reach = [-1, 1].map((s) => ((az + s * 11.25) % 90 === 0 ? 0.42 : 0.62)), prow = PROWS.includes(az), out = (r: number, q: number): Pt => { const [x, z] = on1(r, az), a = rad(az); return [x + Math.cos(a) * q, z + Math.sin(a) * q] }
  const nose: Pt[] = prow ? [onFold(az, -1, 0.17), out(35.1, -1.7), out(34.2, -0.8), out(34.2, 0.8), out(35.1, 1.7), onFold(az, 1, 0.17)] : [on1(FOLD_R, az)]
  const ends = [-1, 1].map((s, i) => onFold(az, s, reach[i])), edge = [ends[0], ...nose, ends[1]], back = [1, 0].map((i) => { const w = ((azimuth(C1, ends[i]) - az + 540) % 360) - 180; return on1(RING.r0 + 1.1, az + w) })
  // what carries the rock above: where the edge turns, and once more half way along a side
  const inner = (p: Pt): Pt => { const a = azimuth(C1, p), r = Math.hypot(p[0] - C1[0], p[1] - C1[1]); return on1(r + 0.55, a) }
  const pillars = [...[-1, 1].flatMap((s, i) => (prow ? [onFold(az, s, 0.2)] : []).concat(reach[i] > 0.5 ? [onFold(az, s, 0.4)] : [])), ...(prow ? [] : [on1(FOLD_R + 0.1, az)])].map(inner)
  return { shape: { k: 'poly', p: [...edge, ...back] }, edge, pillars }
}
/** The balcony in a point of the star, over a door of the Ambulatory: through the rock and out into the notch, a little further on the axes. */
export function balcony(az: number): { shape: Extract<Shape, { k: 'poly' }>; edge: Pt[]; /** the part that hangs in the air */ out: Pt[]; posts: Pt[] } {
  const great = az % 90 === 0, w = (great ? 5.4 : 3) / 2, k = Math.round(az / 22.5) % 3, a = rad(az), at = (r: number, q: number): Pt => { const [x, z] = on1(r, az); return [x + Math.cos(a) * q, z + Math.sin(a) * q] }
  const root = COURT.r - w, r1 = great ? 38 : root - 1.2 - 0.25 * k, wide = great ? w + 0.35 : w + 0.3, nose = great ? w - 0.5 : 0.75 + 0.2 * k, mid = root - (great ? 0.35 : 0.3)
  const edge: Pt[] = [at(root, -w), at(mid, -wide), at(r1, -nose), at(r1, nose), at(mid, wide), at(root, w)]
  return { shape: { k: 'poly', p: [...edge, at(RING.r0 + 1.1, w), at(RING.r0 + 1.1, -w)] }, edge, out: [...edge, at(COURT.r, 0)], posts: [at(r1 + 0.12, -nose + 0.12), at(r1 + 0.12, nose - 0.12)] }
}

/** The two giant pillars of the court's north portal. */
export const PORTAL: [number, number][] = [-1, 1].map((s) => [s * 4, C1[1] - 35.6])

/** What can be seen from each room (portal culling, checked by tests/unit/stone-plan.test.ts). */
export const SEES: Record<ZoneId, ZoneId[]> = {
  cleft: ['cleft', 'ring', 'upper', 'court', 'sanctum', 'hall'],
  court: ['court', 'ring', 'upper', 'cleft', 'sanctum', 'hall', 'nave', 'marble', 'stepwell', 'workshop', 'bazaar', 'dawn', 'moon'],
  sanctum: ['sanctum', 'court', 'ring', 'cleft', 'upper'],
  ring: ['ring', 'court', 'upper', 'cleft', 'hall', 'nave', 'marble', 'workshop', 'bazaar', 'stepwell', 'sanctum', 'dawn', 'moon'],
  upper: ['upper', 'court', 'ring', 'cleft', 'nave', 'sanctum', 'hall', 'marble', 'workshop', 'bazaar', 'stepwell', 'rim', 'colossus', 'dawn', 'moon'],
  hall: ['hall', 'ring', 'court', 'stepwell', 'sanctum', 'cleft', 'dawn', 'moon', 'upper'],
  dawn: ['dawn', 'hall', 'ring', 'court', 'ante', 'colossus', 'moon', 'frieze', 'stepwell'], // the brow over the fall, above its wall
  moon: ['moon', 'hall', 'ring', 'court', 'marble', 'star', 'dawn'],
  nave: ['nave', 'ring', 'court', 'upper', 'quarry'],
  quarry: ['quarry', 'nave', 'workshop'],
  marble: ['marble', 'ring', 'court', 'bazaar', 'upper', 'lotus', 'moon', 'hall'],
  lotus: ['lotus', 'marble', 'bazaar', 'ring'],
  stepwell: ['stepwell', 'hall', 'ring', 'court', 'frieze', 'star', 'cells'],
  cells: ['cells', 'stepwell', 'frieze', 'hall'],
  frieze: ['frieze', 'ante', 'stepwell'],
  ante: ['ante', 'colossus', 'frieze', 'dawn', 'stepwell', 'hall'],
  colossus: ['colossus', 'ante', 'dawn', 'frieze', 'hall'],
  star: ['star', 'stepwell', 'moon'],
  workshop: ['workshop', 'ring', 'court', 'quarry'],
  bazaar: ['bazaar', 'ring', 'court', 'marble', 'lotus'],
  rim: ['rim', 'court', 'upper', 'ring', 'cleft', 'stepwell', 'sanctum', 'hall', 'nave', 'marble', 'workshop', 'bazaar', 'colossus', 'frieze', 'star', 'dawn', 'moon', 'quarry', 'lotus'],
}
/** The openings between rooms, a little larger than they are: [x0, y0, z0, x1, y1, z1]. A room is drawn only while one is in view (engine.show). */
type Box6 = readonly [number, number, number, number, number, number]
const gap = (p: readonly Pt[], y1: number, m = 1.6): Box6 => [Math.min(...p.map((q) => q[0])) - m, -1, Math.min(...p.map((q) => q[1])) - m, Math.max(...p.map((q) => q[0])) + m, y1 + 1.2, Math.max(...p.map((q) => q[1])) + m]
const beam = (w: Wing, a: number, b: number, half: number): Pt[] => [inWing(w, a, half), inWing(w, a, -half), inWing(w, b, half), inWing(w, b, -half)]
const EAST = gap([[46.6, NAVE.zc - NAVE.windowR], [NAVE.x0 + 0.3, NAVE.zc + NAVE.windowR]], NAVE.windowY + NAVE.windowR), WEST = gap([on1(49, 266.5), on1(56, 273.5)], 6)
const WORK = gap(beam('workshop', 49, SIDE.x0, SIDE.door), SIDE.doorH), SHOP = gap(beam('bazaar', 49, SIDE.x0, SIDE.door), SIDE.doorH), INNER = gap([inWing('bazaar', 59, SIDE.half), inWing('bazaar', 62, SIDE.half), inWing('bazaar', 59, 16.4), inWing('bazaar', 62, 16.4)], SIDE.doorH)
/** The one door between two rooms of the north, or one of several. */
const through = (a: string, b: string, k = 0): Box6 => { const d = NORTH_DOORS.filter((q) => q.a === a && q.b === b)[k]; return gap(outline({ k: 'strip', p: d.p, q: d.q, w: d.w }).rings()[0], d.h!) }
const both = (a: Box6, b: Box6): Box6 => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[3], b[3]), Math.max(a[4], b[4]), Math.max(a[5], b[5])]
const only = (to: ZoneId[], b: Box6) => Object.fromEntries(to.map((z) => [z, b]))
/** A court of the north is reached from the Ambulatory by its own door and, across the Hall of Pillars, by the hall's. */
const DAWN = both(through('ring', 'dawn'), through('hall', 'dawn')), MOON = both(through('ring', 'moon'), through('hall', 'moon'))
export const OPENINGS: Partial<Record<ZoneId, Partial<Record<ZoneId, Box6>>>> = {
  cleft: { hall: through('ring', 'hall') }, court: { nave: EAST, workshop: WORK, bazaar: SHOP, marble: both(WEST, SHOP), stepwell: through('ring', 'hall'), dawn: DAWN, moon: MOON }, ring: { nave: EAST, workshop: WORK, bazaar: SHOP, marble: both(WEST, SHOP), stepwell: through('ring', 'hall'), dawn: DAWN, moon: MOON }, upper: { nave: EAST, workshop: WORK, bazaar: SHOP, marble: both(WEST, SHOP), dawn: DAWN, moon: MOON },
  hall: { ...only(['court', 'sanctum', 'cleft'], through('ring', 'hall')), stepwell: through('hall', 'stepwell'), dawn: through('hall', 'dawn'), moon: through('hall', 'moon') },
  stepwell: { ...only(['hall', 'ring', 'court'], through('hall', 'stepwell')), star: through('star', 'stepwell') }, star: { stepwell: through('star', 'stepwell'), moon: through('moon', 'star') },
  ante: { colossus: through('ante', 'colossus'), frieze: through('frieze', 'ante'), dawn: through('ante', 'dawn') }, frieze: { ante: through('frieze', 'ante') }, quarry: { nave: through('nave', 'quarry'), workshop: through('quarry', 'workshop') }, lotus: { bazaar: through('bazaar', 'lotus'), marble: through('lotus', 'marble') },
  nave: { ...only(['ring', 'court', 'upper'], EAST), quarry: through('nave', 'quarry') }, workshop: { ...only(['ring', 'court'], WORK), quarry: through('quarry', 'workshop') }, bazaar: { ...only(['ring', 'court'], SHOP), marble: INNER, lotus: both(through('bazaar', 'lotus'), through('lotus', 'marble')) /* its own door, and the White Gallery's through the inner one */ }, marble: { ...only(['ring', 'court', 'upper'], WEST), bazaar: INNER, lotus: through('lotus', 'marble'), moon: through('dome', 'moon') },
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

const high = ([x, z]: Pt, y: number): Vec3 => [x, y, z]
/** Between the works and the doors of the Ambulatory. */
const RING_LAMPS = [20.5, 46, 73, 97, 118, 163, 197, 222.5, 247.5, 260, 292, 312, 339]
export interface Lamp { p: Vec3; power: number; /** standing lamp, or a hanging ring of flames */ hang?: number; /** a bowl on an arm: where the arm goes into the wall */ wall?: Pt; /** a small bowl standing on a ledge: how high the ledge is */ ledge?: number; /** its light ends there, metres: for the many small bowls of the turning stairs. `wall` is then where the bowl stands, its flame at the lip */ reach?: number; /** whose lamp it is, where the height would say another room: the hidden stair goes up past the floor of the Upper Walk and is the Sanctum's to its head */ room?: ZoneId }
/** Lamps on the walls of the two side rooms, a hand's breadth beside what is carved there, so that the light grazes it: [out, to the left, height, the wall's direction from there]. */
type Bracket = [number, number, number, 'end'?]
const BRACKETS: Record<'workshop' | 'bazaar', Bracket[]> = {
  workshop: [[63.15, 9.25, 3.1], [68.95, 8.2, 3.1], [78.85, 9.25, 3.1], [59.75, -7.75, 2.9], [70.4, -11.55, 5], [67.15, -11.25, 5], [78.15, -8.2, 3.05], [88.95, -2.5, 3.1, 'end']],
  bazaar: [66.5, 72.5, 84].flatMap((x): Bracket[] => [[x + (x < 71 ? -0.84 : 0.84), 7.68, 2.9], [x + (x < 71 ? 0.84 : -0.84), -7.68, 2.9]]).concat([[60.5 + 0.84, -7.68, 2.9], [78.5 - 0.84, -7.68, 2.9]]),
}
/** The low bowl on its foot in the Sanctum. */
export const LOW_LAMP: Vec3 = [-2.3, 0.55, M.z - 0.9]
export const LAMPS: Lamp[] = [
  { p: [2.35, 1.6, M.z - 0.9], power: 11 }, { p: LOW_LAMP, power: 8 }, // low, one before each of the two lords: light from beside and below brings their relief out, and still reaches the lotus overhead
  ...[-29.1, -20.4, 22.7, 26.9].map((x) => ({ p: [x, 2.6, 24.1] as Vec3, power: 12 })), // before the map wall and the partners' slab
  ...[-1, 1].flatMap((s) => [10.9, 25.7, s < 0 ? 40.5 : 39.85].map((x) => ({ p: [NAVE.x0 + x, 3.2, NAVE.zc + s * 6.6] as Vec3, power: 11, wall: [NAVE.x0 + x, NAVE.zc + s * (NAVE.half - 0.16)] as Pt }))), // on arms from the half pillars of the aisles, clear of every work
  // on the ledge at the foot of the Nave's vault, whose stone would else lie in the dark; set down by hand, no two alike
  ...[-1, 1].flatMap((s) => Array.from({ length: 10 }, (_, k): Lamp => { const a = Math.sin(k * 2.3 + s * 1.9), b = Math.sin(k * 3.7 + s * 0.8); return { p: [56.4 + 4.4 * k + 0.55 * a, 10.33 + 0.02 * b, NAVE.zc + s * (4.225 + 0.012 * a)], power: 5.5 + 1.7 * b, ledge: 10.12 } })),
  { p: [NAVE.x1 - 7.5, 5.6, NAVE.zc], power: 18, hang: 14.4 },
  ...[257, 273, 289].map((az) => ({ p: high(on1(62, az), 5.6), power: 22, hang: 10 })),
  { p: [MARBLE.domeX, 8.2, MARBLE.domeZ], power: 40, hang: 16.4 },
  // both galleries round the court: on the outer wall below, over the way above
  ...RING_LAMPS.map((az) => ({ p: high(on1(RING.r1 - 0.8, az), 3.2), power: 16 })),
  ...[0, 45, 90, 135, 180, 225, 270, 315].map((az) => ({ p: high(on1(47, az + 11.25), RING.up + 3.4), power: 34, hang: RING.up + RING.uh })),
  ...(['workshop', 'bazaar'] as const).flatMap((w) => ([[66.5, 10.7, 14.4], [75.5, 11.7, 14.8]] as const).map(([out, quarry, dome]) => ({ p: high(inWing(w, out), 5), power: 24, hang: w === 'workshop' ? quarry : dome }))),
  ...(['workshop', 'bazaar'] as const).flatMap((w) => BRACKETS[w].map(([out, left, y, end]) => ({ p: high(inWing(w, out, left), y), power: 15, wall: end ? inWing(w, out + 0.8, left) : inWing(w, out, left + Math.sign(left) * 0.8) }))),
  ...NORTH_LAMPS,
  // small bowls on the sills of the two guardians in the way into the Sanctum; at the end, for others are known by their number
  ...[-1, 1].map((s): Lamp => ({ p: [s * (MONO.doorW - 0.1), 1.35, 1.29], power: 0.8, ledge: 1.22 })),
  ...[-1, 1].map((s) => ({ p: [s * 3.75, 2.4, -59] as Vec3, power: 9 })), // beside the great reliefs that one meets on coming into the Hall, so that their light grazes them
]

/** Every flame: the lamps, the rings of the chandeliers, and the oil lamps set along the stepwell's terraces. [x, y, z, size] */
export const FLAMES: [number, number, number, number][] = []
export const CHANDELIER_R = 0.95
const flame = (l: Lamp) => {
  if (!l.hang) FLAMES.push([...l.p, l.ledge ? Math.max(0.36, 0.05 + 0.085 * l.power) : 1])
  else for (let k = 0; k < 12; k++) FLAMES.push([l.p[0] + Math.sin((k * Math.PI) / 6) * CHANDELIER_R, l.p[1], l.p[2] + Math.cos((k * Math.PI) / 6) * CHANDELIER_R, 0.62])
}
LAMPS.forEach(flame)
/** Oil bowls on the sills of some niches of the Upper Walk: on the wall of a bay that sees no sunlit stone, and here and there along the gallery. Each a little to one side of its figure; what stands under them is tests/unit/stone-closed.test.ts's to watch. */
export const WALK_BOWLS: Vec3[] = [
  [27.25, 9.45, -45.43], [39.6, 9.45, -17.48], [48.53, 9.7, -14.25], [49.53, 9.45, -7.48], [41, 9.45, -6.81], [40.26, 9.45, 0.18], [33.28, 9.7, 32.71],
  [18.27, 9.45, 42.17], [13.48, 9.45, 35.6], [4.06, 9.45, 39.19], [2.81, 9.45, 37.72], [1.2, 9.7, 45.54], [-4.18, 9.45, 36.26], [-6.13, 9.45, 45.27],
  [-13.66, 9.7, 43.63], [-24.88, 9.7, 38.91], [-28.19, 9.45, 28.96], [-39.53, 9.45, 25.88], [-43.2, 9.7, 20.46], [-36.89, 9.45, 14.15], [-49.22, 9.45, 2.54],
  [-39.6, 9.45, -17.48], [-30.88, 9.45, -31.14], [-25.45, 9.7, -39.12], [-22.19, 9.45, -41.27],
]
/**
 * Oil bowls in the Court of the Morning: along its water, a hand's breadth inside the pale border and nearer to it than anybody walks, now close together and now far apart; and on the sills of some of the
 * lower shrines, each to one side of its figure. [x, y, z, strength]
 */
const alongWater = (id: 'dawn' | 'moon', at: readonly number[], power: number): [number, number, number, number][] => {
  const q = swell(outline(WATERS.find((w) => w.id === id)!.shape(0)).rings()[0], 0.26), long = q.map((a, i) => { const b = q[(i + 1) % q.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]) }), all = long.reduce((a, b) => a + b, 0)
  return at.map((t, k) => { let d = t * all, i = 0; while (d > long[i]) d -= long[i++]; const a = q[i], b = q[(i + 1) % q.length], f = d / long[i]; return [a[0] + (b[0] - a[0]) * f, 0, a[1] + (b[1] - a[1]) * f, power + 0.4 * ((k * 0.618) % 1)] })
}
export const DAWN_RIM = alongWater('dawn', [0.03, 0.075, 0.16, 0.19, 0.27, 0.345, 0.37, 0.45, 0.53, 0.56, 0.655, 0.7, 0.73, 0.82, 0.9, 0.955], 1)
export const DAWN_SILLS: [number, number, number, number][] = [
  [25.05, 1.32, -51.1, 0.7], [36.86, 1.28, -49.41, 0.8], [40.21, 1.32, -53.49, 0.6], [45.1, 1.32, -61.71, 0.7], [47.14, 1.32, -66.72, 0.65], [49.38, 1.32, -76.02, 0.75],
  [49.32, 1.32, -90.4, 0.65], [48.32, 1.28, -95.36, 0.8], [45.13, 1.32, -104.23, 0.7], [39.02, 1.32, -114.05, 0.6], [28.49, 1.28, -119.3, 0.75],
]
export const DAWN_BOWLS = [...DAWN_RIM, ...DAWN_SILLS]
/** And five in the Court of the Moon, no more, so that the moon stays its light: one before each figure of the curved wall, one alone on the water's edge. */
export const MOON_BOWLS: [number, number, number, number][] = [[-36.91, 1.33, -116.54, 0.6], [-46.31, 1.33, -101.5, 0.7], [-49.8, 1.33, -85.62, 0.6], [-47.56, 1.33, -68.02, 0.65], ...alongWater('moon', [0.31], 0.9)]
/** Oil bowls in the Sanctum: five on a low sill at the foot of the altar, where nobody's feet come, two over the little door behind it, under the halo, and one at the feet of each lord in the side walls, not on the same side of both. The fourth number is the strength. */
export const ALTAR_BOWLS: [number, number, number, number][] = [[-0.78, 0.06, -4.8, 0.5], [-0.41, 0.06, -4.71, 0.6], [0.02, 0.06, -4.68, 0.6], [0.4, 0.06, -4.7, 0.6], [0.79, 0.06, -4.79, 0.5], [-0.88, 3.087, M.z - MONO.cella + 0.18, 0.5], [0.88, 3.087, M.z - MONO.cella + 0.18, 0.5], [-3.655, 1.46, M.z - 0.215, 0.6], [3.655, 1.46, M.z + 0.22, 0.6]]
/** Rows of small oil lamps. The fourth number is a lamp's strength, 1.5 where there is none. */
export const DIYAS: [number, number, number, number?][] = [...TIER_DIYAS, ...FLANK_DIYAS.map((d) => d.at), ...ALTAR_BOWLS, ...WALK_BOWLS.map(([x, y, z]): [number, number, number, number] => [x, y, z, 0.2]), ...DAWN_BOWLS, ...MOON_BOWLS, ...NIGHT_BOWLS.map(([x, y, z, k]): [number, number, number, number] => [x, y, z, k])]
/** Along the inner edge of the moat, a hand's breadth from the water and clear of the bridge. */
{ const q = moat(MONO.moatIn - 0.3), L = q.map((a, i) => { const b = q[(i + 1) % q.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]) }), all = L.reduce((a, b) => a + b, 0), n = 38
  for (let k = 0; k < n; k++) { let d = ((k + 0.5) / n) * all, i = 0; while (d > L[i]) d -= L[i++]; const a = q[i], b = q[(i + 1) % q.length], x = a[0] + ((b[0] - a[0]) * d) / L[i], z = a[1] + ((b[1] - a[1]) * d) / L[i]; if (z < MONO.z || Math.abs(x) > MONO.bridge + 0.4) DIYAS.push([x, 0, z]) } }
/** The bowls of clay that are carved with their room's stone (those at the altar's foot are of gold): the engine draws a better body over each (alight.ts, sillBowls). */
export const CARVED_BOWLS: Partial<Record<ZoneId, readonly (readonly [number, number, number, ...unknown[]])[]>> = { upper: WALK_BOWLS, dawn: DAWN_BOWLS, moon: MOON_BOWLS, sanctum: ALTAR_BOWLS.filter((b) => b[1] > 1), court: DIYAS.filter((d) => d[1] === 0 && Math.hypot(d[0] - C1[0], d[2] - C1[1]) < MONO.moatOut * Math.SQRT2) }
{ const small = new Map(NIGHT_BOWLS.map(([x, y, z, k]) => [`${x} ${y} ${z}`, 0.28 + 0.14 * k])) // beside a figure, and not to outshine it
  for (const d of DIYAS) FLAMES.push([d[0], d[1] + 0.13, d[2], small.get(`${d[0]} ${d[1]} ${d[2]}`) ?? 0.42]) }

/* ------------------------------------------------------------------ where pieces stand */

export type Stand = 'plinth' | 'low' | 'floor' | 'wall' | 'altar'
export interface Slot { id: string; zone: ZoneId; x: number; z: number; yaw: number; stand: Stand; /** top of the stand */ y: number; /** half-width of the stand */ r: number; /** metres of plain block under its moulded foot, where the stand is let into a step of the room */ sunk?: number }
export const SLOTS: Slot[] = []
const slot = (id: string, zone: ZoneId, x: number, z: number, yaw: number, stand: Stand = 'plinth', r = 0.42, y = stand === 'plinth' ? 1.0 : stand === 'low' ? 0.45 : stand === 'altar' ? 1.1 : stand === 'wall' ? 1.15 : 0.12, sunk = 0) =>
  SLOTS.push({ id, zone, x, z, yaw, stand, y, r, ...(sunk && { sunk }) })
// yaw = the way the piece faces: 0 north, 90 east, 180 south, 270 west
slot('sanctum-1', 'sanctum', 0, M.z - 1.9, 180, 'altar', 0.8)
slot('court-axis', 'court', 0, 24, 0, 'low', 1.5)
slot('court-sw', 'court', -20, 20, 135, 'low', 1.0)
slot('court-se', 'court', 20, 20, 225, 'low', 1.0)
slot('court-nw', 'court', -20.5, -28, 45, 'low', 1.0)
slot('court-ne', 'court', 20.5, -28, 315, 'low', 1.0)
/** What stood in the cloister stands against the Ambulatory's outer wall, between its doors, facing the tower. */
const cloister = (id: string, az: number, r: number) => slot(id, 'ring', ...on1(48.4, az), (az + 540) % 360, 'low', r)
for (const [i, az] of [11.25, 56.25, 82, 105].entries()) { cloister(`cloister-w${i + 1}`, i === 2 ? 281 : -az, 0.75); cloister(`cloister-e${i + 1}`, az, 0.75) }
for (let i = 0; i < 6; i++) {
  const x = NAVE.x0 + 5.35 + i * 7.4
  slot(`nave-n${i + 1}`, 'nave', x, NAVE.zc - NAVE.half + 0.75, 180, 'plinth', 0.5)
  slot(`nave-s${i + 1}`, 'nave', x, NAVE.zc + NAVE.half - 0.75, 0, 'plinth', 0.5)
}
slot('nave-apse', 'nave', NAVE.x1 - 7.6, NAVE.zc, 270, 'altar', 0.7)
/** Along the White Gallery, sunwise: against its outer wall, against its inner one, and down the middle. [metres from the court's middle, compass way, which way it faces] */
const CRESCENT = [...[252, 260.6, 264.2, 267.8, 271.4, 275, 278.6, 282.2, 285.8, 289.4, 293, 296.6].map((az) => [67.4, az, az - 180]), ...[257.5, 261.5, 278.5, 282, 285.5, 289, 292.5, 296].map((az) => [56.6, az, az]), ...[259, 264, 276, 282, 287.5, 293].map((az) => [62, az, az])]
const crescent = (id: string, k: number, r: number) => { const [d, az, yaw] = CRESCENT[k]; slot(id, 'marble', ...on1(d, az), yaw, 'plinth', r) }
for (let i = 0; i < 7; i++) { crescent(`marble-n${i + 1}`, i * 2, 0.55); crescent(`marble-s${i + 1}`, i * 2 + 1, 0.55) }
/** Facing whoever comes in from the Ambulatory, in the light of the long opening; one walks all round it. */
slot('marble-c1', 'marble', ...on1(62, 270), 90, 'plinth', 0.5)
slot('marble-dome', 'marble', ...DOME, 90, 'plinth', 0.8)
for (const [i, a] of [215, 325, 270].entries()) { const [x, z] = polar(DOME, 8, a); slot(`marble-d${i + 1}`, 'marble', x, i ? z : z - 3.4 /* clear of the way in */, (a + 180) % 360, 'low', 0.9) }
// second gathering: in the bays the first left open, always clear of the middle of a room and of its doors
slot('court-w', 'court', -27, 6, 90, 'low', 1.1)
slot('court-e', 'court', 27, 6, 270, 'low', 1.1)
for (const [i, x] of [NAVE.x0 + 16.45, NAVE.x0 + 31.25].entries()) {
  slot(`nave-n${i + 7}`, 'nave', x, NAVE.zc - NAVE.half + 0.75, 180, 'plinth', 0.5)
  slot(`nave-s${i + 7}`, 'nave', x, NAVE.zc + NAVE.half - 0.75, 0, 'plinth', 0.5)
}
for (let i = 0; i < 6; i++) { crescent(`marble-n${i + 8}`, 14 + i * 2, 0.5); crescent(`marble-s${i + 8}`, 15 + i * 2, 0.5) }
// third gathering, with the two later rooms
/** A stand in one of the wings, by the room's own axes; `yaw` as if it still lay due east or west. */
const inside = (id: string, w: Wing, out: number, left: number, yaw: number, r = 0.5) => slot(id, w, ...inWing(w, out, left), turned(w, yaw), 'plinth', r)
const SHELF = SIDE.half - 1.3
for (const [i, out] of [57.5, 63.5, 69.5, 75.5, 81.5, 86.5].entries()) { inside(`bazaar-n${i + 1}`, 'bazaar', out, SHELF, 180); inside(`bazaar-s${i + 1}`, 'bazaar', out, -SHELF, 0) }
for (const s of [-1, 1]) {
  const d = s < 0 ? 'w' : 'e'
  for (const [i, az] of [140, 157.5, 168.75].entries()) cloister(`cloister-${d}${i + 5}`, s * az, 0.7)
}
// fourth: two in the middle of the Bazaar, which holds the workshop's own collection, and room for what stood there before
inside('bazaar-c1', 'bazaar', 66.5, 0, 90, 0.6)
inside('bazaar-c2', 'bazaar', 76.5, 0, 90, 0.6)
cloister('cloister-w8', -24, 0.7)
slot('cloister-e8', 'ring', ...on1(48.4, 90), 270, 'plinth', 0.55) // on the axis of the court's east door
slot('cloister-w9', 'ring', ...on1(47.2, 292.5), 112.5, 'plinth', 0.5) // clear of the wall: its back is written on
slot('court-n', 'court', ...on1(29.4, 287), 140, 'low', 1.05, 0.14) // in the open, seen from a little way off
// fifth: the workshop's own pieces stand in the galleries too, as well as on their stands in the Bazaar (twins.ts)
for (const [i, out] of [56.9, 66, 76].entries()) inside(`workshop-n${i + 1}`, 'workshop', out, SHELF, 180)
for (const [i, out] of [61.5, 70.5, 81.5].entries()) inside(`workshop-s${i + 1}`, 'workshop', out, -SHELF, 0)
for (const [i, x] of [12.5, 21, 29.5].entries()) slot(`rim-${i + 1}`, 'rim', x, RIM.z1 - 2, i < 2 ? 90 : 0, 'plinth', 0.5, RIM.y + 1, i === 1 ? 0.3 : 0) // the elephant and the peacock show their long side; the peacock's stand is let into the floor of the kiosk
inside('bazaar-c3', 'bazaar', 71.5, 0, 90, 0.6)
// the northern half: what stood in the hall, round the well, among the reliefs and under the stars, and the twenty new stands there (north.ts)
for (const q of NORTH_SLOTS) slot(q.id, q.zone, q.x, q.z, q.yaw, q.stand, q.r, q.y)
// seventh: nine on the Upper Walk's outer wall, each opposite an opening to the court; one steps aside for the stair from the Rim
for (const [i, az] of [11.25, 56.25, 101.25, 174, 191.25, 258.75, 281.25, 303.75, 348.75].entries()) slot(`upper-${i + 1}`, 'upper', ...on1(48.4, az), (az + 180) % 360, 'plinth', i === 4 ? 0.75 : 0.6, RING.up + (i === 4 ? 0.4 : 1)) // the fifth stands lower: Vishnu with eight arms is almost three metres tall
/** Works whose stand is larger than its place was meant for step out from the wall, clear of the footing it stands on. */
for (const [id, d] of [['hall-ee2', 0.25], ['nave-n1', 0.18], ['marble-s3', 0.12]] as const) { const s = SLOTS.find((q) => q.id === id)!; s.x += Math.sin(rad(s.yaw)) * d; s.z -= Math.cos(rad(s.yaw)) * d }
export const SLOT_BY_ID: Record<string, Slot> = Object.fromEntries(SLOTS.map((s) => [s.id, s]))

/* ------------------------------------------------------------------ things to do */

/** A place where something happens: a demonstration, a game, the market. Walk up to it and Enter opens it. */
export interface Station { id: string; kind: 'making' | 'game' | 'market'; zone: ZoneId; x: number; z: number; /** height of the floor it stands on */ y: number; /** the way its front faces */ yaw: number; /** radius kept clear */ r: number; name: string; line: string }
const at = (id: string, kind: Station['kind'], zone: ZoneId, x: number, z: number, yaw: number, r: number, name: string, line: string, y = 0): Station => ({ id, kind, zone, x, z, y, yaw, r, name, line })
const wing = (id: string, kind: Station['kind'], w: Wing, out: number, left: number, yaw: number, r: number, name: string, line: string) => at(id, kind, w, ...inWing(w, out, left), turned(w, yaw), r, name, line)
export const STATIONS: Station[] = [
  wing('making-quarry', 'making', 'workshop', 61, 4.9, 180, 1.7, 'Splitting the rock', 'A row of wedges and a great deal of patience'),
  wing('making-figure', 'making', 'workshop', 71, 4.9, 180, 1.7, 'Block to figure', 'Everything that is not the sculpture is taken away'),
  wing('making-jali', 'making', 'workshop', 81, 4.9, 180, 1.7, 'The pierced screen', 'A slab becomes lace'),
  wing('making-lathe', 'making', 'workshop', 65, -4.9, 0, 1.7, 'The turned vessel', 'Stone on a lathe'),
  wing('making-inlay', 'making', 'workshop', 76, -4.9, 0, 1.7, 'Stone set in stone', 'Flowers cut from carnelian and lapis'),
  wing('making-gold', 'making', 'workshop', 57.6, -4.9, 0, 1.7, 'Gold set in stone', 'A jade cup, rubies and pure gold'),
  wing('game-carve', 'game', 'workshop', 86.2, -2.6, 270, 0.8, 'Carve', 'Take up the chisel yourself'),
  at('game-hunt', 'game', 'court', 7, 27, 180, 0.7, 'The Mason’s Eye', 'Find a sculpture from one small detail'),
  at('game-mend', 'game', 'nave', NAVE.x0 + 42.6, NAVE.zc + 2.6, 0, 0.8, 'Mend', 'Put a broken sculpture back together'),
  at('game-inlay', 'game', 'marble', MARBLE.domeX + 3.8, MARBLE.domeZ + 3.8, 45, 0.8, 'The Inlay Table', 'Design a flower in coloured stone'),
  at('game-atlas', 'game', 'stepwell', ...polar([0, WELL.zc], 32, 158), 180, 0.8, 'Where in the World', 'Send each sculpture home'),
  wing('market-desk', 'market', 'bazaar', 86.4, 0, 90, 0.9, 'The Bazaar', 'Browse, and ask the workshop'),
]

export const STATION_BY_ID: Record<string, Station> = Object.fromEntries(STATIONS.map((s) => [s.id, s]))
/** Height of the floor a station's things stand on: the round platform of a demonstration, the top of a game's table, the counter. */
export const STATION_TOP = { making: 0.35, game: 1, market: 1.06 }
/** Rough blocks waiting in the Workshop's corners: centre x and z, half-width, half-depth, height, turn. */
export const BLOCKS = ([[88.5, 6.6, 0.85, 0.6, 1.25, 0.12], [83.4, 6.9, 0.55, 0.5, 0.75, -0.3], [87.8, -6.6, 0.7, 0.7, 0.95, 0.2], [54.3, 6.7, 0.6, 0.55, 0.8, 0.25], [54.4, -6.7, 0.7, 0.6, 1.1, -0.15]] as const)
  .map(([out, left, w, d, h, turn]): [number, number, number, number, number, number] => [...inWing('workshop', out, left) as [number, number], w, d, h, turn - rad(SIDE.workshop - 90)])

/* ------------------------------------------------------------------ analytic beams (shared by bake and shader) */

/** The evening beam through the nave's horseshoe window: nearly level, so it runs the whole room to the stupa. */
export const NAVE_BEAM: Vec3 = sunDir(270, 7.2)
/** The Nave's round window where the evening sun comes in: its outer mouth, in the wall of the Upper Walk. */
export const WINDOW = { x: C1[0] + Math.sqrt(RING.r1 ** 2 - (NAVE.zc + NAVE.windowR - C1[1]) ** 2) + 0.12, y: NAVE.windowY, z: NAVE.zc, r: NAVE.windowR }


/** Water one can get into. `inside` is the outline seen from above. */
export interface Pool { id: 'moat' | 'pool' | 'bowl-w' | 'bowl-e' | (typeof WATERS)[number]['id']; y: number; bed: number; x: number; z: number; /** half-width of the square it fits in */ half: number; inside: (x: number, z: number) => boolean; /** the outline, as it is drawn */ shape: Shape }
const pool = (id: Pool['id'], y: number, bed: number, x: number, z: number, half: number, shape: Shape, /** what crosses it */ over?: Shape): Pool => { const o = outline(shape), b = over && outline(over); return { id, y, bed, x, z, half, shape, inside: (px, pz) => o.holds(px, pz) && !b?.holds(px, pz) } }
export const POOLS: Pool[] = [
  pool('moat', MONO.water, MONO.bed, 0, MONO.z, MONO.moatOut * Math.SQRT2, { k: 'poly', p: moat(MONO.moatOut), holes: [moat(MONO.moatIn)] }, box(-MONO.bridge, MONO.z, MONO.bridge, Infinity)),
  pool('pool', WELL.water, WELL.bed, 0, WELL.zc, WELL.pit - (WELL.tiers - 1) * WELL.inset, TIERS[WELL.tiers - 1]),
  ...COURT_FALLS.map((f, i) => pool(i ? 'bowl-e' : 'bowl-w', 0.6, 0.22, f.x, f.z, f.r, disc(f.x, f.z, f.r - 0.12))),
  ...WATERS.map((w) => { const s = w.shape(0), b = outline(s).box; return pool(w.id, w.y, w.steps[w.steps.length - 1][1], (b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, Math.max(b.x1 - b.x0, b.z1 - b.z0) / 2, s) }),
]
/** The water under or over a place: none if a floor, a bridge say, lies between. */
export const poolAt = (x: number, z: number, y: number): Pool | null => { for (const p of POOLS) if (p.inside(x, z)) return MUSEUM.between(x, z, p.y, y) ? null : p; return null }

/** The country one can roam: the mountain's own skin, up to where the surveyed far country takes over. */
export const COUNTRY = { x: 146, z0: -246, z1: 151 }

const hash2 = (i: number, j: number) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s) }
const noise2 = (x: number, z: number) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash2(i, j) * (1 - a) + hash2(i + 1, j) * a) * (1 - b) + (hash2(i, j + 1) * (1 - a) + hash2(i + 1, j + 1) * a) * b }
/** Bare sandstone the way wind and water leave it: broad whalebacks, crested where two meet, with beds standing out as low ledges. About -1 to 1. */
function slickrock(x: number, z: number): number {
  const wx = x + 26 * (noise2(x * 0.017 + 5, z * 0.017) - 0.5), wz = z + 26 * (noise2(x * 0.017, z * 0.017 + 9) - 0.5)
  const back = noise2(wx * 0.011, wz * 0.016 + 3), ridge = 1 - Math.abs(2 * noise2(wx * 0.026 + 11, wz * 0.019) - 1), fine = noise2(wx * 0.075, wz * 0.06 + 7)
  const h = 1.5 * (back - 0.5) + 0.75 * (ridge * ridge - 0.45) + 0.22 * (fine - 0.5), bed = h * 5.5, k = Math.floor(bed), f = bed - k
  return (0.45 * bed + 0.55 * (k + smooth(0.55, 0.95, f))) / 5.5
}

/** Metres from the White Gallery and its rotunda, and from the nearer wing; nought or less over them. */
const crescentOut = outline({ k: 'sector', c: C1, r0: MARBLE.r0, r1: MARBLE.r1, a0: MARBLE.a0, a1: MARBLE.a1 })
const white = (x: number, z: number) => Math.min(-crescentOut.depth(x, z), Math.hypot(x - MARBLE.domeX, z - MARBLE.domeZ) - MARBLE.domeR)
const wingGap = (x: number, z: number) => { const [out, left] = ofWing(x > 0 ? 'workshop' : 'bazaar', x, z); return Math.max(SIDE.x0 - out, out - SIDE.x1, Math.abs(left) - (x > 0 ? 12 : STREET.deep), 0) }
const CROSSING = inWing('bazaar', STREET.mid)

/** Height of the mountain's skin. Every wall that reaches the sky ends exactly here. */
export function mountainY(x: number, z: number): number {
  const round = Math.hypot(x - C1[0], z - C1[1]) - RING.r1
  let h = 17 + (COURT.wall - 17) * (1 - smooth(1, 13 + smooth(-26, 12, x) * (34 + 34 * noise2(z * 0.031, 4.2)) * smooth(-48, -30, z), round))
  h -= 8 * smooth(60, 118, z)
  h = CLEFT.y0 + (h - CLEFT.y0) * (1 - smooth(124, 146, z + 15 * (1 - smooth(11, 30, Math.abs(x - cleftX(CLEFT.z0))))))
  // the crag the great fall drops from
  const ax = Math.abs(x), away = smooth(WELL.half - 1, WELL.half + 55, ax), front = FALL.z + 0.05 - 2.6 * smooth(WELL.half - 11, WELL.half - 0.5, ax) - 48 * away - 5 * away * Math.sin(x * 0.13)
  h += (FALL.top - 17 + (5 * Math.sin(x * 0.083 + 1.1) + 2.6 * Math.sin(x * 0.23 + z * 0.05)) * smooth(9, 26, ax) + 1.9 * smooth(FALL.half - 0.8, FALL.half + 2.2, ax)) * smooth(front + 2.45 + 22 * away, front, z) * (1 - smooth(44, 125, ax)) * (x > 0 ? smooth(2, 16, reliefGap(x, z)) : 1) // it stands back behind the long skylight of the reliefs
  // relief away from the openings
  const n = slickrock(x, z)
  const calm = Math.min(smooth(3, 22, round), northCalm(x, z), smooth(3, 12, white(x, z)), z > CLEFT.z1 ? smooth(4, 20, Math.abs(x - cleftX(z))) : 1)
  // never thinner than the rock the rooms need above them
  const bump = (d: number, top: number) => top - 4 * smooth(0, 14, d) - 30 * smooth(10, 30, d), over = (x0: number, x1: number, z0: number, z1: number, top: number) => bump(Math.max(x0 - x, x - x1, z0 - z, z - z1, 0), top)
  const roof = Math.max(over(NAVE.x0, NAVE.x1 + 2, NAVE.zc - NAVE.half, NAVE.zc + NAVE.half, NAVE.spring + NAVE.col + 2.6), northRoof(x, z), bump(white(x, z), MARBLE.h + 3.4), bump(Math.hypot(x - MARBLE.domeX, z - MARBLE.domeZ) - 6, MARBLE.h + MARBLE.domeR * 0.8 + 2.4), bump(wingGap(x, z), x > 0 ? SIDE.top.workshop + 2.3 : SIDE.h + STREET.rise + 2.3), bump(Math.hypot(x - CROSSING[0], z - CROSSING[1]) - 8, SIDE.top.bazaar + 2.3))
  // The rim's terrace lies on a shoulder of the mountain: level ground, and round it the beds of the rock going down in broken ledges, faster towards the court.
  const t = Math.max(RIM.x0 - x, x - RIM.x1, RIM.z0 - z, z - RIM.z1), brim = 0.7 + 3.4 * noise2(x * 0.17 + 5, z * 0.17), flat = 1 - smooth(brim, brim + 2.6, t)
  if (t < 60) {
    const far = Math.hypot(Math.max(RIM.x0 - x, x - RIM.x1, 0), Math.max(RIM.z0 - z, z - RIM.z1, 0)), wild = smooth(1, 9, far)
    const away = Math.max(0, far - brim + wild * (13 * (noise2(x * 0.052 + 7, z * 0.052) - 0.5) + 1.1 * (noise2(x * 0.27, z * 0.27 + 3) - 0.5))) * (0.5 + 0.55 * (1 - smooth(3, 14, round)) + 0.16 * noise2(x * 0.05, z * 0.05 + 11))
    // each bed is a step with a worn edge; here one is thick, there it has gone to rubble
    const bed = 3.4 + 1.2 * noise2(x * 0.014 + 31, z * 0.014), q = away / bed, k = Math.floor(q), ledge = bed * (k + smooth(0.52, 0.94, q - k)), worn = 0.12 + 0.5 * smooth(0.45, 0.8, noise2(x * 0.075, z * 0.075 + 19))
    h = Math.max(h, RIM.y - 0.06 - ledge * (1 - worn) - away * worn)
    if (flat > 0) h = h * (1 - flat) + (RIM.y - 0.06) * flat
  }
  return eveningGate(x, z, Math.max(roof, h + n * 5.5 * calm * (1 - flat) * (1 - 0.75 * smooth(110, 200, Math.max(Math.abs(x), Math.abs(z))))))
}

/* ------------------------------------------------------------------ the rooms */

const PAD = 0.45, COURTYARD: Shape = { k: 'star', c: C1, r: COURT.r, turns: COURT.turns }
const cleft = (z0: number, z1: number): Shape => ({ k: 'cut', z0, z1, mid: cleftX, half: cleftHalf })
/** The floor of the cleft falls to the court. */
const slope = (_: number, z: number) => CLEFT.y0 * smooth(CLEFT.z1 + 4, CLEFT.z0 - 6, z)
const vault = (_: number, z: number) => (Math.abs(z - NAVE.zc) < NAVE.col ? NAVE.spring + Math.sqrt(Math.max(0, NAVE.col ** 2 - (z - NAVE.zc) ** 2)) - 0.4 : 7.2)
/** The Workshop is a quarry inside the mountain: its walls stop where the last block came out, and behind the stands the rock goes up in steps. To the left the open Quarry will lie beyond a wall of rock, so there it goes less deep. */
const PIT: Pt[] = [[53, -8], [62, -8.1], [62.8, -11.4], [73.4, -12], [74.2, -8.4], [79, -8.6], [79.6, -11.3], [87.2, -11], [87.8, -8.1], [89.6, -8], [89.2, 8.05], [84.4, 8.4], [83.6, 9.5], [73.8, 9.7], [73, 8.5], [68.2, 8.6], [67.4, 9.7], [59.6, 9.5], [58.8, 8.1], [53, 8]]
/** The Bazaar is a street between two rows of slender pillars: tall bays with the stands on either side, a dome over the crossing, and behind the stands niches cut a little further into the rock. The whole of the drawn room stays open. */
const MARKET: Pt[] = (() => {
  const { deep, near, shop, behind } = STREET, b = SIDE.half, row = (at: readonly number[], d: number): Pt[] => at.flatMap((x): Pt[] => [[x - shop, b], [x - shop, d], [x + shop, d], [x + shop, b]])
  return [[SIDE.x0, b], ...row(behind[0], near), [SIDE.x1, b], ...[[SIDE.x0, b] as Pt, ...row(behind[1], deep), [SIDE.x1, b] as Pt].reverse().map(([x, z]): Pt => [x, -z])]
})()
/** The street's pillars, out along the room; the doors from the White Gallery and, later, from the Lotus Court come in between two of them. */
export const POSTS = [58.7, 62.3, 66.3, 76.7, 80.3, 84.5]
export const MARKET_POSTS = POSTS.flatMap((out) => [-1, 1].map((k) => inWing('bazaar', out, k * STREET.half)))
/** The quarry's ceilings, each at the height where that bed of rock was left, none lower than the room is drawn: [from, to, from the right, to the left, height]. */
export const LOWEST = SIDE.h
export const CUTS = [[52, 58.4, -13, 12, LOWEST], [84.6, 90, -13, 12, LOWEST], [58.4, 66.8, -3, 12, 10.8], [66.8, 74.4, -13, 3.4, 13], [66.8, 74.4, 3.4, 12, 9.8], [74.4, 84.6, -2.2, 12, 11.8], [74.4, 84.6, -13, -2.2, 9], [58.4, 66.8, -13, -3, 9.4]] as const
export const quarryTop = (out: number, left: number) => { for (const [a, b, l, r, h] of CUTS) if (out >= a && out < b && left >= l && left < r) return h; return LOWEST }
/**
 * The quarry's shafts widen on their way up, or their mouths would show no sky: `wide`, how much wider on every side one of them (WING_SKY) is where it comes out of the mountain, `rate`, how much a metre, and `foot`, where that begins: above the highest bed of ceiling beside it, or it would come out in the air of that bed.
 * Never more than 15 cm a metre, and nowhere less than 1.2 m of rock between two of them.
 */
const flared = new Map<number, { wide: number; rate: number; foot: number }>()
export const skyTop = ([out, left, a, b]: readonly [number, number, number, number]) => {
  let v = flared.get(out); if (v) return v
  const room = Math.min(...WING_SKY.workshop.filter(([o]) => o !== out).map(([o, l, p, q]) => (Math.max(Math.abs(o - out) - a - p, Math.abs(l - left) - b - q) - 1.2) / 2)), h = quarryTop(out, left)
  let low = Infinity; for (const p of [-1, -0.5, 0, 0.5, 1]) for (const q of [-1, -0.5, 0, 0.5, 1]) low = Math.min(low, mountainY(...inWing('workshop', out + p * (a + 3), left + q * (b + 3))))
  const wider = (foot: number) => Math.min(room, 0.15 * (low - foot - 0.5)), w = wider(h) + 0.4, beside = Math.max(...CUTS.filter(([x0, x1, l, r]) => x0 < out + a + w && x1 > out - a - w && l < left + b + w && r > left - b - w).map((q) => q[4])), foot = beside > h ? beside + 0.4 : h, wide = wider(foot)
  flared.set(out, (v = { wide, rate: wide / (low - foot - 0.5), foot })); return v
}
export const marketTop = (out: number, left: number) => {
  const { half, niche, rise, mid, cross, drum } = STREET, x = Math.abs(out - mid), z = Math.abs(left)
  if (x < cross && z < cross && x + z < cross * Math.SQRT2) return drum + (SIDE.top.bazaar - drum) * Math.sqrt(Math.max(0, 1 - ((out - mid) ** 2 + left ** 2) / (cross * 1.0824) ** 2))
  return z < half ? SIDE.h + rise * Math.sqrt(1 - (z / half) ** 2) : z <= SIDE.half ? SIDE.h : niche
}
const wingRoom = (w: Wing): Room<ZoneId> => { const top = w === 'workshop' ? quarryTop : marketTop; return { id: w, zone: w, shape: { k: 'poly', p: (w === 'workshop' ? PIT : MARKET).map(([out, left]) => inWing(w, out, left)) }, h: SIDE.top[w], clear: (x, z) => top(...ofWing(w, x, z)) } }
const RINGED: Shape = { k: 'ring', c: C1, r0: RING.r0, r1: RING.r1 }, WHITE: Shape = { k: 'sector', c: C1, r0: MARBLE.r0, r1: MARBLE.r1, a0: MARBLE.a0, a1: MARBLE.a1 }
/** Lands reach past the walls, half way into the rock. */
const wide = (w: Wing, north: number, south = SIDE.half + 1.5): Shape => ({ k: 'poly', p: [[SIDE.x0 - 1.6, -south], [SIDE.x1 + 1.5, -south], [SIDE.x1 + 1.5, north], [SIDE.x0 - 1.6, north]].map(([out, left]) => inWing(w, out, left)) })

/**
 * Four turning stairs from the Ambulatory to the walk above it, two more from there to the Rim, and one hidden behind the sanctum, up inside the
 * tower to its terrace. One enters and leaves the first four from the gallery; `foot` and `head` are seen from the stair's own middle.
 */
const turn = (id: string, a: string, b: string, c: Pt, r: number, y0: number, y1: number, foot: number, head: number): Stair => ({ id, a, b, c, r, y0, y1, foot, head })
export const STAIRS: Stair[] = [
  ...[33.75, 146.25, 213.75, 326.25].map((az, k) => turn(`up${k + 1}`, 'ring', 'upper', on1(39.7, az), 2, 0, RING.up, az, az)),
  ...([['rim-up', 152], ['rim-down', 168]] as const).map(([id, az]) => { const c = on1(53.6, az); return { ...turn(id, 'upper', 'rim', c, 2.1, RING.up, RIM.y, azimuth(c, C1), azimuth(c, [21, 50])), over: RIM.y - 3 } }), // in the rock up to the last turn, which lies open to the sky: only there the eye has to be used to daylight
  turn('tower', 'sanctum', 'terrace', [0, C1[1] - 6.35], 1.5, 0, BRIDGE.y1, 180, 0),
  ...NORTH_STAIRS,
]
/** The wall round a turning stair is laid in courses, each cut in four: how high such a quarter is. What is cut into the wall begins and ends on them, and on a multiple of 7.5 degrees, so that no stone has to be broken for it. */
export const COURSE = 7.5
export const course = (s: Stair) => { const tall = s.y1 - s.y0 + 2.35; return tall / Math.ceil(tall / 1.2) / 4 }
/** Niches for an oil bowl in the outer wall of the six stairs round the court of the one to the ledge over the Descent and of the hidden one in the tower, breast high, one about every half turn and none straight over the one before the last; in the tower a little closer, so that one burns by either door. `az`: seen from the stair's middle; two columns wide. */
export interface Hollow { stair: string; az: number; y0: number; y1: number }
export const NICHES: Hollow[] = [...STAIRS.filter((s) => s.id !== 'tower'), ...STAIRS.filter((s) => s.id === 'tower')].flatMap((s) => {
  const [from, on] = s.id === 'tower' ? [75, 150] : [90, 172.5], t = turning(s), q = course(s), l: Hollow[] = [], top = s.b === 'rim' ? s.y1 - 3.5 : Infinity // from there up daylight comes down the steps
  for (let u = from; u < t.sweep - 60 && t.y(u) < top; u += on) { const up = (t.y(u) - s.y0 + 1.17) / q, k = s.id === 'ledge' || s.id === 'tower' ? Math.ceil(up + 0.1) /* clear of the rail in its wall */ : Math.round(up); l.push({ stair: s.id, az: (((Math.round((s.foot + t.dir * u) / COURSE) * COURSE) % 360) + 360) % 360, y0: s.y0 + k * q, y1: s.y0 + (k + 2) * q }) }
  return l
})
for (const n of NICHES) { const s = STAIRS.find((q) => q.id === n.stair)!, l: Lamp = { p: high(polar(s.c, s.r - 0.02, n.az), n.y0 + 0.135), power: 2, wall: polar(s.c, s.r + 0.08, n.az), ledge: n.y0 + 0.004, reach: 6, ...(s.id === 'tower' ? { room: s.a as ZoneId } : {}) }; LAMPS.push(l); flame(l) }
// the lamp of the Ambulatory across from the one at 222.5: without it thirty metres of the gallery lay in the dark. At the end, for others are known by their number
{ const l: Lamp = { p: high(on1(RING.r1 - 0.8, 137.5), 3.2), power: 16 }; LAMPS.push(l); flame(l) }
/** Slits through the wall between a stair and the court, where only a metre and a half of rock stands between them: wide on the steps, a hand wide outside, in the plain courses between what is carved there. `at`: the middle of its mouth on the court's wall, `along` that wall, `out` its mouth's foot and head. None through the walls that carry the map and the partners' slab. */
export interface Slit extends Hollow { at: Pt; along: Pt; out: readonly [number, number] }
export const SLIT = 0.16
export const SLITS: Slit[] = (() => {
  const wall = outline({ k: 'star', c: C1, r: COURT.r, turns: COURT.turns }).rings()[0]
  return STAIRS.slice(0, 4).flatMap((s) => wall.flatMap((a, i): Slit[] => {
    const b = wall[(i + 1) % wall.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), along: Pt = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], u = (s.c[0] - a[0]) * along[0] + (s.c[1] - a[1]) * along[1], at: Pt = [a[0] + along[0] * u, a[1] + along[1] * u]
    if (u < 0 || u > l || Math.hypot(at[0] - s.c[0], at[1] - s.c[1]) > s.r + 2) return []
    const az = (Math.round(azimuth(s.c, at) / COURSE) * COURSE) % 360, q = course(s), t = turning(s), first = t.y((((az - s.foot) * t.dir) % 360 + 360) % 360); if (az === 0) return []
    return ([[1, 5.62, 6.5], [2, 7.94, 8.54]] as const).map(([n, lo, hi]) => { const k = Math.round((Math.min(first + (n * 360 * (s.y1 - s.y0)) / (t.sweep - 60) + 1.2, 8.2) - s.y0) / q); return { stair: s.id, az, y0: s.y0 + k * q, y1: s.y0 + (k + 3) * q, at, along, out: [lo, hi] as const } })
  }))
})()

/** Somewhere to sit: a block of the same rock, left standing. `along` is half its length; it faces `yaw`. */
export interface Bench { id: string; zone: ZoneId; x: number; z: number; /** height of the floor */ y: number; yaw: number; along: number }
/** Half the depth of a bench, and the height of its seat. */
export const BENCH = { deep: 0.24, h: 0.44 }
const bench = (id: string, zone: ZoneId, [x, z]: Pt, yaw: number, along = 0.9, y = 0): Bench => ({ id, zone, x, z, y, yaw: ((yaw % 360) + 360) % 360, along })
export const BENCHES: Bench[] = [
  ...[56.25, 101.25, 258.75, 303.75].map((az, i) => bench(`ring-${i + 1}`, 'ring', on1(RING.r0 + 0.4, az), az)),
  // upstairs with one's back to the rock, looking out through a balcony
  ...[45, 90, 270, 315].map((az, i) => bench(`upper-${i + 1}`, 'upper', on1(RING.r1 - 0.42, az), az + 180, 0.9, RING.up)),
  ...[56.25, 78.75, 281.25, 303.75].map((az, i) => bench(`court-${i + 1}`, 'court', on1(34.6, az), az + 180)),
  ...[-1, 1].map((k, i) => bench(`nave-${i + 1}`, 'nave', [NAVE.x0 + 0.4, NAVE.zc + k * 5], 90)),
  bench('marble-1', 'marble', on1(62, 254.8), 74.8), bench('marble-2', 'marble', on1(62, 290.2), 110.2),
  bench('marble-3', 'marble', polar(DOME, 9.4, 90), 270), bench('marble-4', 'marble', polar(DOME, 9.4, 30), 210),
  ...(['workshop', 'bazaar'] as const).flatMap((w) => [bench(`${w}-1`, w, inWing(w, SIDE.x0 + 0.4, -5), SIDE[w])]), bench('bazaar-2', 'bazaar', inWing('bazaar', SIDE.x0 + 0.4, 5), SIDE.bazaar), bench('workshop-2', 'workshop', inWing('workshop', 71.6, 0), SIDE.workshop - 90),
  ...NORTH_BENCHES.map((b) => bench(b.id, b.zone, b.at, b.yaw)),
  bench('rim-1', 'rim', [18.4, RIM.z0 + 1], 0, 0.9, RIM.y), bench('rim-2', 'rim', [RIM.x1 - 1, 47], 90, 0.9, RIM.y),
]
const seat = (b: Bench): Shape => { const a = rad(b.yaw), u = Math.cos(a), v = Math.sin(a), at = (l: number, d: number): Pt => [b.x + u * l - v * -d, b.z + v * l - u * d]; return { k: 'poly', p: [at(-b.along, -BENCH.deep), at(b.along, -BENCH.deep), at(b.along, BENCH.deep), at(-b.along, BENCH.deep)] } }

const way = (a: string, b: string, p: Pt, q: Pt, w: number, h: number, o: Partial<Door> = {}): Door => ({ a, b, p, q, w, h, pad: 0.35, ...o })
/** Every room, door and thing in the way. The drawing on the map follows the order of the rooms. */
export const LAYOUT: Layout<ZoneId> = {
  rooms: [
    { id: 'cleft', zone: 'cleft', shape: cleft(CLEFT.end, CLEFT.z0 - 3), y: slope, drawn: cleft(CLEFT.end, CLEFT.z0) },
    { id: 'court', zone: 'court', shape: COURTYARD },
    { id: 'ring', zone: 'ring', shape: RINGED, h: RING.h, clear: () => RING.h - 0.6 },
    { id: 'nave', zone: 'nave', shape: box(NAVE.x0, NAVE.zc - NAVE.half, NAVE.x1, NAVE.zc + NAVE.half), h: NAVE.spring + NAVE.col, clear: vault },
    { id: 'dome', zone: 'marble', shape: { k: 'circle', c: DOME, r: MARBLE.domeR }, h: MARBLE.h + MARBLE.domeR * 0.8, clear: (x, z) => MARBLE.h + Math.sqrt(Math.max(0, MARBLE.domeR ** 2 - Math.hypot(x - MARBLE.domeX, z - MARBLE.domeZ) ** 2)) * 0.8 },
    { id: 'marble', zone: 'marble', shape: WHITE, h: MARBLE.h },
    wingRoom('workshop'), wingRoom('bazaar'),
    { id: 'upper', zone: 'upper', level: 'upper', shape: RINGED, y: RING.up, h: RING.uh, clear: () => RING.uh - 0.5 },
    ...FOLDS.map((az): Room<ZoneId> => ({ id: `fold-${az}`, zone: 'upper', level: 'upper', within: 'court', shape: fold(az).shape, y: RING.up, h: 5, clear: () => 4.4, drawn: fold(az).shape })),
    ...WINDOWS.map(({ id, shape }): Room<ZoneId> => ({ id, zone: 'upper', level: 'upper', within: 'court', shape, y: RING.up, h: 4, clear: () => 3.6, pad: 0.4, drawn: shape })),
    ...OPEN_POINTS.map((az): Room<ZoneId> => ({ id: `balcony-${az}`, zone: 'upper', level: 'upper', within: 'court', shape: balcony(az).shape, y: RING.up, h: portal(az).up, pad: 0.4, drawn: balcony(az).shape })),
    { id: 'terrace', zone: 'upper', level: 'upper', within: 'court', shape: { k: 'frame', c: C1, r0: MONO.half, r1: BRIDGE.ledge }, y: BRIDGE.y1, pad: 0.3, drawn: { k: 'frame', c: C1, r0: MONO.half, r1: BRIDGE.ledge } },
    { id: 'rim', zone: 'rim', level: 'rim', shape: box(RIM.x0, RIM.z0, RIM.x1, RIM.z1), y: RIM.y },
    { id: 'rim-lookout', zone: 'rim', level: 'rim', shape: { k: 'poly', p: LOOKOUT.shape.p.map(([x, z]): Pt => [x, z > RIM.z0 ? RIM.z0 + 1.6 : z]) } /* its floor runs a step into the terrace's, so that one can walk from the one to the other */, y: RIM.y, drawn: LOOKOUT.shape },
    { id: 'sanctum', zone: 'sanctum', shape: block(0, MONO.z, MONO.cella), h: MONO.cellaH, within: 'court', drawn: block(0, MONO.z, MONO.half) },
    { id: 'bridge', zone: 'court', shape: box(-MONO.bridge, MONO.z + MONO.half, MONO.bridge, MONO.z + MONO.moatOut * Math.SQRT2 + 1), within: 'court' },
    ...NORTH_ROOMS,
  ],
  doors: [
    way('cleft', 'ring', [cleftX(CLEFT.end + 2), CLEFT.end + 2], [0, 44.8], 4.2, RING.h),
    ...OPEN_POINTS.map((az) => { const { w, h, r } = portal(az); return way('court', 'ring', on1(r, az), on1(44.2, az), w, h) }),
    way('ring', 'nave', [46, NAVE.zc], [NAVE.x0 + 0.6, NAVE.zc], 4, 5),
    way('ring', 'marble', on1(49, 270), on1(56, 270), 6, RING.h),
    way('marble', 'dome', on1(62, 299), [DOME[0] - 1.6, DOME[1] + 7], 7.4, 9, { seen: false }),
    ...(['workshop', 'bazaar'] as const).map((w) => way('ring', w, on1(49, SIDE[w]), on1(SIDE.x0 + 0.6, SIDE[w]), 2 * SIDE.door, SIDE.doorH)),
    way('bazaar', 'marble', inWing('bazaar', 60.5, 7.4), inWing('bazaar', 60.5, 16.8), 3, 4.6),
    { a: 'court', b: 'sanctum', p: [0, MONO.z + MONO.half], q: [0, MONO.z + MONO.cella], w: 2 * (MONO.doorW - 0.25), h: MONO.doorH, over: [2, 1], seen: false },
    ...NORTH_DOORS,
    // through the air: it falls a little towards the tower
    way('balcony-0', 'terrace', [0, C1[1] - BRIDGE.from], [0, C1[1] - BRIDGE.ledge], BRIDGE.w, 4.4, { y: [BRIDGE.y0, BRIDGE.y1] }),
  ],
  stairs: STAIRS,
  meets: [['rim', 'rim-lookout'], ...WINDOWS.map(({ id }) => ['upper', id] as const), ...FOLDS.map((az) => ['upper', `fold-${az}`] as const), ...OPEN_POINTS.map((az) => ['upper', `balcony-${az}`] as const), ['bridge', 'court'], ['flight', 'stepwell'], ['ledge', 'stepwell'], ['marble', 'dome']],
  solids: [
    // the monolith and its moat; the bridge and the cella are floors of their own
    { in: 'court', shape: { k: 'star', c: C1, r: MONO.moatOut * Math.SQRT2, turns: MONO.moatTurns }, gap: PAD, but: [[{ k: 'star', c: C1, r: MONO.moatIn * Math.SQRT2, turns: MONO.moatTurns }, 0.3]] },
    { in: 'court', shape: block(0, MONO.z, MONO.half), gap: PAD },
    { in: 'court', shape: block(0, BRIDGE.piers[0], ...BRIDGE.pier), gap: PAD },
    ...NORTH_SOLIDS,
    { in: 'rim', shape: disc(RIM.x1 - 4, RIM.z1 - 4, 0.4) },
    ...COURT_FALLS.map((f) => ({ in: 'court', shape: disc(f.x, f.z, f.r + 0.25), gap: PAD })),
    ...PORTAL.map(([x, z]) => ({ in: 'court', shape: block(x, z, 0.9), gap: PAD })),
    ...NAVE_COLS.map(([x, z]) => ({ shape: disc(x, z, 0.62), gap: PAD * 0.7 })),
    { shape: disc(STUPA.x, STUPA.z, STUPA.r), gap: 0.5 },
    ...FOLDS.flatMap((az) => fold(az).pillars.map(([x, z]) => ({ in: ['upper', `fold-${az}`], shape: disc(x, z, 0.32), gap: PAD * 0.7 }))),
    ...MARKET_POSTS.map(([x, z]) => ({ in: 'bazaar', shape: disc(x, z, 0.3), gap: PAD * 0.7 })),
    // the lowest bench of the quarry is too high for a step
    ...[-1, 1].map((k) => ({ in: 'workshop', shape: { k: 'poly', p: [[SIDE.x0 - 1, STEPS.left[0][0]], [SIDE.x1 + 1, STEPS.left[0][0]], [SIDE.x1 + 1, 13], [SIDE.x0 - 1, 13]].map(([out, left]) => inWing('workshop', out, k * left)) } as const, gap: 0.3, but: k > 0 ? [[{ k: 'strip', p: inWing('workshop', 86, 11.8), q: inWing('workshop', 86, 7), w: 2.6 } as const, 0.35] as const] : undefined /* the way to the Quarry */ })),
    ...CLOISTER.map(([x, z]) => ({ in: 'ring', shape: disc(x, z, 0.5), gap: PAD * 0.7 })),
    ...BLOCKS.map((b) => ({ shape: disc(b[0], b[1], Math.max(b[2], b[3])), gap: 0.45 })),
    ...STATIONS.map((s) => ({ shape: disc(s.x, s.z, s.r), gap: 0.3 })),
    ...BENCHES.map((b) => ({ in: b.zone === 'marble' ? ['marble', 'dome'] : b.zone, shape: seat(b), gap: 0.3 })),
  ],
  lands: [
    { zone: 'rim', shape: box(RIM.x0 - 0.5, RIM.z0 - 0.5, RIM.x1 + 0.5, RIM.z1 + 0.5), y: RIM.y, over: RIM.y - 2 },
    { zone: 'rim', shape: box(LOOKOUT.x - LOOKOUT.half - 0.4, LOOKOUT.z - 0.4, LOOKOUT.x + LOOKOUT.half + 0.4, RIM.z0), y: RIM.y, over: RIM.y - 2 },
    { zone: 'upper', shape: { k: 'ring', c: C1, r0: RING.r0 - 0.5, r1: RING.r1 + 0.8 }, y: RING.up, over: RING.up - 0.9, aloft: true },
    ...WINDOWS.map(({ shape }): Land<ZoneId> => ({ zone: 'upper', shape, y: RING.up, over: RING.up - 0.9, aloft: true })), ...FOLDS.map((az): Land<ZoneId> => ({ zone: 'upper', shape: fold(az).shape, y: RING.up, over: RING.up - 0.9, aloft: true })), ...OPEN_POINTS.map((az): Land<ZoneId> => ({ zone: 'upper', shape: balcony(az).shape, y: RING.up, over: RING.up - 0.9, aloft: true })),
    { zone: 'ring', shape: { k: 'ring', c: C1, r0: 42.2, r1: 50.9 } },
    { zone: 'workshop', shape: wide('workshop', 10.9, 13.5) },
    { zone: 'bazaar', shape: wide('bazaar', SIDE.half + 2.95, STREET.deep + 1.5) },
    { zone: 'marble', shape: { k: 'sector', c: C1, r0: 50.9, r1: MARBLE.r1 + 1.5, a0: 243, a1: MARBLE.a1 + 4 } },
    { zone: 'marble', shape: disc(...DOME, MARBLE.domeR + 1.2) },
    { zone: 'nave', shape: box(NAVE.x0 - 3.2, NAVE.zc - NAVE.half - 1.5, NAVE.x1 + 1.5, NAVE.zc + NAVE.half + 1.5) },
    { zone: 'cleft', shape: box(-Infinity, CLEFT.end - 0.5, Infinity, Infinity), y: slope },
    ...NORTH_LANDS, ...NORTH_WAYS, ...NORTH_LANDS_LAST,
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
export const lampsIn = (zone: ZoneId) => LAMPS.filter((l) => (l.room ?? zoneUnder(l.p[0], l.p[2], l.p[1])) === zone)
/** What the rooms take up together, and the heights of the floors above the ground: how far the robots look, and where they climb. */
/** The way down each crossing stair, for whoever looks for a way: from the terrace over the lip on to the landing, and to a stride beyond the last step. */
export const FLIGHTS: { x: number; y: number; z: number }[][] = CROSSINGS.flatMap((c) => {
  const at = (k: number): Pt => [c.p[0] + (c.q[0] - c.p[0]) * k, c.p[1] + (c.q[1] - c.p[1]) * k], [a, b] = c.lip, l = Math.hypot(c.q[0] - c.p[0], c.q[1] - c.p[1]), wet = c.y1 < WELL.water, good = (list: Pt[], y: number) => list.find(([x, z]) => MUSEUM.walkable(x, z, y)), spot = ([x, z]: Pt, y: number) => ({ x, y, z })
  const top = good([0.5, 0.65, 0.8, 0.35, 0.2].flatMap((t) => [0.75, 0.6, 0.5, 1, 1.3].map((d): Pt => [a[0] + (b[0] - a[0]) * t - c.out[0] * d, a[1] + (b[1] - a[1]) * t - c.out[1] * d])), c.y0), head = good([at(-0.06)], c.y0), ends = [0.4, 0.3, 0.55, 0.7].map((d) => at(1 + d / l)), foot = wet ? ends[0] : good(ends, c.y1); return top && head && foot ? [[spot(top, c.y0), spot(head, c.y0), spot(foot, c.y1)]] : []
})
export const REACH = MUSEUM.spaces.reduce((b, { out: { box: q } }) => ({ x0: Math.min(b.x0, q.x0), x1: Math.max(b.x1, q.x1), z0: Math.min(b.z0, q.z0), z1: Math.max(b.z1, q.z1) }), { x0: 0, x1: 0, z0: 0, z1: 0 })
export const LEVELS: number[] = [...new Set(LAYOUT.rooms.flatMap((r) => (r.level && typeof r.y === 'number' ? [r.y] : [])))]

/** Holes in the mountain's skin, seen from above: no boulder lies and no bush grows there, nor within `grow` times the margin asked for. */
const SKIES: { shape: Shape; grow: number }[] = [
  { shape: COURTYARD, grow: 1 }, { shape: cleft(CLEFT.end - 3, CLEFT.z0 + 4), grow: 0.6 },
  ...(['workshop', 'bazaar'] as const).flatMap((w) => WING_SKY[w].map((s) => { const [out, left, a, b] = s, f = 1 + (w === 'workshop' ? skyTop(s).wide : 0); return { shape: { k: 'strip', p: inWing(w, out - a - f, left), q: inWing(w, out + a + f, left), w: b * 2 + 2 * f } as const, grow: 1 } })), ...NORTH_SKIES, { shape: { k: 'sector', c: C1, r0: 57, r1: 67, a0: MARBLE.a0, a1: MARBLE.a1 }, grow: 1 }, { shape: disc(MARBLE.domeX, MARBLE.domeZ, 4.8), grow: 1 },
]
/** The openings so large that one sees their upper edge as rock: their lips are broken (scripts/world/kit/lip.mjs). */
export const GREAT_CUTS: Shape[] = [COURTYARD, cleft(CLEFT.end, CLEFT.z0), ...NORTH_SKIES.slice(0, 6 + BENCHED.filter((b) => b.from > 12).length).map((s) => s.shape)]
const skies = SKIES.map(({ shape, grow }) => ({ out: outline(shape), grow }))
export const underSky = (x: number, z: number, margin = 0) => skies.some((s) => s.out.holds(x, z, -margin * s.grow))

const skin = (under: number) => (x: number, z: number) => mountainY(x, z) - under
/** The rooms open to the sky, and how far up each is still that room. */
const AIRS = ([
  { zone: 'cleft', shape: box(-Infinity, CLEFT.z0 - 4, Infinity, Infinity), top: Infinity },
  { zone: 'cleft', shape: cleft(CLEFT.end, Infinity), pad: -1, top: skin(1.5) },
  { zone: null, shape: COURTYARD, top: COURT.wall - 1 },
  { zone: 'stepwell', shape: disc(0, WELL.zc, WELL.half), top: WELL.wall - 1 },
  ...(['colossus', 'dawn', 'moon', 'quarry', 'lotus'] as const).map((id): Air<ZoneId> => ({ zone: id, shape: NORTH_ROOMS.find((r) => r.id === id)!.shape, top: skin(1) })), ...BENCHED.map((b): Air<ZoneId> => ({ zone: b.zone, shape: { k: 'poly', p: b.p }, top: skin(1) })),
] satisfies Air<ZoneId>[] as Air<ZoneId>[]).map((a) => ({ ...a, out: outline(a.shape) }))
const terrace = outline(LAYOUT.lands![0].shape)
/** The room a body is in, by height as well as place: over the mountain's skin it is under the sky, whatever is cut below. */
export function zoneIn(x: number, y: number, z: number): ZoneId {
  const flat = zoneAt(x, z, y); if (y < 8 || terrace.holds(x, z) || MUSEUM.raisedAt(x, z, y)) return flat
  for (const a of AIRS) if (a.out.holds(x, z, a.pad)) return y < (typeof a.top === 'function' ? a.top(x, z) : a.top) ? (a.zone ?? flat) : 'rim'
  return y > mountainY(x, z) - 1.5 ? 'rim' : flat
}
