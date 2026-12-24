/** Pillars, ceiling lotuses and the lamps that hang from them. */
import * as P from '../../../src/stone/world/plan.ts'
import { pillar as tallPillar } from '../pillar.mjs'
import { gold } from './stone.mjs'

export const plainPillar = await tallPillar({ col: 0.3, row: 0.5, error: 0.012, carve: false })
/** Square to octagon to round and back: the classic mixed-order pillar. */
export function pillar(c, x, z, top, r, mat, k, gilt = true, y0 = 0) {
  const h = top - y0
  const sq = (a) => 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), oc = (a) => { const q = ((a % (Math.PI / 4)) + Math.PI / 4) % (Math.PI / 4) - Math.PI / 8; return Math.cos(Math.PI / 8) / Math.cos(q) }
  const prof = [[1.28, 0, 0], [1.28, 0.5 * k, 0], [1.12, 0.62 * k, 0], [1.12, 0.3 * h, 0], [1.06, 0.315 * h, 1], [1.02, 0.52 * h, 1], [1.12, 0.53 * h, 2], [1.12, 0.56 * h, 2], [0.98, 0.57 * h, 2], [0.94, 0.78 * h, 2], [1.2, 0.81 * h, 2], [1.36, 0.85 * h, 2], [1.1, 0.885 * h, 2], [1.5, 0.9 * h, 0], [1.5, 0.94 * h, 0], [1.9, 0.955 * h, 0], [1.9, h, 0]]
  c.lathe(x, z, prof.map(([a, y]) => [a * r, y0 + y]), 16, mat, { flat: true, step: h > 5 ? 0.8 : 0, rad: (a, j) => [sq, oc, () => 1][prof[j][2]](a) })
  if (gilt) for (const [y, q] of [[0.545, 1.135], [0.83, 1.31]]) c.lathe(x, z, [[q * r, y0 + y * h - 0.05], [q * r + 0.03, y0 + y * h - 0.02], [q * r + 0.03, y0 + y * h + 0.03], [q * r, y0 + y * h + 0.06]], 20, gold)
}
/** Carved lotus set in a ceiling (looking up) or hung as a boss. `thin`: how far its stone may stray, in metres, for one that hangs high. */
export function lotus(c, x, y, z, r, mat, thin = 0) {
  for (const [R, d, n, m] of [[1, 0.0, 16, mat], [0.7, 0.10, 12, mat], [0.4, 0.20, 8, gold]]) c.patch((u, v) => { const a = u * Math.PI * 2, pet = 0.80 + 0.20 * Math.pow(Math.abs(Math.cos((a * n) / 2)), 0.6), q = r * R * v * (v > 0.55 ? pet : 1); return [x + Math.sin(a) * q, y - (d + 0.10 * Math.sin(v * Math.PI * 0.9) + 0.02) * r, z + Math.cos(a) * q] }, n * 5, 5, m, { flip: false, thin })
}
/** A small oil bowl with a lip, burnt black within. */
export const bowl = (c, [x, y, z], mat) => c.lathe(x, z, [[0.034, y], [0.05, y + 0.012], [0.082, y + 0.05], [0.09, y + 0.075], [0.08, y + 0.078], [0.05, y + 0.045], [0.004, y + 0.036]], 12, mat)
/** A line of a turned thing, its bends drawn as a hand would draw them: three points between every two, but a corner stays where two points lie within 6 mm. */
const eased = (l, n = 3) => { const out = [l[0]]; for (let k = 1; k < l.length; k++) { const A = l[Math.max(0, k - 2)], B = l[k - 1], C = l[k], D = l[Math.min(l.length - 1, k + 1)], far = Math.hypot(C[0] - B[0], C[1] - B[1]), near = far < 0.006, m = near ? 1 : n, slope = (P, Q) => { const e = [Q[0] - P[0], Q[1] - P[1]], w = far / (Math.hypot(...e) || 1); return e.map((q) => q * w) }, U = slope(A, C), V = slope(B, D); for (let i = 1; i <= m; i++) { const t = i / m; out.push(near ? C : [0, 1].map((q) => { const u = U[q], v = V[q], d = C[q] - B[q]; return B[q] + u * t + (3 * d - 2 * u - v) * t * t + (u + v - 2 * d) * t ** 3 })) } } return out }
/**
 * A small pillar turned on the lathe, for the frame of a shrine: a pot with leaves round its belly for a foot, a shaft with ribs, a girdle, a cushion under the capital.
 * Three kinds, which differ in shaft and girdle.
 */
export function turnedPost(c, x, z, y0, y1, r, mat, kind = 0) {
  const t = y1 - y0, h = (q) => y0 + q, mid = t * 0.55, girdle = kind === 1 ? [[0.62, mid - 0.09], [0.86, mid - 0.075], [0.9, mid - 0.055], [0.8, mid - 0.035], [0.98, mid], [0.8, mid + 0.035], [0.9, mid + 0.055], [0.86, mid + 0.075], [0.6, mid + 0.09]] : [[0.63, mid - 0.05], [0.8, mid - 0.034], [0.84, mid - 0.018], [0.7, mid], [0.84, mid + 0.018], [0.8, mid + 0.034], [0.61, mid + 0.05]]
  const line = eased([[1.0, 0], [1.04, 0.014], [1.0, 0.03], [0.8, 0.045], [0.86, 0.07], [1.02, 0.12], [1.08, 0.17], [1.0, 0.22], [0.78, 0.262], [0.66, 0.285], [0.84, 0.3], [0.88, 0.315], [0.82, 0.33], [0.68, 0.35], [0.66, 0.4], ...girdle, [0.58, t - 0.36], [0.74, t - 0.345], [0.78, t - 0.33], [0.72, t - 0.315], [0.58, t - 0.3], [0.7, t - 0.27], [0.98, t - 0.225], [1.1, t - 0.18], [1.02, t - 0.135], [0.76, t - 0.108], [0.72, t - 0.098], [0.9, t - 0.085], [1.12, t - 0.05], [1.16, t - 0.03], [1.16, t]].map(([a, y]) => [a * r, h(y)]), 2)
  // ribs on the cushion, leaves on the pot, and on two of the three kinds channels down the shaft
  const cut = line.map(([, y]) => { const q = y - y0, near = (a, b) => Math.max(0, Math.min(1, (q - a) / 0.03, (b - q) / 0.03)); return [near(0.08, 0.25), near(t - 0.265, t - 0.115), kind === 2 ? 0 : Math.max(near(0.36, mid - 0.1), near(mid + 0.1, t - 0.365))] })
  c.lathe(x, z, line, 48, mat, { rad: (a, j) => 1 - 0.09 * cut[j][0] * (1 - Math.abs(Math.cos(a * 4))) - 0.08 * cut[j][1] * (1 - Math.abs(Math.cos(a * 8))) - 0.07 * cut[j][2] * (1 - Math.abs(Math.sin(a * 8))) })
}
/** The bowl of a lamp, its lip at Y - 0.07, and the ring it sits in. */
const cup = (Y) => [[0.03, Y - 0.32], [0.046, Y - 0.306], [0.05, Y - 0.294], [0.043, Y - 0.281], [0.07, Y - 0.266], [0.118, Y - 0.234], [0.158, Y - 0.188], [0.182, Y - 0.138], [0.19, Y - 0.1], [0.197, Y - 0.086], [0.194, Y - 0.073], [0.182, Y - 0.071], [0.166, Y - 0.092], [0.12, Y - 0.124], [0.02, Y - 0.14]]
/** Cast and turned brass: a stand with its foot and rings, an arm out of the wall, or a crown of twelve lights on a chain. */
export function lamp(c, l) {
  const [x, Y, z] = l.p
  if (l.wall) { // an arm out of the wall that bends up under the bowl, a plate where it is let in
    const [dx, dz] = [l.wall[0] - x, l.wall[1] - z], L = Math.hypot(dx, dz), D = [dx / L, dz / L], line = eased([[L, Y - 0.62], [0.36, Y - 0.63], [0.2, Y - 0.6], [0.08, Y - 0.52], [0.015, Y - 0.41], [0, Y - 0.3]], 4), n = line.length - 1
    c.patch((_, v, i, j) => { const [a, y] = line[j], p = line[Math.max(0, j - 1)], q = line[Math.min(n, j + 1)], t = Math.hypot(q[0] - p[0], q[1] - p[1]), N = [-(q[1] - p[1]) / t, (q[0] - p[0]) / t], w = (i / 12) * Math.PI * 2, o = 0.026 + 0.009 * Math.exp(-(((j - n * 0.4) / 0.9) ** 2)) + 0.05 * Math.max(0, 1 - j / 1.2), s = o * Math.sin(w), k = o * Math.cos(w), b = a + N[0] * k; return [x + D[0] * b - D[1] * s, y + N[1] * k, z + D[1] * b + D[0] * s] }, 12, n, gold, { ring: true })
    return c.lathe(x, z, eased([[0.026, Y - 0.36], [0.05, Y - 0.345], [0.03, Y - 0.33], ...cup(Y)], 2), 22, gold)
  }
  if (!l.hang && Y < 0.9) return c.lathe(x, z, [[0.17, 0], [0.16, 0.04], [0.08, 0.09], [0.055, 0.15], [0.09, Y - 0.32], [0.17, Y - 0.23], [0.22, Y - 0.1], [0.2, Y - 0.07], [0.02, Y - 0.14]], 20, gold) // a low bowl on its foot
  if (!l.hang) { const m = Math.min(1, (Y - 0.88) / 0.5), up = (h) => h * m; return c.lathe(x, z, eased([[0.2, 0], [0.205, up(0.012)], [0.2, up(0.03)], [0.172, up(0.042)], [0.166, up(0.056)], [0.174, up(0.07)], [0.166, up(0.086)], [0.13, up(0.112)], [0.09, up(0.17)], [0.062, up(0.25)], [0.048, up(0.34)], [0.046, up(0.36)], [0.066, up(0.373)], [0.074, up(0.39)], [0.066, up(0.407)], [0.044, up(0.42)], [0.036, up(0.46)], [0.031, Y - 0.86], [0.05, Y - 0.846], [0.056, Y - 0.83], [0.05, Y - 0.814], [0.034, Y - 0.8], [0.06, Y - 0.772], [0.083, Y - 0.742], [0.086, Y - 0.724], [0.076, Y - 0.698], [0.046, Y - 0.664], [0.033, Y - 0.65], [0.048, Y - 0.637], [0.033, Y - 0.623], [0.03, Y - 0.5], ...cup(Y)], 2), 22, gold) }
  c.lathe(x, z, [[0.012, l.hang], [0.012, Y + 0.9], [0.09, Y + 0.8], [0.03, Y + 0.65], [0.16, Y + 0.35], [0.22, Y + 0.1], [0.12, Y - 0.12], [0.05, Y - 0.35], [0.005, Y - 0.6]], 16, gold, { flip: true })
  const R = P.CHANDELIER_R; for (const dy of [-0.16]) c.patch((u, v) => { const a = u * Math.PI * 2, b = v * Math.PI * 2; return [x + Math.sin(a) * (R + 0.035 * Math.cos(b)), Y + dy + 0.035 * Math.sin(b), z + Math.cos(a) * (R + 0.035 * Math.cos(b))] }, 48, 6, gold)
  for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6, px = x + Math.sin(a) * R, pz = z + Math.cos(a) * R; c.lathe(px, pz, [[0.01, Y - 0.24], [0.05, Y - 0.14], [0.075, Y - 0.06], [0.06, Y - 0.06], [0.01, Y - 0.1]], 8, gold); if (k % 3 === 0) c.patch((u, v) => { const r = 0.2 + (R - 0.2) * u, b = v * Math.PI * 2, y = Y + 0.12 - 0.28 * Math.sin(u * Math.PI * 0.5) + 0.1 * Math.sin(u * Math.PI); return [x + Math.sin(a) * r + Math.cos(a) * 0.018 * Math.cos(b), y + 0.018 * Math.sin(b), z + Math.cos(a) * r - Math.sin(a) * 0.018 * Math.cos(b)] }, 10, 5, gold, { flip: true }) }
}
