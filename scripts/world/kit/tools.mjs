/** What lies about where stone is worked: chisels, a mallet, wedges, a square, a frame saw, dust, and one thing made several times over from the block to the last polish. */
import { basalt, limestone, marble } from './stone.mjs'
import { cross, hash, norm } from './vec.mjs'

const iron = basalt, wood = limestone
/** Something turned or forged along a line: o: where it begins, way: along it, line: [metres along, half its thickness, and across if that is another]. */
export function rod(c, o, way, line, n = 8, mat = iron) {
  const W = norm(way), A = norm(cross(Math.abs(W[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], W)), B = cross(W, A), L = [[line[0][0], 0, 0], ...line, [line.at(-1)[0], 0, 0]]
  c.patch((_, __, i, j) => { const t = ((i + 0.5) / n) * 2 * Math.PI, [s, r, q = r] = L[j]; return [0, 1, 2].map((k) => o[k] + W[k] * s + A[k] * q * Math.cos(t) + B[k] * r * Math.sin(t)) }, n, L.length - 1, mat, { flat: n < 10 })
}
const plank = (c, x, y, z, w, h, d, turn, mat) => { const C = Math.cos(turn), S = Math.sin(turn), at = (a, b, e) => [x + a * w * C + e * d * S, y + b * h, z - a * w * S + e * d * C]; for (const [p, q, r, s] of [[[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1]], [[1, 0, -1], [-1, 0, -1], [-1, 1, -1], [1, 1, -1]], [[1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 1, 1]], [[-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1]], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]]]) c.quad(at(...p), at(...q), at(...r), at(...s), mat) }

/** Chisels side by side, a mallet leaning over them, a row of wedges and an iron square, on something level at y. */
export function kit(c, x, y, z, turn = 0, seed = 0) {
  const C = Math.cos(turn), S = Math.sin(turn), at = (a, b, h = 0) => [x + a * C + b * S, y + h, z - a * S + b * C], way = (t) => [Math.sin(turn + t), 0, Math.cos(turn + t)]
  for (let k = 0; k < 5; k++) { const l = 0.17 + 0.07 * hash(seed + k), r = 0.008 + 0.003 * hash(seed + k * 3); rod(c, at(-0.2 + k * 0.055, 0.12, r), way(Math.PI + 0.3 * (hash(seed + k * 7) - 0.5)), [[0, r * 1.25], [0.012, r * 1.35], [0.02, r], [l * 0.7, r], [l, 0.003, k % 2 ? r * 2 : 0.003]], 8) }
  rod(c, at(0.16, 0.1, 0.05), way(2.5), [[0, 0.046], [0.01, 0.054], [0.11, 0.05], [0.125, 0.04]], 14, wood); const m = at(0.16, 0.1, 0.05), w = way(2.5); rod(c, [m[0] + w[0] * 0.12, m[1] - 0.002, m[2] + w[2] * 0.12], [w[0], -0.12, w[2]], [[0, 0.015], [0.1, 0.017], [0.22, 0.014]], 8, wood)
  for (let k = 0; k < 4; k++) { const p = at(0.36 + k * 0.065, 0.02 + 0.03 * hash(seed + k)); plank(c, p[0], y, p[2], 0.018, 0.026, 0.055, turn + 0.4 * (hash(k + seed * 3) - 0.5), iron) }
  const q = at(-0.42, 0); plank(c, q[0], y, q[2], 0.018, 0.006, 0.2, turn, iron); const p = at(-0.31, 0.182); plank(c, p[0], y, p[2], 0.128, 0.0062, 0.018, turn, iron)
}
/** A saw as tall as its blade is long: two uprights, a bar between them, a cord twisted over it, the blade standing in the cut. x, z: middle; y: where the blade has got to; half: half its length. */
export function saw(c, x, y, z, half, turn) {
  const C = Math.cos(turn), S = Math.sin(turn), at = (a, h) => [x + a * C, y + h, z - a * S]
  for (const s of [-1, 1]) rod(c, at(s * half, -0.12), [0, 1, 0], [[0, 0.018, 0.028], [0.3, 0.024, 0.03], [0.62, 0.018, 0.026]], 8, wood); rod(c, at(-half, 0.26), [C, 0, -S], [[0, 0.017], [half, 0.024], [2 * half, 0.017]], 8, wood); rod(c, at(-half, 0.45), [C, 0, -S], [[0, 0.007], [2 * half, 0.007]], 6, wood); rod(c, at(0.02, 0.45), [0.12, -1, 0.05], [[-0.02, 0.008], [0.2, 0.007]], 6, wood)
  plank(c, x, y - 0.09, z, half, 0.12, 0.0025, turn, iron)
}
/** Stone dust where it fell: a low cone that runs out into the ground, a film of it in patches, and grains thinner and thinner outward. keep(x, z): whether there is ground to lie on. */
export function dust(c, x, y, z, r, mat = marble, seed = 0, high = 0.03, keep = () => true) {
  const n = 44, m = 7, R = r * 0.42, out = (t) => R * (0.84 + 0.1 * Math.sin(t * 3 + seed) + 0.05 * Math.sin(t * 7 + seed * 2)); c.patch((_, __, i, j) => { const t = (i / n) * 2 * Math.PI, k = i % n, q = j / m, e = out(t) * (1 + 0.1 * (hash(k + seed) - 0.5)) * q; return [x + e * Math.sin(t), y - 0.009 + (high + 0.009) * (1 - q) ** 1.5 * (0.88 + 0.24 * hash(k * 3 + j * 7 + seed) * Math.min(1, q * 3)), z + e * Math.cos(t)] }, n, m, mat, { normal: () => [0, 1, 0] })
  // it thins out into grains: close by the cone they lie nearly side by side, a stride away only here and there; some are splinters with a height of their own
  const flake = (X, Z, s, h, k) => { const t0 = hash(k * 7.7 + seed) * 6.28, on = (i, w) => { const t = t0 + (i / 4) * 2 * Math.PI, q = s * w * (0.55 + 0.6 * hash(k * 9 + i)); return [X + q * Math.sin(t), y + (w > 0.9 ? -0.002 : h), Z + q * Math.cos(t)] }; for (let i = 0; i < 4; i++) c.quad(on(i, 1), on((i + 1) % 4, 1), on((i + 1) % 4, 0.35), on(i, 0.35), mat); c.quad(on(0, 0.35), on(1, 0.35), on(2, 0.35), on(3, 0.35), mat) }
  const grain = (X, Z, s, k) => { const t0 = hash(k * 5.3 + seed) * 6.28, on = (i) => { const t = t0 + (i / 4) * 2 * Math.PI, q = s * (0.5 + 0.7 * hash(k * 3 + i * 1.7)); return [X + q * Math.sin(t), y + 0.0025 + 0.002 * hash(k + 0.5), Z + q * Math.cos(t)] }; c.quad(on(0), on(1), on(2), on(3), mat) }
  for (let k = 0; k < 420; k++) { const t = hash(k * 1.9 + seed * 3) * 6.28, q = out(t) * (0.9 + 1.7 * hash(k * 3.7 + seed) ** 3), X = x + q * Math.sin(t), Z = z + q * Math.cos(t), s = 0.0025 + 0.0075 * hash(k * 5.1 + seed) ** 2; if (keep(X, Z)) { if (k % 9) grain(X, Z, s, k); else flake(X, Z, s * 1.2, s * 0.9, k) } }
}
/** The same bowl on its foot five times over: the block, its corners off, the drum, the shape, and the petals. */
export function stages(c, x, y, z, apart, mat = marble) {
  const bowl = [[0, 0.13], [0.02, 0.14], [0.05, 0.13], [0.075, 0.075], [0.1, 0.07], [0.13, 0.11], [0.19, 0.175], [0.26, 0.2], [0.32, 0.196], [0.335, 0.185]], n = 48
  for (let k = 0; k < 5; k++) {
    const X = x + apart * k, t0 = 0.3 * (hash(k * 3.1) - 0.5), H = 0.34, sq = (t) => 1 / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))), oct = (t) => { const w = Math.PI / 4, q = (((t % w) + w) % w) - w / 2; return 1 / Math.cos(q) }
    const L = k < 3 ? [0, 0.02, 0.08, 0.16, 0.24, 0.32, 0.34].map((h) => [h, h > 0.33 || h < 0.01 ? 0.2 : 0.21]) : bowl, r = (t, h, q) => (k === 0 ? Math.min(1.32, sq(t)) * q * (1 + 0.03 * Math.sin(t * 7 + h * 30)) : k === 1 ? oct(t) * q * (1 + 0.012 * Math.sin(t * 9 + h * 40)) : k === 2 ? q * (0.97 + 0.012 * Math.sin(t * 24 + h * 25)) : k === 3 ? q * (1.02 + 0.006 * Math.sin(t * 30 + h * 50)) : q * (h > 0.12 && h < 0.33 ? 1 - 0.07 * Math.abs(Math.cos(t * 6)) ** 3 : 1))
    c.patch((_, __, i, j) => { const t = (i / n) * 2 * Math.PI, [h, q] = L[j], R = r(t, h, q); return [X + R * Math.sin(t + t0), y + h, z + R * Math.cos(t + t0)] }, n, L.length - 1, mat)
    const [h, q] = L.at(-1), hollow = k < 3 ? [[1, 0], [0.5, 0], [0, 0]] : [[1, 0], [0.9, 0.004], [0.8, -0.04], [0.5, -0.12], [0, -0.15]]; c.patch((_, __, i, j) => { const t = (i / n) * 2 * Math.PI, [w, d] = hollow[j], R = r(t, h, q) * w; return [X + R * Math.sin(t + t0), y + h + d, z + R * Math.cos(t + t0)] }, n, hollow.length - 1, mat, { flip: false }); void H
  }
}
