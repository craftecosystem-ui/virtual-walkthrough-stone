/** A turning stair cut in the rock: worn steps round a slender pillar, a soffit that winds up with them, a rail in the wall for the hand, and a short way out at its foot and at its head. */
import { turning } from '../../../src/stone/world/layout.ts'
import { floor } from './floors.mjs'
import { ashlar, sandstone } from './stone.mjs'
import { hash } from './vec.mjs'

const RAD = Math.PI / 180, REST = 30, P7 = 7.5
/** `ends`: for foot and head, where the way out ends on the left and on the right hand of someone leaving the stair, and how high it is. `sealed`: a soffit under the landing at the head, and a face of stone where the stair rises past it; `lift`: how much the floor at the foot lies above the stair's own height, where another room's floor runs on beneath; `rail`: how far the rail stands out, little where the stair is narrow; `niches`: the plan's hollows for oil bowls in its wall, over the rail (plan.ts NICHES). */
export function turningStair(c, s, ends, { mat = sandstone, tread = ashlar, sealed = false, lift: raised = 0, rail = 0.055, niches = [] } = {}) {
  const t = turning(s), { core, sweep, dir, y } = t, rise = s.y1 - s.y0, all = sweep - 2 * REST, turn = (rise * 360) / all, at = (u, r, h) => { const a = (s.foot + dir * u) * RAD; return [s.c[0] + r * Math.sin(a), h, s.c[1] - r * Math.cos(a)] }
  const under = [sweep - REST - 360, sweep + REST - 358, sweep + REST - 357]
  const roof = (u) => (sealed && u > under[0] && u < under[1] + 0.5 ? s.y1 - 0.22 : u < REST ? y(u + 360) - 0.22 : Math.min(y(u) + turn - 0.22, s.y1 + 2.75)), open = Math.asin(0.75 / s.r) / RAD, sun = dir < 0
  // the steps: a hollow in the middle of each, a rounded nose; the wall keeps a little of every tread
  const n = Math.ceil(rise / 0.18), w = all / n, h = rise / n, r0 = core - 0.02, r1 = s.r + 0.02
  for (let k = 0; k < n; k++) { const u0 = REST + k * w, top = s.y0 + (k + 1) * h, line = [[w + 0.4, 0], [w * 0.5, 0], [3, 0], [1.2, -0.003], [0, -0.012], [0.4, -h - 0.01]]
    c.patch((p, _, i, j) => { const [u, d] = line[j], r = r0 + (r1 - r0) * p, worn = j > 3 && j < 5 ? 1 : j === 2 || j === 3 ? 0.9 : j === 1 ? 0.4 : 0; return at(u0 + u, r, top + d - 0.02 * worn * Math.sin(Math.PI * p) * (0.6 + 0.6 * hash(k + s.y0))) }, 6, line.length - 1, tread, { flip: sun }) }
  for (const [a, h0] of [[0, s.y0 + raised], [sweep, s.y1]]) c.patch((p, q) => at(a + REST + 0.5 - (2 * REST + 0.5) * q, r0 + (r1 - r0) * p, h0), 3, 8, tread, { flip: sun })
  // each hollow's place along the stair: the middle of it where the steps stand under it
  const dug = niches.map((q) => { let m = ((((q.az - s.foot) * dir) % 360) + 360) % 360; while (y(m + 360) < q.y0 - 0.9 && m + 360 < sweep) m += 360; return { ...q, u0: m - P7, u1: m + P7 } }), rimmed = (u) => dug.some((q) => Math.abs(u - q.u0) < 1e-6 || Math.abs(u - q.u1) < 1e-6)
  // the wall round it, the pillar, the soffit
  const cuts = (step) => { const l = new Set([-REST, REST, sweep - REST, sweep + REST, -open, open, sweep - open, sweep + open, ...(sealed ? under : []), ...dug.flatMap((q) => [q.u0, q.u0 + P7, q.u1])]), m = Math.ceil((sweep + 2 * REST) / step); for (let k = 0; k <= m; k++) l.add(-REST + ((sweep + 2 * REST) * k) / m); return [...l].filter((v) => !dug.some((q) => v > q.u0 + 1e-6 && v < q.u1 - 1e-6 && Math.abs(v - q.u0 - P7) > 1e-6) /* over and under a hollow the wall keeps to its three lines */).sort((a, b) => a - b).filter((v, i, a) => i === 0 || v - a[i - 1] > 1e-6) }
  const U = cuts(7.5), door = (u) => (Math.abs(u) < open ? 0 : Math.abs(u - sweep) < open ? 1 : -1), runs = []; for (let i = 1; i < U.length; i++) { const d = door((U[i] + U[i - 1]) / 2), l = runs.at(-1); if (l && l.d === d) l.u.push(U[i]); else runs.push({ d, u: [U[i - 1], U[i]] }) }
  const wall = (u, lo, hi, rows) => c.patch((_, q, i, j) => { const a = lo(u[i]); return at(u[i], s.r + (q > 0 && q < 1 && !rimmed(u[i]) ? 0.012 * (hash(i * 3.1 + q * 7.7) - 0.5) : 0), a + (hi(u[i]) - a) * q) }, u.length - 1, rows, mat, { flip: sun })
  for (const { d, u } of runs) {
    const m = u.length - 1
    if (d < 0) { if (dug.length) { // the wall in pieces between the hollows, and over and under each of them
        let from = 0; const foot = (v) => y(v) - 0.03, head = (v) => roof(v) + 0.02, whole = (a, b) => { if (b > a) wall(u.slice(a, b + 1), foot, head, 6) }
        for (const q of [...dug].sort((a, b) => a.u0 - b.u0)) { const a = u.findIndex((v) => Math.abs(v - q.u0) < 1e-6), b = u.findIndex((v) => Math.abs(v - q.u1) < 1e-6); if (a < 0 || b < 0) continue; whole(from, a); wall(u.slice(a, b + 1), foot, () => q.y0, 2); wall(u.slice(a, b + 1), () => q.y1, head, 2); hollow(c, s, q, mat); from = b }
        whole(from, m)
      } else c.patch((_, q, i) => { const lo = y(u[i]) - 0.03, v = q; return at(u[i], s.r + (q > 0 && q < 1 ? 0.012 * (hash(i * 3.1 + q * 7.7) - 0.5) : 0), lo + (roof(u[i]) + 0.02 - lo) * v) }, m, 6, mat, { flip: sun })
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
/** A niche for an oil bowl as the plan's plain stairs have it (plain.ts), cut in the wall of a carved one: a pointed head, the hollow drawing in a little behind it, a sill that falls a hair to the front. */
function hollow(c, s, q, mat) {
  const polar = (r, az) => [s.c[0] + r * Math.sin(az * RAD), s.c[1] - r * Math.cos(az * RAD)], mid = polar(s.r, q.az), side = [-1, 1].map((e) => polar(s.r, q.az + e * P7)), out = [Math.sin(q.az * RAD), -Math.cos(q.az * RAD)], T = q.y1 - q.y0, deep = 0.3
  const at = (a, v, d) => { const e = side[a < 0 ? 0 : 1], w = Math.abs(a); return [mid[0] + (e[0] - mid[0]) * w + out[0] * d, q.y0 + v * T, mid[1] + (e[1] - mid[1]) * w + out[1] * d] }
  const both = (l) => [...l, ...[...l].reverse().slice(1).map(([a, v]) => [-a, v])], A = both([[-0.78, 0], [-0.78, 0.5], [-0.69, 0.68], [-0.44, 0.83], [0, 0.93]]), R = both([[-1, 0], [-1, 0.5], [-1, 1], [-0.44, 1], [0, 1]]), back = A.map(([a, v]) => [a * 0.84, v ? v * 0.93 : 0.025]), n = A.length - 1
  // every face looks towards the stair, or into the hollow
  const strip = (p, d, r, e, to) => { const f = (k, j) => (j ? at(...r[k], e) : at(...p[k], d)); c.patch((_, __, i, j) => f(i, j), n, 1, mat, { flat: true, normal: () => { const o = [f(0, 0), f(1, 0), f(1, 1), f(0, 1)].reduce((m, v) => m.map((w, k) => w + v[k] / 4), [0, 0, 0]); return to.map((v, k) => v - o[k]) } }) }
  const heart = at(0, 0.45, 0.12); strip(R, 0, A, 0, [s.c[0], q.y0 + T / 2, s.c[1]]); strip(A, 0, back, deep, heart); strip(back, deep, back.map(() => [0, 0.4]), deep, heart)
  const a = at(-0.78, 0, 0), b = at(0.78, 0, 0), g = at(...back[0], deep), h = at(...back[n], deep), m = at(0, 0, 0), k = at(0, 0.025, deep)
  c.patch((_, __, i, j) => [[a, m, b], [g, k, h]][j][i], 2, 1, mat, { flat: true, normal: () => [0, 1, 0] }); c.patch((_, __, i, j) => (j ? at(0, 0.4, deep) : [g, k, h][i]), 2, 1, mat, { flat: true, normal: () => [-out[0], 0, -out[1]] })
}
