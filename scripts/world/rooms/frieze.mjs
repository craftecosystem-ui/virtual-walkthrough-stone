/** The Gallery of Reliefs. */
import * as P from '../../../src/stone/world/plan.ts'
import { funnel, tunnel } from '../kit/arches.mjs'
import { corbel } from '../kit/balconies.mjs'
import { lamp, lotus } from '../kit/pillars.mjs'
import { RELIEF } from '../kit/reliefs.mjs'
import { gold, granite, inlay, paving, sandstone } from '../kit/stone.mjs'

const H = P.mountainY
export function carve(Z) {
  const c = Z.frieze, g = P.FRIEZE, w = P.WELL, L = g.x1 - g.x0, zN = g.zc - g.half, zS = g.zc + g.half, [pw, p0, p1] = g.panel, sink = 0.34, R = RELIEF
  tunnel(c, g.zc - g.door, g.zc + g.door, 0, g.doorH, w.half, g.x0, 'x', sandstone); tunnel(c, g.zc - g.gate, g.zc + g.gate, 0, g.gateH, g.x1, P.COLOSSUS.x0, 'x', sandstone)
  for (const [a, b, q] of [[g.half, 2.6, paving], [2.6, -2.6, inlay], [-2.6, -g.half, paving]]) c.plane([g.x0, 0, g.zc + a], [L, 0, 0], [0, 0, b - a], q, 0.6)
  c.plane([g.x0, g.h, zN], [L, 0, 0], [0, 0, 2 * g.half], sandstone, 0.8, { holes: [[g.sky[0] - g.x0 - g.sky[1], g.half - g.sky[2], g.sky[0] - g.x0 + g.sky[1], g.half + g.sky[2]]] }); funnel(c, g.sky[0], g.zc, g.sky[1], g.sky[2], g.sky[1] + 0.6, g.sky[3], g.h, H, sandstone)
  c.plane([g.x0, 0, zS], [0, 0, -2 * g.half], [0, g.h, 0], sandstone, 0.6, { holes: [[g.half - g.door, 0, g.half + g.door, g.doorH]] }); c.plane([g.x1, 0, zN], [0, 0, 2 * g.half], [0, g.h, 0], sandstone, 0.6, { holes: [[g.half - g.gate, 0, g.half + g.gate, g.gateH]] })
  for (const s of [-1, 1]) { const z = s > 0 ? zS : zN, right = -s, x0 = s > 0 ? g.x1 : g.x0, bays = [...Array(g.bays)].map((_, i) => g.x0 + (i + 0.5) * g.bay)
    const holes = bays.map((x) => { const a = (x - x0) * right; return [a - pw, p0, a + pw, p1] }); c.plane([x0, 0, z], [L * right, 0, 0], [0, g.h, 0], sandstone, 0.6, { holes })
    for (const [i, x] of bays.entries()) { const k = i + (s > 0 ? g.bays : 0), nu = 68, nv = 84, zb = z + s * sink, l = x - right * pw, r = x + right * pw
      c.patch((u, v) => [l + (r - l) * u, p0 + (p1 - p0) * v, zb - s * R(k, u, v)], nu, nv, sandstone)
      c.plane([l, p0, z], [0, 0, s * sink], [0, p1 - p0, 0], sandstone, 0.5); c.plane([r, p0, zb], [0, 0, -s * sink], [0, p1 - p0, 0], sandstone, 0.5); c.plane([l, p0, z], [r - l, 0, 0], [0, 0, s * sink], sandstone, 0.5); c.plane([l, p1, zb], [r - l, 0, 0], [0, 0, -s * sink], sandstone, 0.5)
      // a worn gilt fillet round each panel
      for (const [a, b, y0, y1] of [[x - pw - 0.09, x - pw, p0 - 0.09, p1 + 0.09], [x + pw, x + pw + 0.09, p0 - 0.09, p1 + 0.09], [x - pw, x + pw, p0 - 0.09, p0], [x - pw, x + pw, p1, p1 + 0.09]]) c.box(a, y0, s > 0 ? z - 0.05 : z - 0.02, b, y1, s > 0 ? z + 0.02 : z + 0.05, gold, 0.8, (s > 0 ? 'z-' : 'z+') + 'x-x+y-y+') }
    for (let i = 0; i <= g.bays; i++) { const x = g.x0 + i * g.bay, a = Math.max(g.x0, x - 0.55), b = Math.min(g.x1, x + 0.55); if (b - a < 0.2) continue
      c.box(a, 0, s > 0 ? z - 0.42 : z - 0.1, b, 7.3, s > 0 ? z + 0.1 : z + 0.42, sandstone, 0.5, (s > 0 ? 'z-' : 'z+') + 'x-x+'); if (i > 0 && i < g.bays) corbel(c, [x, 7.3, z - s * 0.4], [right, 0], [0, -s], 0.42, 1.0, 1.1, sandstone) }
    c.box(g.x0, 0, s > 0 ? z - 0.3 : z - 0.1, g.x1, 0.42, s > 0 ? z + 0.1 : z + 0.3, granite, 0.6, (s > 0 ? 'z-' : 'z+') + 'y+'); c.box(g.x0, 7.3, s > 0 ? z - 0.62 : z - 0.1, g.x1, 7.7, s > 0 ? z + 0.1 : z + 0.62, sandstone, 0.6, (s > 0 ? 'z-' : 'z+') + 'y-y+') }
  for (let i = 1; i < g.bays; i++) { const x = g.x0 + i * g.bay; for (const s of [-1, 1]) c.box(x - 0.4, g.h - 0.75, s > 0 ? g.zc + g.sky[2] : zN, x + 0.4, g.h + 0.02, s > 0 ? zS : g.zc - g.sky[2], sandstone, 0.6, 'x-x+y-z-z+') }
  for (let i = 0; i < g.bays; i++) for (const s of [-1, 1]) lotus(c, g.x0 + (i + 0.5) * g.bay, g.h, g.zc + s * 4.1, 1.5, sandstone)
  P.lampsIn('frieze').forEach((l) => lamp(c, l))
}
