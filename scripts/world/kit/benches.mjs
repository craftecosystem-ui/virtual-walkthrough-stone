/** The benches of the plan: a block of the same rock, its edges sat round, a hollow worn in the seat, a shadow line at its foot. */
import * as P from '../../../src/stone/world/plan.ts'
import { finer } from './face.mjs'
import { run, Way, worn } from './lines.mjs'
import { sandstone } from './stone.mjs'

export function benches(c, zone, mat = sandstone) {
  for (const [i, b] of P.BENCHES.filter((b) => b.zone === zone).entries()) {
    const a = (b.yaw * Math.PI) / 180, R = [Math.cos(a), Math.sin(a)], F = [Math.sin(a), -Math.cos(a)], D = P.BENCH.deep, h = P.BENCH.h, at = (l, d) => [b.x + R[0] * l + F[0] * d, b.z + R[1] * l + F[1] * d], L = b.along, q = [at(-L, D), at(L, D), at(L, -D), at(-L, -D)], way = new Way(q, true), out = way.legs[0];
    if (out.F[0] * (out.a[0] - b.x) + out.F[1] * (out.a[1] - b.z) < 0) throw new Error('a bench is inside out')
    run(c, way, finer(worn([[-0.05, b.y], [-0.05, b.y + 0.05], [0, b.y + 0.08], [0, b.y + h - 0.11], [0.03, b.y + h - 0.08], [0.03, b.y + h - 0.02], [-0.02, b.y + h]], 0.014, 2), b.y + 0.1, b.y + h - 0.13, 0.05), { mat, step: 0.2, rough: 0.008, thin: 0.004, seed: i, band: { name: 'creeper', y0: b.y + 0.09, y1: b.y + h - 0.12 } })
    c.patch((u, v) => { const l = (u * 2 - 1) * (L - 0.02), d = (v * 2 - 1) * (D - 0.02), [x, z] = at(l, d), dip = 0.012 * Math.max(0, Math.cos((l / L) * 4.2)) * Math.cos((d / D) * 1.5); return [x, b.y + h - Math.max(0, dip), z] }, 14, 4, mat)
  }
}
