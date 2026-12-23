/** The Cleft. */
import * as P from '../../../src/stone/world/plan.ts'
import { cliff } from '../kit/stone.mjs'
import { strata } from '../kit/vec.mjs'

const H = P.mountainY
export function carve(Z) {
  const c = Z.cleft, { z0, z1 } = P.CLEFT, L = z0 - z1, nz = 84, ny = 26
  for (const s of [-1, 1]) c.patch((u, v) => {
    const z = z1 + L * u, edge = P.cleftX(z) + s * P.cleftHalf(z), top = H(P.cleftX(z) + s * P.cleftHalf(z), z), y0 = P.MEANT.groundY(edge, z) - 0.1, y = y0 + (top - y0) * v
    const env = Math.sin(Math.PI * Math.min(1, v * 1.02)) * Math.min(1, u * 14)
    const bulge = env * (0.9 * Math.sin(y * 0.36 + z * 0.13 + s) + 0.45 * Math.sin(y * 0.95 - z * 0.21) + 0.5 * strata(y + z * 0.06))
    return [edge + s * Math.max(-0.35, bulge + env * 0.5), y, z]
  }, nz, ny, cliff, { flip: s < 0 })
  c.patch((u, v) => { const z = z0 + 14 - (L + 14) * v, zz = Math.min(z, z0), x = P.cleftX(zz) + (u * 2 - 1) * (P.cleftHalf(zz) + 1.5 + (z > z0 ? 8 : 0)); return [x, P.MEANT.groundY(0, Math.min(z, z0)), z] }, 8, 100, cliff)
}
