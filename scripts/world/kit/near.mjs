/** Carving where one passes close by: the sides of a way and the ends of walls beside a door. */
import { Face } from './face.mjs'
import { beside } from './ways.mjs'

/** From p to q along a wall that faces `toward`, between two heights: creepers in frames and open lotuses, no two stretches alike. All three are places [x, z] in the world. */
export function near(c, p, q, toward, y0, y1, seed, mat) { let f = new Face(p, q); if (f.F[0] * (toward[0] - p[0]) + f.F[1] * (toward[1] - p[1]) < 0) f = new Face(q, p); beside(c, f, 0.04, f.l - 0.04, y0, y1, seed, mat) }
