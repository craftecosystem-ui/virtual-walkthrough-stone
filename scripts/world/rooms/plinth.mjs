/** A plinth, unit square and one metre high: lotus foot, panelled die, moulded cap. Scaled to each piece at run time. */
import { Chunk } from '../kit/chunk.mjs'
import { gold, granite } from '../kit/stone.mjs'

export function carve(Z) {
{ const c = (Z.plinth = new Chunk('plinth')), sq = (a) => Math.min(1.04, 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))); void sq
  const pts = [[1, 1], [1, -1], [-1, -1], [-1, 1]], m = granite
  c.poly(0, 0, pts, [[1.16, 0], [1.16, 0.09], [1.13, 0.1], [1.10, 0.17], [1.0, 0.21]], m, 0.5)
  c.poly(0, 0, pts, [[1.0, 0.21], [0.93, 0.23]], gold, 0.6); c.poly(0, 0, pts, [[0.93, 0.23], [0.93, 0.80]], m, 0.4)
  c.poly(0, 0, pts, [[0.93, 0.80], [1.0, 0.82]], gold, 0.6); c.poly(0, 0, pts, [[1.0, 0.82], [1.06, 0.88], [1.09, 0.90], [1.09, 0.985], [1.075, 1.0]], m, 0.5)
  c.plane([-1.075, 1, 1.075], [2.15, 0, 0], [0, 0, -2.15], m, 0.18) }
}
