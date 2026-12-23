/**
 * A standing stone that is modelled once and stands many times: a foot, shafts of four, eight, sixteen or endless sides, cushions, a cap. pillar.mjs is the
 * hall's own; this makes others from a line, for light.mjs to light and thin by itself (REPEATS). What is carved on it comes from the sheets.
 */
import { MeshoptSimplifier } from 'meshoptimizer'
import { fine, proud } from '../pillar.mjs'
import { Chunk } from './chunk.mjs'

const Q = Math.PI / 4, lerp = (a, b, t) => a + (b - a) * t
/** Distance from the axis to the outline of an n-sided form of half-width 1 at this angle, its corners rounded by c. */
const sides = (n, a, c) => { const h = Math.PI / n, b = Math.abs(((((a + h) % (2 * h)) + 2 * h) % (2 * h)) - h), l = Math.atan((1 - c) * Math.tan(h)); if (b <= l) return 1 / Math.cos(b); const D = (1 - c) / Math.cos(h), d = h - b; return D * Math.cos(d) + Math.sqrt(Math.max(0, c * c - (D * Math.sin(d)) ** 2)) }
/** A stepped square: its faces stand forward in the middle, as the pillars of western India do. */
const stepped = (a, k) => { const t = Math.abs(((((a + Q) % (2 * Q)) + 2 * Q) % (2 * Q)) - Q), c = Math.cos(t), s = Math.max(1e-6, Math.sin(t)), one = (x, z) => Math.min(x / c, z / s); return Math.max(one(1, 1 - 2 * k), one(1 - k, 1 - k), one(1 - 2 * k, 1)) }
/**
 * line: [height, half-width, form, flutes]. form: 4 square, 8, 16, 0 round, -k a square whose corners step back by k. flutes: how deep sixteen channels go.
 * carved: [from, to, sheet, window [u0, v0, u1, v1] for one quarter turn, quarters shifted by]; `sheet` and the window may be lists, one for each side.
 */
export function standing({ line, carved = [], flutes = 16, round = 0.012 }) {
  const top = line.at(-1)[0], widest = Math.max(...line.map((l) => l[1])), form = (a, k, w) => (k === 0 ? 1 : k < 0 ? stepped(a, -k) : sides(k, a, Math.min(0.3, round / w)))
  const bare = (j, t, a) => { const p = line[j], q = line[Math.min(line.length - 1, j + 1)], w = lerp(p[1], q[1], t), y = lerp(p[0], q[0], t), f = lerp(p[3] ?? 0, q[3] ?? 0, t), r = lerp(p[1] * form(a, p[2], p[1]), q[1] * form(a, q[2], q[1]), t) * (1 - f * (1 - Math.abs(Math.cos((a * flutes) / 2)) ** 0.7)); return [Math.sin(a) * r, y, Math.cos(a) * r, w] }
  const rows = (step) => { const out = []; for (let j = 0; j < line.length - 1; j++) { const h = line[j + 1][0] - line[j][0], n = Math.max(1, Math.round(h / step)); for (let k = 0; k < n; k++) out.push([j, k / n, line[j][0] + (h * k) / n]) } out.push([line.length - 2, 1, top]); return out }
  const L = (() => { const R = rows(0.05), t = [0]; for (let k = 1; k < R.length; k++) { const a = bare(R[k - 1][0], R[k - 1][1], 0), b = bare(R[k][0], R[k][1], 0); t.push(t[k - 1] + Math.hypot(b[1] - a[1], b[2] - a[2]) * fine(a[1])) } return { y: R.map((r) => r[2]), t } })()
  const along = (y) => { const { y: Y, t } = L; let lo = 0, hi = Y.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (Y[m] <= y) lo = m; else hi = m } return lerp(t[lo], t[hi], Y[hi] > Y[lo] ? (y - Y[lo]) / (Y[hi] - Y[lo]) : 0) }
  const chart = { w: Math.round(widest * 6.8 * 100) / 100, h: L.t.at(-1) }, across = (a) => { const q = Math.round(a / (2 * Q)), b = a - q * 2 * Q; return q + 0.25 * (Math.tan(b) + b / Q) }
  async function make({ col, row, error = 0, carve = true }) {
    const c = Math.min(col, widest * 0.6), R = rows(row), near = (l, a) => l.some((b) => Math.abs(a - b) < 0.02), fixed = [-Q, Q, 0, -Q / 2, Q / 2, -Q + 0.05, Q - 0.05]; if (col < 0.2) { const extra = Math.max(8, Math.round((widest * 1.7) / c)); for (let i = 0; i <= extra; i++) { const a = -Q + (2 * Q * i) / extra; if (!near(fixed, a)) fixed.push(a) } if (col < 0.06 && line.some((l) => l[3])) for (let i = -4; i <= 4; i++) { const a = (i * Math.PI) / flutes; if (Math.abs(a) < Q && !near(fixed, a)) fixed.push(a) } }
    const at = fixed.sort((a, b) => a - b), p = [], n = [], tan = [], uv = [], orn = [], idx = [], cuts = [...new Set([0, ...carved.flatMap((k) => [k[0], k[1]]), top])].sort((a, b) => a - b), soft = Math.max(0.012, col * 0.7)
    for (let f = 0; f < 4; f++) for (let z = 0; z < cuts.length - 1; z++) {
      const y0 = cuts[z], y1 = cuts[z + 1], cut = carved.find((k) => k[0] === y0), k = cut ? (Array.isArray(cut[2]) ? cut[2][f] : cut[2]) : -1, win = (Array.isArray(cut?.[3]?.[0]) ? cut[3][f] : cut?.[3]) ?? [0, 0, 1, 1], shift = (cut?.[4] ?? 0) * f, rs = R.filter((r) => r[2] >= y0 - 1e-6 && r[2] <= y1 + 1e-6), base = p.length / 3
      for (const [j, t, y] of rs) for (const a of at) {
        const A = a + f * 2 * Q, e = 1e-3, q = bare(j, t, A), l = bare(j, t, A - e), r = bare(j, t, A + e), dn = t > 0 ? bare(j, t - 0.02, A) : j > 0 ? bare(j - 1, 0.8, A) : q, up = t < 0.98 ? bare(j, t + 0.02, A) : q
        const s = [r[0] - l[0], 0, r[2] - l[2]], v = [up[0] - dn[0], up[1] - dn[1], up[2] - dn[2]]; let m = [s[1] * v[2] - s[2] * v[1], s[2] * v[0] - s[0] * v[2], s[0] * v[1] - s[1] * v[0]]; const ml = Math.hypot(...m) || 1; m = m.map((x) => x / ml); const sl = Math.hypot(...s) || 1
        let u = 0, w = 0, d = 0
        if (cut) { const g = line[j][2] === 0 || line[j][2] === 16 || line[j][2] === 8 ? (a + Q) / (2 * Q) : 0.5 + Math.tan(a) / 2; u = win[0] + (win[2] - win[0]) * g + shift; w = win[1] + ((win[3] - win[1]) * (y - y0)) / (y1 - y0); if (carve && col < 0.2) d = proud(k, u, w, soft) * (cut[5] ?? 0.5) * Math.min(1, Math.min(y - y0, y1 - y) / 0.012 + 1e-9, (Q - Math.abs(a)) / 0.06 + 1e-9) }
        p.push(q[0] + m[0] * d, q[1] + m[1] * d, q[2] + m[2] * d); n.push(...m); tan.push(s[0] / sl, 0, s[2] / sl); uv.push(((across(a) + 0.5 + f) / 4) * chart.w, along(y)); orn.push(u, w, k)
      }
      const c_ = at.length; for (let j = 0; j < rs.length - 1; j++) for (let i = 0; i < c_ - 1; i++) { const a = base + j * c_ + i; idx.push(a, a + 1, a + c_ + 1, a, a + c_ + 1, a + c_) }
    }
    let I = new Uint32Array(idx); if (error) { await MeshoptSimplifier.ready; const [J] = MeshoptSimplifier.simplifyWithAttributes(I, new Float32Array(p), 3, new Float32Array(n), 3, [0.012, 0.012, 0.012], null, 0, Math.min(error, widest * 0.05), ['ErrorAbsolute']); I = J }
    const map = new Map(), o = { p: [], n: [], tan: [], uv: [], orn: [], i: [] }; for (const v of I) { let w = map.get(v); if (w === undefined) { map.set(v, (w = map.size)); for (const [key, src, z] of [['p', p, 3], ['n', n, 3], ['tan', tan, 3], ['uv', uv, 2], ['orn', orn, 3]]) for (let c2 = 0; c2 < z; c2++) o[key].push(src[v * z + c2]) } o.i.push(w) }
    return o
  }
  const r = widest * 1.42; return { chart, make, sheets: [...new Set(carved.flatMap((k) => k[2]))], lo: [-r, 0, -r], hi: [r, top, r], widest }
}
/** Lays the plain copies of what repeats into a room's second chunk: they are what shadows and walking need of them. */
export async function lay(c, repeats, mat) {
  if (!c.map) c.mapped(); let k = c.map.charts.length
  for (const r of repeats) { const one = await r.make({ col: 0.3, row: 0.4, error: 0.01, carve: false }); for (const [x, z, t] of r.standing) { const b = c.verts, C = Math.cos(t), S = Math.sin(t), g = (l, a, w) => { for (let v = 0; v < l.length; v += 3) a.push(C * l[v] + S * l[v + 2] + w * x, l[v + 1], C * l[v + 2] - S * l[v] + w * z) }; g(one.p, c.p, 1); g(one.n, c.n, 0); g(one.tan, c.map.tan, 0); c.map.charts.push(null); for (let v = 0; v < one.p.length / 3; v++) { c.m.push(mat); c.map.of.push(k); c.map.uv.push(one.uv[2 * v], one.uv[2 * v + 1]); c.map.orn.push(0, 0, -1, 1) } for (const i of one.i) c.i.push(i + b); k++ } }
  return c
}
export { Chunk }
