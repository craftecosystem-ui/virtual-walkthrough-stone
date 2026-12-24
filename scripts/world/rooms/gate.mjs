/** The gate at the canyon’s mouth. */
import * as P from '../../../src/stone/world/plan.ts'
import { cusp } from '../kit/arches.mjs'
import { chhatri, corbel, jharokha, merlon } from '../kit/balconies.mjs'
import { marble, sandstone } from '../kit/stone.mjs'

export function carve(Z) {
  const c = Z.cleft, z = P.CLEFT.z0 + 0.5, x = P.cleftX(P.CLEFT.z0), y = P.CLEFT.y0
  cusp(c, [x, y, z], [1, 0], [0, 1], 13, 13.5, 6.4, 6.2, 2.5, sandstone, { foils: 11 }); cusp(c, [x, y, z - 2.6], [-1, 0], [0, -1], 13, 13.5, 6.4, 6.2, 0.1, sandstone, { foils: 11, rim: -1 })
  c.box(x - 6.9, y + 13.5, z - 2.9, x + 6.9, y + 14.2, z + 0.5, sandstone, 1, 'x-x+z-z+y+y-'); for (let k = 0; k < 9; k++) { corbel(c, [x - 5.9 + k * 1.475, y + 13.5, z], [1, 0], [0, 1], 0.17, 0.8, 0.5, sandstone); merlon(c, [x - 5.9 + k * 1.475, y + 14.2, z + 0.3], [1, 0], [0, 1], 1.1, 1.6, 0.45, sandstone) }
  for (const s of [-1, 1]) { const X = x + s * 8.6; c.lathe(X, z - 1.2, [[2.7, y - 2.5], [2.7, y + 0.8], [2.45, y + 1.1], [2.3, y + 6.4], [2.6, y + 6.7], [2.6, y + 7.1], [2.25, y + 7.4], [2.15, y + 13.2], [2.7, y + 13.8], [2.8, y + 14.2], [0, y + 14.2]], 8, sandstone, { flat: true }); chhatri(c, X, y + 14, z - 1.2, 1.9, sandstone, marble, 8); /* the kiosk's foot stands out over the tower's corners: its underside */ c.lathe(X, z - 1.2, [[2.0, y + 14], [1.9 * 1.32, y + 14]], 8, sandstone, { flat: true, a0: Math.PI / 8, a1: Math.PI * 2 + Math.PI / 8, rad: () => 1.05 }); jharokha(c, [X, y + 8.6, z + 0.95], [1, 0], [0, 1], 0.95, sandstone) }
}
