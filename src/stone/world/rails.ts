/**
 * Brass rails in the shop bays of the Bazaar, for the stone (scripts/world/rooms/bazaar.mjs) and for the cloth that hangs from them (engine/cloth.ts).
 * Works stand before the bays: nothing on a rail may reach lower than `clear`.
 */
import { SIDE, STREET } from './plan'

export const RAIL = { y: 4.32, clear: 3.1 }
const BACK = STREET.behind[0] as readonly number[], FAR = STREET.behind[1] as readonly number[]
/** What a bay is kept for: 0 a shelf with vessels, 1 a rail for cloth, 2 a rail with bells. k: the bay, counted from the door; left: which side of the street. */
export const bayKind = (k: number, left: boolean) => (k + (left ? 1 : 0)) % 3
/** Half the width of a bay's mouth: those on the left that are only let into the wall are narrower, for doors stand between them. */
export const bayHalf = (out: number, left: boolean) => (left && !BACK.includes(out) ? 1.1 : STREET.shop)
/** Each rail in the wing's own axes: how far out its middle lies, how far to the left, half its length, and what hangs on it. */
export const RAILS = [true, false].flatMap((left) => FAR.flatMap((out, k) => (bayKind(k, left) ? [{ out, left: (left ? 1 : -1) * (SIDE.half + ((left ? BACK : FAR).includes(out) ? 0.62 : 0.14)), half: bayHalf(out, left) - 0.08, cloth: bayKind(k, left) === 1 }] : [])))
