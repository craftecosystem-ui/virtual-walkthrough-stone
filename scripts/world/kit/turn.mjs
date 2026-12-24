/** A turning stair cut in the rock: worn steps round a slender pillar, a soffit that winds up with them, a rail in the wall for the hand, and a short way out at its foot and at its head. */
import { turning } from '../../../src/stone/world/layout.ts'
import { floor } from './floors.mjs'
import { ashlar, sandstone } from './stone.mjs'
import { hash } from './vec.mjs'

const RAD = Math.PI / 180, REST = 30
/** `ends`: for foot and head, where the way out ends on the left and on the right hand of someone leaving the stair, and how high it is. `sealed`: a soffit under the landing at the head, and a face of stone where the stair rises past it; `lift`: how much the floor at the foot lies above the stair's own height, where another room's floor runs on beneath; `rail`: how far the rail stands out, little where the stair is narrow. */
export function turningStair(c, s, ends, { mat = sandstone, tread = ashlar, sealed = false, lift: raised = 0, rail = 0.055 } = {}) {
  const t = turning(s), { core, sweep, dir, y } = t, rise = s.y1 - s.y0, all = sweep - 2 * REST, turn = (rise * 360) / all, at = (u, r, h) => { const a = (s.foot + dir * u) * RAD; return [s.c[0] + r * Math.sin(a), h, s.c[1] - r * Math.cos(a)] }
  const under = [sweep - REST - 360, sweep + REST - 358, sweep + REST - 357]
  const roof = (u) => (sealed && u > under[0] && u < under[1] + 0.5 ? s.y1 - 0.22 : u < REST ? y(u + 360) - 0.22 : Math.min(y(u) + turn - 0.22, s.y1 + 2.75)), open = Math.asin(0.75 / s.r) / RAD, sun = dir < 0
  // the steps: a hollow in the middle of each, a rounded nose; the wall keeps a little of every tread
  const n = Math.ceil(rise / 0.18), w = all / n, h = rise / n, r0 = core - 0.02, r1 = s.r + 0.02
  for (let k = 0; k < n; k++) { const u0 = REST + k * w, top = s.y0 + (k + 1) * h, line = [[w + 0.4, 0], [w * 0.5, 0], [3, 0], [1.2, -0.003], [0, -0.012], [0.4, -h - 0.01]]
    c.patch((p, _, i, j) => { const [u, d] = line[j], r = r0 + (r1 - r0) * p, worn = j > 3 && j < 5 ? 1 : j === 2 || j === 3 ? 0.9 : j === 1 ? 0.4 : 0; return at(u0 + u, r, top + d - 0.02 * worn * Math.sin(Math.PI * p) * (0.6 + 0.6 * hash(k + s.y0))) }, 6, line.length - 1, tread, { flip: sun }) }
  for (const [a, h0] of [[0, s.y0 + raised], [sweep, s.y1]]) c.patch((p, q) => at(a + REST + 0.5 - (2 * REST + 0.5) * q, r0 + (r1 - r0) * p, h0), 3, 8, tread, { flip: sun })
  // the wall round it, the pillar, the soffit
  const cuts = (step) => { const l = new Set([-REST, REST, sweep - REST, sweep + REST, -open, open, sweep - open, sweep + open, ...(sealed ? under : [])]), m = Math.ceil((sweep + 2 * REST) / step); for (let k = 0; k <= m; k++) l.add(-REST + ((sweep + 2 * REST) * k) / m); return [...l].sort((a, b) => a - b).filter((v, i, a) => i === 0 || v - a[i - 1] > 1e-6) }
  const U = cuts(7.5), door = (u) => (Math.abs(u) < open ? 0 : Math.abs(u - sweep) < open ? 1 : -1), runs = []; for (let i = 1; i < U.length; i++) { const d = door((U[i] + U[i - 1]) / 2), l = runs.at(-1); if (l && l.d === d) l.u.push(U[i]); else runs.push({ d, u: [U[i - 1], U[i]] }) }
  for (const { d, u } of runs) {
    const m = u.length - 1
    if (d < 0) { c.patch((_, q, i) => { const lo = y(u[i]) - 0.03, v = q; return at(u[i], s.r + (q > 0 && q < 1 ? 0.012 * (hash(i * 3.1 + q * 7.7) - 0.5) : 0), lo + (roof(u[i]) + 0.02 - lo) * v) }, m, 6, mat, { flip: sun })
      // the rail for the hand: a rounded string that goes up with the steps
      const P = [[0, 0.98], [0.035, 0.99], [0.055, 1.02], [0.055, 1.06], [0.035, 1.09], [0, 1.1]]; if (m > 8) c.patch((_, __, i, j) => at(u[i], s.r - (P[j][0] * rail) / 0.055, y(u[i]) + P[j][1]), m, P.length - 1, mat, { flip: sun }); continue }
    // over a door: stone from the lintel to the soffit, seen from whichever side is higher
    const e = ends[d], base = d ? s.y1 : s.y0, lift = base + e.h; for (const [lo, hi, f] of [[lift, 0, sun], [0, lift, !sun]]) c.patch((_, q, i) => { const R = roof(u[i]), a = lo || Math.min(R, lift), b = hi || Math.max(R, lift); return at(u[i], s.r, a + (Math.max(a, b) - a) * q) }, m, 1, mat, { flip: f })
    const left = at(u[0], s.r, 0), right = at(u.at(-1), s.r, 0), L = dir > 0 ? left : right, R = dir > 0 ? right : left, xz = (p) => [p[0], p[2]], round = u.map((v) => xz(at(v, s.r - 0.02, 0))), out = [...(dir > 0 ? round : [...round].reverse()), e.right, e.left]
    floor(c, out, [], base - 0.003 + (d ? 0 : raised), tread, 1, true); floor(c, out, [], lift, mat, -1)
    for (const [p, q, f] of [[L, e.left, false], [R, e.right, true]]) c.patch((a, b) => [p[0] + (q[0] - p[0]) * a, base - 0.02 + (e.h + 0.04) * b, p[2] + (q[1] - p[2]) * a], 4, 4, mat, { flip: f })
  }
  const V = cuts(20); c.patch((_, q, i) => { const lo = y(V[i]) - 0.03; return at(V[i], core, lo + (roof(V[i]) + 0.02 - lo) * q) }, V.length - 1, 5, mat, { flip: !sun })
  c.patch((_, q, i) => at(U[i], r0 + (r1 - r0) * q, roof(U[i])), U.length - 1, 3, mat, { flip: !sun })
  for (const [u, f] of [[-REST, sun], [sweep + REST, !sun]]) c.patch((p, q) => at(u, r0 + (r1 - r0) * p, y(u) - 0.02 + (roof(u) + 0.04 - y(u)) * q), 3, 4, mat, { flip: f })
}
