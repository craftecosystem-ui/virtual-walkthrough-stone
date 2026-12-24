/** Ceilings that are not flat: fields sunk between the ribs in steps, turned squares one over the other, open lotuses. */
import { floor } from './floors.mjs'
import { where } from './lines.mjs'
import { sandstone } from './stone.mjs'

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], mid = (q) => q.reduce((s, p) => [s[0] + p[0] / q.length, s[1] + p[1] / q.length], [0, 0])
/** The same outline, smaller by so much of its size. */
const shrunk = (q, t) => { const m = mid(q); return q.map((p) => mix(m, p, t)) }
/** An open flower hanging from a ceiling, r wide: one ring of petals or two, a button in the middle. */
export function flower(c, [x, z], y, r, { petals = 12, mat = sandstone, two = true, turn = 0 } = {}) {
  const ring = (R, n, y0, deep) => c.patch((u, _, __, j) => { const a = u * Math.PI * 2 + turn, open = 0.8 + 0.2 * Math.abs(Math.cos((a - turn) * n / 2)) ** 0.7, q = R * [0.12, 0.5, 0.86, 1][j] * (j > 1 ? open : 1); return [x + Math.sin(a) * q, y0 - deep * [0.7, 1, 0.72, 0][j], z + Math.cos(a) * q] }, n * 2, 3, mat, { flip: false })
  ring(r, petals, y, r * 0.2); if (two) ring(r * 0.6, 8, y - r * 0.13, r * 0.2); c.patch((u, v) => { const a = u * Math.PI * 2, q = r * 0.2 * v; return [x + Math.sin(a) * q, y - r * (0.42 - 0.2 * v * v), z + Math.cos(a) * q] }, 8, 2, mat, { flip: false })
}
/**
 * A field sunk into a ceiling at height y, its mouth the outline q (the ceiling must have that hole). `kind`: 0 steps that keep the outline, 1 each square turned in the one below it.
 * Creepers run round the first step. Gives back its innermost outline and height.
 */
export function coffer(c, q, y, { kind = 0, step = 0.13, mat = sandstone, r = null, seed = 0 } = {}) {
  const m = mid(q), rings = [q, ...(kind ? [q.map((p, i) => mix(m, mix(p, q[(i + 1) % q.length], 0.5), 0.94)), shrunk(q, 0.46)] : [shrunk(q, 0.76), shrunk(q, 0.54)])], B = where({ name: seed % 2 ? 'creeper' : 'scroll-b', y0: 0.02, y1: step * 1.35 - 0.02, raise: 0 })
  let at = y; for (const [i, p] of rings.entries()) {
    const up = at + step * (i ? 1 : 1.35); let s = 0; for (const [k, a] of p.entries()) {
      const b = p[(k + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]), b[0] - a[0]], [e, g] = n[0] * (m[0] - a[0]) + n[1] * (m[1] - a[1]) > 0 ? [a, b] : [b, a], from = s; s += l
      if (i) c.quad([e[0], at, e[1]], [g[0], at, g[1]], [g[0], up, g[1]], [e[0], up, e[1]], mat); else c.patch((u, v) => { const o = mix(e, g, u); return [o[0], at + (up - at) * v, o[1]] }, 1, 1, mat, { orn: (u, v) => B.orn(from + (u ? l : 0), v ? up - at - 0.02 : 0.02, 1) })
    }
    floor(c, p, rings[i + 1] ? [rings[i + 1]] : [], up, mat, -1); at = up
  }
  if (r !== 0) flower(c, m, at, r ?? 0.8 * Math.min(...rings.at(-1).map((p, i, l) => { const b = l[(i + 1) % l.length]; return Math.abs((b[0] - p[0]) * (p[1] - m[1]) - (b[1] - p[1]) * (p[0] - m[0])) / Math.hypot(b[0] - p[0], b[1] - p[1]) })), { petals: kind ? 8 : 12, two: !kind, mat }); return at
}
