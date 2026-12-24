/** Pierced screens: slanting bars both ways across an opening, cut from one slab, in a frame of steps. */
import { Face } from './face.mjs'
import { run, worn } from './lines.mjs'
import { jali, sandstone } from './stone.mjs'

/** Bars across q0..q1, y0..y1 of a face, their middle `d` out of it. The same lines as the light is reckoned through (P.JALI): `pitch` between bars across them, `bar` wide; `thick`, not `deep`: that is how far the light goes in P.JALI. */
export function screen(c, f, q0, q1, y0, y1, d, { pitch, bar, thick = 0.18, mat = jali } = {}) {
  const half = (q1 - q0) / 2, m = (q0 + q1) / 2, h = y1 - y0
  const one = (a, ya, b, yb) => { const L = Math.hypot(b - a, yb - ya); if (L < 0.05) return; const u = (b - a) / L, v = (yb - ya) / L, w = bar / 2, e = thick / 2, g = w * 0.62, p = (k, s, t) => f.at(m + a + u * L * k - v * s, y0 + ya + v * L * k + u * s, d + t + (v > 0 && b < a ? 0.006 : 0))
    // eight sides: the edges of every bar are taken off, so that each shows a lit and a dark one
    const ring = [[-g, e], [g, e], [w, e * 0.62], [w, -e * 0.62], [g, -e], [-g, -e], [-w, -e * 0.62], [-w, e * 0.62], [-g, e]]
    const x = (1.6 * w) / L // their ends go into the stone round the opening, or one would look into them
    c.patch((k, _, i, j) => p(k * (1 + 2 * x) - x, ...ring[j]), 1, 8, mat, { flat: true }) }
  for (const s of [-1, 1]) for (let k = -20; k < 40; k++) { const c0 = k * pitch * Math.SQRT2 - half; let a = Math.max(-half, Math.min(half, c0)), ya = a - c0, b = half, yb = b - c0; if (ya < 0 || ya > h) continue; if (yb > h) { yb = h; b = c0 + h } if (b <= a) continue; s > 0 ? one(a, ya, b, yb) : one(-a, ya, -b, yb) }
  // where two bars cross, a small open lotus on either side
  const r = bar * 0.98, e = thick / 2, P8 = [...Array(17)].map((_, i) => (i * Math.PI) / 8), rise = Math.min(0.03, bar * 0.25), L = [[r, -0.004], [r * 0.86, rise * 0.8], [r * 0.42, rise * 0.5], [r * 0.34, rise * 1.3], [0.0001, rise * 1.5]]
  for (let k = -20; k < 40; k++) for (let l = -20; l < 40; l++) { const a = ((k - l) * pitch * Math.SQRT2) / 2, y = half - ((k + l) * pitch * Math.SQRT2) / 2; if (Math.abs(a) > half - r * 0.6 || y < r * 0.6 || y > h - r * 0.6) continue
    for (const s of [1, -1]) c.patch((_, __, i, j) => { const [q, o] = L[j], R = q * (j < 2 && i % 2 ? 0.8 : 1); return f.at(m + a + R * Math.cos(P8[i]), y0 + y + R * Math.sin(P8[i]), d + s * (e + o)) }, 16, L.length - 1, mat, { flip: s < 0 }) }
}
/** A stepped frame round an opening of a face, as deep as a hand. */
export function frame(c, f, q0, q1, y0, y1, { w = 0.42, mat = sandstone, seed = 1, band = 'creeper' } = {}) {
  const k = Math.min(1, w / 0.42), S = [[0.33 * k, 0.2, 0], [0.2 * k, 0.15, 1], [0.0, 0.08, 2]] // how far out, how proud
  for (const [o, d] of S) { const t = o > 0.21 * k ? w - 0.33 * k : o ? 0.13 * k : 0.2 * k, lap = o ? 0 : 0.005 /* a hair into the opening, out of the plane of its sides */, O = { mat, step: 0.9, rough: 0.005, seed, ends: false }
    for (const s of [-1, 1]) { const m = s < 0 ? q0 - o - t / 2 + lap / 2 : q1 + o + t / 2 - lap / 2, r = (t + lap) / 2; run(c, f.round(m - r, m + r, d, -0.1, 0.012), [[0, y0 - o], [0, y1 + o]].map(([a, b]) => [a, b, 1, 0]), { ...O, step: 9 }) }
    for (const [a, b] of [[y0 - o - t, y0 - o + lap], [y1 + o - lap, y1 + o + t]]) run(c, f.round(q0 - o - t, q1 + o + t, d, -0.1), worn([[-0.08, a], [0, a], [0, b], [-0.08, b]], 0.012, 1), { ...O, band: o === 0 ? { name: band, y0: a + 0.02, y1: b - 0.02, raise: 0 } : null }) }
}
/** The four sides of an opening cut from a face `deep` into the rock. */
export function reveal(c, f, q0, q1, y0, y1, deep, mat = sandstone) { const g = new Face(f.xz(q0, 0), f.xz(q0, -deep)), h = new Face(f.xz(q1, -deep), f.xz(q1, 0)); for (const w of [g, h]) w.wall(c, y0, y1, mat, { step: 2, foot: 0, head: 6.4 }); c.quad(f.at(q0, y0, 0), f.at(q1, y0, 0), f.at(q1, y0, -deep), f.at(q0, y0, -deep), mat); c.quad(f.at(q0, y1, -deep), f.at(q1, y1, -deep), f.at(q1, y1, 0), f.at(q0, y1, 0), mat) }
