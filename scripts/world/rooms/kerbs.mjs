/** Kerbs round the openings the light falls through, seen from the air. */
import * as P from '../../../src/stone/world/plan.ts'
import { cliff } from '../kit/stone.mjs'

const H = P.mountainY
export function carve(Z) {
// seen from the air every light opening has a kerb of rough blocks that keeps the rain out, laid along the slope
const g = P.MARBLE, xe = g.domeX + Math.sqrt(g.domeR ** 2 - g.half ** 2), F = P.FRIEZE, S = P.SIDE.sky, T = P.STAR, c = Z.terrain, line = [[0, -0.6], [0, 0.34], [0.05, 0.44], [0.16, 0.5], [0.72, 0.47], [0.86, 0.4], [0.94, 0.24], [1.05, -0.7]], cs = [[-1, 1], [1, 1], [1, -1], [-1, -1]]
  for (const [x, z, Hx, Hz] of [...P.HALL.wells.map(([x, z]) => [x, z, 3.2, 3.2]), [(xe + 2.5 + g.x0 - 3) / 2, g.zc, (g.x0 - 3 - xe - 2.5) / 2, 3.4], ...[-1, 1].map((s) => [s * S[0], P.SIDE.zc, S[1] + 0.5, S[3]]), [F.sky[0], F.zc, F.sky[1] + 0.6, F.sky[3]], [g.domeX, g.zc, 3.3, 3.3], [T.x + (T.sky[1] - T.sky[0]) / 2, T.zc + (T.sky[3] - T.sky[2]) / 2, (T.sky[0] + T.sky[1]) / 2, (T.sky[2] + T.sky[3]) / 2]]) for (let k = 0; k < 4; k++) {
    const a = cs[k], b = cs[(k + 1) % 4], n = Math.max(6, Math.round(Math.hypot((b[0] - a[0]) * Hx, (b[1] - a[1]) * Hz) / 0.55))
    c.patch((u, _, i, j) => { const [o, up] = line[j], s = a[0] + (b[0] - a[0]) * u, t = a[1] + (b[1] - a[1]) * u, X = x + s * (Hx + o), Q = z + t * (Hz + o), end = i === 0 || i === n, w = end ? 0 : 0.07 * Math.sin(X * 3.1 + Q * 2.3 + j) + 0.05 * Math.sin((X - Q) * 7.7); return [X, H(X, Q) + up + (j > 0 && j < 7 ? w : 0), Q] }, n, line.length - 1, cliff, { flip: true })
  }
}
