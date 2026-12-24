/** The edge the great fall comes over, worn by the river: its foremost point every half metre from x = -9 to 9, [height, z], as carved in scripts/world/rooms/stepwell.mjs. */
const EDGE: [number, number][] = [[44.01, -187.65], [43.79, -187.5], [43.5, -187.6], [43.56, -187.75], [45.57, -187.55], [44.9, -187.15], [44.25, -187.05], [43.22, -187.4], [43.24, -187.55], [43.58, -187.6], [43.97, -187.7], [44.23, -187.75], [44.05, -187.85], [44.05, -187.9], [44.14, -187.8], [44.27, -187.85], [44.31, -187.9], [44.56, -188.1], [44.55, -188.1], [44.28, -187.8], [44.29, -187.65], [44.6, -187.85], [44.52, -187.8], [44.35, -187.7], [43.97, -187.5], [43.75, -187.35], [43.61, -187.35], [43.63, -187.45], [43.42, -187.5], [43.48, -187.5], [44.38, -187.45], [45.08, -187.55], [45.66, -187.8], [45.06, -187.85], [46.22, -187.85], [45.99, -187.85], [45.11, -187.75]]
/** Stones standing in the water at the edge: [x, radius]. */
export const LIP_STONES: [number, number][] = [[-4.9, 0.85], [-2.1, 0.5], [1.2, 0.66], [3.3, 0.42], [5.6, 1]]
/** Beds of the cliff that stand out all the way across: heights at which water running down the face is thrown out. */
export const LIP_BEDS = [42.3, 33.3, 28.3, 19.8, 13.5]
/** The edge at a place: [height, z]. */
export function lip(x: number): [number, number] {
  const t = Math.min(EDGE.length - 1.001, Math.max(0, (x + 9) * 2)), i = Math.floor(t), f = t - i; return [0, 1].map((a) => EDGE[i][a] * (1 - f) + EDGE[i + 1][a] * f) as [number, number]
}
/** How much of the river goes over at a place, 0 to 1: most where the edge is lowest, little behind a stone. */
export function pour(x: number) {
  const low = Math.min(1, Math.max(0, (45.4 - lip(x)[0]) / 1.9)); return LIP_STONES.reduce((k, [at, r]) => k * (1 - 0.85 * Math.max(0, 1 - ((x - at) / (r * 0.9)) ** 2)), 0.3 + 0.7 * low)
}
/** Where what falls from the ledge comes down in its basin: the middle of the line, and the boulders it breaks on there, [x, z, radius]. */
export const FALL_FOOT = -185.1
export const BREAKERS: [number, number, number][] = [[-6.4, -185.35, 0.62], [-3.5, -185.5, 0.85], [2.7, -185.45, 0.7], [5.3, -185.3, 0.95]]
