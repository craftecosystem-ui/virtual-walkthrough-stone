/**
 * The Hall of Pillars: a drum in the rock on three rings of pillars. From every pillar a beam goes out to the next ring; light falls through eight wells, through the pierced screens on either
 * side, and into the dome over the middle, which closes in nine courses. The pillars themselves are drawn from pillar.mjs, which stands them where the plan has them.
 */
import * as P from '../../../src/stone/world/plan.ts'
import { benches } from '../kit/benches.mjs'
import { doorFrame, kudu } from '../kit/doors.mjs'
import { bracket, Face, finer, pilaster, shrineNiche } from '../kit/face.mjs'
import { floor } from '../kit/floors.mjs'
import { arcWay, flat, round, run, Way, worn } from '../kit/lines.mjs'
import { lamp, lotus, plainPillar } from '../kit/pillars.mjs'
import { about, rib } from '../kit/ringed.mjs'
import { figure, SEATED, STANDING_ONES, vine } from '../kit/scans.mjs'
import { frame, reveal, screen } from '../kit/screens.mjs'
import { ashlar, basalt, granite, inlay, jali, marble, paving, sandstone } from '../kit/stone.mjs'
import { hash } from '../kit/vec.mjs'
import { swung } from '../pillar.mjs'

const H = P.HALL, C = P.CH, h = H.h, A = about(C), { on, azOf } = A, DEG = Math.PI / 180, SKY = P.mountainY, circle = (r, n = 72, o = 0) => [...Array(n)].map((_, k) => on(r, o + (k * 360) / n))
const away = (a, b) => Math.abs(((a - b + 540) % 360) - 180), COURSES = [[H.dome.r, h], ...P.DOME_COURSES.map(([, up], i) => [P.DOME_COURSES[i + 1]?.[0] ?? 0.9, up])]
export function carve(Z) {
  const c = Z.hall.mapped(); ground(c); walls(c); ceiling(c); dome(c); wells(c); benches(c, 'hall'); P.lampsIn('hall').forEach((l) => lamp(c, l)); pillars(Z)
  const ways = P.LAYOUT.doors.filter((d) => d.a === 'hall' || d.b === 'hall').map((d) => azOf(d.a === 'hall' ? d.p : d.q))
  c.leave = (x, y, z) => Math.hypot(x - C[0], z - C[1]) > H.r + 0.03 && y < 7 && ways.some((a) => away(a, azOf([x, z])) < 8)
  c.sector = (x, y, z) => { const r = Math.hypot(x - C[0], z - C[1]); return r < 9.4 ? 8 : Math.floor(((azOf([x, z]) + 22.5) % 360) / 45) }
}
/** The undersides of the small lotuses where the bars of a screen() cross: they stand out over the bars, and from the far side of the screen one looked at them from behind. Laid out as screen() lays the lotuses. */
function lotusBacks(c, f, q0, q1, y0, y1, d, { pitch, bar, thick = 0.18 }) {
  const half = (q1 - q0) / 2, m = (q0 + q1) / 2, high = y1 - y0, r = bar * 0.98, e = thick / 2 - 0.004, step = (pitch * Math.SQRT2) / 2
  for (let k = -20; k < 40; k++) for (let l = -20; l < 40; l++) { const a = (k - l) * step, y = half - (k + l) * step; if (Math.abs(a) > half - r * 0.6 || y < r * 0.6 || y > high - r * 0.6) continue
    for (const s of [1, -1]) c.patch((_, __, i, j) => { const t = (i * Math.PI) / 8, R = j ? 0.0001 : r * (i % 2 ? 0.8 : 1); return f.at(m + a + R * Math.cos(t), y0 + y + R * Math.sin(t), d + s * e) }, 16, 1, jali, { flip: s > 0 }) }
}
/* ------------------------------------------------------------------ the floor */
function ground(c) {
  // round the work in the middle a lotus of sixteen leaves, a ring of pale stone, and from it a band to each great door
  const r0 = 6.9, r1 = 7.5, half = 1.5, R = circle(H.r + 0.02, 96), a0 = Math.asin(half / r1) / DEG, side = (a) => [...Array(33)].map((_, k) => on(r1, a + a0 + ((180 - 2 * a0) * k) / 32)), at = (x, z) => [C[0] + x, C[1] + z], far = H.r - 0.3
  const inlaid = [at(half, -far), ...side(0), at(half, far), at(-half, far), ...side(180), at(-half, -far)] // the ring and both bands are one piece
  floor(c, R, [inlaid], 0, paving, 1, true); floor(c, inlaid, [circle(r0)], 0, inlay, 1, true)
  // a creeper of dark stone along both edges of each band, and a string of lozenges down its middle, dark and red in turn
  for (const g of [-1, 1]) { for (const x of [-1.28, 1.28]) flat(c, new Way([at(x, g * (r1 + 0.1)), at(x, g * (far - 0.12))]), 0.004, -0.11, 0.11, 'creeper', { mat: basalt }); for (let z = r1 + 1.2, k = 0; z < far - 0.8; z += 1.45, k++) { const e = k % 2 ? 0.34 : 0.52; floor(c, [at(0, g * z - e), at(e * 0.8, g * z), at(0, g * z + e), at(-e * 0.8, g * z)], [], 0.004, k % 2 ? sandstone : basalt) } }
  const N = 16, leaf = (k, a, b, w) => { const m = (k * 360) / N, p = []; for (let i = 0; i <= 8; i++) { const t = i / 8; p.push([a + (b - a) * t, w * Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.14)) ** 0.7 * (t === 1 ? 0 : 1)]) } return [...p.map(([r, d]) => on(r, m - d)), ...p.slice(0, -1).reverse().map(([r, d]) => on(r, m + d))] }, leaves = [...Array(N)].map((_, k) => leaf(k, 2.6, 6.55, 10.2))
  floor(c, circle(r0), [...leaves, circle(2.2, 32)], 0, paving); leaves.forEach((p, k) => floor(c, p, [], 0, k % 2 ? granite : marble)); floor(c, circle(2.2, 32), [circle(1.9, 32)], 0, inlay); floor(c, circle(1.9, 32), [], 0, granite)
}
/* ------------------------------------------------------------------ the wall */
function walls(c) {
  const stands = P.SLOTS.filter((s) => s.zone === 'hall' && Math.hypot(s.x - C[0], s.z - C[1]) > 23).map((s) => azOf([s.x, s.z])), J = P.JALI, deep = 3.0
  const doors = P.LAYOUT.doors.filter((d) => d.a === 'hall' || d.b === 'hall').map((d) => ({ span: A.strip(d, H.r), y1: d.h, whole: true, door: d })), e = 4.4
  const W = new A.RoundWall({ r: H.r, y0: 0, y1: h, out: true, piece: 3.4, gaps: doors, marks: P.JALIS.map((j) => ({ span: [j.az - e, j.az + e], jali: j, whole: true })) }), n = W.pieces.length, near = (f) => stands.some((a) => away(a, f.mid) < 4.2)
  W.around(c, finer(worn([[0, -0.03], [0.17, -0.03], [0.17, 0.26], ...round(0.08, 0.42, 0.1, -80, 80, 3), [0.07, 0.55], [0.1, 0.57], [0.1, 1.0], [0.16, 1.03], [0.16, 1.12], [0, 1.18]], 0.018, 1), 0.58, 0.99, 0.09), { step: 0.4, rough: 0.012, thin: 0.01, band: { name: 'blocks', y0: 0.585, y1: 0.985, raise: 0.7 } })
  W.around(c, worn([[0, 6.75], [0.1, 6.79], [0.1, 6.87], [0.05, 6.9], [0.05, 7.42], [0.12, 7.45], [0.12, 7.55], [0, 7.6]], 0.016, 1), { step: 1.6, rough: 0.008, band: { name: 'scroll-b', y0: 6.905, y1: 7.415, raise: 0 } })
  W.around(c, finer(worn([[0, 9.5], [0.1, 9.52], [0.1, 9.62], [0.06, 9.65], [0.06, 10.12], [0.2, 10.18], [0.42, 10.24], [0.44, 10.42], [0.26, 10.6], [0.26, 10.82], [0.1, h + 0.02]], 0.018, 1), 9.66, 10.11, 0.1), { step: 0.45, rough: 0.008, thin: 0.01, band: [{ name: 'ganas', y0: 9.655, y1: 10.115, raise: 0.8 }, { name: 'creeper', y0: 10.61, y1: 10.81, raise: 0 }] })
  for (const f of W.pieces) {
    const k = f.i, next = W.pieces[(k + 1) % n], m = f.l / 2
    if (!f.gap && !next.gap) pilaster(c, f, f.l - 0.02, 0, 9.55, 0.62, 0.26, { kind: k % 3, seed: k })
    if (f.gap) continue
    if (f.jali) { const q0 = m - J.half, q1 = m + J.half; f.hole(q0, J.y0, q1, J.y1); reveal(c, f, q0, q1, J.y0, J.y1, deep + 0.05, ashlar); screen(c, f, q0, q1, J.y0, J.y1, -0.35, J); lotusBacks(c, f, q0, q1, J.y0, J.y1, -0.35, J); frame(c, f, q0, q1, J.y0, J.y1, { seed: k, band: ['creeper', 'scroll-a'][k % 2] }); for (const s of [-1, 0, 1]) kudu(c, f, m + s * 1.05, 7.72, s ? 0.4 : 0.62, { seed: k + s, name: s ? null : SEATED[(k * 3) % 8] }); continue }
    if (f.l < 2.4) continue
    const kind = (k * 5 + (k >> 2)) % 4, q = near(f)
    if (q) { // behind a work: a quiet field between two slim posts, a creeper either side, and over it a horseshoe
      for (const s of [-1, 1]) { pilaster(c, f, m + s * 1.02, 1.16, 4.9, 0.24, 0.13, { kind: (k + 1) % 3, seed: k + s }); vine(c, f, m + s * 0.79, 1.3, 4.7, 0.17, 0, s > 0 ? 'vine-a' : 'vine-b', sandstone, hash(k + s)) } run(c, f.round(m - 1.2, m + 1.2, 0), worn([[0, 4.88], [0.22, 4.9], [0.22, 5.2], [0.3, 5.25], [0.3, 5.34], [0, 5.38]], 0.014, 1), { step: 0.9, rough: 0.006, ends: false, band: { name: 'creeper', y0: 4.92, y1: 5.19, raise: 0 } }); kudu(c, f, m, 5.36, 0.6, { seed: k, name: SEATED[(k * 5 + 1) % 8] })
    } else shrineNiche(c, f, m, 1.62, 1.15, STANDING_ONES[(k * 3 + 2) % 8], { deep: 0.5, seed: k, head: k % 2 ? 'cusp' : 'flat', fine: 0.034, error: 0.01 })
    // the upper storey, a little smaller and in its own order
    if (kind === 0) shrineNiche(c, f, m, 7.95, 0.92, SEATED[(k * 3 + 5) % 8], { near: false, deep: 0.36, seed: k, gable: false, head: 'flat', fine: 0.045 }); else if (kind === 2) for (const s of [-1, 1]) kudu(c, f, m + s * 0.78, 7.72, 0.55, { near: false, seed: k + s }); else for (const s of [-1, 0, 1]) figure(c, STANDING_ONES[(k + s * 3 + 9) % 8], f.at(m + s * 0.92, 7.72, 0.004), f.R, f.F, 0.62, sandstone, { fine: 0.05, error: 0.012, deep: 0.8 })
  }
  for (const g of doors) { const a = (g.span[0] + (((g.span[1] - g.span[0]) % 360) + 360) % 360 / 2) % 360 /* the northern one lies across the zero */, f = new Face(on(H.r - 0.01, a - 9), on(H.r - 0.01, a + 9)), p = on(H.r, a); f.left = [p[0] - (f.R[0] * f.l) / 2, p[1] - (f.R[1] * f.l) / 2]; const big = g.door.w > 5; doorFrame(c, f, f.l / 2, g.door.w, g.door.h, a < 45 || a > 315 ? 1 : a < 135 ? 4 : a < 225 ? 3 : 6, { big: big ? 1.35 : 1.2, crown: big ? 1 : 2, lord: big ? 'ganesha-h' : a < 180 ? 'earth' : 'uma' }) }
  W.walls(c, ashlar)
}
/* ------------------------------------------------------------------ beams from ring to ring, and what lies between them */
const BEAM = [[0.55, h], [0.55, h - 0.62], [0.5, h - 0.66], [0.5, h - 0.76], [0.44, h - 0.8]]
/** Half pillars apart a beam stops on the bracket it rests on. */
const span = (c, a, b, i, cut0, cut1) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; if (l - cut0 - cut1 < 0.4) return; rib(c, [a[0] + u[0] * cut0, a[1] + u[1] * cut0], [b[0] - u[0] * cut1, b[1] - u[1] * cut1], BEAM, sandstone, { seed: i, rough: 0.008, step: 1.4, band: { name: i % 2 ? 'scroll-a' : 'scroll-b', y0: h - 0.6, y1: h - 0.12, raise: 0 } }) }
function ceiling(c) {
  const wells = H.wells.map(([x, z]) => well(x, z).corners)
  floor(c, circle(H.r + 0.02, 96), [circle(COURSES[0][0], 72), ...wells], h, ashlar, -1)
  const half = 1.3; let i = 0
  for (const [k, [n, r]] of H.rings.entries()) { const az = (j) => ((j + 0.5) * 360) / n, next = H.rings[k + 1], chord = next ? next[1] * Math.cos(Math.PI / next[0]) : H.r + 0.05
    for (let j = 0; j < n; j++) { span(c, on(r, az(j)), on(r, az(j + 1)), i++, half, half); const a = az(j); if (H.wells.some(([x, z]) => away(azOf([x, z]), a) < 7 && k === 1)) continue; span(c, on(r, a), on(chord, a), i++, half, next ? 0.5 : 0) } }
  // lotuses in the fields: large ones between the wells, small ones along the wall
  for (let k = 0; k < 8; k++) lotus(c, ...((p) => [p[0], h, p[1]])(on(18.8, k * 45)), 1.25, sandstone); for (let k = 0; k < 24; k++) if (k % 6) lotus(c, ...((p) => [p[0], h, p[1]])(on(12.2, k * 15)), 0.95, sandstone)
  for (let k = 0; k < 32; k++) lotus(c, ...((p) => [p[0], h, p[1]])(on(24.7, k * 11.25)), k % 2 ? 0.8 : 1.05, sandstone)
  // flat borders of creepers under the ceiling, a ring in every aisle
  for (const [r, name] of [[10.0, 'scroll-c'], [14.2, 'creeper'], [23.6, 'creeper'], [26.3, 'scroll-c']]) flat(c, arcWay([...circle(r, 72), on(r, 0)].reverse()), h - 0.004, 0, 0.34, name, { up: -1 })
}
/* ------------------------------------------------------------------ the dome */
function dome(c) {
  const names = ['ganas', 'scroll-a', 'blocks', 'cornice', 'scroll-b', 'creeper', 'scroll-c', 'blocks', 'creeper']
  for (let i = 0; i < COURSES.length - 1; i++) { const [r, y0] = COURSES[i], [r2, y1] = COURSES[i + 1], t = y1 - y0, n = r > 5 ? 72 : 48, pts = circle(r, n), d = r - r2, way = Object.assign(new Way([...pts].reverse(), true), { bent: true })
    run(c, way, finer(worn([[0, y0 - (i ? 0 : 0.02)], [0.07, y0 + 0.02], [0.07, y0 + 0.09], [0.02, y0 + 0.12], [0.02, y1 - 0.2], [0.09, y1 - 0.16], [0.09, y1 - 0.08], [Math.min(d * 0.5, 0.2), y1 - 0.05], [Math.max(d, 0.22), y1]], 0.014, 1), y0 + 0.13, y1 - 0.21, 0.08), { step: r > 6 ? 0.36 : 0.6, rough: 0.005, thin: 0.008, band: { name: names[i], y0: y0 + 0.125, y1: y1 - 0.205, raise: 0.8 } })
    // on every other course a wreath of hanging leaves, each a cusp cut free of the stone
    if (i % 2 === 0 && r2 > 1.5) { const m = Math.round((2 * Math.PI * r2) / 0.62), w = (2 * Math.PI * r2) / m; for (let k = 0; k < m; k++) { const a = ((k + 0.5) * 360) / m, f = new Face(on(r2 + 0.02, a - 1), on(r2 + 0.02, a + 1)), q = f.l / 2; c.patch((u, v) => { const x = (u - 0.5) * w * 0.94 * (1 - 0.94 * v ** 2.2), b = 0.1 * Math.sin(Math.PI * v) * (1 - (2 * u - 1) ** 2); return f.at(q + x, y1 + 0.02 - 0.34 * v, 0.03 + b) }, 4, 4, sandstone, { flip: true }); c.quad(f.at(q - w * 0.46, y1 + 0.02, 0.0), f.at(q + w * 0.46, y1 + 0.02, 0.0), f.at(q, y1 - 0.3, 0.02), f.at(q, y1 - 0.3, 0.02), sandstone, true) } }
  }
  // twelve women who dance under it, each on a bracket of her own, and between them the drum's brackets
  for (let k = 0; k < 12; k++) { const a = k * 30, f = new Face(on(H.dome.r - 0.42, a - 4), on(H.dome.r - 0.42, a + 4)), q = f.l / 2, name = ['dancer-a', 'dancer-b', 'dancer-g', 'mother'][k % 4], w = 0.86; bracket(c, f, q, 11.92, 0.34, 0.42, 0.72, {}); f.block(c, q - 0.44, 11.9, q + 0.44, 12.06, 0.36, sandstone, { back: -0.5 }); f.block(c, q - w / 2, 12.04, q + w / 2, 13.98, 0.02, sandstone, { back: -0.45, r: 0.05 }); figure(c, name, f.at(q, 12.06, 0.022), f.R, f.F, w * 0.98, sandstone, { fine: 0.032, error: 0.008, deep: 1.35 }) }
  // from its crown hangs a lotus, bud under flower
  { const [x, z] = C, y = COURSES.at(-1)[1]; floor(c, circle(1.1, 32), [], y, sandstone, -1); const petal = (r, y0, y1, n, o) => c.patch((u, v) => { const a = u * Math.PI * 2 + o, e = r * (0.35 + 0.65 * Math.sin((0.12 + 0.72 * v) * Math.PI)) * (1 - 0.13 * (1 - Math.abs(Math.cos((a * n) / 2)) ** 0.7) * v); return [x + Math.sin(a) * e, y0 + (y1 - y0) * v, z + Math.cos(a) * e] }, n * 6, 8, sandstone, { flip: true })
    c.lathe(x, z, [[0.9, y], [0.86, y - 0.14], [0.6, y - 0.2], [0.42, y - 0.42], [0.42, y - 0.5]], 32, sandstone, { flip: true }); petal(1.05, y - 0.45, y - 1.15, 12, 0); petal(0.82, y - 1.0, y - 1.75, 10, 0.3); petal(0.58, y - 1.65, y - 2.4, 8, 0.1); c.lathe(x, z, [[0.34, y - 2.3], [0.22, y - 2.5], [0.24, y - 2.6], [0.12, y - 2.78], [0.005, y - 3.0]], 20, sandstone, { flip: true }) }
}
/* ------------------------------------------------------------------ the wells of light */
function well(x, z) { const a = azOf([x, z]) * DEG, F = [Math.sin(a), -Math.cos(a)], R = [-F[1], F[0]], e = H.wellHalf, at = (u, v) => [x + R[0] * u + F[0] * v, z + R[1] * u + F[1] * v]; return { corners: [at(-e, -e), at(e, -e), at(e, e), at(-e, e)], at } }
function wells(c) {
  for (const [i, [x, z]] of H.wells.entries()) { const { corners: q } = well(x, z), top = Math.max(...q.map((p) => SKY(...p)))
    for (let k = 0; k < 4; k++) { let f = new Face(q[k], q[(k + 1) % 4]); if ((x - q[k][0]) * f.F[0] + (z - q[k][1]) * f.F[1] < 0) f = new Face(q[(k + 1) % 4], q[k]); f.wall(c, h - 0.02, top, ashlar, { step: 1.1, foot: h, head: h + 6.4, top: (p) => SKY(p[0], p[2]) - h + 0.02 }); shrineNiche(c, f, f.l / 2, h + 1.3, 0.7, SEATED[(i * 4 + k) % 8], { near: false, deep: 0.02, gable: false, head: 'flat', seed: i * 4 + k, fine: 0.05 }) }
    // its mouth: a collar of two steps, and a border of creepers on the ceiling round it
    const w0 = [...q], area = w0.reduce((s, a, k) => { const b = w0[(k + 1) % 4]; return s + a[0] * b[1] - b[0] * a[1] }, 0), way = new Way(area > 0 ? w0 : [...w0].reverse(), true), inward = way.legs[0].F[0] * (x - way.legs[0].a[0]) + way.legs[0].F[1] * (z - way.legs[0].a[1]) > 0 ? way : new Way([...way.pts].reverse(), true)
    run(c, inward, worn([[-0.5, h + 0.01], [-0.5, h - 0.1], [-0.3, h - 0.12], [-0.3, h - 0.24], [0.06, h - 0.24], [0.06, h + 0.05], [0.0, h + 0.12]], 0.016, 1), { step: 0.9, rough: 0.006 }) }
}
/* ------------------------------------------------------------------ the pillars, plain: what walking, shadows and the photograph need of them (the ones that are seen are drawn from pillar.mjs) */
function pillars(Z) {
  const q = Z.pillars.mapped(), one = plainPillar; for (const [i, [x, z]] of P.PILLARS.entries()) { const t = -P.PILLAR_TURN[i], turned = swung, b = q.verts, id = q.map.charts.push(null) - 1; for (let v = 0; v < one.p.length; v += 3) { const [a, d] = turned(one.p[v], one.p[v + 2], t), [e, f] = turned(one.n[v], one.n[v + 2], t), [g, k] = turned(one.tan[v], one.tan[v + 2], t); q.p.push(a + x, one.p[v + 1], d + z); q.n.push(e, one.n[v + 1], f); q.m.push(sandstone); q.map.of.push(id); q.map.uv.push(one.uv[(v / 3) * 2], one.uv[(v / 3) * 2 + 1]); q.map.tan.push(g, 0, k); q.map.orn.push(0, 0, -1, 1) } for (const v of one.i) q.i.push(v + b) }
}
