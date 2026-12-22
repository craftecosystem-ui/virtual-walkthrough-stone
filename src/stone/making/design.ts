/**
 * The inlaid table top, as outlines. Eight like sectors round a centre; every piece keeps clear of the line between two sectors, so one
 * sector's picture (public/making/inlay.webp, from scripts/making/inlay.mjs) serves for all. In a sector, x runs across and y runs outwards.
 */
export type P2 = [number, number]
export const CARNELIAN = 0, LAPIS = 1, JADE = 2, JASPER = 3, TURQUOISE = 4, ONYX = 5
export interface Piece { p: P2[]; stone: number; ring: 0 | 1 | 2; /** Colour in every other sector, when it changes. */ other?: number; once?: boolean }
export const SECTORS = 8, HALF = Math.PI / SECTORS, FACE = 0.655, PIC = { w: 0.6, h: 0.72, px: 1000, near: 0.012 } as const
const put = (p: P2[], x: number, y: number, a = 0): P2[] => { const c = Math.cos(a), s = Math.sin(a); return p.map(([u, v]) => [x + u * c + v * s, y - u * s + v * c]) }
/** A petal or leaf: from a narrow foot to a point, `fat` moving the broad part, `curl` leaning it. */
const leaf = (l: number, w: number, fat = 1, curl = 0, n = 9): P2[] => { const side = (s: number) => [...Array(n + 1)].map((_, i): P2 => { const k = i / n, h = Math.max(i === 0 ? 0.14 : 0, Math.sin(Math.PI * Math.pow(k, fat))) * (1 - 0.15 * k); return [s * h * w * 0.5 + curl * l * k * k, k * l] }); return [...side(-1), ...side(1).reverse().slice(1)].reverse() }
const disc = (r: number, n = 18): P2[] => [...Array(n)].map((_, i) => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r])
const lozenge = (w: number, h: number): P2[] => [[w / 2, 0], [0, h / 2], [-w / 2, 0], [0, -h / 2]]
const stem = (pts: P2[], w0: number, w1: number): P2[] => { const n = pts.length, l: P2[] = [], r: P2[] = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]), w = (w0 + (w1 - w0) * (i / (n - 1))) / 2; l.push([p[0] - ((b[1] - a[1]) / d) * w, p[1] + ((b[0] - a[0]) / d) * w]); r.push([p[0] + ((b[1] - a[1]) / d) * w, p[1] - ((b[0] - a[0]) / d) * w]) }); return [...r, ...l.reverse()] }
const arc = (r: number, w: number, a0: number, a1: number, n = 9): P2[] => stem([...Array(n)].map((_, i): P2 => { const a = a0 + ((a1 - a0) * i) / (n - 1); return [Math.sin(a) * r, Math.cos(a) * r] }).reverse(), w, w)
const rad = Math.PI / 180

export const PIECES: Piece[] = (() => {
  const o: Piece[] = [], add = (ring: 0 | 1 | 2, stone: number, p: P2[], other?: number) => o.push({ p, stone, ring, other })
  o.push({ p: disc(0.024, 24), stone: JASPER, ring: 0, once: true })
  add(0, CARNELIAN, put(leaf(0.098, 0.05, 0.72), 0, 0.034)); for (const s of [1, -1]) add(0, LAPIS, put(lozenge(0.047, 0.018), Math.sin(s * 11.25 * rad) * 0.158, Math.cos(11.25 * rad) * 0.158, s * 11.25 * rad)); add(0, TURQUOISE, put(disc(0.0065, 12), 0, 0.152))
  // a spray: one stalk, four leaves, an open flower and two buds
  const line = [...Array(9)].map((_, i): P2 => { const k = i / 8; return [Math.sin(k * Math.PI * 1.6) * 0.009, 0.182 + k * 0.14] }); add(1, JADE, stem(line, 0.0075, 0.0055))
  for (const s of [1, -1]) {
    add(1, JADE, put(leaf(0.066, 0.025, 0.8, s * 0.12), s * 0.009 + (s > 0 ? 0.0032 : 0), 0.198 + (s > 0 ? 0 : 0.012), s * 0.85)); add(1, JADE, put(leaf(0.05, 0.019, 0.8, s * 0.14), s * 0.012 + 0.002, 0.252 + (s > 0 ? 0.008 : 0), s * 0.95))
    add(1, JADE, stem([...Array(6)].map((_, i): P2 => { const k = i / 5; return [s * (0.014 + 0.075 * Math.sin(k * 1.35)) - 0.004, 0.297 + k * k * 0.052] }), 0.005, 0.0045)); add(1, JASPER, put(leaf(0.047, 0.026, 0.78), s * 0.088 - 0.004, 0.354, s * 0.16)); add(1, LAPIS, put(leaf(0.027, 0.0095, 0.8), s * 0.103 - 0.003, 0.35, s * 0.85), CARNELIAN)
  }
  for (let i = 0; i < 6; i++) { const a = i * 60 * rad + 30 * rad; add(1, CARNELIAN, put(leaf(0.043, 0.029, 0.62), Math.sin(a) * 0.0155, 0.379 + Math.cos(a) * 0.0155, a), LAPIS) } add(1, JASPER, put(disc(0.0115, 14), 0, 0.379))
  // the border
  for (const s of [1, -1]) { add(2, ONYX, s > 0 ? arc(0.474, 0.007, 0.35 * rad, 22 * rad) : arc(0.474, 0.007, -22 * rad, -0.35 * rad)); add(2, ONYX, s > 0 ? arc(0.592, 0.0085, 0.3 * rad, 22.1 * rad) : arc(0.592, 0.0085, -22.1 * rad, -0.3 * rad))
    const at = (deg: number, r: number): P2 => [Math.sin(s * deg * rad) * r, Math.cos(deg * rad) * r]
    { const [x, y] = at(4.1, 0.5405); add(2, JADE, put(leaf(0.058, 0.02, 0.8, -s * 0.16), x, y, s * 62 * rad)) } { const [x, y] = at(4.1, 0.5255); add(2, JADE, put(leaf(0.052, 0.018, 0.8, s * 0.12), x, y, s * 114 * rad)) }
    { const [x, y] = at(17.2, 0.533); add(2, LAPIS, put(lozenge(0.046, 0.062), x, y, s * 17.2 * rad), CARNELIAN) } { const [x, y] = at(12.4, 0.533); add(2, JASPER, put(disc(0.0065, 12), x, y)) } }
  for (let i = 0; i < 4; i++) { const a = i * 90 * rad + 45 * rad; add(2, TURQUOISE, put(leaf(0.031, 0.025, 0.62), Math.sin(a) * 0.0105, 0.533 + Math.cos(a) * 0.0105, a)) } add(2, CARNELIAN, put(disc(0.0075, 12), 0, 0.533), LAPIS)
  return o
})()
export const middle = (p: P2[]): P2 => { let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const [x, y] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y) } return [(x0 + x1) / 2, (y0 + y1) / 2] }
/** Where round the circle a piece comes, 0 to 1, for sector s. Everything is cut, set and drawn in this order. */
export const turnOf = (p: P2[], s: number) => { const m = middle(p); return (s + 0.5 + Math.atan2(m[0], Math.max(m[1], 1e-3)) / (2 * HALF)) / SECTORS }
