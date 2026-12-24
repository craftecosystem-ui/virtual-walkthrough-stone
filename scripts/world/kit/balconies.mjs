/** What hangs on a wall or stands on a roof: balconies, kiosks, domes, brackets, merlons. */
import { arch, cusp } from './arches.mjs'
import { gold, marble, sandstone } from './stone.mjs'

/** Bulbous dome with a lotus foot and a gilt finial. */
export function onion(c, x, y, z, r, mat, seg = 24) {
  c.lathe(x, z, [[1.0, 0], [1.06, 0.1], [1.04, 0.35], [0.95, 0.62], [0.76, 0.9], [0.5, 1.12], [0.24, 1.28], [0.1, 1.38]].map(([a, b]) => [a * r, y + b * r]), seg, mat, { rad: (a) => 1 + 0.018 * Math.cos(a * 12) })
  c.lathe(x, z, [[0.1, 1.36], [0.2, 1.44], [0.09, 1.52], [0.14, 1.62], [0.05, 1.72], [0.008, 2.05]].map(([a, b]) => [a * r, y + b * r]), 10, gold)
}
/** Domed kiosk on slender pillars. */
export function chhatri(c, x, y, z, r, mat, dome = marble, sides = 4, even = false) {
  c.lathe(x, z, [[r * 1.32, y], [r * 1.32, y + 0.25], [r * 1.22, y + 0.3], [0, y + 0.3]], sides === 4 ? 4 : sides, mat, { flat: true, a0: Math.PI / sides, a1: Math.PI * 2 + Math.PI / sides, rad: () => (sides === 4 ? 1.35 : 1.05) })
  const h = r * 2.1
  for (let k = 0; k < sides; k++) { const a = (k / sides) * Math.PI * 2 + Math.PI / sides, R = r * (sides === 4 ? 1.34 : 1); c.lathe(x + Math.sin(a) * R, z + Math.cos(a) * R, [[0.14, 0.3], [0.14, 0.5], [0.09, 0.56], [0.08, h * 0.8], [0.13, h * 0.86], [0.16, h]].map(([q, b]) => [q * r * 0.75, y + b]), 8, mat) }
  for (let k = 0; k < sides; k++) { const a = ((k + 0.5) / sides) * Math.PI * 2 + Math.PI / sides, R = r * (sides === 4 ? 1.34 : 1), half = R * Math.sin(Math.PI / sides), ap = R * Math.cos(Math.PI / sides) + 0.05 * r, F = [Math.sin(a), Math.cos(a)], T = [F[1], -F[0]]; cusp(c, [x + F[0] * ap, y, z + F[1] * ap], T, F, half * 2, h, half * 2 - r * 0.3, h * 0.6, r * 0.1, mat, { foils: 5, rim: -1, y0: h * 0.52, both: true, even }) }
  c.patch((u, v) => { const a = u * Math.PI * 2, q = r * (sides === 4 ? 1.9 : 1.46) * v; return [x + Math.sin(a) * q, y + h - r * 0.1 * v, z + Math.cos(a) * q] }, sides === 4 ? 8 : 16, 3, mat) // ceiling
  c.lathe(x, z, [[r * 0.98, y + h + r * 0.4], [r * 1.05, y + h + r * 0.46], [r * 0.98, y + h + r * 0.52]], 24, gold)
  c.lathe(x, z, [[r * 0.9, y + h], [r * 1.45, y + h - r * 0.12], [r * 1.5, y + h - r * 0.04], [r * 1.05, y + h + r * 0.2], [r * 1.0, y + h + r * 0.45]], sides === 4 ? 4 : sides * 2, mat, { flat: true, a0: Math.PI / 4, a1: Math.PI * 2.25, rad: () => (sides === 4 ? 1.3 : 1) })
  onion(c, x, y + h + r * 0.42, z, r * 0.98, dome)
}
/** S-curved bracket: o = wall point at its top. */
export function corbel(c, o, T, F, hw, h, d, mat) {
  const pr = [[0.02, -1], [0.16, -0.94], [0.24, -0.74], [0.3, -0.5], [0.55, -0.4], [0.68, -0.22], [0.98, -0.12], [1, 0]], at = (x, q, k) => [o[0] + T[0] * x + F[0] * q[0] * d * k, o[1] + q[1] * h, o[2] + T[1] * x + F[1] * q[0] * d * k], n = pr.length - 1
  c.patch((u, v, i, j) => at((u * 2 - 1) * hw, pr[j], 1), 1, n, mat, { flip: T[0] * F[1] - T[1] * F[0] < 0 })
  for (const s of [-1, 1]) c.patch((u, v, i, j) => at(s * hw, pr[j], s > 0 ? 1 - u : u), 1, n, mat, { flip: T[0] * F[1] - T[1] * F[0] < 0 })
}
/** Pointed merlon of a palace parapet. */
export function merlon(c, o, T, F, w, h, t, mat) {
  const pr = [[1, 0], [1, 0.42], [0.86, 0.6], [0.5, 0.8], [0.2, 0.9], [0.04, 1]], fl = T[0] * F[1] - T[1] * F[0] < 0, at = (x, y, d) => [o[0] + T[0] * x + F[0] * d, o[1] + y, o[2] + T[1] * x + F[1] * d]
  c.patch((u, v, i, j) => at((u - 0.5) * w * pr[j][0], pr[j][1] * h, 0), 2, 5, mat, { flip: fl }); c.patch((u, v, i, j) => at((0.5 - u) * w * pr[j][0], pr[j][1] * h, -t), 2, 5, mat, { flip: fl })
  for (const s of [-1, 1]) c.patch((u, v, i, j) => at(s * 0.5 * w * pr[j][0], pr[j][1] * h, s > 0 ? -t * u : -t * (1 - u)), 1, 5, mat, { flip: fl })
}
/** Jharokha: a carved balcony window hung on a wall. */
export function jharokha(c, o, T, F, s, mat) {
  const B = (x0, x1, y0, y1, d0, d1, m) => { const P = (x, y, d) => [o[0] + T[0] * x + F[0] * d, o[1] + y, o[2] + T[1] * x + F[1] * d]
    c.quad(P(x0, y0, d1), P(x0, y1, d1), P(x1, y1, d1), P(x1, y0, d1), m, true); c.quad(P(x0, y1, d0), P(x1, y1, d0), P(x1, y1, d1), P(x0, y1, d1), m, true); c.quad(P(x0, y0, d0), P(x0, y0, d1), P(x1, y0, d1), P(x1, y0, d0), m, true); c.quad(P(x0, y0, d0), P(x0, y1, d0), P(x0, y1, d1), P(x0, y0, d1), m, true); c.quad(P(x1, y0, d1), P(x1, y1, d1), P(x1, y1, d0), P(x1, y0, d0), m, true) }
  for (const [k, w] of [0.5, 0.8, 1.15, 1.5].entries()) B(-w * s, w * s, (-1.0 + k * 0.25) * s, (-0.75 + k * 0.25) * s, -0.4, (0.25 + k * 0.28) * s, mat)
  B(-1.6 * s, 1.6 * s, 0, 0.12 * s, -0.4, 1.2 * s, mat); B(-1.5 * s, 1.5 * s, 0.12 * s, 0.75 * s, 0.98 * s, 1.1 * s, mat)
  for (const x of [-1.42, -0.5, 0.5, 1.42]) c.lathe(o[0] + T[0] * x * s + F[0] * 1.04 * s, o[2] + T[1] * x * s + F[1] * 1.04 * s, [[0.09, 0.7], [0.07, 0.85], [0.06, 1.9], [0.1, 2.0], [0.12, 2.15]].map(([q, y]) => [q * s, o[1] + y * s]), 8, mat)
  for (const x of [-0.96, 0, 0.96]) cusp(c, [o[0] + T[0] * x * s + F[0] * 1.06 * s, o[1] + 1.35 * s, o[2] + T[1] * x * s + F[1] * 1.06 * s], T, F, 0.92 * s, 0.86 * s, 0.76 * s, 0.32 * s, 0.1, mat, { foils: 5, rim: -1, y0: 0.1 * s })
  // brackets under the floor and the eave, a pierced screen in the parapet
  for (const x of [-1.2, -0.4, 0.4, 1.2]) corbel(c, [o[0] + T[0] * x * s, o[1], o[2] + T[1] * x * s], T, F, 0.16 * s, 1.1 * s, 0.9 * s, mat)
  for (const x of [-1.42, -0.5, 0.5, 1.42]) corbel(c, [o[0] + T[0] * x * s + F[0] * 1.02 * s, o[1] + 2.16 * s, o[2] + T[1] * x * s + F[1] * 1.02 * s], T, F, 0.09 * s, 0.42 * s, 0.4 * s, mat)
  for (let k = 0; k < 9; k++) { const x = -1.32 + k * 0.33; B((x - 0.11) * s, (x + 0.11) * s, 0.24 * s, 0.62 * s, 1.09 * s, 1.14 * s, mat) }
  // the drooping Bengal roof, ribbed
  const at = (x, y, d) => [o[0] + T[0] * x * s + F[0] * d * s, o[1] + y * s, o[2] + T[1] * x * s + F[1] * d * s], arch = (x) => 0.62 * (1 - Math.abs(x / 1.9) ** 2.1)
  c.patch((u, v) => { const x = -1.9 + 3.8 * u, d = 1.62 - 1.62 * v; return at(x, 2.16 + arch(x) + 0.62 * Math.sin(v * Math.PI * 0.5) + 0.018 * Math.cos(u * 60), d) }, 40, 6, mat)
  c.patch((u, v) => { const x = -1.9 + 3.8 * u; return at(x, 2.02 + arch(x) * (0.3 + 0.7 * v) + 0.14 * v, 1.62) }, 24, 2, mat)
  c.patch((u, v) => { const x = -1.9 + 3.8 * u; return at(x, 2.02 + arch(x) * 0.3, 1.62 * v) }, 16, 1, mat)
  for (const sg of [-1, 1]) c.patch((u, v) => at(sg * 1.9, 2.02 + 0.14 * v + 0.62 * v * Math.sin(u * Math.PI * 0.5), sg > 0 ? 1.62 * (1 - u) : 1.62 * u), 6, 1, mat)
  for (const x of [-0.8, 0, 0.8]) { const q = at(x, 2.78 + arch(x), 0.35); c.lathe(q[0], q[2], [[0.10, 0], [0.13, 0.06], [0.05, 0.12], [0.08, 0.2], [0.03, 0.27], [0.004, 0.42]].map(([a, b]) => [a * s, q[1] + b * s]), 10, gold) }
}
export function shrine(c, x, y, z, s, h) { const q = 0.95 * s; c.poly(x, z, [[q, q], [q, -q], [-q, -q], [-q, q]], [[1, y], [1, y + h * 0.35], [1.12, y + h * 0.42], [0.8, y + h * 0.55], [0.75, y + h * 0.75], [0.35, y + h * 0.95], [0.05, y + h * 1.05]], sandstone, 1.6) }
