/**
 * Where the sun, the moon and the rain come into the rooms. The moon stands where the day's sun stands and the evening's sun never moves, so for each room it can be said once and for all in which
 * box their light falls, if anywhere: worked out by scripts/look/rays.mjs, by the shader's own words, at every corner of the stone and every six centimetres between. A room that none of them
 * reaches gets a program without that part, and elsewhere the shadow map is asked only inside the box. True for the stone it was made of and for no other: with another one nothing is left out.
 */
import table from './rays.json'
import type { Box } from './parts'

/** null: never and nowhere. */
export interface Rays { day: Box | null; gold: Box | null; rain: boolean }
const ALL: Box = [[-1e9, -1e9, -1e9], [1e9, 1e9, 1e9]], EVERY: Rays = { day: ALL, gold: ALL, rain: true }

/** `stone`: the name of the stone that is shown (sight.ts, stoneName). */
export const raysIn = (room: string, stone: string): Rays => (stone === table.stone ? ((table.rooms as unknown as Record<string, Rays>)[room] ?? EVERY) : EVERY)

const vec = (v: readonly number[]) => `vec3(${v.map((n) => (Number.isInteger(n) && Math.abs(n) < 1e6 ? n.toFixed(1) : String(n))).join(',')})`
/** Writes them into the program's words. */
export const shone = (src: string, r: Rays) => src.replace(/#define SUNS \d+/, `#define SUNS ${(r.day ? 1 : 0) | (r.gold ? 2 : 0)}`).replace(/#define DAYBOX .*/, `#define DAYBOX ${vec((r.day ?? ALL)[0])},${vec((r.day ?? ALL)[1])}`)
  .replace(/#define GOLDBOX .*/, `#define GOLDBOX ${vec((r.gold ?? ALL)[0])},${vec((r.gold ?? ALL)[1])}`).replace(/#define RAINS \d+/, `#define RAINS ${r.rain ? 1 : 0}`)
