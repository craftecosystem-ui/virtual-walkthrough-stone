/** The terrace on the Rim. */
import * as P from '../../../src/stone/world/plan.ts'
import { cusp } from '../kit/arches.mjs'
import { chhatri } from '../kit/balconies.mjs'
import { marble, paving, sandstone } from '../kit/stone.mjs'

export function carve(Z) {
  const c = Z.court, T = P.RIM, y = T.y
  c.plane([T.x0, y, T.z1], [T.x1 - T.x0, 0, 0], [0, 0, T.z0 - T.z1], paving, 0.9)
  // a pierced balustrade on three sides, merlons over the court on the fourth
  const rail = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), t = [(x1 - x0) / L, (z1 - z0) / L], F = [-t[1], t[0]], n = Math.round(L / 1.6), at = (q) => [x0 + t[0] * q, z0 + t[1] * q], ax = Math.abs(t[0]) > 0.5
    const bar = (a, b, y0, y1, d) => { const p = at(a), q = at(b); c.box(Math.min(p[0], q[0]) - (ax ? 0 : d), y + y0, Math.min(p[1], q[1]) - (ax ? d : 0), Math.max(p[0], q[0]) + (ax ? 0 : d), y + y1, Math.max(p[1], q[1]) + (ax ? d : 0), sandstone, 1.1) }
    bar(0, L, 0, 0.16, 0.16); bar(0, L, 0.92, 1.08, 0.17)
    for (let k = 0; k <= n; k++) { const p = at((k * L) / n); c.lathe(p[0], p[1], [[0.17, y], [0.17, y + 1.15], [0.2, y + 1.2], [0.12, y + 1.3], [0.15, y + 1.42], [0.02, y + 1.58]], 8, sandstone); if (k < n) cusp(c, [at(((k + 0.5) * L) / n)[0], y + 0.16, at(((k + 0.5) * L) / n)[1]], t, F, L / n - 0.3, 0.76, L / n - 0.6, 0.36, 0.12, sandstone, { foils: 5, rim: -1, both: true }) } }
  rail(T.x0, T.z0, T.x1, T.z0); rail(T.x1, T.z0, T.x1, T.z1); rail(T.x1, T.z1, T.x0, T.z1); rail(T.x0, T.z1, T.x0, T.z0)
  chhatri(c, (T.x0 + T.x1) / 2, y - 0.28, T.z1 - 5, 2.6, sandstone, marble, 8)
}
