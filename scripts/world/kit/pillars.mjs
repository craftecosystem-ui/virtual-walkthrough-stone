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
/** Carved lotus set in a ceiling (looking up) or hung as a boss. */
export function lotus(c, x, y, z, r, mat) {
  for (const [R, d, n, m] of [[1, 0.0, 16, mat], [0.7, 0.10, 12, mat], [0.4, 0.20, 8, gold]]) c.patch((u, v) => { const a = u * Math.PI * 2, pet = 0.80 + 0.20 * Math.pow(Math.abs(Math.cos((a * n) / 2)), 0.6), q = r * R * v * (v > 0.55 ? pet : 1); return [x + Math.sin(a) * q, y - (d + 0.10 * Math.sin(v * Math.PI * 0.9) + 0.02) * r, z + Math.cos(a) * q] }, n * 5, 5, m, { flip: false })
}
/** A small oil bowl with a lip, burnt black within. */
export const bowl = (c, [x, y, z], mat) => c.lathe(x, z, [[0.034, y], [0.05, y + 0.012], [0.082, y + 0.05], [0.09, y + 0.075], [0.08, y + 0.078], [0.05, y + 0.045], [0.004, y + 0.036]], 12, mat)
export function lamp(c, l) {
  const [x, Y, z] = l.p
  if (l.wall) { // an arm out of the wall that bends up under the bowl, a leaf where it bends
    const [dx, dz] = [l.wall[0] - x, l.wall[1] - z], L = Math.hypot(dx, dz), D = [dx / L, dz / L], line = [[L, Y - 0.62], [0.34, Y - 0.62], [0.2, Y - 0.6], [0.08, Y - 0.52], [0.015, Y - 0.41], [0, Y - 0.3]], r = [0.03, 0.028, 0.034, 0.026, 0.022, 0.03]
    c.patch((_, v, i, j) => { const [a, y] = line[j], p = line[Math.max(0, j - 1)], q = line[Math.min(5, j + 1)], t = Math.hypot(q[0] - p[0], q[1] - p[1]), N = [-(q[1] - p[1]) / t, (q[0] - p[0]) / t], w = (i / 8) * Math.PI * 2, s = r[j] * Math.sin(w), k = r[j] * Math.cos(w), b = a + N[0] * k; return [x + D[0] * b - D[1] * s, y + N[1] * k, z + D[1] * b + D[0] * s] }, 8, 5, gold)
    return c.lathe(x, z, [[0.03, Y - 0.34], [0.06, Y - 0.3], [0.04, Y - 0.26], [0.12, Y - 0.22], [0.19, Y - 0.1], [0.17, Y - 0.07], [0.02, Y - 0.14]], 14, gold)
  }
  if (!l.hang && Y < 0.9) return c.lathe(x, z, [[0.17, 0], [0.16, 0.04], [0.08, 0.09], [0.055, 0.15], [0.09, Y - 0.32], [0.17, Y - 0.23], [0.22, Y - 0.1], [0.2, Y - 0.07], [0.02, Y - 0.14]], 20, gold) // a low bowl on its foot
  if (!l.hang) return c.lathe(x, z, [[0.2, 0], [0.16, 0.35], [0.05, 0.5], [0.05, Y - 0.82], [0.09, Y - 0.74], [0.045, Y - 0.67], [0.05, Y - 0.28], [0.12, Y - 0.22], [0.19, Y - 0.1], [0.17, Y - 0.07], [0.02, Y - 0.14]], 14, gold)
  c.lathe(x, z, [[0.012, l.hang], [0.012, Y + 0.9], [0.09, Y + 0.8], [0.03, Y + 0.65], [0.16, Y + 0.35], [0.22, Y + 0.1], [0.12, Y - 0.12], [0.05, Y - 0.35], [0.005, Y - 0.6]], 16, gold, { flip: true })
  const R = P.CHANDELIER_R; for (const dy of [-0.16]) c.patch((u, v) => { const a = u * Math.PI * 2, b = v * Math.PI * 2; return [x + Math.sin(a) * (R + 0.035 * Math.cos(b)), Y + dy + 0.035 * Math.sin(b), z + Math.cos(a) * (R + 0.035 * Math.cos(b))] }, 48, 6, gold)
  for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6, px = x + Math.sin(a) * R, pz = z + Math.cos(a) * R; c.lathe(px, pz, [[0.01, Y - 0.24], [0.05, Y - 0.14], [0.075, Y - 0.06], [0.06, Y - 0.06], [0.01, Y - 0.1]], 8, gold); if (k % 3 === 0) c.patch((u, v) => { const r = 0.2 + (R - 0.2) * u, b = v * Math.PI * 2, y = Y + 0.12 - 0.28 * Math.sin(u * Math.PI * 0.5) + 0.1 * Math.sin(u * Math.PI); return [x + Math.sin(a) * r + Math.cos(a) * 0.018 * Math.cos(b), y + 0.018 * Math.sin(b), z + Math.cos(a) * r - Math.sin(a) * 0.018 * Math.cos(b)] }, 10, 5, gold, { flip: true }) }
}
