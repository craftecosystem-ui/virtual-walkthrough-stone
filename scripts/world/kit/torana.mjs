/**
 * The glory behind a figure: half an open lotus rising over a beam, its petals the rays, strings of pearls and a creeper round it, tongues of flame, a makara at either foot and the face of
 * glory at the crown. The lotus, the flames and the makaras are drawn here, after no picture, as hand-cut stone: no two petals are quite alike. The face and the creeper are scans.
 */
import { where } from './lines.mjs'
import { heightOf } from './scans.mjs'
import { hash, noise, smooth } from './vec.mjs'

const PI = Math.PI, dome = (g) => Math.sqrt(Math.max(0, 1 - g * g)), DEEP = -0.02
/** How far a ring of petals stands out at r, a (radians along the half circle): n of them between r0 and r1, hollowed, with a rib and a turned tip. */
function petals(r, a, { n, r0, r1, base, high, turn = 0, seed = 0, tip = 0.02 }) {
  const q = (a / PI) * n + turn, k = Math.floor(q), long = (r1 - r0) * (0.95 + 0.1 * hash(k * 3.3 + seed)), t = (r - r0) / long; if (t < 0 || t > 1) return DEEP
  const w = q - k - 0.5 - 0.09 * (hash(k * 1.7 + seed) - 0.5) * t, half = 0.485 * (t < 0.5 ? 0.78 + 0.22 * Math.sin(t * PI) : (1 - ((t - 0.5) / 0.5) ** 2.1) ** 0.62), g = Math.abs(w) / Math.max(half, 1e-3); if (g >= 1) return DEEP
  const wide = (r * PI) / n, edge = dome(1 - Math.min(1, ((1 - g) * half * wide) / 0.012)), rib = 0.006 * Math.exp(-(((w * wide) / 0.006) ** 2)) * smooth(0.98, 0.7, t), vein = 0.0022 * Math.cos(g * 9.4 + 1.2) * smooth(0.1, 0.4, t)
  return base + (high * (0.42 + 0.58 * smooth(0, 0.85, t)) * (0.7 + 0.3 * g * g) + tip * smooth(0.62, 1, t) + rib + vein) * edge * (hash(k * 5.9 + seed) > 0.9 ? 1 - 0.35 * smooth(0.8, 0.95, t) : 1)
}
/** A string of pearls at r. */
const pearls = (r, a, at, size, out) => { const n = Math.round((PI * at) / (size * 2.15)), q = (a / PI) * n, w = ((q - Math.floor(q) - 0.5) * PI * at) / n; return out + size * 0.9 * dome(Math.hypot(w, r - at) / size) - (Math.hypot(w, r - at) > size ? 0.012 : 0) }
/** Tongues of flame that lean towards the crown, one row behind the other. */
function flames(r, a, { n, r0, long, turn, base, high, seed }) {
  const up = a < PI / 2 ? 1 : -1, q = (a / PI) * n + turn; let best = DEEP
  for (let k = Math.floor(q) - 2; k <= Math.floor(q) + 2; k++) {
    const mid = ((k + 0.5 - turn) / n) * PI, L = long(mid) * (0.86 + 0.28 * hash(k * 2.9 + seed)), t = (r - r0) / L; if (t < 0 || t > 1 || mid < 0 || mid > PI) continue
    const lean = up * (0.62 * t ** 1.7 - 0.34 * Math.sin(t * PI)) + 0.1 * (hash(k + seed) - 0.5) * t, w = q - (k + 0.5) - lean, half = 0.60 * (1 - t) ** 0.72 * (0.72 + 0.5 * Math.sin(Math.min(1, t * 1.5) * PI)), g = Math.abs(w) / Math.max(half, 1e-3); if (g >= 1) continue
    if (t > 0.86 && hash(k * 7.1 + seed) > 0.82) continue // a tip that has gone
    best = Math.max(best, base + high * (1 - 0.42 * t) * (0.5 + 0.5 * dome(g)) - 0.009 * Math.exp(-(((g - 0.5) / 0.1) ** 2)) * smooth(0.95, 0.6, t) - 0.007 * Math.exp(-((g / 0.09) ** 2)))
  }
  return best
}
export const GLORY = { lotus: 0.56, hood: 0.72, band: 0.93, flame: 0.965 }
/** How far the whole half round stands out at r, a. `scan`: the creeper of its band. */
export function glory(r, a, scan = null) {
  const s = a * r; let d = 0
  if (r < 0.125) d = 0.085 + 0.045 * dome(r / 0.125) - 0.012 * (() => { const m = 0.036, i = Math.round((r * Math.cos(a)) / m), j = Math.round((r * Math.sin(a)) / m); return dome(Math.min(1, Math.hypot(r * Math.cos(a) - i * m, r * Math.sin(a) - j * m) / 0.0125)) })()
  else if (r < 0.165) d = 0.066 + 0.016 * Math.abs(Math.cos(a * 34))
  else if (r < 0.555) d = Math.max(0.018, petals(r, a, { n: 9, r0: 0.16, r1: 0.37, base: 0.045, high: 0.06, seed: 2, tip: 0.03 }), petals(r, a, { n: 9, r0: 0.24, r1: 0.475, base: 0.022, high: 0.055, turn: 0.5, seed: 9 }), petals(r, a, { n: 18, r0: 0.36, r1: 0.55, base: 0.012, high: 0.036, turn: 0.5, seed: 31, tip: 0.016 }))
  else if (r < 0.605) d = pearls(r, a, 0.58, 0.021, 0.07)
  else if (r < 0.735) { const t = (r - 0.67) / 0.065; d = 0.07 + 0.105 * dome(t * 0.97) - 0.010 * Math.exp(-(((Math.abs(t) - 0.52) / 0.09) ** 2)) + 0.006 * Math.max(0, Math.cos(s * 58)) * (Math.abs(t) < 0.42 ? 1 : 0) }
  else if (r < 0.765) d = 0.052
  else if (r < 0.925) { const e = Math.min(r - 0.765, 0.925 - r); d = 0.074 + (scan ? scan(s, r) : 0) * smooth(0.004, 0.02, e); if (e < 0.008) d = 0.098 }
  else if (r < 0.968) d = pearls(r, a, 0.947, 0.018, 0.074)
  else { const crown = (m) => Math.exp(-(((m - PI / 2) / 0.42) ** 2)), long = (m) => 0.2 + 0.34 * crown(m) + 0.02 * Math.sin(m * 9); d = Math.max(flames(r, a, { n: 21, r0: 0.955, long, turn: 0.5, base: 0.03, high: 0.085, seed: 4 }), flames(r, a, { n: 21, r0: 0.955, long: (m) => long(m) * 1.22, turn: 0, base: 0.0, high: 0.062, seed: 17 })) }
  return d < 0 ? d : d - 0.006 * smooth(0.62, 0.9, noise(r * Math.cos(a) * 5 + 9, r * Math.sin(a) * 5, 61)) // hands, cloths and time
}
const ell = (x, y, cx, cy, rx, ry, h, turn = 0) => { const c = Math.cos(turn), s = Math.sin(turn), X = ((x - cx) * c + (y - cy) * s) / rx, Y = ((y - cy) * c - (x - cx) * s) / ry, g = Math.hypot(X, Y); return g < 1 ? h * (0.3 + 0.7 * dome(g)) : DEEP }
/** Two swellings that grow into one another over `k` metres of height. */
const melt = (a, b, k = 0.012) => { if (a <= 0 || b <= 0) return Math.max(a, b); const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.max(a, b) + (h * h * k) / 4 }
/** A round limb along a line of points, r0 thick at its root and r1 at its end, h its height over the ground; `rings`: folds across it; `flat`: how much lower than round. */
function limb(x, y, line, r0, r1, h, { rings = 0, flat = 1 } = {}) {
  let near = 1e9, at = 0, s = 0; for (let k = 1; k < line.length; k++) { const [ax, ay] = line[k - 1], [bx, by] = line[k], l = Math.hypot(bx - ax, by - ay), t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l / l)), d = Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t); if (d < near) { near = d; at = s + t * l } s += l }
  at /= s; const r = r0 + (r1 - r0) * at, g = near / r; return g < 1 ? h - (r0 - r) * 0.7 - r * flat * (1 - dome(g)) - (rings ? 0.0035 * smooth(0.3, 1, Math.cos(at * rings * 2 * PI)) : 0) : DEEP
}
/** A line drawn smoothly through a few points. */
const bent = (p, n = 8) => { const o = []; for (let k = 0; k < p.length - 1; k++) { const [a, b, c, d] = [p[Math.max(0, k - 1)], p[k], p[k + 1], p[Math.min(p.length - 1, k + 2)]]; for (let i = 0; i < n; i++) { const t = i / n; o.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3))) } } return [...o, p.at(-1)] }
/** A leaf rolled up into a curl. */
const curl = (x, y, cx, cy, r, h, turn = 0, way = 1) => { const X = x - cx, Y = (y - cy) * way, g = Math.hypot(X, Y) / r; if (g >= 1) return DEEP; const q = g * 1.75 + (Math.atan2(Y, X) + turn) / (2 * PI), w = Math.abs(q - Math.floor(q) - 0.5); return h * (0.45 + 0.55 * dome(g)) - 0.02 * smooth(0.36, 0.5, w) * smooth(0.05, 0.3, g) + 0.006 * Math.cos(w * 12) * smooth(0.2, 0.5, g) }
/** A long leaf with a rib, from a to b along a bend. */
const leaf = (x, y, line, wide, h) => { let near = 1e9, at = 0, s = 0; for (let k = 1; k < line.length; k++) { const [ax, ay] = line[k - 1], [bx, by] = line[k], l = Math.hypot(bx - ax, by - ay), t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l / l)), d = Math.hypot(x - ax - (bx - ax) * t, y - ay - (by - ay) * t); if (d < near) { near = d; at = s + t * l } s += l } at /= s; const half = wide * Math.sin(PI * Math.min(1, 0.16 + at * 0.84)) ** 0.7, g = near / Math.max(1e-4, half); return g < 1 ? h * (0.75 + 0.25 * at) * (0.4 + 0.6 * dome(g)) - 0.009 * Math.exp(-((g / 0.12) ** 2)) + 0.003 * Math.cos(near * 900) : DEEP }
const TRUNK = bent([[0.3, 0.226], [0.35, 0.236], [0.4, 0.268], [0.424, 0.32], [0.398, 0.366], [0.35, 0.364], [0.334, 0.33], [0.353, 0.306], [0.375, 0.318]]), LIP = bent([[0.215, 0.208], [0.27, 0.198], [0.33, 0.216]]), JAW = bent([[0.19, 0.142], [0.25, 0.106], [0.32, 0.092], [0.375, 0.108]]), BROW = bent([[0.178, 0.247], [0.212, 0.281], [0.262, 0.277], [0.288, 0.252]]), EAR = bent([[0.165, 0.2], [0.13, 0.232], [0.083, 0.24]]), BEARD = bent([[0.27, 0.085], [0.25, 0.045], [0.285, 0.018]]), CREST = [bent([[0.2, 0.27], [0.18, 0.325], [0.215, 0.372]]), bent([[0.16, 0.262], [0.125, 0.318], [0.135, 0.378]]), bent([[0.115, 0.25], [0.065, 0.29], [0.055, 0.352]])], THROAT = [bent([[0.19, 0.13], [0.2, 0.07], [0.165, 0.022]]), bent([[0.15, 0.12], [0.13, 0.06], [0.085, 0.022]])]
/** The head of a makara, half crocodile and half elephant, that comes out of rolled leaves, its jaws open, looking to +x; 0.44 by 0.38 m. */
export function makara(x, y) {
  let d = DEEP; for (const [k, l] of [...CREST, ...THROAT].entries()) d = Math.max(d, leaf(x, y, l, 0.03, 0.085 + 0.008 * (k % 3)))
  d = Math.max(d, curl(x, y, 0.035, 0.225, 0.062, 0.125, 1), curl(x, y, 0.03, 0.095, 0.07, 0.125, 2.4, -1), curl(x, y, 0.105, 0.165, 0.074, 0.15, 0.4))
  let head = melt(ell(x, y, 0.2, 0.19, 0.082, 0.078, 0.168, 0.2), limb(x, y, LIP, 0.05, 0.034, 0.17), 0.03); head = melt(head, limb(x, y, JAW, 0.034, 0.013, 0.14), 0.02); head = melt(head, limb(x, y, TRUNK, 0.034, 0.0105, 0.172, { rings: 15 }), 0.02)
  d = Math.max(d, head, leaf(x, y, BEARD, 0.014, 0.11)); if (x > 0.235 && x < 0.37 && y > 0.112 && y < 0.19) { if (head < 0.1 && x < 0.345) d = Math.max(d, 0.05 - 0.3 * Math.max(0, x - 0.3)) /* the dark of the mouth */; for (let k = 0; k < 5; k++) d = Math.max(d, ell(x, y, 0.25 + k * 0.022, 0.162 + k * 0.004, 0.0085, 0.02, 0.145), ell(x, y, 0.262 + k * 0.021, 0.124 - k * 0.001, 0.0075, 0.015, 0.125)) }
  d = Math.max(d, leaf(x, y, EAR, 0.03, 0.182)) // the ear
  const X = x - 0.238, Y = y - 0.236 + X * 0.25, lid = 0.0125 * (1 - (X / 0.026) ** 2), e = Math.abs(X) < 0.026 ? Math.abs(Y) / Math.max(1e-4, lid) : 9; if (e < 1) d = Math.max(d, 0.162 + 0.012 * dome(e)); else if (e < 1.5) d -= 0.008
  if (x > 0.262 && y > 0.18 && y < 0.25) d -= 0.0028 * smooth(0.2, 0.9, Math.cos((x + 0.25 * (y - 0.2)) * 420)) // folds of the snout
  return melt(d, limb(x, y, BROW, 0.019, 0.009, 0.186), 0.014)
}
/** Lays a height field on a wall: `up(x, y)` in metres, over x0..x1, y0..y1 of the face f, its middle at q; where it does not stand out nothing is drawn. */
function laid(c, f, q, y, [x0, y0, x1, y1], up, mat, { fine = 0.008, thin = 0.002, side = 1, orn = null } = {}) {
  const nu = Math.round((x1 - x0) / fine), nv = Math.round((y1 - y0) / fine), g = new Float32Array((nu + 1) * (nv + 1)), own = (i) => (side > 0 ? x0 + ((x1 - x0) * i) / nu : x1 - ((x1 - x0) * i) / nu)
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) g[j * (nu + 1) + i] = up(own(i), y0 + ((y1 - y0) * j) / nv)
  const at = (i, j) => g[j * (nu + 1) + i]
  c.patch((_, __, i, j) => f.at(q + side * own(i), y + y0 + ((y1 - y0) * j) / nv, at(i, j)), nu, nv, mat, { thin, keepEdge: false, skip: (i, j) => Math.max(at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)) <= 0, orn: orn ? (i, j) => orn(own(i), y0 + ((y1 - y0) * j) / nv) : null })
}
/** q: the middle on the face; y: the height of the beam it rises from; `foot`: how far it goes down into that beam. */
export function torana(c, f, q, y, { mat, foot = 0.07, fine = 0.0125, face = 'rahu', name = 'creeper' } = {}) {
  const B = where({ name, y0: 0.765, y1: 0.925 }), scan = (s, r) => B.lift(s, r) * 1.15, top = 1.5, nv = Math.round(top / fine), nu = 2 * Math.round((PI * 1.0) / fine / 2), A = (i) => (i === 0 || i === nu ? -1 : PI * (1 - (i - 1) / (nu - 2)))
  const field = [], put = (i, j) => { const r = (top * j) / nv, k = j * (nu + 1) + i; if (field[k]) return field[k]; const a = i === 0 ? PI : i === nu ? 0 : A(i), d = Math.max(DEEP, glory(r, a, scan)); return (field[k] = [r * Math.cos(a), r * Math.sin(a) - (i === 0 || i === nu ? foot : 0), d]) }
  c.patch((_, __, i, j) => { const [x, h, d] = put(i, j); return f.at(q + x, y + h, d) }, nu, nv, mat, { thin: 0.0022, keepEdge: false, skip: (i, j) => Math.max(put(i, j)[2], put(i + 1, j)[2], put(i, j + 1)[2], put(i + 1, j + 1)[2]) <= 0 })
  for (const s of [-1, 1]) laid(c, f, q + s * 0.885, y, [-0.06, -foot, 0.46, 0.4], (x, h) => { const m = makara(x * (s < 0 ? 1.03 : 1), h * (s < 0 ? 0.97 : 1)); return m <= 0 ? DEEP : m + 0.035 }, mat, { side: s, fine: 0.0075 })
  { const { k, u0, v0, u1, v1, w: W, h: H, lift } = heightOf(face), w = 0.66, z = w / W, U = (x) => u0 + (u1 - u0) * (x / w + 0.49), V = (h) => v1 - (v1 - v0) * (0.33 - h / (H * z)), mask = (x, h) => 1 - Math.hypot(x / (w * 0.46), h / (H * z * 0.315))
    laid(c, f, q, y + 1.245, [-w * 0.47, -H * z * 0.32, w * 0.47, H * z * 0.32], (x, h) => { const m = mask(x, h); return m <= 0 ? DEEP : 0.06 * Math.min(1, m / 0.05) + lift(U(x), V(h), 0.012) * z * 1.25 }, mat, { fine: 0.0085, thin: 0.0022, orn: (x, h) => [U(x), V(h), k, 1] }) }
}
