/** Where things are done: platforms, tables for the games, the counter. */
import * as P from '../../../src/stone/world/plan.ts'
import { cusp } from '../kit/arches.mjs'
import { gold, granite, marble } from '../kit/stone.mjs'

export function carve(Z) {
for (const s of P.STATIONS) {
  const c = Z[s.zone], { x, z } = s, first = c.p.length
  if (s.kind === 'making') { c.lathe(x, z, [[1.7, 0], [1.7, 0.08], [1.66, 0.11], [1.6, 0.13], [1.6, 0.24]], 72, granite); c.lathe(x, z, [[1.6, 0.24], [1.64, 0.26], [1.64, 0.29]], 72, gold); c.lathe(x, z, [[1.64, 0.29], [1.68, 0.31], [1.68, 0.34], [1.66, 0.35], [1.2, 0.35], [0.8, 0.35], [0.4, 0.35], [0.05, 0.35]], 72, granite); c.quad([x - 0.05, 0.3495, z + 0.05], [x + 0.05, 0.3495, z + 0.05], [x + 0.05, 0.3495, z - 0.05], [x - 0.05, 0.3495, z - 0.05], granite) }
  else if (s.kind === 'game') {
    c.lathe(x, z, [[0.5, 0], [0.5, 0.08], [0.42, 0.14], [0.3, 0.2], [0.24, 0.3], [0.24, 0.7], [0.3, 0.8], [0.44, 0.9]], 8, s.zone === 'marble' ? marble : granite, { flat: true, step: 0.12 }); c.lathe(x, z, [[0.44, 0.9], [0.52, 0.92], [0.52, 0.95]], 48, gold); c.lathe(x, z, [[0.52, 0.95], [0.56, 0.955], [0.56, 0.99], [0.54, 1.0], [0.4, 1.0], [0.2, 1.0], [0.05, 1.0]], 48, marble); c.quad([x - 0.05, 0.9995, z + 0.05], [x + 0.05, 0.9995, z + 0.05], [x + 0.05, 0.9995, z - 0.05], [x - 0.05, 0.9995, z - 0.05], marble)
  } else {
    c.box(x - 0.45, 0, z - 1.15, x + 0.45, 0.96, z + 1.15, marble, 0.3, 'x-x+z-z+'); c.box(x - 0.47, 0.9, z - 1.17, x + 0.47, 0.96, z + 1.17, gold, 0.4, 'x-x+z-z+y-'); c.box(x - 0.56, 0.96, z - 1.26, x + 0.56, 1.06, z + 1.26, granite, 0.3, 'x-x+y+z-z+y-')
    for (const q of [-0.75, 0, 0.75]) cusp(c, [x + 0.49, 0.08, z + q], [0, -1], [1, 0], 0.7, 0.8, 0.52, 0.38, 0.04, marble, { foils: 7 })
  }
  // drawn as if it faced east, then turned with its room
  const a = s.kind === 'making' || s.kind === 'game' ? 0 : ((s.yaw - 90) * Math.PI) / 180, C = Math.cos(a), S = Math.sin(a); if (Math.abs(S) > 1e-6 || C < 0) for (const [list, ox, oz] of [[c.p, x, z], [c.n, 0, 0], ...(c.map ? [[c.map.tan, 0, 0]] : [])]) for (let k = first; k < list.length; k += 3) { const u = list[k] - ox, v = list[k + 2] - oz; list[k] = ox + u * C - v * S; list[k + 2] = oz + u * S + v * C }
  if (s.y) for (let k = first + 1; k < c.p.length; k += 3) c.p[k] += s.y // carved from nought up, then set on its own floor
}
}
