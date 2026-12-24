/**
 * The Star Chamber: a round room of dark stone under a sky of its own. The dome closes in eleven rings of lotus petals between twenty-four ribs, gold stars between them, on an eye through which
 * the midday sun comes down; in the floor lie the stars of the northern sky, each in its true place round the pole.
 */
import * as P from '../../../src/stone/world/plan.ts'
import { benches } from '../kit/benches.mjs'
import { bent } from '../kit/curved.mjs'
import { doorFrame, kudu } from '../kit/doors.mjs'
import { eave, Face, finer, pilaster, shut } from '../kit/face.mjs'
import { floor } from '../kit/floors.mjs'
import { round, run, worn } from '../kit/lines.mjs'
import { lamp } from '../kit/pillars.mjs'
import { about } from '../kit/ringed.mjs'
import { figure, heightOf, vine } from '../kit/scans.mjs'
import { basalt, gold, granite, inlay, marble, sandstone } from '../kit/stone.mjs'
import { hash } from '../kit/vec.mjs'
import { medal } from '../kit/open.mjs'

const g = P.STAR, C = [g.x, g.zc], A = about(C), { on } = A, TOP = g.h, mat = basalt, away = (a, b) => Math.abs(((a - b + 540) % 360) - 180)
export function carve(Z) {
  const c = Z.star.mapped(), doors = P.LAYOUT.doors.filter((d) => d.a === 'star' || d.b === 'star'), stands = P.NORTH_SLOTS.filter((s) => /^star-\d/.test(s.id)).map((s) => A.azOf([s.x, s.z])), spans = doors.map((d) => A.strip(d, g.r)), wide = (a) => Math.min(9.6, ...spans.flat().map((b) => away(a, b) - 0.6), ...stands.filter((b) => b !== a).map((b) => away(a, b) / 2 - 0.1))
  const W = new A.RoundWall({ r: g.r, y0: 0, y1: TOP, out: true, gaps: doors.map((d, i) => ({ span: spans[i], y1: d.h, whole: true, door: d })), marks: stands.map((a) => ({ span: [a - wide(a), a + wide(a)], whole: true, stand: true })), piece: 3.1 }), n = W.pieces.length
  W.around(c, worn([[0, -0.02], [0.28, -0.02], [0.28, 0.24], ...round(0.14, 0.4, 0.1, -80, 80, 4), [0.08, 0.56], [0, 0.62]], 0.018, 1), { mat, step: 1, rough: 0.008 })
  W.around(c, finer(worn([[0, 4.95], [0.1, 4.98], [0.1, 5.08], [0.05, 5.1], [0.05, 5.5], [0.2, 5.56], [0.2, 5.62], [0.1, 5.66], [0.1, 5.8], [0.3, 5.92], [0.34, TOP], [0, TOP + 0.01]], 0.014, 1), 5.11, 5.49, 0.1), { mat, step: 0.45, rough: 0.008, thin: 0.01, band: { name: 'scroll-a', y0: 5.105, y1: 5.495, raise: 0.8 } }); W.around(c, worn([[0.1, 5.67], [0.13, 5.68], [0.13, 5.78], [0.1, 5.79]], 0.006, 1), { mat: gold, step: 2 })
  for (const f of W.pieces) {
    const k = f.i, m = f.l / 2, next = W.pieces[(k + 1) % n]; if (!f.gap && !next.gap) pilaster(c, f, f.l - 0.02, 0.6, 4.98, 0.42, 0.24, { kind: 1 + (k % 2), seed: k, mat, deep: 0.8, soft: true }); if (f.gap || f.l < 2.2) continue
    const stand = f.stand, w = stand ? 1.05 : 0.82, y0 = stand ? 0.62 : 1.0, y1 = stand ? 4.2 : 3.5, d = stand ? 0.62 : 0.5, a = m - w, b = m + w, back = new Face(f.xz(a, -d), f.xz(b, -d)), l = back.l / 2; f.hole(a, y0, b, y1); shut(c, f, a, y0, b, y1, d)
    if (!stand && k % 2) { const q = 1.3, R = heightOf('rahu'), h = (R.h * q) / R.w - 0.004; back.hole(l - q / 2, y0 + 0.2, l + q / 2, y0 + 0.2 + h); figure(c, 'rahu', back.at(l, y0 + 0.2, 0), back.R, back.F, q, mat, { fine: 0.028, error: 0.006 }) } else if (!stand) medal(c, back, l, (y0 + y1) / 2, 0.55, k, mat)
    else for (const s of [-1, 1]) vine(c, back, l + s * 0.8, y0 + 0.2, y1 - 0.2, 0.24, 0, s > 0 ? 'vine-a' : 'vine-b', mat, hash(k), { deep: 0.9, error: 0.0032 })
    back.wall(c, y0, y1, mat, { step: 2, foot: 0, head: 6.4 }); for (const [p, q] of [[f.xz(a, 0), f.xz(a, -d)], [f.xz(b, -d), f.xz(b, 0)]]) new Face(p, q).wall(c, y0, y1, mat, { step: 2, foot: 0, head: 6.4 }); c.quad(f.at(a, y0, 0), f.at(b, y0, 0), f.at(b, y0, -d), f.at(a, y0, -d), mat); c.quad(f.at(a, y1, -d), f.at(b, y1, -d), f.at(b, y1, 0), f.at(a, y1, 0), mat)
    for (const s of [-1, 1]) pilaster(c, f, m + s * (w + 0.14), y0 - 0.02, y1 + 0.04, 0.24, 0.16, { kind: k % 3, seed: k + s, mat, soft: true, deep: 0.9 }); f.block(c, a - 0.3, y0 - 0.16, b + 0.3, y0 + 0.01, 0.26, mat, { step: 0.8 }); if (stand) eave(c, f, a - 0.34, b + 0.34, y1 + 0.42, 0.55, { seed: k, mat, tall: 0.4 }); else { run(c, f.round(a - 0.3, b + 0.3, 0), worn([[0, y1 + 0.03], [0.18, y1 + 0.04], [0.18, y1 + 0.26], [0.26, y1 + 0.32], [0, y1 + 0.4]], 0.012, 1), { mat, step: 0.8, rough: 0.005, ends: false, band: { name: 'creeper', y0: y1 + 0.05, y1: y1 + 0.255, raise: 0 } }); kudu(c, f, m, y1 + 0.38, 0.4, { seed: k, mat }) }
  }
  for (const f of W.pieces) if (f.door) { const G = wider(f); doorFrame(c, G, G.l / 2, f.l, f.door.h, f.i % 8, { mat, lord: 'rahu', crown: 9, big: 0.8 }) }
  W.walls(c, mat); sky(c); ground(c, W.corners()); benches(c, 'star', mat); P.lampsIn('star').forEach((l) => lamp(c, l))
  c.sector = (x, y, z) => (y > TOP + 0.3 ? 10 : 0) + Math.floor(((A.azOf([x, z]) + 30) % 360) / 60)
}
const wider = (f) => { const m = f.xz(f.l / 2), h = f.l / 2 + 1.6; return new Face([m[0] - f.R[0] * h, m[1] - f.R[1] * h], [m[0] + f.R[0] * h, m[1] + f.R[1] * h]) }
/** The dome. A ring stands never lower than the plan has it; its edge hangs in petals; ribs go up over all of them. */
function sky(c) {
  const K = P.STAR_COURSES, eyeAt = [g.x, 1, g.zc], N = 24, turn = (a) => a * 2 * Math.PI, pt = (r, a, y) => [g.x + Math.sin(a) * r, y, g.zc - Math.cos(a) * r]
  let y0 = TOP; for (const [k, [r, up]] of K.entries()) {
    const r2 = K[k + 1]?.[0] ?? g.eye, m = Math.max(12, Math.round((2 * Math.PI * r) / (r > 6 ? 1.05 : 0.8) / 12) * 12)
    bent(c, (u, v) => pt(r, turn(u), y0 + (up - y0) * v), 96, 1, mat, eyeAt); if (r - r2 > 0.05) bent(c, (u, v) => pt(r + (r2 - r) * v, turn(u), up), 96, 1, mat, eyeAt)
    // the edge over it: petals that hang free, and a line of gold on every third
    for (let q = 0; q < m; q++) { const a0 = turn((q + 0.5) / m), half = Math.PI / m; const leaf = (back) => (u, v) => { const s = u * 2 - 1, w = half * Math.min(1, 1.8 * (1 - v) ** 0.5) * 0.96; return pt(r - 0.03 + back * (1 - 0.7 * s * s) * (1 - v ** 8) - (0.07 + 0.1 * Math.sin(Math.PI * Math.min(1, v + 0.1))) * (1 - 0.7 * s * s), a0 + s * w * (back ? 0.95 : 1), up - 0.02 - (up - y0 + 0.12) * v * (back ? 0.845 : 0.86)) }; bent(c, leaf(0), 4, 5, mat, pt(0, a0, up)); bent(c, leaf(0.018), 4, 5, mat, pt(60, a0, up)) } // free in the air: whoever stands beyond sees its back
    if (k % 3 === 1) c.lathe(g.x, g.zc, [[r - 0.02, up - 0.06], [r - 0.2, up - 0.05], [r - 0.2, up - 0.01], [r - 0.02, up]], 96, gold, { flip: true })
    if (r - r2 > 0.32) { const e = (r + r2) / 2 - 0.05, w = Math.min(0.17, (r - r2) * 0.24); for (let q = 0; q < N; q++) star(c, pt(e, turn((q + 0.5) / N), up - 0.05), w) }
    y0 = up
  }
  // the ribs, from the cornice to the eye: they touch the edge of every ring
  const line = [[g.r - 0.05, TOP - 0.02], ...K.map(([r, up]) => [r - 0.12, up - 0.06]), [g.eye + 0.12, K.at(-1)[1] - 0.1]], S = [[-0.12, 0.02], [-0.12, 0.2], [-0.06, 0.26], [0.06, 0.26], [0.12, 0.2], [0.12, 0.02]]
  for (let q = 0; q < N; q++) { const a = turn(q / N), T = [Math.cos(a), Math.sin(a)]; bent(c, (_, __, i, j) => { const [r, y] = line[i], thin = 0.4 + 0.6 * (r / g.r), [s, d] = S[j], p = pt(Math.max(g.eye + 0.05, r - d * 0.8), a, y - d * 0.75); return [p[0] + T[0] * s * thin, p[1], p[2] + T[1] * s * thin] }, line.length - 1, S.length - 1, mat, eyeAt, { flat: true }) }
  // the eye and the shaft over it, which leans to the midday sun
  const y = K.at(-1)[1], hw = g.eye; c.lathe(g.x, g.zc, [[hw + 0.06, y - 0.12], [hw - 0.1, y - 0.08], [hw - 0.1, y + 0.1], [hw, y + 0.2]], 64, gold, { flip: true })
  bent(c, (u, v) => { const a = turn(u), [w, e, n, s] = g.sky, sx = Math.sin(a), sz = -Math.cos(a), sq = Math.min((sx < 0 ? w : e) / Math.abs(sx || 1e-6), (sz < 0 ? n : s) / Math.abs(sz || 1e-6)), r = hw + (sq - hw) * v, x = g.x + sx * r, z = g.zc + sz * r; return [x, y + 0.18 + (P.mountainY(x, z) + 0.04 - y - 0.18) * v, z] }, 64, 6, sandstone, [g.x, y + 60, g.zc])
}
function star(c, [x, y, z], s) { const pt = (i) => { const b = (i / 16) * Math.PI * 2, r = i % 2 ? s * 0.42 : s; return [x + Math.sin(b) * r, y, z + Math.cos(b) * r] }, m = [x, y - s * 0.4, z]; for (let i = 0; i < 16; i++) c.quad(m, pt(i + 1), pt(i), m, gold) }
/** Bright stars of the northern sky: hours of right ascension, degrees of declination (J2000), how large; and which of them people have always joined. */
const STARS = { polaris: [2.53, 89.26, 2], dubhe: [11.06, 61.75, 2], merak: [11.03, 56.38, 1], phecda: [11.9, 53.69, 1], megrez: [12.26, 57.03, 0], alioth: [12.9, 55.96, 2], mizar: [13.4, 54.93, 1], alkaid: [13.79, 49.31, 2], caph: [0.15, 59.15, 1], schedar: [0.675, 56.54, 1], navi: [0.945, 60.72, 1], ruchbah: [1.43, 60.24, 0], segin: [1.91, 63.67, 0], betelgeuse: [5.92, 7.41, 3], rigel: [5.24, -8.2, 3], bellatrix: [5.42, 6.35, 1], mintaka: [5.53, -0.3, 1], alnitak: [5.68, -1.94, 1], saiph: [5.8, -9.67, 1], sirius: [6.75, -16.72, 4], procyon: [7.65, 5.22, 3], aldebaran: [4.6, 16.51, 2], elnath: [5.44, 28.61, 1], pleiades: [3.79, 24.11, 1], capella: [5.28, 46, 3], castor: [7.58, 31.89, 2], pollux: [7.76, 28.03, 2], regulus: [10.14, 11.97, 2], algieba: [10.33, 19.84, 1], zosma: [11.24, 20.52, 0], denebola: [11.82, 14.57, 1], arcturus: [14.26, 19.18, 4], spica: [13.42, -11.16, 3], antares: [16.49, -26.43, 3], dschubba: [16.01, -22.62, 1], acrab: [16.09, -19.81, 0], larawag: [16.84, -34.29, 1], shaula: [17.56, -37.1, 2], vega: [18.62, 38.78, 4], deneb: [20.69, 45.28, 2], sadr: [20.37, 40.26, 1], albireo: [19.51, 27.96, 0], aljanah: [20.77, 33.97, 0], altair: [19.85, 8.87, 3], fomalhaut: [22.96, -29.62, 2], markab: [23.08, 15.21, 1], scheat: [23.06, 28.08, 1], alpheratz: [0.14, 29.09, 1], algenib: [0.22, 15.18, 0] }
const JOINED = 'dubhe-merak merak-phecda phecda-megrez megrez-dubhe megrez-alioth alioth-mizar mizar-alkaid caph-schedar schedar-navi navi-ruchbah ruchbah-segin betelgeuse-bellatrix bellatrix-mintaka mintaka-alnitak alnitak-betelgeuse alnitak-saiph saiph-rigel rigel-mintaka aldebaran-elnath aldebaran-pleiades castor-pollux regulus-algieba algieba-zosma zosma-denebola denebola-regulus antares-dschubba dschubba-acrab antares-larawag larawag-shaula deneb-sadr sadr-albireo sadr-aljanah markab-scheat scheat-alpheratz alpheratz-algenib algenib-markab'.split(' ').map((s) => s.split('-'))
function ground(c, corners) {
  const R = 8.9, D = -46, at = ([ra, de]) => on(((90 - de) / (90 - D)) * R, 360 - ra * 15), size = [0.055, 0.075, 0.1, 0.13, 0.17], disc = (r, n = 96) => [...Array(n)].map((_, k) => on(r, (k * 360) / n)), holes = []
  for (const [name, s] of Object.entries(STARS)) { if (name === 'polaris') continue; const [x, z] = at(s), r = size[s[2]], n = s[2] > 1 ? 16 : 8, p = [...Array(n)].map((_, k) => { const a = (k * 2 * Math.PI) / n, q = n === 16 && k % 2 ? r * 0.5 : r; return [x + Math.sin(a) * q, z - Math.cos(a) * q] }); holes.push(p); floor(c, p, [], 0, s[2] > 2 ? gold : marble) }
  for (const [a, b] of JOINED) { const p = at(STARS[a]), q = at(STARS[b]), l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], w = 0.009, e0 = size[STARS[a][2]] + 0.03, e1 = l - size[STARS[b][2]] - 0.03; if (e1 - e0 < 0.05) continue; const t = (s, d) => [p[0] + u[0] * s - u[1] * d, p[1] + u[1] * s + u[0] * d], s = [t(e0, -w), t(e1, -w), t(e1, w), t(e0, w)]; holes.push(s); floor(c, s, [], 0, gold) }
  floor(c, disc(R), holes, 0, basalt); floor(c, disc(R + 0.05), [disc(R)], 0, gold)
  // round it the twenty-seven mansions of the moon, as marks on a dial
  const marks = [...Array(27)].map((_, k) => { const a = (k * 360) / 27, m = R + 0.42; return [on(m - 0.22, a), on(m, a + 0.8), on(m + 0.22, a), on(m, a - 0.8)] }); marks.forEach((p) => floor(c, p, [], 0, marble)); floor(c, disc(R + 0.84), [disc(R + 0.05), ...marks], 0, inlay); floor(c, disc(R + 0.9), [disc(R + 0.84)], 0, gold); floor(c, corners, [disc(R + 0.9)], 0, granite, 1, true)
}
