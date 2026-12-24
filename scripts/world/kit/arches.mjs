/** Openings: arches, dormers, passages, shafts and screens. */
import { cliff, gold, jali, marble, paving, sandstone } from './stone.mjs'

/**
 * A cusped (multifoil) arch cut in a panel. o = bottom centre, T = unit tangent (left to right seen from the front), F = unit way it faces.
 * W x H is the panel, w the opening, sp the springing height; the foils rise w * 0.62 above it. back: depth of the reveal.
 */
export function cusp(c, o, T, F, W, H, w, sp, back, mat, { foils = 7, rim = gold, y0 = 0, both = false, even = false /* its flat faces in one piece each, for one far off */ } = {}) {
  const n = foils * 6, inner = [], hw = w / 2, rise = Math.min(w * 0.62, H - sp - 0.12)
  for (let k = 0; k <= 3; k++) inner.push([-hw, y0 + (sp - y0) * (k / 3)])
  for (let k = 1; k < n; k++) { const t = k / n, a = Math.PI * (1 - t), f = 1 - 0.115 * Math.abs(Math.cos(t * Math.PI * foils)) ** 2.2, peak = 1 + 0.13 * Math.max(0, 1 - Math.abs(t - 0.5) * 9); inner.push([Math.cos(a) * hw * f, sp + Math.sin(a) * rise * f * peak / 1.13]) }
  for (let k = 3; k >= 0; k--) inner.push([hw, y0 + (sp - y0) * (k / 3)])
  const m = inner.length, outer = inner.map(([x, y], i) => { if (i <= 3) return [-W / 2, y]; if (i >= m - 4) return [W / 2, y]; const a = Math.atan2(y - sp, x), k = Math.cos(a), q = Math.sin(a), t = Math.min(Math.abs(k) > 1e-6 ? W / 2 / Math.abs(k) : 1e9, q > 1e-6 ? (H - sp) / q : 1e9); return [k * t, sp + q * t] })
  // the panel's two top corners must be hit exactly
  for (const sg of [-1, 1]) { let b = 0, bd = 1e9; outer.forEach(([x, y], i) => { const d = Math.hypot(x - (sg * W) / 2, y - H); if (d < bd) { bd = d; b = i } }); outer[b] = [(sg * W) / 2, H] }
  const at = ([x, y], d) => [o[0] + T[0] * x + F[0] * d, o[1] + y, o[2] + T[1] * x + F[1] * d], L = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  const u = (i) => Math.min(m - 1, i)
  c.patch((_, v, i) => at(L(inner[u(i)], outer[u(i)], v), 0), m - 1, even ? 1 : 3, mat)
  if (both) c.patch((_, v, i) => at(L(inner[u(i)], outer[u(i)], v), -back), m - 1, 1, mat, { flip: true })
  if (both && y0 > 0.01) for (const i of [0, m - 1]) { const q = [at(inner[i], 0), at(outer[i], 0), at(outer[i], -back), at(inner[i], -back)], [a, b, e] = q; c.quad(...((b[2] - a[2]) * (e[0] - a[0]) - (b[0] - a[0]) * (e[2] - a[2]) < 0 ? q : [...q].reverse()), mat) } // where its feet end in the air they have an under side
  c.patch((_, v, i) => at(inner[u(i)], -back * v), m - 1, even ? 1 : 2, mat, { flip: true }) // reveal
  if (rim >= 0) { const cx = [0, sp + rise * 0.3], off = (p, d) => { const x = p[0] - cx[0], y = Math.max(0, p[1] - cx[1]) * (p[1] > sp ? 1 : 0), l = Math.hypot(x, y) || 1; return [p[0] + (x / l) * d, p[1] + (y / l) * d] }
    c.patch((_, v, i) => { const e = [[0.02, 0.0], [0.03, 0.05], [0.10, 0.05], [0.11, 0.0]][Math.round(v * 3)]; return at(off(inner[u(i)], e[0]), e[1]) }, m - 1, 3, rim) }
}
/** Horseshoe dormer (kudu) on each face of each tier. */
export function arch(c, ax, az, d, y, zc, r, h) {
  const n = 12, R0 = Math.min(r * 0.8, h * 0.62), th = R0 * 0.32, out = 0.22, T = [-az, ax] // tangent
  const pt = (a, rr, o) => { const t = Math.sin(a) * rr, yy = y + h * 0.42 + Math.cos(a) * rr; return [ax * (d + o) - T[0] * t, yy, zc + az * (d + o) - T[1] * t] }
  const A = (u) => -2.35 + 4.7 * u
  c.patch((u, v) => pt(A(u), R0 - th + th * v, out), n, 1, sandstone); c.patch((u, v) => pt(A(u), R0, out - 0.6 * v), n, 1, sandstone); c.patch((u, v) => pt(A(u), R0 - th, -0.3 + (out + 0.3) * v), n, 1, sandstone)
}
export function tunnel(c, a0, a1, y0, y1, b0, b1, ax, mat, step = 0.9) {
  const L = b1 - b0, W = a1 - a0, h = y1 - y0
  if (ax === 'z') { c.plane([a0, y0, b1], [W, 0, 0], [0, 0, -L], mat === marble ? marble : paving, step); c.plane([a0, y1, b0], [W, 0, 0], [0, 0, L], mat, step); c.plane([a0, y0, b1], [0, 0, -L], [0, h, 0], mat, step); c.plane([a1, y0, b0], [0, 0, L], [0, h, 0], mat, step) }
  else { c.plane([b0, y0, a1], [L, 0, 0], [0, 0, -W], mat === marble ? marble : paving, step); c.plane([b0, y1, a0], [L, 0, 0], [0, 0, W], mat, step); c.plane([b0, y0, a0], [L, 0, 0], [0, h, 0], mat, step); c.plane([b1, y0, a1], [-L, 0, 0], [0, h, 0], mat, step) }
}
/** Light shaft: a rectangle at the ceiling widening to the mountain's skin. */
export function funnel(c, x, z, hx, hz, Hx, Hz, y0, H, mat) {
  const cs = [[-1, 1], [1, 1], [1, -1], [-1, -1]]
  for (let k = 0; k < 4; k++) { const a = cs[k], b = cs[(k + 1) % 4], L = Math.hypot((b[0] - a[0]) * hx, (b[1] - a[1]) * hz)
    // dressed as far as the masons cared; the last reach under the sky is the mountain's own rock, for from above that is all one should see
    const side = (v0, v1, n, m) => c.patch((u, w) => { const v = v0 + (v1 - v0) * w, s = a[0] + (b[0] - a[0]) * u, t = a[1] + (b[1] - a[1]) * u, X = x + s * (hx + (Hx - hx) * v), Q = z + t * (hz + (Hz - hz) * v); return [X, y0 + (H(x + s * Hx, z + t * Hz) - y0) * v, Q] }, Math.max(4, Math.round(L / 1.2)), n, m, { flip: true })
    const cut = Math.max(0.4, 1 - 3.5 / Math.max(3.6, H(x, z) - y0)); side(0, cut, 4, mat); side(cut, 1, 3, cliff) }
}
export function lattice(c, x, z0, J, s) {
  const bar = (ya, za, yb, zb) => { const L = Math.hypot(yb - ya, zb - za); if (L < 0.05) return; const dy = (yb - ya) / L, dz = (zb - za) / L, w = J.bar / 2, d = 0.09, p = (k, side, dep) => [x + dep, ya + dy * L * k + dz * w * side, z0 + za + dz * L * k - dy * w * side]
    const n = Math.max(1, Math.round(L / 1.1)); for (const [sd, dp, sd2, dp2] of [[-1, -d, 1, -d], [1, -d, 1, d], [1, d, -1, d], [-1, d, -1, -d]]) c.patch((u, v) => p(u, sd + (sd2 - sd) * v, dp + (dp2 - dp) * v), n, 1, jali) }
  void s
  const h = J.y1 - J.y0
  for (const dir of [-1, 1]) for (let k = -12; k < 24; k++) { // diagonals clipped to the opening
    const c0 = k * J.pitch * Math.SQRT2 - J.half; let u0 = Math.max(-J.half, Math.min(J.half, c0)), y0 = u0 - c0, u1 = J.half, y1 = u1 - c0
    if (y0 < 0) continue; if (y0 > h) continue; if (y1 > h) { y1 = h; u1 = c0 + h } if (u1 <= u0) continue
    bar(J.y0 + y0, dir * u0, J.y0 + y1, dir * u1)
  }
}
