/** The pattern wall of a workshop: a smooth pale ground on which the master sets out the work. Lines in red ochre, a first sketch, a lotus carved to the half beside one that is finished. */
import { limestone, sandstone } from './stone.mjs'
import { MARKS } from '../pillar.mjs'
import { hash } from './vec.mjs'

const handed = (S, a, b) => { const o = S(a, b, 0), u = S(a + 0.1, b, 0).map((v, k) => v - o[k]), v = S(a, b + 0.1, 0).map((x, k) => x - o[k]), w = S(a, b, 0.1).map((x, k) => x - o[k]); return (u[1] * v[2] - u[2] * v[1]) * w[0] + (u[2] * v[0] - u[0] * v[2]) * w[1] + (u[0] * v[1] - u[1] * v[0]) * w[2] < 0 }
const arc = (x, y, r, a0, a1, n = 40, tall = 1) => Array.from({ length: n + 1 }, (_, i) => { const t = a0 + ((a1 - a0) * i) / n; return [x + r * Math.sin(t), y + r * tall * Math.cos(t)] })
/** Its place on the sheet of tool marks: above the pick's, where shaders.ts paints red ochre. */
const OCHRE = [0.5, 1.8, MARKS, 1]
/** A line of ochre drawn by hand: a little unsteady, thicker and thinner, worn away here and there. */
export function ink(f, line, d, wide = 0.009, seed = 0, gone = 0.08) {
  const P = line.length > 2 ? line : Array.from({ length: 13 }, (_, i) => [0, 1].map((k) => line[0][k] + ((line[1][k] - line[0][k]) * i) / 12)), n = P.length - 1
  const side = (i) => { const p = P[Math.max(0, i - 1)], q = P[Math.min(n, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l] }
  f.c.patch((_, __, i, j) => { const s = side(i), w = (j - 0.5) * 1.5 * Math.max(0.0062, wide) * (0.65 + 0.6 * hash(i * 1.7 + seed)) + 0.0022 * Math.sin(i * 1.3 + seed * 5); return f.S(P[i][0] + s[0] * w, P[i][1] + s[1] * w, d) }, n, 1, sandstone, { orn: () => OCHRE, normal: () => f.faces([P[0][0], P[0][1], d], [0, 0, 1]), skip: (i) => hash(i * 3.3 + seed * 7.1) < gone })
}
/** The three rows of an open lotus: from, to (shares of its radius), how far out, how many. */
const ROWS = [[0.62, 1, 0.006, 12], [0.34, 0.7, 0.036, 12], [0.12, 0.42, 0.062, 8]]
/** A lotus of radius R. `done(angle)`: whether the chisel has been there; the rest of it is only drawn, or stands as a rough boss (`boss`). */
function lotus(f, x, y, R, d, { done = () => true, boss = false, seed = 0 } = {}) {
  const flip = handed(f.S, x, y), c = f.c
  for (const [i, [a0, a1, e, n]] of ROWS.entries()) for (let k = 0; k < n; k++) {
    const mid = ((k + (i % 2) / 2 + 0.25) / n) * 2 * Math.PI, half = Math.PI / n, w = (t) => Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.78)) ** 0.6 * 0.96
    if (done(mid)) c.patch((u, v) => { const s = (u - 0.5) * 2, a = mid + s * half * w(v), r = R * (a0 + (a1 - a0) * v); return f.S(x + Math.sin(a) * r, y + Math.cos(a) * r, d + e + 0.075 * R * (1 - s * s) * (0.5 + v * 0.5) - (v === 1 ? 0.02 : 0)) }, 6, 6, sandstone, { flip })
    else if (!boss || i === 0) ink(f, Array.from({ length: 17 }, (_, q) => { const s = q < 9 ? -1 : 1, v = q < 9 ? q / 8 : (16 - q) / 8, a = mid + s * half * w(v), r = R * (a0 + (a1 - a0) * v); return [x + Math.sin(a) * r, y + Math.cos(a) * r] }), d + 0.008 + i * 0.003, 0.007, seed + i * 20 + k, 0.05)
  }
  if (done(1) || done(-1)) c.patch((u, v) => { const a = 2 * Math.PI * u, t = v; return f.S(x + Math.sin(a) * R * 0.17 * t, y + Math.cos(a) * R * 0.17 * t, d + 0.09 + 0.05 * R * Math.sqrt(Math.max(0, 1 - t * t)) - (t === 1 ? 0.09 : 0)) }, 20, 5, sandstone, { flip })
  if (boss) c.patch((u, v) => { const a = Math.PI + Math.PI * u, r = R * 0.72 * v; return f.S(x + Math.sin(a) * r, y + Math.cos(a) * r, d - 0.004 + (v > 0.98 ? 0 : (0.03 + 0.012 * hash(Math.round(u * 14) * 3 + Math.round(v * 6))))) }, 14, 6, sandstone, { flip })
  for (const r of [0.34, 0.7, 1.06]) ink(f, arc(x, y, R * r, 0, 2 * Math.PI, 48), d + (done(1) && done(-1) ? (r > 1 ? 0.005 : -0.02) : 0.005), 0.005, seed + r * 9, 0.12)
}
const mist = (x, y, k) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), h = (p, q) => hash((i + p) * 7.31 + (j + q) * 3.17 + k); return (h(0, 0) * (1 - s) + h(1, 0) * s) * (1 - t) + (h(0, 1) * (1 - s) + h(1, 1) * s) * t }
/** A thin wash of lime over the picked stone: gone along the borders, where hands and tools reached, and in spots; the strokes of the pick show through it. */
function wash(f, a0, b0, a1, b1, d) {
  const nu = Math.round((a1 - a0) / 0.036), nv = Math.round((b1 - b0) / 0.036), flip = handed(f.S, a0, b0), gone = new Set()
  /** Above nought the lime is gone. */
  const worn_ = (x, y) => { const m = Math.min(x - a0, a1 - x, (y - b0) * 0.7, b1 - y), hand = Math.max(0, 1 - Math.abs(y - b0 - 0.75) / 0.55) * 0.2; return 0.56 * mist(x * 3.1, y * 2.7, 1) + 0.32 * mist(x * 9, y * 8, 5) + 0.12 * mist(x * 24, y * 22, 9) - (0.7 - hand - 0.5 * Math.max(0, 1 - m / 0.32)) }
  const P = new Map(), at = (i, j) => { // points near the end of the lime are drawn onto its line, so that it runs as plaster breaks and not along the net
    const key = i * 1000 + j; let p = P.get(key); if (p) return p
    let x = a0 + ((a1 - a0) * i) / nu, y = b0 + ((b1 - b0) * j) / nv; if (i && j && i < nu && j < nv) { const X = x, Y = y; for (let k = 0; k < 3; k++) { const g = worn_(x, y), u = (worn_(x + 0.004, y) - g) / 0.004, v = (worn_(x, y + 0.004) - g) / 0.004, l = u * u + v * v; if (l < 1e-3) break; const q = Math.max(-0.02, Math.min(0.02, g / Math.sqrt(l))) / Math.sqrt(l); x -= u * q; y -= v * q } const l = Math.hypot(x - X, y - Y), near = l < 0.0175 && Math.abs(worn_(x, y)) < 0.01; if (!near) { x = X; y = Y } }
    P.set(key, (p = [x, y])); return p
  }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; if (worn_((q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4) > 0) gone.add(i * 1000 + j) }
  for (const [mat, bare] of [[limestone, false], [sandstone, true]]) f.c.patch((_, __, i, j) => f.S(...at(i, j), d), nu, nv, mat, { flip, skip: (i, j) => gone.has(i * 1000 + j) !== bare, orn: (i, j) => { const [x, y] = at(i, j); return [x / 3.2, Math.min(0.998, Math.max(0.002, (y - b0) / (b1 - b0))), 28, flip ? -1 : 1] } })
}
/** The whole wall between a0, b0 and a1, b1, its ground at depth d. */
export function patternWall(f, a0, b0, a1, b1, d) {
  const x = (a0 + a1) / 2, w = a1 - a0, g = d + 0.005, h = d + 0.008, q = d + 0.011; wash(f, a0 - 0.02, b0 - 0.02, a1 + 0.02, b1 + 0.02, d)
  // below: drawn, carved to the half, finished
  const R = Math.min(0.46, w / 6 - 0.06), y = b0 + R + 0.22; lotus(f, x - w / 3, y, R, d, { done: () => false, seed: 1 }); lotus(f, x, y, R, d, { done: (a) => Math.sin(a) > -0.05, boss: true, seed: 2 }); lotus(f, x + w / 3, y, R, d, { seed: 3 })
  // above: a window like those of the great hall set out with cord and compass, a pillar to either side, the second hardly begun
  const Y = y + R + 0.2, T = b1 - 0.12, r = Math.min(0.88, (T - Y) * 0.36), C = T - r * 1.22; ink(f, [[x, Y], [x, b1 - 0.05]], g, 0.004, 4); for (const [v, k] of [[Y + 0.02, 5], [C, 6], [C + r, 7]]) ink(f, [[a0 + 0.08, v], [a1 - 0.08, v]], g, 0.004, k); for (const s of [-1, 1]) for (const k of [0.5, 1]) ink(f, [[x + s * r * k, Y], [x + s * r * k, C + r * 0.9]], g, 0.004, 8 + k * 2 + s)
  for (const [k, e] of [1, 0.86, 0.62].entries()) { const p = arc(x, C, r * e, -2.2, 2.2, 44); for (const t of p) t[1] += 0.2 * r * e * Math.max(0, 1 - Math.abs(t[0] - x) / (r * e * 0.42)) ** 2; ink(f, p, h, k ? 0.008 : 0.012, 12 + k) }
  ink(f, arc(x, C, 0.05, 0, 2 * Math.PI, 14), q, 0.005, 16); for (const s of [-1, 1]) ink(f, [[x + s * r * 0.81, C - r * 0.59], [x + s * r * 0.81, Y + 0.02]], h, 0.012, 17 + s)
  for (let k = 1; k < 8; k++) { const t = -1.9 + (3.8 * k) / 8; ink(f, [[x + Math.sin(t) * r * 0.64, C + Math.cos(t) * r * 0.64], [x + Math.sin(t) * r * 0.84, C + Math.cos(t) * r * 0.84]], h, 0.006, 20 + k) }
  const L = T - Y, S = [[0, 0.17], [0.06, 0.17], [0.07, 0.14], [0.12, 0.14], [0.14, 0.09], [0.2, 0.15], [0.27, 0.17], [0.33, 0.11], [0.35, 0.09], [0.7, 0.08], [0.72, 0.1], [0.76, 0.15], [0.82, 0.13], [0.84, 0.17], [0.9, 0.19], [0.92, 0.22], [1, 0.22]]
  for (const [s, upTo] of [[-1, 17], [1, 9]]) { const X = x + s * (r + (w / 2 - r) * 0.56); ink(f, [[X, Y], [X, T]], g, 0.004, 30 + s); for (const e of [-1, 1]) if (s < 0 || e < 0) ink(f, S.slice(0, upTo).map(([v, u]) => [X + e * u * 1.1, Y + v * L]), h, 0.01, 33 + s * 2 + e, 0.03); for (const v of s < 0 ? [0.06, 0.14, 0.35, 0.7, 0.84, 0.92] : [0.06, 0.14]) ink(f, [[X - 0.2, Y + v * L], [X + 0.2, Y + v * L]], q, 0.006, 40 + v * 9 + s) }
}
