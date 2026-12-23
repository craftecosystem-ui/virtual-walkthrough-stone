/** The Workshop as the quarrymen left it, and the Bazaar, dressed: both cut to one measure. `s`: 1 the Workshop, -1 the Bazaar. */
import * as P from '../../../src/stone/world/plan.ts'
import { cusp, funnel } from '../kit/arches.mjs'
import { corbel } from '../kit/balconies.mjs'
import { lamp, lotus } from '../kit/pillars.mjs'
import { cliff, gold, granite, inlay, marble, paving, sandstone } from '../kit/stone.mjs'
import { crag, quarry } from '../kit/vec.mjs'

const H = P.mountainY
export function carve(Z, s) {
  const g = P.SIDE, work = s > 0, c = work ? Z.workshop : Z.bazaar, X0 = work ? g.x0 : -g.x1, X1 = work ? g.x1 : -g.x0, L = X1 - X0, zN = g.zc - g.half, zS = g.zc + g.half, m = work ? cliff : sandstone
  const rough = work ? ((q, b) => (u, v) => q(u, v) + 0.6 * b(u, v))(quarry(0.34), crag(0.5)) : null, door = [[g.half - g.door, 0, g.half + g.door, g.doorH]]
  if (work) c.plane([X0, 0, zS], [L, 0, 0], [0, 0, -2 * g.half], paving, 0.6)
  else for (const [a, b, q] of [[g.half, 2.4, paving], [2.4, -2.4, inlay], [-2.4, -g.half, paving]]) c.plane([X0, 0, g.zc + a], [L, 0, 0], [0, 0, b - a], q, 0.6)
  c.plane([X0, g.h, zN], [L, 0, 0], [0, 0, 2 * g.half], m, 0.9, { holes: [[s * g.sky[0] - X0 - g.sky[1], g.half - g.sky[2], s * g.sky[0] - X0 + g.sky[1], g.half + g.sky[2]]] })
  funnel(c, s * g.sky[0], g.zc, g.sky[1], g.sky[2], g.sky[1] + 0.5, g.sky[3], g.h, H, m)
  c.plane([X1, 0, zS], [-L, 0, 0], [0, g.h, 0], m, 0.42, { disp: rough }); c.plane([X0, 0, zN], [L, 0, 0], [0, g.h, 0], m, 0.42, { disp: rough })
  c.plane([X0, 0, zS], [0, 0, -2 * g.half], [0, g.h, 0], m, 0.42, { disp: rough, holes: work ? door : [] }); c.plane([X1, 0, zN], [0, 0, 2 * g.half], [0, g.h, 0], m, 0.42, { disp: rough, holes: work ? [] : door })
  if (work) {
    // ribs of standing rock on corbels, and a dado dressed smooth by the masons
    for (const x of [44.5, 53.5, 62.5, 71.5]) { c.box(x - 0.45, g.h - 0.7, zN, x + 0.45, g.h + 0.02, zS, sandstone, 0.8, 'x-x+y-'); for (const [z, f] of [[zN, 1], [zS, -1]]) { c.box(x - 0.45, 0, f > 0 ? z - 0.1 : z - 0.55, x + 0.45, g.h - 0.7, f > 0 ? z + 0.55 : z + 0.1, sandstone, 0.8, (f > 0 ? 'z+' : 'z-') + 'x-x+'); corbel(c, [x, g.h - 0.7, z + f * 0.5], [f, 0], [0, f], 0.4, 1.3, 1.1, sandstone) } }
    for (const [x, z, hx, hz, h, a] of P.BLOCKS) { const k = Math.cos(a), q = Math.sin(a), at = (u, v) => [x + u * hx * k + v * hz * q, z - u * hx * q + v * hz * k], R = [[-1, 1], [1, 1], [1, -1], [-1, -1]], mt = [marble, sandstone, granite, cliff, sandstone][P.BLOCKS.findIndex((b) => b[0] === x)]
      for (let e = 0; e < 4; e++) { const a = at(...R[e]), b = at(...R[(e + 1) % 4]); c.patch((u, v) => { const n = 0.03 * Math.sin(u * 9 + v * 7 + e) * Math.sin(Math.PI * u) * Math.sin(Math.PI * v); return [a[0] + (b[0] - a[0]) * u + n, h * v, a[1] + (b[1] - a[1]) * u + n] }, 8, 8, mt) }
      c.patch((u, v) => { const p = at(u * 2 - 1, 1 - v * 2); return [p[0], h, p[1]] }, 6, 6, mt) }
  } else {
    for (const x of [-47.5, -53.5, -59.5, -65.5, -71]) for (const [z, f] of [[zN, 1], [zS, -1]]) { c.box(x - 0.42, 0, f > 0 ? z - 0.1 : z - 0.42, x + 0.42, g.h - 0.9, f > 0 ? z + 0.42 : z + 0.1, marble, 0.8, (f > 0 ? 'z+' : 'z-') + 'x-x+'); corbel(c, [x, g.h - 0.9, z + f * 0.4], [f, 0], [0, f], 0.36, 1.0, 0.8, marble) }
    for (const [x, W] of [[-44.5, 5.0], [-50.5, 5.0], [-56.5, 5.0], [-62.5, 5.0], [-68.25, 4.5], [-73.6, 4.2]]) for (const [z, f] of [[zN + 0.34, 1], [zS - 0.34, -1]]) cusp(c, [x, 0.4, z], [f, 0], [0, f], W, g.h - 1.4, W - 1.3, 3.0, 0.34, marble, { foils: 9 })
    for (const [z, f] of [[zN, 1], [zS, -1]]) { c.box(X0, g.h - 0.95, f > 0 ? z - 0.1 : z - 0.6, X1, g.h - 0.3, f > 0 ? z + 0.6 : z + 0.1, marble, 0.9, (f > 0 ? 'z+' : 'z-') + 'y-y+'); c.box(X0, g.h - 0.3, f > 0 ? z - 0.1 : z - 0.64, X1, g.h - 0.22, f > 0 ? z + 0.64 : z + 0.1, gold, 0.9, (f > 0 ? 'z+' : 'z-') + 'y-y+'); c.box(X0, 0, f > 0 ? z - 0.1 : z - 0.4, X1, 0.42, f > 0 ? z + 0.4 : z + 0.1, marble, 0.9, (f > 0 ? 'z+' : 'z-') + 'y+') }
    for (const x of [-49, -53.5, -58, -62.5, -67]) { c.box(x - 0.35, g.h - 0.62, g.zc - 2.1, x + 0.35, g.h + 0.02, g.zc + 2.1, marble, 0.5, 'x-x+y-z-z+'); c.box(x - 0.35, g.h, g.zc - 2.1, x + 0.35, g.h + 0.25, g.zc + 2.1, marble, 0.5, 'y+') }
    for (const f of [-1, 1]) { c.box(-g.sky[0] - g.sky[1] - 0.6, g.h - 0.3, g.zc + f * 1.85 - 0.35, -g.sky[0] + g.sky[1] + 0.6, g.h + 0.02, g.zc + f * 1.85 + 0.35, marble, 0.8, 'x-x+y-z-z+'); for (const x of [-44.3, -72.4]) if (f > 0) lotus(c, x, g.h, g.zc, 1.4, marble) }
    for (const x of [-49, -53.5, -58, -62.5, -67]) for (const f of [-1, 1]) lotus(c, x, g.h, g.zc + f * 4.3, 1.25, sandstone)
    cusp(c, [X0 + 0.3, 0, g.zc], [0, -1], [1, 0], 8, g.h - 1, 5.4, 3.4, 0.3, marble, { foils: 11 })
  }
  P.lampsIn(work ? 'workshop' : 'bazaar').forEach((l) => lamp(c, l))
}
