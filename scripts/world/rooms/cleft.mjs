/** The Cleft: the crack in the mountain one comes in by, water-worn, and at its end two dressed walls with guardians and the door. */
import * as P from '../../../src/stone/world/plan.ts'
import { cusp } from '../kit/arches.mjs'
import { eave, Face, finer, pilaster, shrineNiche } from '../kit/face.mjs'
import { round, run, Way, worn } from '../kit/lines.mjs'
import { floor } from '../kit/floors.mjs'
import { meets } from '../kit/ringed.mjs'
import { figure, heightOf, STANDING_ONES, vine } from '../kit/scans.mjs'
import { ashlar, cliff, land, paving, sandstone } from '../kit/stone.mjs'
import { hash, smooth, strata } from '../kit/vec.mjs'

const H = P.mountainY, { z0, end } = P.CLEFT, DRESSED = 54.5, HIGH = 9.4, ground = (x, z) => P.MEANT.groundY(x, z)
export function carve(Z) {
  const c = Z.cleft.mapped(), edge = (z, s) => P.cleftX(z) + s * P.cleftHalf(z)
  // ---- the rock: heights close together where one passes, wider apart above
  const heights = (top) => { const o = [0]; let st = 0.3; while (o.at(-1) + st < top) { o.push(o.at(-1) + st); st = o.at(-1) > 4 ? Math.min(1.9, st * 1.12) : 0.34 } return o.map((y) => y / o.at(-1)) }, V = heights(38)
  /** The rows shared out among as many heights of sheet 17, rock that water wore, as the wall is high. */
  const parts = (tall) => { const n = Math.max(1, Math.round(tall / 7)), at = [...Array(n + 1)].map((_, k) => V.findIndex((v) => v >= k / n - 1e-9)); return at.slice(1).map((b, k) => [at[k], b]) }
  for (const s of [-1, 1]) for (const [za, zb, near] of [[end, DRESSED, true], [DRESSED, 88, false], [88, z0, false]]) for (const [j0, j1] of parts(H(edge((za + zb) / 2, s), (za + zb) / 2) - (near ? HIGH : ground(edge((za + zb) / 2, s), (za + zb) / 2)))) c.patch((u, _, __, jj) => {
    const j = j0 + jj
    const z = za + (zb - za) * u, e = edge(z, s), top = H(e, z), y0 = near ? HIGH - 0.1 : ground(e, z) - 0.1, v = V[j], y = y0 + (top - y0) * v
    const env = Math.sin(Math.PI * Math.min(1, v * 1.02)) ** 0.7 * Math.min(1, (z - end) / 3) * smooth(0, 3, Math.abs(z - DRESSED) + (y > HIGH ? (y - HIGH) * 0.8 : 0)), beds = strata(y * 1.35 + z * 0.08 + 0.6 * Math.sin(z * 0.21))
    // broad flutes the water made, thin beds that stood out against it, and small scars
    const bulge = 0.9 * Math.sin(y * 0.36 + z * 0.13 + s) + 0.45 * Math.sin(y * 0.95 - z * 0.21) + 0.42 * beds + 0.2 * Math.sin(y * 2.7 + z * 0.9 + 2 * Math.sin(z * 0.37)) + 0.1 * Math.sin(y * 6.1 - z * 1.7 + 3 * Math.sin(z * 0.6)) + 0.17 * hash(Math.floor(z / 0.9 + beds) * 7 + Math.floor(y / 0.7) * 13 + s)
    return [e + s * env * Math.max(-0.35, bulge + 0.5), y, z]
  }, Math.max(8, Math.round((zb - za) / 0.62)), j1 - j0, ashlar, { flip: s < 0, orn: (i, j) => [(za + ((zb - za) * i) / Math.max(8, Math.round((zb - za) / 0.62))) / 6.4, 0.003 + 0.994 * ((V[j0 + j] - V[j0]) / (V[j1] - V[j0])), 17, s] })
  c.patch((u, v) => { const z = z0 + 14 - (z0 + 14 - end) * v, zz = Math.min(z, z0), x = P.cleftX(zz) + (u * 2 - 1) * (P.cleftHalf(zz) + 1.5 + (z > z0 ? 8 : 0)); return [x, ground(0, Math.min(z, z0)), z] }, 8, 100, land)
  // ---- the two walls the masons made of it before the door
  for (const s of [-1, 1]) {
    const A = [edge(DRESSED, s), DRESSED], B = [edge(end, s), end], f = s < 0 ? new Face(A, B) : new Face(B, A), at = (q) => (s < 0 ? f.l - q : q), way = new Way([f.xz(f.l), f.xz(0)]), y0 = ground(0, DRESSED) - 0.3
    // beside the door the great jamb of Aihole, then a guardian twice a man's height in a deep niche
    const jw = 1.5, jh = (heightOf('jamb').h * jw) / heightOf('jamb').w; f.hole(...[at(0.16), at(0.16 + jw)].sort((a, b) => a - b).flatMap((q, i) => [q, i ? 0.9 + jh : 0.9])); figure(c, 'jamb', f.at(at(0.16 + jw / 2), 0.9, -0.1), f.R, f.F, jw, sandstone, { fine: 0.03, error: 0.006 })
    { const y = 0.9, y1 = 0.9 + jh, [p, q] = [at(0.16), at(0.16 + jw)].sort((m, n) => m - n); c.quad(f.at(p, y, 0), f.at(p, y, -0.1), f.at(p, y1, -0.1), f.at(p, y1, 0), sandstone); c.quad(f.at(q, y, -0.1), f.at(q, y, 0), f.at(q, y1, 0), f.at(q, y1, -0.1), sandstone); c.quad(f.at(p, y, 0), f.at(q, y, 0), f.at(q, y, -0.1), f.at(p, y, -0.1), sandstone); c.quad(f.at(p, y1, -0.1), f.at(q, y1, -0.1), f.at(q, y1, 0), f.at(p, y1, 0), sandstone) }
    shrineNiche(c, f, at(4.35), 1.35, 1.75, s < 0 ? 'shiva' : 'harihara', { deep: 0.75, seed: s + 5, head: 'cusp', fine: 0.03, error: 0.007 })
    for (const [i, q] of [2.15, f.l - 0.5].entries()) pilaster(c, f, at(q), y0, 7.2, 0.62, 0.26, { kind: i + (s > 0 ? 1 : 0), seed: i * 3 + s })
    for (const q of [2.75, 5.95]) figure(c, STANDING_ONES[(q > 4 ? 2 : 6) + (s > 0 ? 1 : 0)], f.at(at(q), 5.45, 0.004), f.R, f.F, 0.62, sandstone, { fine: 0.045, error: 0.012 })
    run(c, way, finer(worn([[0, y0], [0.2, y0], [0.2, 0.34], [0.14, 0.38], ...round(0.06, 0.5, 0.11, -80, 80, 4), [0.03, 0.64], [0.03, 0.86], [0, 0.88]], 0.016, 1), 0.65, 0.85, 0.07), { step: 0.2, rough: 0.012, ends: false, thin: 0.006, band: { name: 'blocks', y0: 0.645, y1: 0.855 } })
    run(c, way, finer(worn([[0, 7.1], [0.14, 7.13], [0.14, 7.5], [0.26, 7.54], [0.7, 7.38, 0.012], [0.74, 7.46, 0.012], [0.6, 7.82], [0.32, 8.06], [0.2, 8.12], [0.2, 8.2], [0.1, 8.24], [0.1, 8.7], [0.24, 8.76], [0.24, 8.95], [0.05, 9.05], [0.05, HIGH], [-0.4, HIGH + 0.02]], 0.018, 1), 7.15, 7.48, 0.07), { step: 0.2, rough: 0.012, ends: false, thin: 0.008, band: [{ name: 'ganas', y0: 7.14, y1: 7.49 }, { name: 'cornice', y0: 7.56, y1: 8.08, raise: 0 }, { name: 'scroll-a', y0: 8.25, y1: 8.69, raise: 0 }] })
    f.wall(c, y0, HIGH, sandstone, { step: 1.4 })
  }
  // ---- the door and what is over it, to the height of four men; above it rock as it was
  const g = new Face([edge(end, -1), end], [edge(end, 1), end]), m = g.l / 2, h = P.RING.h, d = P.LAYOUT.doors.find((d) => d.a === 'cleft' && d.b === 'ring'), t = (end - d.p[1]) / (d.q[1] - d.p[1]), cx = d.p[0] + (d.q[0] - d.p[0]) * t, wide = d.w / 2 / Math.cos(Math.atan2(d.q[0] - d.p[0], d.p[1] - d.q[1])), q0 = Math.max(0, cx - wide - g.left[0]), q1 = Math.min(g.l, cx + wide - g.left[0]); g.hole(q0 - (q0 < 0.01 ? 1 : 0), -1, q1 + (q1 > g.l - 0.01 ? 1 : 0), h)
  cusp(c, g.at((q0 + q1) / 2, 0, 0.03), g.R, g.F, q1 - q0, h, (q1 - q0) * 0.9, h - 2.0, 0.5, sandstone, { foils: 9, rim: sandstone, both: true, y0: 3.4 })
  eave(c, g, 0.05, g.l - 0.05, h + 0.75, 0.75, { near: true, seed: 3, tall: 0.6 }); shrineNiche(c, g, m, 8.35, 1.7, 'dancer-g', { deep: 0.8, seed: 9, fine: 0.04, error: 0.01 }); for (const s of [-1, 1]) figure(c, s < 0 ? 'mother' : 'dancer-b', g.at(m + s * 1.72, 8.35, 0.004), g.R, g.F, 0.7, sandstone, { fine: 0.05, error: 0.012 })
  const over = new Way([g.xz(g.l), g.xz(0)]); for (const [y, k] of [[14.4, 0], [18.4, 1]]) run(c, over, worn([[0, y], [0.14, y + 0.03], [0.14, y + 0.42], [0.3, y + 0.46], [0.8 - k * 0.2, y + 0.3, 0.012], [0.84 - k * 0.2, y + 0.4, 0.012], [0.6 - k * 0.2, y + 0.8], [0.3, y + 1.0], [0.16, y + 1.05], [0.16, y + 1.4], [0, y + 1.46]], 0.018, 1), { step: 1.2, rough: 0.012, ends: false, band: [{ name: 'ganas', y0: y + 0.04, y1: y + 0.41 }, { name: 'scroll-b', y0: y + 1.06, y1: y + 1.39, raise: 0 }].map((b) => ({ ...b, raise: 0 })) })
  for (const s of [-1, 1]) shrineNiche(c, g, m + s * 1.05, 16.3, 0.95, s < 0 ? 'uma' : 'ganesha-j', { deep: 0.4, near: false, gable: false, head: 'flat', seed: s })
  const TOP = 20.4; g.wall(c, 0, TOP, sandstone, { step: 1.4 }); c.patch((u, v, i, j) => { const q = u * g.l, [x, , z] = g.at(q, 0), y = TOP - 0.1 + (H(x, z) - TOP + 0.1) * v, k = i === 0 || i === 8 || j === 14 ? 0 : 1; return g.at(q, y, j === 0 ? 0.06 : -k * Math.sin(Math.PI * v) * (0.3 + 0.5 * strata(y * 1.35 + q * 0.2) + 0.35 * hash(Math.floor(y / 1.1) * 7 + Math.floor(q / 1.2)))) }, 8, 14, cliff)
  // through the rock to the Ambulatory's wall
  { const L = Math.hypot(d.q[0] - d.p[0], d.q[1] - d.p[1]), u = [(d.q[0] - d.p[0]) / L, (d.q[1] - d.p[1]) / L], n = [-u[1] * (d.w / 2), u[0] * (d.w / 2)], side = (s) => { const p = [d.p[0] + s * n[0], d.p[1] + s * n[1]], k = (end - p[1]) / u[1], a = [Math.max(edge(end, -1), Math.min(edge(end, 1), p[0] + u[0] * k)), end]; return [a, meets(p, [p[0] + u[0] * L, p[1] + u[1] * L], P.RING.r1)] }, [r, l] = [side(1), side(-1)].sort((a, b) => b[0][0] - a[0][0])
    c.quad([l[0][0], ground(...l[0]), end], [r[0][0], ground(...r[0]), end], [r[1][0], 0, r[1][1]], [l[1][0], 0, l[1][1]], paving); floor(c, [l[0], r[0], r[1], l[1]], [], h, sandstone, -1)
    for (const [i, f] of [new Face(l[0], l[1]), new Face(r[1], r[0])].entries()) { f.wall(c, -0.02, h, sandstone, { step: 1.2 }); vine(c, f, f.l / 2, 0.7, h - 0.8, Math.min(0.5, f.l * 0.5), 0, i ? 'vine-c' : 'vine-a', sandstone, 0.3 * i); run(c, new Way([f.xz(f.l), f.xz(0)]), worn([[0, -0.05], [0.08, -0.05], [0.08, 0.34], [0.03, 0.42], [0, 0.5]], 0.015, 1), { step: 0.6, rough: 0.01, ends: false }) } }
}
