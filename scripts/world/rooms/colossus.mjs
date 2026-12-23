/** The Court of the Colossus. */
import * as P from '../../../src/stone/world/plan.ts'
import { cusp } from '../kit/arches.mjs'
import { chhatri, corbel, jharokha, merlon } from '../kit/balconies.mjs'
import { lamp } from '../kit/pillars.mjs'
import { COLOSSUS_MESH } from '../kit/reliefs.mjs'
import { ashlar, granite, paving, sandstone } from '../kit/stone.mjs'
import { quarry } from '../kit/vec.mjs'

const H = P.mountainY
export function carve(Z) {
  const c = Z.colossus, g = P.COLOSSUS, f = P.FRIEZE, zN = g.zc - g.half, zS = g.zc + g.half, L = g.x1 - g.x0, top = 40, up = (p) => H(p[0], p[2]), deep = g.back - g.x1
  c.plane([g.x0, 0, zS], [g.back - g.x0, 0, 0], [0, 0, -2 * g.half], paving, 0.9)
  const wall = (o, U, holes = []) => c.plane(o, U, [0, top, 0], ashlar, 1.2, { holes, disp: holes.length ? null : quarry(0.3), top: up })
  wall([g.x1, 0, zS], [-L, 0, 0]); wall([g.x0, 0, zN], [L, 0, 0])
  // the two walls with openings are cut in strips, so that an opening keeps its height however the mountain runs above
  const strip = (x, za, zb, y0) => c.patch((u, v) => { const z = za + (zb - za) * u; return [x, y0 + (H(x, z) - y0) * v, z] }, Math.max(1, Math.round(Math.abs(zb - za) / 1.1)), 14, ashlar)
  strip(g.x0, zS, g.zc + f.gate, 0); strip(g.x0, g.zc + f.gate, g.zc - f.gate, f.gateH); strip(g.x0, g.zc - f.gate, zN, 0)
  strip(g.x1, zN, g.zc - g.niche, 0); strip(g.x1, g.zc - g.niche, g.zc + g.niche, g.nicheH); strip(g.x1, g.zc + g.niche, zS, 0)
  // the niche: a half drum under a half dome, faced with a great cusped arch
  const at = (a, r) => [g.x1 + Math.sin(a) * deep * r, g.zc - Math.cos(a) * g.niche * r], ys = g.nicheH - g.niche
  c.patch((u, v) => { const [x, z] = at(u * Math.PI, 1); return [x, ys * v, z] }, 40, 16, ashlar); c.patch((u, v) => { const e = (v * Math.PI) / 2, [x, z] = at(u * Math.PI, Math.cos(e)); return [x, ys + Math.sin(e) * g.niche, z] }, 40, 16, ashlar)
  c.patch((u, v) => { const a = u * Math.PI, rim = ys + Math.sin(a) * g.niche; return [g.x1, rim + (g.nicheH + 0.02 - rim) * v, g.zc - Math.cos(a) * g.niche] }, 40, 3, ashlar) // between the half dome's round rim and the straight wall above it
  cusp(c, [g.x1 - 0.5, 0, g.zc], [0, 1], [-1, 0], g.niche * 2 + 3.4, g.nicheH + 1.2, g.niche * 2, ys, 0.6, sandstone, { foils: 11 })
  c.box(g.x1 - 0.85, g.nicheH + 0.75, g.zc - g.niche - 2.1, g.x1 + 1, g.nicheH + 1.32, g.zc + g.niche + 2.1, sandstone, 0.8, 'x-y+y-z-z+'); for (let k = -7; k <= 7; k++) corbel(c, [g.x1 - 0.5, g.nicheH + 0.75, g.zc + k * 1.3], [0, 1], [-1, 0], 0.18, 0.8, 0.34, sandstone)
  for (let k = -6; k <= 6; k++) merlon(c, [g.x1 - 0.55, g.nicheH + 1.2, g.zc + k * 1.5], [0, 1], [-1, 0], 1.15, 1.5, 0.4, sandstone)
  // the base, a lotus rim, and the figure
  const [bx, bh, bw] = [g.base, g.baseH, g.baseHalf]; c.box(bx, 0, g.zc - bw, g.x1 + 3.4, bh, g.zc + bw, sandstone, 0.5, 'x-z-z+y+'); c.box(bx - 0.22, 0, g.zc - bw - 0.22, g.x1 + 3, 0.3, g.zc + bw + 0.22, granite, 0.6, 'x-z-z+y+'); c.box(bx - 0.18, bh - 0.26, g.zc - bw - 0.18, g.x1 + 3, bh + 0.02, g.zc + bw + 0.18, sandstone, 0.6, 'x-z-z+y+y-')
  { const F = COLOSSUS_MESH, x = g.back - 1.0, b = c.verts, n = F.n; for (let i = 0; i < F.p.length; i += 3) { c.p.push(x - F.p[i + 2] * g.tall, bh + F.p[i + 1] * g.tall - 0.05, g.zc + F.p[i] * g.tall); c.n.push(-n[i + 2], n[i + 1], n[i]); c.m.push(sandstone) } c.trace(); for (const i of F.i) c.i.push(b + i) }
  // ledges and brackets, small kiosks on the skyline
  for (const y of [8.6]) for (const s of [-1, 1]) { const z = s > 0 ? zS : zN; c.box(g.x0, y, s > 0 ? z - 0.55 : z - 0.6, g.x1, y + 0.6, s > 0 ? z + 0.6 : z + 0.55, sandstone, 1.2, (s > 0 ? 'z-' : 'z+') + 'y+y-'); for (let x = g.x0 + 0.9; x < g.x1; x += 1.3) corbel(c, [x, y, z - s * -0.05], [-s, 0], [0, -s], 0.2, 0.95, 0.5, sandstone)
    for (let k = 0; k < 4; k++) cusp(c, [g.x0 + 3 + k * 5.6, 0, z - s * 0.42], [-s, 0], [0, -s], 5, 7.6, 3.5, 3.7, 0.7, sandstone, { foils: 9 }); for (let k = 0; k < 4; k++) chhatri(c, g.x0 + 3 + k * 5.6, H(g.x0 + 3 + k * 5.6, z + s * 2.4) - 0.4, z + s * 2.4, 1.5, sandstone) }
  for (const s of [-1, 1]) { const z = s > 0 ? zS : zN; for (let k = 0; k < 3; k++) jharokha(c, [g.x0 + 5.8 + k * 5.6, 9.9, z - s * 0.12], [-s, 0], [0, -s], 0.92, sandstone) }
  { const x = g.x0; c.box(x - 0.6, 8.6, zN, x + 0.55, 9.2, zS, sandstone, 1.2, 'x+y+y-'); for (let z = zN + 0.7; z < zS; z += 1.3) corbel(c, [x + 0.05, 8.6, z], [0, -1], [1, 0], 0.2, 0.95, 0.5, sandstone); for (const s of [-1, 1]) { cusp(c, [x + 0.42, 0, g.zc + s * 8], [0, -1], [1, 0], 6.4, 7.6, 4.4, 3.7, 0.7, sandstone, { foils: 9 }); jharokha(c, [x + 0.12, 9.9, g.zc + s * 8], [0, -1], [1, 0], 0.92, sandstone) } cusp(c, [x + 0.3, 0, g.zc], [0, -1], [1, 0], f.gate * 2 + 1.6, f.gateH + 1.2, f.gate * 2, f.gateH - 2.6, 0.4, sandstone, { foils: 9 }) }
  P.lampsIn('colossus').forEach((l) => lamp(c, l))
}
