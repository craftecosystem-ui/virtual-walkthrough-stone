/** The Star Chamber. */
import * as P from '../../../src/stone/world/plan.ts'
import { cusp, tunnel } from '../kit/arches.mjs'
import { lamp, pillar } from '../kit/pillars.mjs'
import { basalt, gold, inlay, sandstone } from '../kit/stone.mjs'

const H = P.mountainY
export function carve(Z) {
  const c = Z.star, g = P.STAR, w = P.WELL, gap = Math.asin(g.door / g.r), X = g.x, zc = g.zc, eye = g.eye
  tunnel(c, zc - g.door, zc + g.door, 0, g.doorH, X + Math.sqrt(g.r ** 2 - g.door ** 2), -w.half, 'x', sandstone)
  c.lathe(X, zc, [...Array(13)].map((_, k) => [g.r, (g.h * k) / 12]), 132, sandstone, { a0: Math.PI / 2 + gap, a1: Math.PI * 2.5 - gap, flip: true }); c.lathe(X, zc, [[g.r, g.doorH], [g.r, g.h]], 8, sandstone, { a0: Math.PI / 2 - gap, a1: Math.PI / 2 + gap, flip: true })
  c.patch((u, v) => { const a = u * Math.PI * 2, k = g.r * v; return [X + Math.sin(a) * k, 0, zc + Math.cos(a) * k] }, 84, 16, inlay, { flip: true })
  // the niches stand behind the pieces
  for (let k = 1; k < 15; k++) { const a0 = 90 + k * 24, a = (a0 * Math.PI) / 180, q = g.r * Math.cos(0.18) - 0.1, F = [-Math.sin(a), Math.cos(a)], T = [F[1], -F[0]]; cusp(c, [X + Math.sin(a) * q, 0.9, zc - Math.cos(a) * q], T, F, 4.2, 3.8, 3.1, 2.1, 0.35, sandstone, { foils: 9 }) }
  for (let k = 0; k < 15; k++) { const a = ((90 + (k + 0.5) * 24) * Math.PI) / 180, px = X + Math.sin(a) * (g.r - 0.12), pz = zc - Math.cos(a) * (g.r - 0.12); pillar(c, px, pz, 5.0, 0.3, sandstone, 0.55) }
  c.lathe(X, zc, [[g.r, 4.98], [g.r - 0.5, 5.0], [g.r - 0.56, 5.12], [g.r - 0.42, 5.3], [g.r - 0.3, 5.62], [g.r - 0.36, g.h - 0.28], [g.r, g.h - 0.27]], 120, sandstone, { flip: true })
  c.lathe(X, zc, [[g.r - 0.02, g.h - 0.28], [g.r - 0.36, g.h - 0.2], [g.r - 0.36, g.h - 0.02], [g.r, g.h]], 96, gold, { flip: true })
  // the dome: rings of petals, each standing in from the one below, studded with stars, closing on an eye open to the sky
  const rings = 11, rad = (k) => eye + (g.r - eye) * Math.cos((k / rings) * Math.PI * 0.5), yy = (k) => g.h + g.rise * Math.sin((k / rings) * Math.PI * 0.5)
  for (let k = 0; k < rings; k++) { const r0 = rad(k), r1 = rad(k + 1), y0 = yy(k), y1 = yy(k + 1), n = Math.max(10, Math.round((r0 * 2 * Math.PI) / 1.5)), seg = n * 8, dip = Math.max(0, Math.min(0.13 * (r0 - r1) + 0.05, r0 - r1 - 0.07))
    const petal = (a) => Math.abs(Math.cos((a * n) / 2)) ** 0.7
    c.patch((u, v) => { const a = u * Math.PI * 2, r = r0 - (0.05 + dip * petal(a)) * Math.sin(v * Math.PI * 0.5); return [X + Math.sin(a) * r, y0 + (y1 - y0) * v, zc + Math.cos(a) * r] }, seg, 4, basalt, { flip: true })
    c.patch((u, v) => { const a = u * Math.PI * 2, e = r0 - 0.05 - dip * petal(a), r = e + (r1 - e) * v; return [X + Math.sin(a) * r, y1 - 0.1 * Math.sin(v * Math.PI) * petal(a), zc + Math.cos(a) * r] }, seg, 3, basalt, { flip: true })
    if (k && k % 3 === 0) c.lathe(X, zc, [[r0 + 0.02, y0 - 0.02], [r0 - 0.24, y0], [r0 - 0.24, y0 + 0.06], [r0 - 0.02, y0 + 0.1]], 96, gold, { flip: true })
    if (r0 - r1 > 0.35) for (let q = 0; q < n; q++) { const a = ((q + 0.5) / n) * Math.PI * 2, r = (r0 + r1) / 2 - 0.05, s = Math.min(0.2, (r0 - r1) * 0.24), px = X + Math.sin(a) * r, pz = zc + Math.cos(a) * r; for (let t = 0; t < 16; t++) { const pt = (i) => { const b = (i / 16) * Math.PI * 2, z = i % 2 ? s * 0.45 : s; return [px + Math.sin(b) * z, y1 - 0.02, pz + Math.cos(b) * z] }, m = [px, y1 - 0.09, pz], A = pt(t), B = pt(t + 1); c.quad(m, B, A, m, gold) } } }
  { const y = yy(rings), hw = eye; c.lathe(X, zc, [[hw + 0.02, y - 0.05], [hw - 0.14, y + 0.02], [hw - 0.14, y + 0.2], [hw, y + 0.26]], 64, gold, { flip: true }); c.patch((u, v) => { const a = u * Math.PI * 2, [W, E, N, S] = g.sky, sq = Math.min((Math.sin(a) < 0 ? W : E) / Math.abs(Math.sin(a) || 1e-6), (Math.cos(a) < 0 ? N : S) / Math.abs(Math.cos(a) || 1e-6)), r = hw + (sq - hw) * v, x = X + Math.sin(a) * r, z = zc + Math.cos(a) * r; return [x, y + 0.2 + (H(x, z) + 0.15 - y - 0.2) * v, z] }, 48, 6, sandstone, { flip: true }) }
  P.lampsIn('star').forEach((l) => lamp(c, l))
}
