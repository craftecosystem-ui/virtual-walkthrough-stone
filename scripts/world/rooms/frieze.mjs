/**
 * The Gallery of Reliefs: a crescent of nine bays round the Descent. In every bay the light comes down along the middle and grazes the walls, where sixteen great panels stand a hand deep in
 * carved frames; between the bays piers with rolled brackets carry beams from wall to wall.
 */
import * as P from '../../../src/stone/world/plan.ts'
import { Bays } from '../kit/bays.mjs'
import { benches } from '../kit/benches.mjs'
import { flower } from '../kit/ceilings.mjs'
import { kudu } from '../kit/doors.mjs'
import { bracket, Face, finer, pilaster } from '../kit/face.mjs'
import { floor } from '../kit/floors.mjs'
import { shaft } from '../kit/light.mjs'
import { round, run, Way, worn } from '../kit/lines.mjs'
import { lamp } from '../kit/pillars.mjs'
import { RELIEF } from '../kit/reliefs.mjs'
import { rib } from '../kit/ringed.mjs'
import { vine } from '../kit/scans.mjs'
import { gold, granite, inlay, paving, sandstone } from '../kit/stone.mjs'
import { hash } from '../kit/vec.mjs'

const F = P.FRIEZE, RAD = Math.PI / 180, STEP = (F.a1 - F.a0) / F.bays, on = (r, a) => [F.c[0] + r * Math.sin(a * RAD), F.c[1] - r * Math.cos(a * RAD)], [PW, P0, P1] = F.panel, mid = (F.r0 + F.r1) / 2
export function carve(Z) {
  const c = Z.frieze.mapped(), room = P.LAYOUT.rooms.find((r) => r.id === 'frieze'), doors = P.LAYOUT.doors.filter((d) => d.a === 'frieze' || d.b === 'frieze'), W = new Bays({ ring: room.shape.p, y0: 0, y1: F.h, gaps: doors.map((d) => ({ p: d.p, q: d.q, w: d.w, y1: d.h, door: d })), piece: 8, bend: 4 })
  /* the floor: a way of darker stone round the middle of the crescent, a line on either side of it */
  const strip = (r0, r1) => [...[...Array(F.bays * 2 + 1)].map((_, k) => on(r1, F.a0 + (k * STEP) / 2)), ...[...Array(F.bays * 2 + 1)].map((_, k) => on(r0, F.a1 - (k * STEP) / 2))], C = W.corners(), a = 1.7; void C
  const inner = [...Array(F.bays + 1)].map((_, k) => on(F.r0, F.a1 - k * STEP)), outer = [...Array(F.bays + 1)].map((_, k) => on(F.r1, F.a0 + k * STEP)), half = (r) => [...Array(F.bays * 2 + 1)].map((_, k) => on(r, F.a0 + (k * STEP) / 2))
  floor(c, [...half(mid - a - 0.12), ...inner], [], 0, paving, 1, true); floor(c, strip(mid - a - 0.12, mid - a), [], 0, inlay); floor(c, strip(mid - a, mid + a), [], 0, granite, 1, true); floor(c, strip(mid + a, mid + a + 0.12), [], 0, inlay); floor(c, [...outer, ...half(mid + a + 0.12).reverse()], [], 0, paving, 1, true)
  /* what runs round the walls: a foot, a shelf under the panels, a deep cornice */
  W.around(c, finer(worn([[0, -0.02], [0.24, -0.02], [0.24, 0.2], ...round(0.12, 0.32, 0.08, -80, 80, 3), [0.06, 0.44], [0.06, 0.68], [0.16, 0.73], [0.16, 0.8], [0, 0.84]], 0.016, 1), 0.445, 0.675, 0.08), { step: 0.45, rough: 0.008, thin: 0.01, band: { name: 'ganas', y0: 0.443, y1: 0.677, raise: 0.8 } })
  W.around(c, finer(worn([[0, 7.42], [0.1, 7.46], [0.1, 7.54], [0.06, 7.56], [0.06, 7.94], [0.22, 8.0], [0.5, 8.1], [0.54, 8.2], [0.36, 8.28], [0.28, 8.46], [0.34, F.h], [0, F.h + 0.01]], 0.016, 1), 7.565, 7.935, 0.1), { step: 0.45, rough: 0.008, thin: 0.01, band: { name: 'scroll-a', y0: 7.56, y1: 7.94, raise: 0.8 } })
  for (const f of W.pieces) {
    const k = f.i, m = f.l / 2, p = P.PANELS.findIndex((q) => Math.hypot(q.at[0] - f.mid[0], q.at[1] - f.mid[1]) < 0.4)
    if (p >= 0) panel(c, f, p); else if (!f.gap && f.l > 1.5) { const n = Math.max(1, Math.round(f.l / 1.5)); for (let i = 0; i < n; i++) vine(c, f, ((i + 0.5) * f.l) / n, 1.2, 7.1, 0.5, 0, `vine-${'abcd'[(i + k) % 4]}`, sandstone, hash(i + k), { deep: 0.9, error: 0.004 }) }
    if (f.gap && f.top < 5) for (const s of [-1, 0, 1]) kudu(c, f, m + s * 1.05, f.top + 0.72, s ? 0.4 : 0.56, { seed: k + s })
    if (f.gap) { const g = new Face([f.xz(m)[0] - f.R[0] * (m + 1), f.xz(m)[1] - f.R[1] * (m + 1)], [f.xz(m)[0] + f.R[0] * (m + 1), f.xz(m)[1] + f.R[1] * (m + 1)]); for (const s of [-1, 1]) pilaster(c, g, m + 1 + s * (m + 0.25), 0, f.top + 0.06, 0.42, 0.2, { kind: 2, seed: k + s, soft: true }); run(c, g.round(0.5, g.l - 0.5, 0), worn([[0, f.top + 0.02], [0.24, f.top + 0.04], [0.24, f.top + 0.42], [0.36, f.top + 0.5], [0.36, f.top + 0.58], [0, f.top + 0.68]], 0.014, 1), { step: 0.8, rough: 0.006, ends: false, band: { name: 'scroll-b', y0: f.top + 0.05, y1: f.top + 0.41, raise: 0 } }) }
  }
  W.walls(c, sandstone, { step: 2, foot: 0, head: F.h })
  /* the piers and beams between the bays */
  const open = (x) => doors.some((d) => { const l = Math.hypot(d.q[0] - d.p[0], d.q[1] - d.p[1]), u = [(d.q[0] - d.p[0]) / l, (d.q[1] - d.p[1]) / l], b = Math.abs((x[0] - d.p[0]) * u[1] - (x[1] - d.p[1]) * u[0]), t = (x[0] - d.p[0]) * u[0] + (x[1] - d.p[1]) * u[1]; return b < d.w / 2 + 0.4 && t > -1.5 && t < l + 1.5 })
  for (let b = 1; b < F.bays; b++) { const az = F.a0 + b * STEP; for (const [r, s] of [[F.r0, 1], [F.r1, -1]]) { const q = on(r, az); if (open(q)) continue; const T = [Math.cos(az * RAD), Math.sin(az * RAD)], e = 1.2, A = [q[0] - T[0] * e, q[1] - T[1] * e], B = [q[0] + T[0] * e, q[1] + T[1] * e], f = s > 0 ? new Face(B, A) : new Face(A, B); pilaster(c, f, e, 0, 7.0, 0.6, 0.4, { kind: b % 3, seed: b * 2 + (s > 0 ? 1 : 0), soft: true, deep: 0.8 }); bracket(c, f, e, F.h - 0.8, 0.26, 1.35, 0.8, {}) }
    rib(c, on(F.r0 - 0.02, az), on(F.r1 + 0.02, az), [[0.34, F.h + 0.02], [0.34, F.h - 0.3], [0.28, F.h - 0.36], [0.28, F.h - 0.74], [0.2, F.h - 0.82]], sandstone, { band: null }) }
  /* the ceiling: in each bay an opening along its middle, a border round it, a lotus either side */
  const q = (F.sky.rib / 2 / mid) / RAD, wells = [...Array(F.bays)].map((_, b) => { const a0 = F.a0 + b * STEP + q, a1 = F.a0 + (b + 1) * STEP - q, p = on(mid, a0), r = on(mid, a1), l = Math.hypot(r[0] - p[0], r[1] - p[1]), n = [-(r[1] - p[1]) / l, (r[0] - p[0]) / l], h = F.sky.half; return [[p[0] - n[0] * h, p[1] - n[1] * h], [r[0] - n[0] * h, r[1] - n[1] * h], [r[0] + n[0] * h, r[1] + n[1] * h], [p[0] + n[0] * h, p[1] + n[1] * h]] })
  floor(c, room.shape.p, wells, F.h, sandstone, -1); for (const [b, w] of wells.entries()) {
    const area = w.reduce((s, a, k) => { const e = w[(k + 1) % 4]; return s + a[0] * e[1] - e[0] * a[1] }, 0), o = area > 0 ? w : [...w].reverse(); shaft(c, o, () => F.h, P.mountainY, sandstone, { far: 0, step: 0.8, top: 3.4 })
    const m = [0, 1].map((i) => w.reduce((s, p) => s + p[i] / 4, 0)), W0 = new Way(w, true), way = (m[0] - W0.legs[0].a[0]) * W0.legs[0].F[0] + (m[1] - W0.legs[0].a[1]) * W0.legs[0].F[1] > 0 ? W0 : new Way([...w].reverse(), true); run(c, way, worn([[-0.42, F.h + 0.01], [-0.42, F.h - 0.08], [-0.26, F.h - 0.1], [-0.26, F.h - 0.22], [0, F.h - 0.22], [0, F.h]], 0.014, 1), { step: 1.2, rough: 0.005 })
    const az = F.a0 + (b + 0.5) * STEP; for (const [r, s] of [[F.r0 + 2.4, 1.05], [F.r1 - 2.4, 1.25]]) { flower(c, on(r, az), F.h, s); for (const d of [-1, 1]) flower(c, on(r, az + (d * 2.05 * 51) / r), F.h, 0.42, { two: false }) }
  }
  slab(c); benches(c, 'frieze'); P.lampsIn('frieze').forEach((l) => lamp(c, l))
  c.sector = (x, y, z) => Math.floor((Math.atan2(x - F.c[0], F.c[1] - z) / RAD - F.a0) / STEP) + (y > F.h - 1 ? 20 : 0)
}
/** One of the sixteen: the mesh gives its masses, the engine's sheet the last touch of the chisel. Round it a worn line of gold, a step, a border, two posts and a beam. */
function panel(c, f, k) {
  const m = f.l / 2, a = m - PW, b = m + PW, d = -F.hollow + 0.01; f.hole(a, P0, b, P1); c.patch((u, v) => f.at(a + (b - a) * u, P0 + (P1 - P0) * v, d + RELIEF(k, u, v)), 72, 88, sandstone)
  c.quad(f.at(a, P0, 0), f.at(a, P0, d), f.at(a, P1, d), f.at(a, P1, 0), sandstone); c.quad(f.at(b, P0, d), f.at(b, P0, 0), f.at(b, P1, 0), f.at(b, P1, d), sandstone); c.quad(f.at(a, P0, 0), f.at(b, P0, 0), f.at(b, P0, d), f.at(a, P0, d), sandstone); c.quad(f.at(a, P1, d), f.at(b, P1, d), f.at(b, P1, 0), f.at(a, P1, 0), sandstone)
  for (const [w0, w1, out, mat] of [[-0.005, 0.06, 0.045, gold], [0.06, 0.3, 0.09, sandstone]]) { const o = { mat, step: 1.2, ends: false, rough: 0.004 }; for (const s of [-1, 1]) { const x = m + s * (PW + (w0 + w1) / 2), t = (w1 - w0) / 2; run(c, f.round(x - t, x + t, out, -0.02), [[0, P0 - w1 > 0.84 ? P0 - w0 : P0 - w1, 1, 0], [0, P1 + w0, 1, 0]], { ...o, step: 9 }) } for (const [y0, y1] of [[P0 - w1, P0 - w0], [P1 + w0, P1 + w1]]) if (y0 > 0.84) run(c, f.round(a - w1, b + w1, 0), worn([[0, y0], [out, y0], [out, y1], [0, y1]], 0.006, 1), { ...o, band: mat === gold || y1 - y0 < 0.2 ? null : { name: 'creeper', y0: y0 + 0.02, y1: y1 - 0.02, raise: 0 } }) }
  for (const s of [-1, 1]) if (f.l / 2 - PW > 0.9) pilaster(c, f, m + s * (PW + 0.52), 0.82, 6.74, 0.36, 0.22, { kind: k % 3, seed: k + s, soft: true, deep: 0.8 }); else vine(c, f, m + s * (PW + 0.43), 1.1, 6.3, 0.2, 0, s > 0 ? 'vine-a' : 'vine-b', sandstone, hash(k + s))
  const e = Math.min(m - 0.36, PW + 0.8); run(c, f.round(m - e, m + e, 0), worn([[0, 6.74], [0.26, 6.76], [0.26, 7.08], [0.4, 7.16], [0.4, 7.24], [0, 7.36]], 0.014, 1), { step: 0.8, rough: 0.006, ends: false, band: { name: k % 2 ? 'scroll-b' : 'scroll-c', y0: 6.77, y1: 7.07, raise: 0 } })
}
/** The slab between the two carvings from a drum, which lean on it from either side. */
function slab(c) {
  const [p, q] = ['frieze-c4', 'frieze-c5'].map((id) => P.NORTH_SLOTS.find((s) => s.id === id)), y = p.yaw * RAD, T = [Math.cos(y), Math.sin(y)], n = [Math.sin(y), -Math.cos(y)], d = Math.abs((q.x - p.x) * n[0] + (q.z - p.z) * n[1]), o = [p.x - n[0] * d * 0.46, p.z - n[1] * d * 0.46], w = 1.12, t = 0.12, e = (s, k) => [o[0] + T[0] * s + n[0] * k, o[1] + T[1] * s + n[1] * k]
  run(c, new Way([e(-w, t), e(w, t), e(w, -t), e(-w, -t)], true), worn([[0.06, 0], [0.06, 0.2], [0, 0.26], [0, 2.0], [0.05, 2.04], [0.05, 2.16], [-0.04, 2.22], [-t + 0.005, 2.24]], 0.014, 1), { mat: granite, step: 2, rough: 0.006 })
}
