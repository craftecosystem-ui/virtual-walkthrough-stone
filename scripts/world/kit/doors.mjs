/** Carved frames of doors, as at a rock-cut shrine: jamb within jamb with creepers on them, a lintel with a small lord of the threshold, and over it a crown of one of four kinds. */
import { house, pilaster, eave } from './face.mjs'
import { round, run, worn } from './lines.mjs'
import { figure, heightOf, vine } from './scans.mjs'
import { sandstone } from './stone.mjs'
import { hash } from './vec.mjs'

/**
 * The same horseshoe for a place where one stands an arm's length from it: a fringe of small leaves round the arch, a string of beads in its hollow, feet that roll outward, a ribbed
 * leaf for a crest, and in the middle a lotus of three rings of petals that lie over one another, or a figure from a scan.
 */
function fineKudu(c, f, q, y, r, { mat, name, seed }) {
  const m = y + r * 0.74, lift = Math.min(1, r * 1.6), A = (u) => -0.76 + (Math.PI + 1.52) * u, at = (d, a, e) => f.at(q + Math.cos(a) * d, m + Math.sin(a) * d, e), beads = 27, n = beads * 6, leaves = 19
  const S = [[1.05, -0.03], [1.05, 0.1], [1.035, 0.145], [1.005, 0.172], [0.975, 0.18], [0.955, 0.172], [0.945, 0.15], [0.93, 0.135], [0.905, 0.13], [0.885, 0.13], [0.865, 0.13], [0.845, 0.13], [0.825, 0.13], [0.805, 0.132], [0.79, 0.148], [0.77, 0.16], [0.745, 0.158], [0.725, 0.142], [0.715, 0.115], [0.7, -0.03]]
  c.patch((u, _, __, k) => { const [d, e] = S[k], w = (u * beads) % 1, x = (w - 0.5) * 2, b = (d - 0.865) / 0.043, dome = Math.max(0, 1 - x * x * 1.15 - b * b), leaf = k < 5 ? 0.05 * Math.sqrt(Math.abs(Math.sin(u * leaves * Math.PI))) * (1 - k / 5) : 0; return at(r * (d + leaf), A(u), (e + 0.042 * Math.sqrt(dome) * (k > 7 && k < 14 ? 1 : 0)) * lift) }, n, S.length - 1, mat, { thin: 0.0012, even: true, sound: true })
  // the feet: a scroll cut into a round boss, two turns from its rim to its eye
  for (const s of [-1, 1]) { const a = A(s > 0 ? 0 : 1), cx = q + Math.cos(a) * r * 0.94 + s * r * 0.13, cy = m + Math.sin(a) * r * 0.9; c.patch((u, v) => { const t = 2 * Math.PI * u, w = ((v * 2.1 - s * u + 2) % 1 + 1) % 1, ridge = Math.sin(Math.PI * w) ** 0.6; return f.at(cx + Math.cos(t) * r * 0.27 * v, cy + Math.sin(t) * r * 0.27 * v, v === 1 ? -0.02 : (v < 0.16 ? 0.215 : v > 0.93 ? 0.13 : 0.135 + 0.055 * ridge + 0.02 * (1 - v)) * lift) }, 60, 30, mat, { flip: true, thin: 0.0012, even: true, sound: true }) }
  c.patch((u, v) => at(r * 0.76 * v, 2 * Math.PI * u, 0.004), 48, 1, mat, { flip: true })
  if (name) { const { w: W, h: H } = heightOf(name), h = r * 1.12, w = Math.min(r * 1.06, (h * W) / H); figure(c, name, f.at(q, m - r * 0.56, 0.01), f.R, f.F, w, mat, { fine: 0.014, error: 0.0022 }) }
  else {
    for (const [N, R, d, turn] of [[16, 0.67, 0.018, 0], [16, 0.51, 0.042, 0.5], [8, 0.35, 0.066, 0]]) c.patch((u, v) => { const a = 2 * Math.PI * u, g = Math.abs((((u * N + turn) % 1) + 1) % 1 - 0.5) * 2 /* 0 on a petal's rib, 1 between two */, out = 1 - 0.2 * g ** 2.4, e = v * v * (3 - 2 * v); return at(r * R * out * v, a, r * 3 * (d + (v > 0.99 ? -0.022 : 0.022 * Math.sin(Math.PI * Math.min(1, 0.25 + 0.65 * e)) * (1 - 0.75 * g ** 3) + 0.006 * Math.max(0, 1 - g * 6)))) }, N * 8, 9, mat, { flip: true, thin: 0.0011 })
    const seeds = 9; c.patch((u, v) => { const a = 2 * Math.PI * u, g = Math.abs(((u * seeds) % 1) - 0.5) * 2, k = Math.max(0, 1 - g * g * 1.4 - ((v - 0.62) / 0.24) ** 2); return at(r * 0.17 * v, a, r * 3 * (v > 0.99 ? 0.06 : 0.094 - 0.008 * v ** 3 + 0.012 * Math.sqrt(k))) }, seeds * 8, 12, mat, { flip: true, thin: 0.0008 })
  }
  // the crest: a leaf with a rib and five lobes
  c.patch((u, v) => { const x = (u - 0.5) * 2, lobe = 1 - 0.2 * (1 - Math.abs(Math.sin(u * 5 * Math.PI)) ** 0.7) * v, top = (0.46 + 0.05 * hash(seed)) * (0.75 * Math.sqrt(Math.max(0, 1 - x * x)) + 0.25 * (1 - Math.abs(x)) ** 2) * lobe; const edge = u === 0 || u === 1 || v === 1; return at(r * (1 + top * v), Math.PI / 2 - 0.31 * x * (1 + 0.25 * Math.sin(Math.PI * v)), edge ? -0.01 : (0.135 - 0.05 * v + 0.022 * Math.exp(-((x / 0.12) ** 2)) + 0.014 * -Math.cos(u * 10 * Math.PI) * v * (1 - v) * 4) * lift) }, 40, 9, mat, { thin: 0.0012, even: true, sound: true })
  return m + r * 1.44
}
/** A horseshoe window of a cave front, standing on height y: a ribbed hood, somebody or an open lotus in it, a leaf on its crown. Returns how high it reaches. */
export function kudu(c, f, q, y, r, { mat = sandstone, name = null, near = true, seed = 1, rich = false } = {}) {
  if (rich) return fineKudu(c, f, q, y, r, { mat, name, seed })
  const m = y + r * 0.74, n = near ? 26 : 12, A = (u) => -0.76 + (Math.PI + 1.52) * u, p = (d, a, e) => f.at(q + Math.cos(a) * d, m + Math.sin(a) * d, e), S = [[1.04, -0.03], [1.03, 0.16], [0.97, 0.2], [0.9, 0.17], [0.88, 0.13], [0.8, 0.13], [0.78, 0.17], [0.72, 0.15], [0.7, -0.03]]
  c.patch((u, _, __, k) => p(r * S[k][0], A(u), S[k][1] * Math.min(1, r * 1.6)), n, S.length - 1, mat)
  for (const s of [-1, 1]) c.patch((u, v) => { const a = A(s > 0 ? 0 : 1), x = Math.cos(a) * r, w = r * 0.42 * u; return f.at(q + x * 0.86 + s * w * (1 - 0.3 * v), m + Math.sin(a) * r * 0.86 - r * 0.02 + r * 0.26 * v * (1 - u * u * 0.6), 0.13 - 0.05 * u) }, 4, 3, mat, { flip: s < 0 }) // its feet curl outward
  c.patch((u, v) => { const a = 2 * Math.PI * u; return f.at(q + Math.cos(a) * r * 0.76 * v, m + Math.sin(a) * r * 0.76 * v, 0.004) }, n, 1, mat, { flip: true })
  if (name) { const { w: W, h: H } = heightOf(name), h = r * 1.12, w = Math.min(r * 1.06, (h * W) / H); figure(c, name, f.at(q, m - r * 0.56, 0.01), f.R, f.F, w, mat, { fine: near ? 0.026 : 0.05, error: near ? 0.006 : 0.014 }) }
  else for (const [k, [R, d]] of [[0.62, 0.03], [0.4, 0.06], [0.18, 0.09]].entries()) c.patch((u, v) => { const a = Math.PI * 2 * u, t = r * R * v * (0.82 + 0.18 * Math.abs(Math.cos(a * (4 - k)))); return f.at(q + Math.sin(a) * t, m + Math.cos(a) * t, d + [0.02, 0.012, 0.03, 0.018, -0.03][Math.round(v * 4)]) }, near ? 40 : 16, 4, mat)
  c.patch((u, v) => p(r * (1 + (0.42 + 0.06 * hash(seed)) * v * Math.sin(Math.PI * u) ** 0.8), Math.PI / 2 - 0.3 + 0.6 * u, (0.14 - 0.06 * v) * Math.min(1, r * 1.6)), 8, 3, mat, { flip: true })
  return m + r * 1.44
}
/**
 * f: a face; q: the middle of the door; w, h: its opening; k: which one, so that no two are alike. lord: who sits over the lintel.
 * The jambs step back towards the opening, so that light catches every edge. Returns how high it reaches.
 */
export function doorFrame(c, f, q, w, h, k, { lord = 'ganesha-h', mat = sandstone, big = 1, crown = k % 4, near = true, into = 0.006 } = {}) {
  const n = 2 + (k % 2), W = 0.17 * big, o = { mat, step: 0.8, rough: 0.006, seed: k, ends: false }, strips = [['vine-a', 'vine-b', 'dancers'], ['vine-b', 'dancers', 'vine-a'], ['dancers', 'vine-a', 'vine-b']][k % 3]
  for (let i = 0; i < n; i++) { const lap = i ? 0 : into, a = w / 2 + i * W - lap, lo = h + i * W - lap, d = 0.05 + 0.055 * i * big, foot = 0.34 * big // the innermost stands a hair into the opening: its side and the wall's do not lie in one plane
    for (const s of [-1, 1]) { const T = W + lap, m = q + s * (a + T / 2); run(c, f.round(m - T / 2, m + T / 2, d, -0.2, 0.012), [[0, 0], [0.03, 0], [0.03, foot * 0.8], [0, foot], [0, lo]].map(([x, y]) => [x, y, 1, 0]), { ...o, step: 9, rough: i ? o.rough : 0.002 }); vine(c, f, m, foot + 0.03, h - 0.02, W * 0.8, d, strips[i], mat, hash(k * 7 + i * 3 + s)) }
    const e = a + W + lap; run(c, f.round(q - e, q + e, d, -0.2), worn([[0, lo], [0, h + (i + 1) * W - 0.02], [-0.02, h + (i + 1) * W]], 0.01, 1), { ...o, band: { name: ['scroll-a', 'creeper', 'scroll-c'][(k + i) % 3], y0: h + i * W + 0.015, y1: h + (i + 1) * W - 0.02, raise: 0 } })
    c.quad(f.at(q - a, lo, d), f.at(q - a, lo, -0.2), f.at(q + a, lo, -0.2), f.at(q + a, lo, d), mat)
  }
  // posts at the outside, and what they carry
  const e = w / 2 + n * W, pw = 0.26 * big, top = h + n * W; for (const s of [-1, 1]) pilaster(c, f, q + s * (e + pw / 2), 0, top + 0.04, pw, 0.24 * big, { kind: (k + 1) % 3, seed: k * 2 + s, mat, near })
  const E = e + pw, t = 0.3 * big; run(c, f.round(q - E - 0.06, q + E + 0.06, 0), worn([[0, top], [0.28 * big, top + 0.02], [0.28 * big, top + t], [0.34 * big, top + t + 0.05], [0.34 * big, top + t + 0.1], [0, top + t + 0.12]], 0.014, 1), { ...o, band: { name: ['ganas', 'scroll-b', 'blocks'][k % 3], y0: top + 0.035, y1: top + t - 0.02, raise: 0 } })
  { const { w: a, h: b } = heightOf(lord), u = 0.34 * big, H = (u * b) / a; f.block(c, q - u * 0.62, h - 0.02, q + u * 0.62, h + H + 0.1, 0.29 * big, mat, { r: 0.012 }); figure(c, lord, f.at(q, h + 0.04, 0.27 * big), f.R, f.F, u, mat, { fine: 0.02, error: 0.004 }) }
  const y = top + t + 0.12
  if (crown === 0) { let v = y; for (let j = 0; j < 4; j++) { const u = E * [0.95, 0.74, 0.52, 0.3][j], g = 0.24 * big, d = (0.3 - j * 0.045) * big; run(c, f.round(q - u, q + u, 0), worn([[0, v - 0.02], [d, v], [d, v + g * 0.3], ...round(d - 0.09, v + g * 0.54, g * 0.24, -60, 80, 3), [d - 0.1, v + g * 0.82], [d - 0.1, v + g], [0, v + g]], 0.012, 1), o); v += g } const [x, z] = f.xz(q, 0.02); house(c, x, z, v - 0.02, 0.5 * big, f.F, 1, mat); return v + 0.7 * big }
  if (crown === 1) { for (const s of [-1, 1]) kudu(c, f, q + s * E * 0.72, y - 0.02, 0.26 * big, { mat, seed: k + s }); return kudu(c, f, q, y - 0.02, 0.56 * big, { mat, name: ['teacher', 'uma', 'yogini'][k % 3], seed: k }) }
  if (crown === 2) { for (const s of [-1, 0, 1]) { const [x, z] = f.xz(q + s * E * 0.68, 0.06); house(c, x, z, y - 0.02, (s ? 0.62 : 0.86) * big, f.F, s ? 1 : 1.3, mat) } return y + 1.25 * big }
  eave(c, f, q - E - 0.1, q + E + 0.1, y + 0.24, 0.62 * big, { seed: k, mat, near }); return kudu(c, f, q, y + 0.36, 0.42 * big, { mat, seed: k })
}
