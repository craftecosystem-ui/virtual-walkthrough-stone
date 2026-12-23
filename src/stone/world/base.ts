/** What both halves of the plan are measured from: the first centre, the court and the gallery round it, the Nave, the White Gallery and the two wings. plan.ts hands all of it on. */
import { polar, rad, type Pt } from './outline'

export type Vec3 = [number, number, number]
export type ZoneId = 'cleft' | 'court' | 'sanctum' | 'hall' | 'nave' | 'marble' | 'stepwell' | 'rim' | 'workshop' | 'bazaar' | 'frieze' | 'colossus' | 'star' | 'ring' | 'upper' | 'ante' | 'dawn' | 'moon' | 'quarry' | 'lotus' | 'cells'


/** The middle of the first star: tower, moat, court and both galleries round them are drawn about it, and the wings turn to it. */
export const C1: Pt = [0, -4]
const on1 = (r: number, az: number) => polar(C1, r, az)

/** A square turned four times about its middle: sixteen points, `r` from the middle. x and z are half the square it fits in, about C1. */
export const COURT = { x: 42, z: 42, zc: C1[1], r: 42, turns: 4, wall: 36, /** the two points without a door: their north-facing sides carry the map of India and the partners' slab */ shut: [135, 225] }
/** The gallery round the court, and the same one storey up: its floor there and the height over it. */
export const RING = { r0: 43.5, r1: 49.5, h: 6.4, up: 8.2, uh: 5.6 }
/** Its line lies on the court's point at 67.5 degrees, so that the evening sun passes north of the tower. */
export const NAVE = { x0: 52, x1: 108, zc: C1[1] - COURT.r * Math.cos(rad(67.5)), half: 7.4, spring: 10.2, col: 4.7, windowY: 11, windowR: 3.4 }
export const DOME: Pt = on1(64, 309)
/** A crescent about the court, sunwise from a0 to a1, and the rotunda at its far end. x0, x1, zc and half are the upright box the crescent fits in. */
export const MARBLE = { r0: 55.5, r1: 68.5, a0: 250, a1: 300, x0: on1(55.5, 300)[0], x1: C1[0] - 68.5, zc: (on1(68.5, 250)[1] + on1(68.5, 300)[1]) / 2, half: (on1(68.5, 250)[1] - on1(68.5, 300)[1]) / 2, h: 10, slot: 1.3, domeR: 10, domeX: DOME[0], domeZ: DOME[1] }
/**
 * The Workshop and the Bazaar: the same room twice, each turned to face the tower. Every number is measured in the room's own axes: `x` outward from
 * the middle of the court, `z` across, and `inWing` gives the place in the museum.
 */
export const SIDE = { x0: 53, x1: 89, zc: 0, half: 8, h: 8.6, door: 1.9, doorH: 4.6, /** how high the ceilings go: the quarry's highest cut, the dome of the market */ top: { workshop: 13, bazaar: 15.6 }, /** which way each lies from the court */ workshop: 125, bazaar: 235, /** the long skylight: centre, half-length, half-width, and half-width where it reaches the mountain's skin */ sky: [71, 11.5, 1.5, 5.4] as const }
export type Wing = 'workshop' | 'bazaar'
/** From a wing's own axes to the museum's: `out` metres from the tower, `left` metres to the left of somebody who walks in, or, in the Bazaar, to the right: either way to the north. */
export const inWing = (w: Wing, out: number, left = 0): Pt => { const a = rad(SIDE[w]), u = Math.sin(a), v = -Math.cos(a), k = w === 'workshop' ? 1 : -1; return [C1[0] + u * out + k * v * left, C1[1] + v * out - k * u * left] }
/** And back: how far out, how far to the left. */
export const ofWing = (w: Wing, x: number, z: number): Pt => { const a = rad(SIDE[w]), u = Math.sin(a), v = -Math.cos(a), k = w === 'workshop' ? 1 : -1, dx = x - C1[0], dz = z - C1[1]; return [dx * u + dz * v, k * (dx * v - dz * u)] }
