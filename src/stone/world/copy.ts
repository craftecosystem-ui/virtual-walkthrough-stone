/** The copy at true size that stands at the front edge of a stand, beside a work shown larger than life. Pure maths, so the picture and the tests agree. */
import { standOf, type Foot } from './stand'

/** From this many times its true size on, a work counts as shown larger than life. */
export const LARGER = 1.03
export const larger = (p: { real?: number; height: number }) => !!p.real && p.height / p.real >= LARGER

/** From this many times on it has a copy beside it; below, the copy would read as a second figure, and the label alone says it. */
const COPIED = 3
/** Kept free between the copy and the edge of the stand, and between the copy and the foot of the work. */
const EDGE = 0.03, CLEAR = 0.02
/** The largest part of the work, seen from the front, that a copy may cover. */
const HIDES = 0.1

export interface Copy { /** in the stand's own frame: along it, and towards the visitor */ x: number; z: number; /** half its width and half its depth there */ w: number; d: number; /** the part of the work it covers, seen from the front */ hides: number }

/**
 * Where the copy stands, or null: the work is not enlarged enough, or its stand has no free corner, or a copy nearly as tall as the work would stand before it.
 * `size` is the model's own width, height and depth; `foot` the patch the large work rests on.
 */
export function copyOf(p: { real?: number; height: number; turn?: number }, s: { x: number; z: number; yaw: number; r: number }, radius: number, foot: Foot | null, size: { w: number; h: number; d: number }): Copy | null {
  if (!foot || !p.real || p.height / p.real < COPIED || !(size.h > 0)) return null
  const top = standOf(s, radius, foot), t = ((p.turn ?? 0) * Math.PI) / 180, c = Math.abs(Math.cos(t)), n = Math.abs(Math.sin(t)), k = p.real! / size.h / 2, w = (size.w * c + size.d * n) * k, d = (size.w * n + size.d * c) * k
  const x = top.along - EDGE - w, z = top.across - EDGE - d; if (x < 0 || z < 0) return null
  const W = (w * p.height) / p.real!, one = (side: number): Copy | null => {
    if (Math.abs(side * x - foot[0]) < foot[2] + w + CLEAR && Math.abs(z - foot[1]) < foot[3] + d + CLEAR) return null
    const hides = (Math.max(0, Math.min(W, x + w) - Math.max(-W, x - w)) / (2 * W)) * (p.real! / p.height); return hides <= HIDES ? { x: side * x, z, w, d, hides } : null
  }
  return one(1) ?? one(-1) // at the visitor's own right hand or left, whichever corner the foot leaves free
}
