/**
 * The Court of the Colossus. Nothing here speaks but the figure: high walls of bare rock, five very deep niches in each, a channel of still water, and at its end a niche as tall as a house
 * under the arch of the old cave temples, ribbed like a roof of timber, in which the teacher sits beneath a stone parasol and faces the evening.
 */
import * as P from '../../../src/stone/world/plan.ts'
import { flower } from '../kit/ceilings.mjs'
import { bent, brick, petals } from '../kit/curved.mjs'
import { kudu } from '../kit/doors.mjs'
import { bracket, eave, Face, finer, pilaster, shut, sunk } from '../kit/face.mjs'
import { floor } from '../kit/floors.mjs'
import { arcWay, round, run, worn } from '../kit/lines.mjs'
import { court, frames, rock } from '../kit/open.mjs'
import { COLOSSUS_MESH } from '../kit/reliefs.mjs'
import { climb, figure, heightOf } from '../kit/scans.mjs'
import { ashlar, granite, inlay, limestone, paving, sandstone } from '../kit/stone.mjs'
import { hash } from '../kit/vec.mjs'
import { medal } from '../kit/open.mjs'

const g = P.COLOSSUS, TOP = 9.2, YS = 15.9, RISE = 5.6, POW = 3.2, DEEP = g.back - g.x1, zN = g.zc - g.half, zS = g.zc + g.half
/** The vault over the niche: t from 1 at the wall to 0 in the middle. */
const arch = (e) => [Math.max(0, Math.cos(e)) ** (2 / POW), YS + RISE * Math.max(0, Math.sin(e)) ** (2 / POW)], over = (t) => YS + RISE * Math.max(0, 1 - Math.abs(t) ** POW) ** (1 / POW)
const tri = (v) => { const q = ((v % 2) + 2) % 2; return 0.003 + 0.994 * (q > 1 ? 2 - q : q) }
export function carve(Z) {
  const c = Z.colossus.mapped(), { W } = court(c, 'colossus', { y1: TOP, piece: 6.6, ring: [[g.x0, zN], [g.x1, zN], [g.x1, zS], [g.x0, zS]], marks: [{ at: [g.x1, g.zc], w: 2 * g.niche, apse: true }] }), n = W.pieces.length, plain = (f) => !f.apse
  /* one foot and one cornice round the whole court */
  W.around(c, worn([[0, -0.03], [0.42, -0.03], [0.42, 0.3], [0.34, 0.36], ...round(0.2, 0.52, 0.13, -70, 80, 4), [0.14, 0.7], [0.14, 0.98], [0.2, 1.02], [0.2, 1.1], [0, 1.16]], 0.025, 1), { only: plain, step: 0.9, rough: 0.016 })
  W.around(c, finer(worn([[0, 8.0], [0.16, 8.04], [0.16, 8.14], [0.1, 8.18], [0.1, 8.62], [0.3, 8.7], [0.55, 8.72], [0.62, 8.86], [0.55, 9.0], [0.3, 9.04], [0.2, TOP], [0, TOP]], 0.022, 1), 8.19, 8.61, 0.12), { only: plain, step: 0.5, rough: 0.014, thin: 0.012, band: { name: 'ganas', y0: 8.185, y1: 8.615, raise: 0.9 } })
  for (const f of W.pieces) {
    const m = f.l / 2, north = Math.abs(f.mid[1] - zN) < 0.1, south = Math.abs(f.mid[1] - zS) < 0.1, i = Math.round((f.mid[0] - g.x0) / 6.8 - 0.5)
    if (north || south) deepNiche(c, f, m, (north ? ['teacher', 'departure', 'stupa', 'birth', 'earth'] : ['earth', 'throne', 'teacher', 'departure', 'stupa'])[i], i)
    else if (!f.gap && !f.apse && f.mid[0] < g.x0 + 1 && f.l > 3) { medal(c, f, m, 4.6, 1.15, i, sandstone); for (const s of [-1, 1]) if (m > 2) climb(c, f, m + s * 1.75, 1.7, 7.4, 0.4, 0, sandstone, { seed: i * 3 + s / 2, plant: 'pearls' }) }
    if (f.corner1 && f.l > 2) pilaster(c, f, f.l - 0.5, 1.16, 8.02, 0.8, 0.22, { kind: 2, seed: f.i, soft: true, deep: true }); if (f.corner0 && f.l > 2) pilaster(c, f, 0.5, 1.16, 8.02, 0.8, 0.22, { kind: 2, seed: f.i + n, soft: true, deep: true })
  }
  frames(c, W, (d) => (d.a === 'ante' || d.b === 'ante' ? { k: 2, crown: 1, big: 1.2, lord: 'teacher' } : { k: 5, crown: 9, lord: 'rahu' }))
  W.pieces.find((f) => f.apse).hole(-1, -1, 2 * g.niche + 1, TOP + 1); W.walls(c, sandstone, { step: 2, foot: 0, head: TOP })
  /* the rock over it, higher over the great niche */
  const mid = (s) => { const [x, z] = W.place(s); return x > g.x1 - 0.05 ? Math.abs(z - g.zc) : 99 }
  rock(c, W, { from: (s) => (mid(s) < 9.3 ? over(Math.min(1, mid(s) / g.niche)) + 0.75 : TOP - 0.03), seed: 61, wild: (s) => (mid(s) < 11 ? 0.45 : 0.62), thick: [0.8, 2.6], step: 0.6 })
  niche(c); throne(c); statue(c)
  c.sector = (x, y, z) => (x > 86 ? 20 + (y > 9 ? 1 : 0) : Math.floor((x - g.x0) / 9) + (z > g.zc ? 5 : 0) + (y > TOP ? 10 : 0))
}
/** A niche as deep as an arm-span, plain inside, somebody of the old stories on a high seat at its back; before it two posts carry a stone beam and an eave. */
function deepNiche(c, f, m, name, i) {
  const w = 1.36, deep = 1.45, y0 = 1.16, y1 = 6.15, a = m - w, b = m + w, back = new Face(f.xz(a, -deep), f.xz(b, -deep)), l = back.l / 2; f.hole(a, y0, b, y1); shut(c, f, a, y0, b, y1, deep)
  const { w: sw, h: sh } = heightOf(name), fw = sw > 1 ? 2.1 : 1.95, fh = (sh * fw) / sw, seat = sw > 1 ? 1.75 : 1.95, p = back.at(l, seat, 0)
  back.hole(l - fw / 2, seat, l + fw / 2, seat + fh); figure(c, name, p, back.R, back.F, fw, sandstone, { fine: 0.032, error: 0.007, deep: 1.5 }); back.wall(c, y0, y1, sandstone, { step: 2, foot: 0, head: 9.2 })
  for (const [p0, p1] of [[f.xz(a, 0), f.xz(a, -deep)], [f.xz(b, -deep), f.xz(b, 0)]]) new Face(p0, p1).wall(c, y0, y1, sandstone, { step: 2, foot: 0, head: 9.2 })
  c.quad(f.at(a, y0, 0), f.at(b, y0, 0), f.at(b, y0, -deep), f.at(a, y0, -deep), granite); c.quad(f.at(a, y1, -deep), f.at(b, y1, -deep), f.at(b, y1, 0), f.at(a, y1, 0), sandstone); flower(c, f.xz(m, -deep / 2), y1, 0.55)
  // the seat: a lotus on a block
  back.block(c, l - 1.12, y0, l + 1.12, seat - 0.34, 0.5, sandstone, { step: 0.8, rough: 0.006 }); back.block(c, l - 1.02, seat - 0.34, l + 1.02, seat, 0.36, sandstone, { step: 0.8 }); petals(c, back, l - 1.02, l + 1.02, seat - 0.33, seat - 0.02, 0.26, { d: 0.09, at: 0.36, fine: 3 })
  for (const s of [-1, 1]) { pilaster(c, back, l + s * (fw / 2 + 0.17), seat, seat + fh + 0.06, 0.2, 0.16, { kind: i % 3, seed: i + s, soft: true }); pilaster(c, f, m + s * (w + 0.26), 1.1, y1 + 0.1, 0.46, 0.34, { kind: (i + 1) % 3, seed: i * 3 + s, soft: true, deep: true }); bracket(c, f, m + s * (w + 0.26), y1 + 0.12, 0.16, 0.72, 0.5) }
  run(c, back.round(l - fw / 2 - 0.36, l + fw / 2 + 0.36, 0), worn([[0, seat + fh + 0.04], [0.2, seat + fh + 0.06], [0.2, seat + fh + 0.24], [0.28, seat + fh + 0.29], [0, seat + fh + 0.4]], 0.012, 1), { step: 0.8, rough: 0.005, ends: false, band: { name: 'creeper', y0: seat + fh + 0.07, y1: seat + fh + 0.235, raise: 0 } }); if (seat + fh + 1.0 < y1) { kudu(c, back, l, seat + fh + 0.38, 0.4, { seed: i }); hoodEnds(c, back, l, seat + fh + 0.38, 0.4) }
  run(c, f.round(m - w - 0.66, m + w + 0.66, 0), worn([[0, y1 + 0.08], [0.4, y1 + 0.1], [0.4, y1 + 0.5], [0, y1 + 0.52]], 0.018, 1), { step: 0.8, rough: 0.01, ends: false, band: { name: i % 2 ? 'scroll-a' : 'scroll-b', y0: y1 + 0.11, y1: y1 + 0.49, raise: 0 } }); eave(c, f, m - w - 0.9, m + w + 0.9, y1 + 0.98, 1.05, { seed: i, tall: 0.6 }); if (i % 2 === 0) kudu(c, f, m, y1 + 1.0, 0.52, { seed: i + 3 })
}
/** The two sawn ends of the hood of a kudu(), which stand open: from under it one looked along inside the hood. */
function hoodEnds(c, f, q, y, r) {
  const m = y + r * 0.74, k = Math.min(1, r * 1.6), S = [[1.04, -0.03], [1.03, 0.16], [0.97, 0.2], [0.9, 0.17], [0.88, 0.13], [0.8, 0.13], [0.78, 0.17], [0.72, 0.15], [0.7, -0.03]]
  for (const s of [-1, 1]) { const a = s > 0 ? -0.76 : Math.PI + 0.76, X = Math.cos(a), Y = Math.sin(a); bent(c, (u, _, __, j) => f.at(q + X * r * S[j][0], m + Y * r * S[j][0], -0.05 + (S[j][1] * k + 0.05) * u), 1, S.length - 1, sandstone, f.at(q + X * r + s * Y * 9, m + Y * r - s * X * 9, 0.05)) }
}
/** The great niche: its wall, its vault of ribs and purlins, the arch before it on two giant pilasters. */
function niche(c) {
  const S = (u, r = 1) => [g.x1 + Math.sin(Math.PI * u) * DEEP * r, g.zc - Math.cos(Math.PI * u) * g.niche * r], eye = [g.x1, 9, g.zc], pts = [...Array(41)].map((_, k) => S(1 - k / 40)), way = arcWay(pts), A = [...Array(41)].map((_, k) => S(k / 40))
  floor(c, A, [], 0, paving, 1, true)
  bent(c, (u, v) => { const [x, z] = S(u); return [x, YS * v, z] }, 48, 10, sandstone, eye, { orn: (i, j) => [(i / 48) * 3.4, tri((YS * j) / 64), 14, 1] })
  run(c, way, worn([[0, -0.03], [0.4, -0.03], [0.4, 0.3], [0.32, 0.36], ...round(0.18, 0.52, 0.13, -70, 80, 4), [0.12, 0.7], [0.12, 1.02], [0, 1.1]], 0.025, 1), { rough: 0.012 }); run(c, way, worn([[0, 8.5], [0.14, 8.54], [0.14, 8.92], [0.26, 8.98], [0.26, 9.1], [0, 9.2]], 0.02, 1), { rough: 0.01, band: { name: 'scroll-c', y0: 8.56, y1: 8.9, raise: 0 } })
  run(c, way, worn([[0, YS - 0.9], [0.16, YS - 0.86], [0.16, YS - 0.42], [0.34, YS - 0.3], [0.5, YS - 0.26], [0.5, YS - 0.08], [0.2, YS + 0.02], [0, YS + 0.04]], 0.024, 1), { rough: 0.012, band: { name: 'scroll-a', y0: YS - 0.85, y1: YS - 0.43, raise: 0 } })
  // twelve ribs come together over the figure, nine purlins cross them
  const N = 12, M = 9, rib = (v) => { const e = Math.abs((v % 1) - 0.5); return e < 0.13 ? 1 : e < 0.17 ? (0.17 - e) / 0.04 : 0 }, cols = [...Array(N)].flatMap((_, k) => [0, 0.325, 0.37, 0.5, 0.63, 0.675].map((e) => (k + e) / N)).concat(1), rows = [...Array(M)].flatMap((_, k) => [0, 0.32, 0.38, 0.62, 0.68].map((e) => (k + e) / M)).concat(1)
  bent(c, (_, __, i, j) => { const u = cols[i], v = rows[j], [t, y] = arch((v * Math.PI) / 2), k = Math.max(rib(u * N) * (j < rows.length - 4 ? 1 : 0), 0.55 * rib(v * M)) * (i % (cols.length - 1) ? 1 : 0), [x, z] = S(u, Math.max(0, t - k * 0.036)); return [x, y - k * 0.24, z] }, cols.length - 1, rows.length - 1, sandstone, [94, 14, g.zc])
  // the arch: a band of stone set out from the rock, beam ends under it, a leaf on its crown
  const T = 72, e = (i) => (Math.PI * i) / T, at = (i, o, d) => { const [t, y] = arch(i <= T / 2 ? e(i) : Math.PI - e(i)), s = i <= T / 2 ? 1 : -1, q = arch(Math.min(Math.PI / 2, (i <= T / 2 ? e(i) : Math.PI - e(i)) + 0.02)), p = arch(Math.max(0, (i <= T / 2 ? e(i) : Math.PI - e(i)) - 0.02)), z0 = (p[0] - q[0]) * g.niche, y0 = q[1] - p[1], l = Math.hypot(z0, y0) || 1; return [g.x1 - d, y + (z0 / l) * o, g.zc + s * (t * g.niche + (y0 / l) * o)] }
  const line = [[-0.02, -0.4], [-0.02, 0.86], [0.06, 0.96], [0.4, 0.96], [0.46, 0.8], [0.94, 0.8], [1.0, 1.1], [1.2, 1.1], [1.34, 0.9], [1.34, -1.7]]
  for (let j = 0; j < line.length - 1; j++) { const [a, b] = [line[j], line[j + 1]]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-3) continue; const B = j === 4 ? heightOf('scroll-a') : j === 2 ? heightOf('creeper') : null, wide = Math.hypot(a[0] - b[0], a[1] - b[1]), long = B ? (B.w * wide) / B.h : 1, len = [0]; if (B) for (let i = 1; i <= T; i++) { const p = at(i, a[0], 0), q = at(i - 1, a[0], 0); len.push(len[i - 1] + Math.hypot(p[1] - q[1], p[2] - q[2])) }
    c.patch((_, v, i) => at(i, a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v), T, 1, sandstone, { flip: true, orn: B ? (i, v) => [B.u0 + (len[i] / long) * (B.u1 - B.u0), v ? B.v1 : B.v0, B.k, 1] : null }) }
  for (let k = 1; k < 34; k++) { const i = (k / 34) * T, o = at(i, -0.16, 0.3), p = at(i, 0.2, 0.3), l = Math.hypot(p[1] - o[1], p[2] - o[2]), r = [0, (p[1] - o[1]) / l, (p[2] - o[2]) / l]; brick(c, o, [0.62, 0, 0], r.map((v) => v * 0.15), [0, -r[2] * 0.13, r[1] * 0.13]) }
  const crown = at(T / 2, 1.2, 0); bent(c, (u, v) => { const s = u * 2 - 1, w = 1.7 * (1 - v) ** 1.5 * (1 + 0.35 * Math.sin(v * 7)) + 0.02; return [g.x1 - 1.02 - 0.16 * (1 - s * s) * (1 - v), crown[1] + 1.75 * v, g.zc + s * w] }, 10, 14, sandstone, [60, 20, g.zc]); bent(c, (u, v) => { const s = u * 2 - 1, w = 1.7 * (1 - v) ** 1.5 * (1 + 0.35 * Math.sin(v * 7)) + 0.02; return [g.x1 - 0.7, crown[1] + 1.75 * v, g.zc + s * w] }, 10, 14, sandstone, [99, 20, g.zc])
  // its edge and its foot: between its front and its back one looked in from below and out again
  for (const s of [-1, 1]) bent(c, (u, v) => [g.x1 - 1.02 + 0.32 * u, crown[1] + 1.75 * v, g.zc + s * (1.7 * (1 - v) ** 1.5 * (1 + 0.35 * Math.sin(v * 7)) + 0.02)], 1, 14, sandstone, [g.x1 - 0.86, crown[1] + 1, g.zc + s * 60])
  bent(c, (u, v) => { const s = u * 2 - 1, q = g.x1 - 1.02 - 0.16 * (1 - s * s); return [q + (g.x1 - 0.7 - q) * v, crown[1], g.zc + s * 1.72] }, 10, 1, sandstone, [g.x1 - 0.86, 0, g.zc])
  // the giant pilasters
  const E = new Face([g.x1, zN], [g.x1, zS]), PW = 1.62, D = 1.02; for (const s of [-1, 1]) {
    const q = g.half + s * (g.niche + 0.84), R = E.round(q - PW / 2, q + PW / 2, D, -0.6, 0.12)
    run(c, R, worn([[0, -0.03], [0.34, -0.03], [0.34, 0.7], [0.26, 0.78], ...round(0.12, 1.1, 0.24, -75, 80, 5), [0.08, 1.4], [0.08, 1.56], [0.16, 1.62], [0.16, 1.76], [0, 1.9], [0, 7.7], [0.1, 7.76], [0.1, 8.5], [0, 8.56], [0, 13.1], [0.07, 13.14], [0.07, 13.4], [0, 13.44], [0, 13.7], ...round(-0.02, 14.25, 0.42, -62, 66, 7), [0.06, 14.72], [0.42, 14.95], [0.42, 15.2], [0.24, 15.26], [0.5, YS - 0.06], [-0.2, YS]], 0.03, 1), { step: 9, rough: 0.012, ends: false, band: [{ name: 'ganas', y0: 7.8, y1: 8.47, raise: 0 }, { name: 'creeper', y0: 13.15, y1: 13.39, raise: 0 }] })
    for (const [y0, y1] of [[2.0, 7.6], [8.66, 13.0]]) { for (const e of [-1, 1]) climb(c, E, q + e * 0.275, y0, y1, 0.5, D, sandstone, { plant: 'pearls', seed: y0 + s * 2 + e / 4, step: y0 > 8 ? 0.02 : 0.013, error: y0 > 8 ? 0.005 : 0.0022 }); sunk(c, E, q - 0.55, y0 - 0.02, q + 0.55, y1 + 0.02, D, sandstone); run(c, E.round(q - 0.018, q + 0.018, D + 0.03, D - 0.01, 0.006), [[0, y0, 1, 0], [0, y1, 1, 0]], { step: 9, ends: false }) }  c.quad(E.at(q - PW / 2 - 0.3, YS, D + 0.3), E.at(q + PW / 2 + 0.3, YS, D + 0.3), E.at(q + PW / 2 + 0.3, YS, -0.5), E.at(q - PW / 2 - 0.3, YS, -0.5), sandstone)
  }
}
/** The seat: two rows of lotus petals over a band of creepers, a dark step before it. */
function throne(c) {
  const f = new Face([g.base, g.zc - g.baseHalf], [g.base, g.zc + g.baseHalf]), H = g.baseH, back = -6.9; run(c, f.round(0, f.l, 0, back), worn([[0, -0.02], [0.24, -0.02], [0.24, 0.2], [0.18, 0.25], [0.18, 0.5], [0.24, 0.54], [0.24, 0.6], [0.04, 0.66], [0.04, 1.42], [0.2, 1.45], [0.2, H], [0, H + 0.002]], 0.022, 1), { step: 1.2, rough: 0.012, ends: false, band: { name: 'scroll-c', y0: 0.255, y1: 0.495, raise: 0 } })
  for (const w of [f, new Face([g.base - back, g.zc - g.baseHalf], [g.base, g.zc - g.baseHalf]), new Face([g.base, g.zc + g.baseHalf], [g.base - back, g.zc + g.baseHalf])]) { const side = w !== f, q0 = side && w.left[0] > g.base + 1 ? 3.4 : 0, q1 = side && !q0 ? w.l - 3.4 : w.l; petals(c, w, q0, q1, 1.04, 0.66, 0.5, { d: 0.15, at: 0.04 }); petals(c, w, q0, q1, 1.04, 1.42, 0.5, { d: 0.15, at: 0.04 }) }
  floor(c, [[g.base, g.zc - g.baseHalf], [g.base - back, g.zc - g.baseHalf], [g.base - back, g.zc + g.baseHalf], [g.base, g.zc + g.baseHalf]].reverse(), [], H, limestone); void inlay
}
/** The figure, an open lotus behind its head, a parasol of stone over it. */
function statue(c) {
  const F = COLOSSUS_MESH, x = g.back - 1.0, b = c.verts, N = F.n; c.pad(); for (let i = 0; i < F.p.length; i += 3) { c.p.push(x - F.p[i + 2] * g.tall, g.baseH + F.p[i + 1] * g.tall - 0.05, g.zc + F.p[i] * g.tall); c.n.push(-N[i + 2], N[i + 1], N[i]); c.m.push(sandstone) } c.trace(); const first = c.i.length; for (const i of F.i) c.i.push(b + i); c.pad(); c.sound(b, first)
  medal(c, new Face([97.32, g.zc - 4], [97.32, g.zc + 4]), 4, 14.3, 2.7, 1, sandstone)
  const X = 95.1, y = 17.75, r = 2.15; bent(c, (u, v) => { const a = u * 2 * Math.PI, q = r * v, k = Math.abs(Math.cos(a * 8)) ** 0.5; return [X + Math.sin(a) * q, y + 0.62 * (1 - v * v) - 0.09 * k * v, g.zc - Math.cos(a) * q] }, 96, 8, sandstone, [X, 10, g.zc], { sound: true }); c.lathe(X, g.zc, [[r, y - 0.09], [r + 0.03, y - 0.42], [r + 0.13, y - 0.44], [r + 0.15, y + 0.05], [r + 0.02, y + 0.16], [r * 0.7, y + 0.62], [0.5, y + 0.95], [0.2, y + 1.0], [0.2, y + 2.0], [0.42, y + 2.2], [0.3, y + 3.7]], 48, sandstone)
  flower(c, [X, g.zc], y + 0.62, 0.9)
  void ashlar
}
