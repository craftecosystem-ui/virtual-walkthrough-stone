import { cleftHalf, cleftX, groundY } from './plan'

/** The bowls along the way in, and how far apart: the k-th burns at z = from - first k + less k^2, so that the program finds the two nearest to a place by one root and no search. */
export const WAY = { from: 113, first: 7.9, less: 0.22, bowls: 9, /** the two lamps before the guardians */ end: 50 }
/** Where on that count the two at the door stand. */
export const LAST = (WAY.first - Math.sqrt(WAY.first ** 2 - 4 * WAY.less * (WAY.from - WAY.end))) / (2 * WAY.less)
/** How many lamps the row has: `uRow` in shaders.ts. */
export const ROW = WAY.bowls + 2
/**
 * The way in through the Cleft: bowls set down at the foot of the rock, now at the one hand and now at the other, closer and stronger the nearer the door, and before the two guardians a standing lamp each.
 * The first two burn just inside the mouth and stand up to the moon, so that the gap is no black slit from the place where one arrives; further in the eye is used to the dark, and it stays a gorge.
 */
export function wayIn(): [number, number, number, number][] {
  const l = Array.from({ length: WAY.bowls }, (_, k): [number, number, number, number] => { const z = WAY.from - WAY.first * k + WAY.less * k * k, s = k % 2 ? 1 : -1, x = cleftX(z) + s * (cleftHalf(z) - 0.42 - 0.12 * Math.sin(k * 2.3)); return [x, groundY(x, z, 6) + 0.02, z, [0.24, 0.13][k] ?? 0.085 + 0.011 * (k - 2)] })
  return [...l, ...[-1, 1].map((s): [number, number, number, number] => { const x = cleftX(WAY.end) + s * (cleftHalf(WAY.end) - 0.38); return [x, groundY(x, WAY.end, 6), WAY.end, 0.36] })]
}
