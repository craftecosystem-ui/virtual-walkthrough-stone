/** What the quarrymen left on the walls over the visitors' heads: sockets for the beams of their platforms, grooves worn by the ropes, a niche begun and given up, and their marks. */
import { ink } from './pattern.mjs'
import { hash, noise } from './vec.mjs'

const E = 0.008, edge = (p, q) => [p - 0.045, p - E, p + E, q - E, q + E, q + 0.045]
/** A square socket, its floor uneven and its sill worn down by the beam. x: its middle, y: its foot. */
export const socket = (x, y, w, h, deep) => ({ on: [x - w / 2, y, x + w / 2, y + h], deep: (a, b) => deep * (0.9 + 0.2 * noise(a * 9, b * 9, 5)), us: edge(x - w / 2, x + w / 2), vs: edge(y, y + h) })
/** A groove a rope has worn, from an edge at y1 down to y0, where it dies out. */
export const groove = (x, y0, y1, r, deep) => ({ on: [x - r, y0, x + r, y1], deep: (a, b) => deep * Math.sqrt(Math.max(0, 1 - ((a - x) / r) ** 2)) * Math.min(1, ((b - y0) / (y1 - y0)) * 1.6) ** 1.5, us: [-1.5, -1, -0.8, -0.45, 0, 0.45, 0.8, 1, 1.5].map((q) => x + q * r), vs: [0.2, 0.4, 0.62, 1].map((q) => y0 + (y1 - y0) * q) })
/** A niche given up: a trench round it on three sides, the first of the rock within taken out from above, the rest standing as it was. */
export function begun(x, y, w, h, deep) {
  const T = 0.13, a0 = x - w / 2, a1 = x + w / 2, b1 = y + h, own = (p, q, n) => Array.from({ length: n - 1 }, (_, k) => p + ((q - p) * (k + 1)) / n)
  return {
    on: [a0, y, a1, b1], us: [...edge(a0, a1), a0 + T - E, a0 + T + E, a1 - T - E, a1 - T + E, ...own(a0 + T + 0.03, a1 - T - 0.03, 9)], vs: [...edge(y, b1), b1 - T - E, b1 - T + E, ...own(y + 0.06, b1 - T - 0.03, 15)],
    deep: (a, b) => { const ends = Math.min(1, (b - y) / 0.45), rag = b1 - h * 0.42 + 0.16 * Math.sin(a * 5 + 1) + 0.2 * (noise(a * 6, 2, 3) - 0.5), bits = noise(a * 8, b * 8, 7); if (a < a0 + T || a > a1 - T || b > b1 - T) return deep * (0.35 + 0.65 * ends) * (0.92 + 0.16 * bits); return b > rag ? deep * Math.min(0.85, 0.3 + (b - rag) * 1.5) * (0.75 + 0.5 * bits) : 0 }
  }
}
const ring = (r, n = 16, a0 = 0, a1 = 2 * Math.PI) => Array.from({ length: n + 1 }, (_, k) => { const t = a0 + ((a1 - a0) * k) / n; return [r * Math.sin(t), r * Math.cos(t)] })
/** Marks by which a man was paid for his blocks, in shares of their height: an arrow, a ladder, a bow, a wheel, a triangle on a line, tallies, an hourglass, a leaf. */
const MARK = [
  [[[0, -0.5], [0, 0.5]], [[-0.28, 0.18], [0, 0.5], [0.28, 0.18]]], [[[-0.2, -0.5], [-0.16, 0.5]], [[0.2, -0.5], [0.16, 0.5]], ...[-0.3, 0, 0.3].map((y) => [[-0.2, y], [0.2, y + 0.03]])], [ring(0.5, 12, 0.35, Math.PI - 0.35), [[0.17, 0.47], [0.17, -0.47]], [[-0.1, 0], [0.5, 0]]],
  [ring(0.42), [[-0.42, 0], [0.42, 0]], [[0, -0.42], [0, 0.42]]], [[[-0.4, -0.2], [0, 0.45], [0.4, -0.2], [-0.4, -0.2]], [[-0.45, -0.42], [0.45, -0.42]]], [-0.36, -0.12, 0.12, 0.36].map((x) => [[x, -0.4], [x + 0.04, 0.4]]).concat([[[-0.5, -0.25], [0.5, 0.25]]]), [[[-0.3, 0.42], [0.3, 0.42], [-0.3, -0.42], [0.3, -0.42], [-0.3, 0.42]]], [ring(0.55, 8, 0.5, 1.8).map(([a, b]) => [a - 0.38, b - 0.1]), ring(0.55, 8, -1.8, -0.5).map(([a, b]) => [a + 0.38, b - 0.1])],
]
/** Mark number k, s high, in red ochre on the face `at` (what lifts gives back); left out where the rock is too rough to write on. */
export function mark(f, at, x, y, s, k) {
  const d = [-0.5, 0, 0.5].flatMap((p) => [-0.5, 0, 0.5].map((q) => at(x + p * s, y + q * s))), hi = Math.max(...d); if (hi - Math.min(...d) > 0.014) return false
  const t = 0.24 * (hash(k * 5.3) - 0.5), c = Math.cos(t), z = Math.sin(t); for (const [i, l] of MARK[k % MARK.length].entries()) { const L = l.length > 3 ? l : l.flatMap((p, j) => (j ? Array.from({ length: 5 }, (_, q) => p.map((v, e) => l[j - 1][e] + ((v - l[j - 1][e]) * (q + 1)) / 5)) : [p])); ink(f, L.map(([p, q]) => [x + s * (p * c - q * z), y + s * (p * z + q * c)]), hi + 0.004 + i * 0.0008, 0.02, k * 7 + i, 0.06) }
  return true
}
