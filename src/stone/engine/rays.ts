/**
 * Where the sun, the moon and the rain come into the rooms. The moon stands where the day's sun stands and the evening's sun never moves, so for each room it can be said once and for all in which
 * boxes their light falls, if anywhere: worked out by scripts/look/rays.mjs, by the shader's own words, at every corner of the stone and every six centimetres between. A room that none of them
 * reaches gets a program without that part, and elsewhere the shadow map is asked only inside the boxes. True for the stone it was made of and for no other: with another one nothing is left out.
 */
import { Vector3 } from 'three'
import table from './rays.json'
import type { Box } from './parts'

/** A few boxes; none: never and nowhere. */
export interface Rays { day: Box[]; gold: Box[]; rain: Box[] }

/** `stone`: the name of the stone that is shown (sight.ts, stoneName). */
export const raysIn = (room: string, stone: string): Rays | null => (stone === table.stone ? ((table.rooms as unknown as Record<string, Rays>)[room] ?? null) : null)

const vec = (v: readonly number[]) => `vec3(${v.map((n) => n.toFixed(1)).join(',')})`, some = (l: Box[]) => (l.length ? `(${l.map(([a, b]) => `fallsIn(w,${vec(a)},${vec(b)})`).join('||')})` : 'false')
/** Writes them into the program's words. */
export const shone = (src: string, r: Rays | null) => (r ? src.replace('#define DAYS(w) true', `#define DAYS(w) ${some(r.day)}`).replace('#define GOLDS(w) true', `#define GOLDS(w) ${some(r.gold)}`).replace('#define RAINS(w) true', `#define RAINS(w) ${some(r.rain)}`) : src)

/** Boxes to a light, at most (MOST in scripts/look/rays.mjs). */
export const FALLS = 4
/** The same for the one program that serves every room: `uFalls` in shaders.ts, for day, evening and rain in turn the two corners of each box. Where nothing is known the first box holds everything; one that is not needed holds nothing. */
export const falls = (r: Rays | null): Vector3[] => [r?.day, r?.gold, r?.rain].flatMap((l) => {
  if (l && l.length > FALLS) throw new Error('more boxes than the shader asks')
  return Array.from({ length: FALLS }, (_, i) => (l ? l[i] : i ? undefined : [[-1e9, -1e9, -1e9], [1e9, 1e9, 1e9]]) ?? [[1, 1, 1], [0, 0, 0]]).flatMap(([a, b]) => [new Vector3(...a), new Vector3(...b)])
})
