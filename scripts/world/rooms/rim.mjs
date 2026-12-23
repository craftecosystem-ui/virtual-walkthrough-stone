/** The Rim: the level place on the shoulder of the mountain. Its pavement breaks off into the rock it was cut from, and only a low worn wall says where it ends. */
import * as P from '../../../src/stone/world/plan.ts'
import { chhatri } from '../kit/balconies.mjs'
import { benches } from '../kit/benches.mjs'
import { finer } from '../kit/face.mjs'
import { floor } from '../kit/floors.mjs'
import { run, Way, worn } from '../kit/lines.mjs'
import { cliff, marble, paving, sandstone } from '../kit/stone.mjs'
import { hash } from '../kit/vec.mjs'

const T = P.RIM, y = T.y, H = P.mountainY
/** A stone as it lies: a block with its corners gone, broken flat here and there. */
export function boulder(c, x, yy, z, [a, b, d], seed, mat = cliff, sharp = 0.55, turn = hash(seed) * 6.28) {
  const nu = 12, nv = 7, C = Math.cos(turn), S = Math.sin(turn), pow = (v, e) => Math.sign(v) * Math.abs(v) ** e
  c.patch((u, v) => { const p = u * Math.PI * 2, t = (v - 0.5) * Math.PI, k = Math.floor(((u * nu) % nu) / 2) * 7 + Math.round(v * nv), r = 1 + 0.1 * (hash(seed * 3.1 + k) - 0.5) * (v > 0.05 && v < 0.95 ? 1 : 0), X = pow(Math.cos(t), sharp) * pow(Math.sin(p), sharp) * a * r, Q = pow(Math.cos(t), sharp) * pow(Math.cos(p), sharp) * d * r; return [x + X * C - Q * S, yy + pow(Math.sin(t), sharp) * b * r, z + X * S + Q * C] }, nu, nv, mat)
}
export function carve(Z) {
  const c = Z.terrain, sides = [[[T.x0, T.z0], [T.x0, T.z1]], [[T.x0, T.z1], [T.x1, T.z1]], [[T.x1, T.z1], [T.x1, T.z0]], [[T.x1, T.z0], [T.x0, T.z0]]] // the open air to the right hand
  // the pavement's own edge: slab by slab, some whole, some gone
  const rag = []; let n = 0; for (const [a, b] of sides) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], o = [-u[1], u[0]]; for (let t = 0; t < l - 0.4; ) { const w = Math.min(l - t, 0.8 + hash(++n * 3.7) * 1.1), d = 0.25 + 0.75 * hash(n * 5.3) ** 1.4; for (const e of [0.04, w - 0.04]) rag.push([a[0] + u[0] * (t + e) + o[0] * d, a[1] + u[1] * (t + e) + o[1] * d]); t += w } }
  const cx = (T.x0 + T.x1) / 2, cz = (T.z0 + T.z1) / 2, away = (p) => { const s = rag.reduce((q, r, i) => q + r[0] * rag[(i + 1) % rag.length][1] - rag[(i + 1) % rag.length][0] * r[1], 0); return s > 0 ? p : [...p].reverse() }, line = away(rag)
  const holes = P.STAIRS.filter((s) => s.b === 'rim').map((s) => s.c).filter(([x, z]) => x > T.x0 - 3 && x < T.x1 + 3 && z > T.z0 - 3 && z < T.z1 + 3); floor(c, rag, holes.map(([x, z]) => [...Array(24)].map((_, k) => [x + 2.1 * Math.sin((k * Math.PI) / 12), z + 2.1 * Math.cos((k * Math.PI) / 12)])), y, paving)
  { const w = new Way(line, true), good = w.legs[0].F[0] * (w.legs[0].a[0] - cx) + w.legs[0].F[1] * (w.legs[0].a[1] - cz) > 0 ? w : new Way([...line].reverse(), true); run(c, good, worn([[-0.05, y - 0.7], [0, y - 0.2], [0.02, y - 0.03], [0, y]], 0.02, 2), { mat: paving, step: 0.5, rough: 0.03, ends: false }) }
  // the low wall outside it: lengths that still stand, and between them stones that rolled there or were never moved
  for (const [k, [a, b]] of sides.entries()) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], o = [-u[1], u[0]], at = (t, d) => [a[0] + u[0] * t + o[0] * d, a[1] + u[1] * t + o[1] * d]; let t = 0.5, i = k * 20
    while (t < l - 0.6) {
      const w = Math.min(l - 0.4 - t, 2.2 + 2.6 * hash(++i * 2.9)), tall = 0.52 + 0.2 * hash(i * 7.1), d = 0.18
      if (w > 1.2) run(c, new Way([at(t, d + 0.42), at(t, d), at(t + w, d), at(t + w, d + 0.42)], true), finer(worn([[0, y - 0.35], [0.05, y - 0.35], [0.05, y + 0.1], [0, y + 0.14], [0, y + tall - 0.16], [0.05, y + tall - 0.12], [0.04, y + tall - 0.02], [-0.21, y + tall + 0.03]], 0.03, 2), y + 0.15, y + tall - 0.17, 0.07), { step: 0.16, rough: 0.035, seed: i, thin: 0.008, band: { name: i % 2 ? 'creeper' : 'scroll-c', y0: y + 0.145, y1: y + tall - 0.165 } })
      t += w + 0.15; const gap = 0.5 + 0.9 * hash(i * 4.3); if (t < l - 0.6) for (let q = 0; q < 2; q++) { const r = 0.24 + 0.2 * hash(i * 9 + q), [x, z] = at(t + gap * (0.25 + 0.5 * q), 0.42 + 0.1 * q); boulder(c, x, y + r * 0.35, z, [r * 1.25, r * 0.8, r], i * 5 + q) } t += gap
    }
    // further out the shoulder's own rock, lying where it broke
    for (let q = 0; q < l / 1.3; q++) { const e = hash(k * 91 + q * 3.3), f = 0.95 + 5.5 * hash(k * 17 + q * 7.7) ** 1.8, [x, z] = at(l * e, f), r = 0.25 + 0.75 * hash(k * 5 + q * 11.3) ** 2; if (Math.hypot(x - P.C1[0], z - P.C1[1]) < P.COURT.r + 1.2 || holes.some(([p, s]) => Math.hypot(x - p, z - s) < 3.4) || Math.abs(x - P.cleftX(z)) < P.cleftHalf(z) + 1.4) continue; boulder(c, x, H(x, z) + r * 0.12, z, [r * 1.4, r * 0.75, r], k * 33 + q) }
  }
  chhatri(c, cx, y - 0.02, T.z1 - 5, 2.6, sandstone, marble, 8); benches(c, 'rim')
  // the mountain's skin itself, and the heads of the stairs, are the plan's; its flat floor is not needed under the pavement
  c.leave = (x, yy, z) => !(x > T.x0 && x < T.x1 && z > T.z0 && z < T.z1 && Math.abs(yy - y) < 0.12)
}
