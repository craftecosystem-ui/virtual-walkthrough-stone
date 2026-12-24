/**
 * The Dark Room: eight sides of black stone under a ceiling of courses that close in on one hole in the rock. Its walls are covered from foot to eave with the old stories, cut so low that
 * daylight passes over them; only the lamp on the floor finds them, from the side.
 */
import * as P from '../../../src/stone/world/plan.ts'
import { Bays } from '../kit/bays.mjs'
import { petals } from '../kit/curved.mjs'
import { Face, finer, pilaster, sunk } from '../kit/face.mjs'
import { floor } from '../kit/floors.mjs'
import { shaft } from '../kit/light.mjs'
import { round, run, Way, worn } from '../kit/lines.mjs'
import { lamp } from '../kit/pillars.mjs'
import { figure, heightOf, vine } from '../kit/scans.mjs'
import { basalt, granite, inlay, marble } from '../kit/stone.mjs'

const A = P.ANTE, mat = basalt, ring = (r) => [...Array(8)].map((_, k) => { const a = (k * Math.PI) / 4; return [A.c[0] + r * Math.sin(a), A.c[1] - r * Math.cos(a)] })
const TALES = [['departure', 'stupa', 'birth'], ['birth', 'throne', 'departure'], ['stupa', 'departure', 'throne'], ['throne', 'birth', 'stupa']], ABOVE = ['earth', 'teacher', 'earth', 'teacher']
export function carve(Z) {
  const c = Z.ante.mapped(), doors = P.LAYOUT.doors.filter((d) => d.a === 'ante' || d.b === 'ante'), W = new Bays({ ring: ring(A.r), y0: 0, y1: A.h, gaps: doors.map((d) => ({ p: d.p, q: d.q, w: d.w, y1: d.h, door: d })), piece: 5, bend: 20 })
  // the floor: slabs, and under the hole in the rock a lotus of pale stone in a dark ring
  const disc = (r, n = 32) => [...Array(n)].map((_, k) => { const a = (k * 2 * Math.PI) / n; return [A.c[0] + r * Math.sin(a), A.c[1] - r * Math.cos(a)] }), leaf = [...Array(48)].map((_, k) => { const a = (k * Math.PI) / 24, r = 0.98 - 0.22 * (1 - Math.abs(Math.cos(a * 4)) ** 0.6); return [A.c[0] + r * Math.sin(a), A.c[1] - r * Math.cos(a)] })
  floor(c, W.corners(), [disc(1.35)], 0, granite, 1, true); floor(c, disc(1.35), [disc(1.12)], 0, inlay); floor(c, disc(1.12), [leaf], 0, basalt); floor(c, leaf, [disc(0.3, 16)], 0, marble); floor(c, disc(0.3, 16), [], 0, inlay)
  W.around(c, finer(worn([[0, -0.02], [0.17, -0.02], [0.17, 0.16], ...round(0.08, 0.27, 0.08, -80, 80, 3), [0.05, 0.4], [0.05, 0.68], [0.1, 0.7], [0.1, 0.76], [0, 0.8]], 0.014, 1), 0.41, 0.67, 0.09), { mat, step: 0.45, rough: 0.006, thin: 0.008, band: { name: 'ganas', y0: 0.405, y1: 0.675, raise: 0.6 } })
  W.around(c, worn([[0, 4.62], [0.06, 4.64], [0.06, 4.86], [0.16, 4.92], [0.2, 5.0], [0, 5.02]], 0.012, 1), { mat, step: 0.9, rough: 0.006, band: { name: 'scroll-b', y0: 4.645, y1: 4.855, raise: 0 } })
  let i = 0; for (const f of W.pieces) {
    if (f.gap || f.l < 0.5) continue; for (const q of f.l > 1.4 ? [0.15, f.l - 0.15] : [f.l / 2]) pilaster(c, f, q, 0.78, 4.64, 0.24, 0.1, { kind: i % 3, seed: i, mat }); if (f.l <= 1.4) for (const e of [-1, 1]) { const q = f.l / 2 + e * (f.l / 4 + 0.05), v = Math.min(0.26, f.l / 2 - 0.24); vine(c, f, q, 0.92, 4.5, v, 0, `vine-${'abcd'[(i + f.i + (e > 0 ? 2 : 0)) % 4]}`, mat, 0.37 * f.i + e); sunk(c, f, q - v / 2, 0.92, q + v / 2, 4.5, 0, mat) } // the ends of the walls beside the doors, which one passes closest
    if (f.l < 1.8) continue
    // three stories below, four who sit above, and creepers between them, all a finger deep
    const m = f.l / 2, wide = f.l - 0.62, k = i++, plate = (name, q, y, w) => { figure(c, name, f.at(q, y, 0.004), f.R, f.F, w, mat, { fine: 0.024, error: 0.005, deep: 0.62 }); return (heightOf(name).h * w) / heightOf(name).w }
    const names = TALES[k % 4], total = names.reduce((s, n) => s + heightOf(n).w / heightOf(n).h, 0), h = Math.min(1.62, (wide - 0.24) / total); let q = m - (total * h + 0.2) / 2; for (const n of names) { const w = (heightOf(n).w / heightOf(n).h) * h; plate(n, q + w / 2, 0.92, w); q += w + 0.1 }
    const y1 = 0.92 + h + 0.12, band = (y, t, name) => run(c, f.round(m - wide / 2, m + wide / 2, 0), worn([[0, y], [0.05, y + 0.01], [0.05, y + t - 0.01], [0, y + t]], 0.008, 1), { mat, step: 0.9, rough: 0.004, ends: false, band: { name, y0: y + 0.015, y1: y + t - 0.015, raise: 0 } }); band(y1, 0.24, 'scroll-a')
    const n = Math.max(2, Math.round(wide / 0.86)), s = wide / n, u = Math.min(0.7, s - 0.18), y2 = y1 + 0.36, hh = plate(ABOVE[k % 4], m - wide / 2 + s / 2, y2, u); for (let j = 1; j < n; j++) plate(ABOVE[(j + k) % 4], m - wide / 2 + s * (j + 0.5), y2, u); for (let j = 1; j < n; j++) vine(c, f, m - wide / 2 + s * j, y2, y2 + hh, 0.13, 0, j % 2 ? 'vine-a' : 'vine-b', mat, 0.3 * j)
    if (y2 + hh + 0.36 < 4.6) band(y2 + hh + 0.1, Math.min(0.3, 4.6 - y2 - hh - 0.14), 'creeper')
  }
  W.walls(c, mat, { d: -0.72 }) // the doors are wider than a side of the room, so their cheeks reach farther back
  // the ceiling: seven courses, each a hand's breadth in over the last, a row of petals under every edge
  const R = [5, 4.62, 4.12, 3.62, 3.12, 2.62, 2.12, 1.5, A.eye], Y = [A.h - 0.004 /* clear of the doors' lintels */, 5.34, 5.66, 6.0, 6.32, 6.66, 7.0, 7.3]; for (let k = 0; k < Y.length; k++) {
    const p = ring(R[k]), q = ring(R[k + 1]); floor(c, p, [q], Y[k], mat, -1); const up = Y[k + 1]; if (up === undefined) break
    for (let e = 0; e < 8; e++) { let f = new Face(q[(e + 7) % 8], q[e]); if ((A.c[0] - q[e][0]) * f.F[0] + (A.c[1] - q[e][1]) * f.F[1] < 0) f = new Face(q[e], q[(e + 7) % 8]); f.wall(c, Y[k], up, mat, { step: 2, dress: 0 }); if (k % 2) petals(c, f, 0.02, f.l - 0.02, up - 0.03, Y[k] - 0.1, 0.3, { d: 0.05, at: 0.012, mat, fine: 3, backs: true }); else run(c, new Way([f.xz(f.l, 0), f.xz(0, 0)]), worn([[0, Y[k] + 0.02], [0.03, Y[k] + 0.03], [0.03, up - 0.05], [0, up - 0.04]], 0.006, 1), { mat, step: 9, band: { name: 'creeper', y0: Y[k] + 0.04, y1: up - 0.06, raise: 0 } }) }
  }
  shaft(c, [...ring(A.eye)].reverse(), () => Y.at(-1), P.mountainY, mat, { far: A.mouth - A.eye, step: 0.5, top: 3 }); P.lampsIn('ante').forEach((l) => lamp(c, l))
}
