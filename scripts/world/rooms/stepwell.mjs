/**
 * The Descent: a star that sinks in five tiers to its water, crossed on every face by narrow stairs; round it a cloister on posts with flat beams and a deep eave,
 * a row of small shrines over it, and then the rock as it was found. The masons' stone turns grey and green towards the water.
 */
import { turningStair } from '../kit/turn.mjs'
import { outline } from '../../../src/stone/world/outline.ts'
import * as P from '../../../src/stone/world/plan.ts'
import { chhatri } from '../kit/balconies.mjs'
import { benches } from '../kit/benches.mjs'
import { doorFrame, kudu } from '../kit/doors.mjs'
import { bracket, Face, finer, pilaster, shrineNiche, shut, turned } from '../kit/face.mjs'
import { floor, inlaid } from '../kit/floors.mjs'
import { arcWay, flat, round, run, Way, worn } from '../kit/lines.mjs'
import { bowl, lamp, lotus } from '../kit/pillars.mjs'
import { post } from '../kit/posts.mjs'
import { about, rib } from '../kit/ringed.mjs'
import { crag } from '../kit/rock.mjs'
import { figure, heightOf, SEATED, STANDING_ONES, vine } from '../kit/scans.mjs'
import { trough } from '../kit/open.mjs'
import { ashlar, basalt, cliff, gold, granite, inlay, land, limestone, marble, paving, sandstone } from '../kit/stone.mjs'
import { hash, smooth } from '../kit/vec.mjs'
import { BREAKERS } from '../../../src/stone/world/lip.ts'
import { boulder } from './rim.mjs'

const W = P.WELL, F = P.FALL, C = P.C2, H = P.mountainY, S = P.WELL_STAIR, w = W.stair, A = about(C), { on, azOf } = A, DEG = Math.PI / 180
/** Heights of the cloister's front: under the beam, over it, the eave, the small shrines, the last string of stone. */
const RISE = { beam: 7.05, over: 7.95, eave: 9.55, last: 13.1 }, INNER = 36.1
/** The star's edges from the main flight round by the east, the north and the west and back to it, cut where the flight comes through. */
const edges = [...P.TIERS, P.DEEP].map((t) => { const q = outline(t).rings()[0].map((p) => ({ p, a: azOf(p) })).filter(({ a }) => Math.abs(a - 180) > 1).sort((a, b) => ((180 - a.a + 360) % 360) - ((180 - b.a + 360) % 360)).map(({ p }) => p), tip = Math.max(...outline(t).rings()[0].map((p) => p[1])), a = q[0], k = (tip - a[1]) / a[0]; return [[w, tip - k * w], ...q, [-w, tip - k * w]] })

export function carve(Z) {
  const c = Z.stepwell.mapped(); c.floor = 0
  cloister(c); front(c); tiers(c); steps(c); water(c); ledge(c); above(c)
  // the stair to the ledge: from the cloister behind the fall into the corner of the hollow
  { const u = [Math.sin(lsAz), -Math.cos(lsAz)], v = [-u[1], u[0]], side = (e) => { const o = [LS.c[0] + v[0] * e, LS.c[1] + v[1] * e]; let l = 1.5; while (Math.hypot(o[0] + u[0] * l - C[0], o[1] + u[1] * l - C[1]) > W.r1 + 0.16) l += 0.005; return [o[0] + u[0] * l, o[1] + u[1] * l] }, z = F.z - F.back; turningStair(c, LS, [{ left: side(-0.75), right: side(0.75), h: 2.6 }, { left: [F.wide, z], right: [7.72, z], h: 2.36 }], { niches: P.NICHES.filter((q) => q.stair === 'ledge') }) }
  benches(c, 'stepwell', limestone); P.lampsIn('stepwell').forEach((l) => (l.reach ? bowl(c, [l.wall[0], l.ledge, l.wall[1]], sandstone) /* in the stair to the ledge */ : lamp(c, l))); for (const { bracket: b } of P.FLANK_DIYAS) if (b) c.lathe(b[0], b[2], [[0.01, b[1] - 0.44], [0.05, b[1] - 0.4], [0.045, b[1] - 0.36], [0.11, b[1] - 0.25], [0.1, b[1] - 0.22], [0.2, b[1] - 0.09], [0.22, b[1] - 0.05], [0.22, b[1] - 0.01], [0.2, b[1]], [0.001, b[1]]], 14, limestone)
  for (const d of [...P.TIER_DIYAS, ...P.FLANK_DIYAS.map((q) => q.at)]) c.lathe(d[0], d[2], [[0.03, d[1]], [0.05, d[1] + 0.02], [0.09, d[1] + 0.08], [0.02, d[1] + 0.05]], 6, limestone)
  const basin = outline(P.WATERS.find((q) => q.zone === 'stepwell').shape(-0.02)); trough(c, P.WATERS.find((q) => q.zone === 'stepwell'), ashlar)
  const deep = [P.DEEP, P.LANE].map(outline), brink = (x, z) => Math.abs(Math.max(...deep.map((o) => o.depth(x, z)))) < 0.045 /* as far as the end of the last tile where the pool's wall meets the lane's */; c.rims = [{ y: W.shelf, up: 0.13, on: brink }, { y: W.shelf - 0.036, up: 0.17, on: (x, z) => !brink(x, z) } /* what the plan leaves of its stairs under the carved ones ends in one line, behind their feet; as high as its lowest tiles reach, or their tips stand as teeth */,
    { y: -0.07, up: 0.12, on: ((edge) => (x, z) => Math.abs(edge.depth(x, z)) < 0.03)(outline(P.WATERS.find((q) => q.zone === 'stepwell').shape(0))) } /* the basin under the fall: the plan's tiles ended in saw teeth along its rim; now in one line below the water, and over it stands the trough */]
  c.leave = (x, y, z) => { const r = Math.hypot(x - C[0], z - C[1]); if (inLedgeStair(x, z) || (Math.abs(y - W.shelf - 0.01) < 0.03 && Math.max(...deep.map((o) => o.depth(x, z))) > 0.03) /* what lies over open water at the height of the shelf is the underside of a stair and carved here */) return false; return y < W.shelf + 0.04 || (basin.holds(x, z) && y < -0.02) }
  c.sector = (x, y, z) => (Math.hypot(x - C[0], z - C[1]) > 34 ? Math.floor(azOf([x, z]) / 45) : 8 + Math.floor(azOf([x, z]) / 90))
}
const LS = P.STAIRS.find((s) => s.id === 'ledge'), lsAz = LS.foot * DEG, inLedgeStair = (x, z) => { const a = x - LS.c[0], b = z - LS.c[1], l = a * Math.sin(lsAz) - b * Math.cos(lsAz); return Math.hypot(a, b) < LS.r + 0.35 || (l > 0 && l < 4 && Math.abs(a * Math.cos(lsAz) + b * Math.sin(lsAz)) < 0.85) || (b > 0 && z < F.z - F.back + 0.4 && x > 7 && x < 11.5) }

/* ------------------------------------------------------------------ where one comes out of the hall */
/** The floor before the first step: a carpet of stone from the cloister to the head of the great flight. In a border of dark stone a lotus whose leaves open towards the water, on either side a field of pavement with a star in it, and at the edge a sill of granite. */
const ARRIVE = (() => { const z0 = S.z0 + 0.62, z1 = S.z0 + 6.6, x = 6.4, box = (a, b, p, q) => [[a, p], [b, p], [b, q], [a, q]]; return { z0, z1, x, box, out: box(-x, x, z0, z1) } })()
function arrive(c) {
  const { z0, z1, x, box, out } = ARRIVE, m = [0, (z0 + z1) / 2 + 0.05], R = 2.62, put = (r, a, o = m) => [o[0] + r * Math.sin(a), o[1] - r * Math.cos(a)], disc = (r, n = 48, o = m) => [...Array(n)].map((_, i) => put(r, (i / n) * 2 * Math.PI, o))
  const leaf = (a, r0, r1, w) => { const n = 9, side = (g) => [...Array(n)].map((_, i) => { const t = i / n; return put(r0 + (r1 - r0) * t, a + (g * w * Math.sin(Math.PI * (0.16 + 0.84 * t)) ** 0.7) / (r0 + (r1 - r0) * t)) }); return [...side(-1), put(r1, a), ...side(1).reverse()] }, N = 16
  const big = [...Array(N)].map((_, k) => ({ p: leaf(((k + 0.5) / N) * 2 * Math.PI, 1.22, 2.42, 0.3), mat: k % 2 ? sandstone : marble })), small = [...Array(8)].map((_, k) => ({ p: leaf((k / 8) * 2 * Math.PI, 0.42, 1.04, 0.19), mat: marble }))
  const star = (o, r, n = 8) => [...Array(n * 2)].map((_, i) => put(i % 2 ? r * 0.72 : r, (i / (n * 2)) * 2 * Math.PI, o))
  const lotus1 = { p: disc(R, 64), mat: marble, in: [{ p: disc(R - 0.09, 64), mat: granite, in: [...big, { p: disc(1.16), mat: marble, in: [{ p: disc(1.1), mat: basalt, in: [...small, { p: disc(0.36, 24), mat: inlay }] }] }] }] }
  const side = (g) => { const a = g > 0 ? 2.95 : -x + 0.62, b = g > 0 ? x - 0.62 : -2.95, o = [(a + b) / 2, m[1]]; return { p: box(a, b, z0 + 0.62, z1 - 0.62), mat: marble, in: [{ p: box(a + 0.07, b - 0.07, z0 + 0.69, z1 - 0.69), mat: paving, slabs: true, in: [{ p: star(o, 1.02), mat: marble, in: [{ p: star(o, 0.93), mat: sandstone, in: [{ p: star(o, 0.5), mat: granite, in: [{ p: disc(0.2, 16, o), mat: inlay }] }] }] }] }] } }
  inlaid(c, out, 0, granite, [{ p: box(-x + 0.2, x - 0.2, z0 + 0.2, z1 - 0.2), mat: marble, in: [{ p: box(-x + 0.28, x - 0.28, z0 + 0.28, z1 - 0.28), mat: limestone, slabs: true, in: [lotus1, side(-1), side(1)] }] }])
  const B = new Way([[x - 0.45, z1 - 0.45], [-x + 0.45, z1 - 0.45], [-x + 0.45, z0 + 0.45], [x - 0.45, z0 + 0.45]], true); flat(c, B, 0.003, -0.1, 0.1, 'creeper', { mat: basalt })
  // the sill, hollowed where all go down, with a hand's breadth of dark stone let in on either side of the way
  inlaid(c, box(-w, w, S.z0, S.z0 + 0.6), 0.003, granite, [-1, 1].map((g) => ({ p: box(g > 0 ? w - 0.62 : -w + 0.2, g > 0 ? w - 0.2 : -w + 0.62, S.z0 + 0.09, S.z0 + 0.51), mat: marble, in: [{ p: [[g * (w - 0.41), S.z0 + 0.13], [g * (w - 0.41) + 0.17, S.z0 + 0.3], [g * (w - 0.41), S.z0 + 0.47], [g * (w - 0.41) - 0.17, S.z0 + 0.3]], mat: basalt }] })))
}
/* ------------------------------------------------------------------ the cloister */
function cloister(c) {
  const gaps = P.LAYOUT.doors.filter((d) => d.a === 'stepwell' || d.b === 'stepwell').map((d) => ({ span: A.strip(d, W.r1), y1: d.h, whole: true, door: d, cell: /^cell/.test(d.b) ? +d.b.slice(4) : 0 }))
  gaps.push({ span: A.strip({ p: on(40, azOf(LS.c)), q: on(43, azOf(LS.c)), w: 1.5 }, W.r1), y1: 2.6, whole: true, stair: true })
  const wall = new A.RoundWall({ r: W.r1, y0: 0, y1: W.h, out: true, piece: 3.2, gaps }), n = wall.pieces.length, basin = outline(P.WATERS.find((q) => q.zone === 'stepwell').shape(0)).rings()[0]
  const ring = (r) => [...Array(96)].map((_, k) => on(r, k * 3.75)); floor(c, wall.corners(), [ring(39.7)], 0, limestone, 1, true); floor(c, ring(39.7), [ring(37.3)], 0, paving, 1, true); floor(c, ring(37.3), [[...edges[0], [-w, S.z0], [w, S.z0]], basin, ARRIVE.out], 0, limestone, 1, true); arrive(c) // the way round it is of darker, harder slabs, and worn
  flat(c, new Way(edges[0]), 0.003, -0.62, -0.2, 'scroll-c', { mat: granite }); flat(c, new Way(edges[0]), 0.003, -0.72, -0.63, 'creeper', { mat: basalt }); for (const r of [39.7, 37.3]) flat(c, new Way(ring(r)), 0.003, -0.07, 0.07, 'creeper', { mat: basalt }); floor(c, wall.corners(), [[...Array(96)].map((_, k) => on(W.half - 0.02, k * 3.75))], W.h, ashlar, -1)
  const near = (f, m) => [...P.SLOTS, ...P.STATIONS].some((s) => { const r = Math.hypot(s.x - C[0], s.z - C[1]); return r > 38 && r < 41 && Math.abs(((azOf([s.x, s.z]) - f.mid + 540) % 360) - 180) * DEG * W.r1 < m })
  /* foot and frieze */
  wall.around(c, worn([[0, -0.03], [0.13, -0.03], [0.13, 0.22], ...round(0.05, 0.36, 0.09, -80, 80, 3), [0.05, 0.48], [0.08, 0.5], [0.08, 0.8], [0.12, 0.83], [0.12, 0.9], [0, 0.94]], 0.016, 1), { step: 1.6, rough: 0.012, band: { name: 'blocks', y0: 0.51, y1: 0.79, raise: 0 } })
  wall.around(c, worn([[0, 7.0], [0.12, 7.04], [0.12, 7.12], [0.07, 7.15], [0.07, 7.6], [0.2, 7.68], [0.34, 7.72], [0.34, 7.9], [0.22, 7.94], [0.22, 8.12], [0, 8.16]], 0.016, 1), { step: 1.6, rough: 0.008, band: { name: 'ganas', y0: 7.16, y1: 7.59, raise: 0 } })
  for (const f of wall.pieces) {
    const k = f.i, next = wall.pieces[(k + 1) % n], q = f.l - 0.02
    if (!f.gap && !next.gap) pilaster(c, f, q, 0, 7.08, 0.5, 0.2, { kind: k % 3, seed: k })
    if (f.gap || f.l < 2) continue
    const m = f.l / 2, wild = (k * 7 + (k >> 2)) % 5, cells = wall.pieces[(k + 1) % n].cell || wall.pieces[(k + n - 1) % n].cell
    if (cells) { shrineNiche(c, f, m, 4.7, 0.62, SEATED[(k * 3) % 8], { deep: 0.3, seed: k, near: false, head: 'flat', gable: false, fine: 0.04, error: 0.01 }); continue }
    if (near(f, 1.7)) { // behind a work the wall is quiet: a smooth field in a frame, with a small gable high over it
      const a = m - 0.85, b = m + 0.85; for (const s of [-1, 1]) pilaster(c, f, m + s * 0.98, 0.92, 4.3, 0.24, 0.13, { kind: (k + 1) % 3, seed: k + s, fine: true }); run(c, f.round(a - 0.3, b + 0.3, 0), worn([[0, 4.28], [0.2, 4.3], [0.2, 4.56], [0.26, 4.6], [0.26, 4.68], [0, 4.72]], 0.014, 1), { step: 0.9, rough: 0.006, ends: false, band: { name: 'creeper', y0: 4.32, y1: 4.55, raise: 0 } }); kudu(c, f, m, 4.7, 0.52, { seed: k, name: k % 2 ? null : 'yogini' }); continue }
    if (wild < 2) shrineNiche(c, f, m, 1.45, 0.98, STANDING_ONES[(k * 3 + 1) % 8], { deep: 0.42, seed: k, head: wild ? 'flat' : 'cusp', fine: 0.036, error: 0.012, posts: turned })
    else if (wild < 4) { shrineNiche(c, f, m, 1.6, 0.92, SEATED[(k * 5 + 2) % 8], { deep: 0.36, seed: k + 3, head: 'flat', fine: 0.034, error: 0.011, posts: turned }) }
    else for (const s of [-1, 0, 1]) vine(c, f, m + s * f.l * 0.23, 1.1, 6.8, 0.42 + 0.06 * hash(k + s), 0, s ? 'vine-b' : 'vine-a', sandstone, hash(k * 3 + s))
  }
  /* the frames of the doors: nine for the cells, each its own; larger ones for the rooms */
  for (const g of wall.pieces.filter((f) => f.gap)) { const a = g.mid, f = new Face(on(W.r1 - 0.01, a - 6), on(W.r1 - 0.01, a + 6)); f.left = [on(W.r1, a)[0] - f.R[0] * f.l / 2, on(W.r1, a)[1] - f.R[1] * f.l / 2]; if (g.stair) doorFrame(c, f, f.l / 2, 1.5, 2.6, 3, { lord: 'nandi' }); else if (g.cell) doorFrame(c, f, f.l / 2, g.door.w, g.door.h, g.cell, { lord: SEATED[(g.cell * 5) % 8], crown: [0, 1, 2, 3, 1, 0, 3, 2, 1, 0][g.cell], big: 0.94 }); else doorFrame(c, f, f.l / 2, g.door.w, g.door.h, g.door.w > 5 ? 5 : g.i % 4, { crown: g.door.w > 5 ? 9 : 2, big: g.door.w > 5 ? 1.0 : 1.05, lord: 'uma' }) }
  wall.walls(c, ashlar)
  /* the ceiling: beams from post to pilaster and round the middle, a lotus in every other field */
  const cols = P.WELL_COLS.map((p) => azOf(p)).sort((a, b) => a - b), beam = (d, h) => [[d, W.h], [d, W.h - h * 0.35], [d - 0.035, W.h - h * 0.42], [d - 0.035, W.h - h * 0.8], [d - 0.09, W.h - h]]
  for (const [i, a] of cols.entries()) rib(c, on(INNER - 0.1, a), on(W.r1 + 0.05, a), beam(0.2, 0.62), sandstone, { seed: i, rough: 0.007, step: 1.2 })
  { const pts = [...Array(33)].map((_, k) => on(38.55, 342 - (k / 32) * 324)).reverse(); const h = beam(0.15, 0.42); const L = h.map(([d, y]) => [-d, y]), line = [...L, ...[...h].reverse()]; run(c, arcWay(pts), line.map((p, j) => { const a = line[Math.max(0, j - 1)], b = line[Math.min(line.length - 1, j + 1)], x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y) || 1; return [p[0], p[1], x / l, y / l] }), { step: 9, ends: false }) }
  for (let i = 0; i < cols.length - 1; i++) for (const [j, r] of [37.35, 39.8].entries()) if ((i + j) % 2 === 0) { const a = (cols[i] + cols[i + 1]) / 2; lotus(c, ...((p) => [p[0], W.h, p[1]])(on(r, a)), 0.62, sandstone, 0.0025) }
}
/* ------------------------------------------------------------------ its front: posts, beams, an eave, small shrines */
function front(c) {
  const cols = P.WELL_COLS.map((p) => azOf(p)).sort((a, b) => a - b), line = [...cols].reverse().map((a) => on(W.half, a)), way = new Way(line)
  for (const [i, a] of cols.entries()) { const [x, z] = on(35.6, a); post(c, x, z, 0, RISE.beam, 0.36, a * DEG, Math.abs(a - 180) < 9 ? 2 : [0, 1, 3, 2, 1, 0, 2, 3][i % 8], { seed: i, mat: sandstone, arms: [1.25, 0.5], cap: 0.85, deep: 0.8, error: 0.004 }) }
  const E = RISE.eave, O = RISE.over
  run(c, way, finer(worn([[-1.1, W.h + 0.02], [-1.1, RISE.beam + 0.5], [-1.04, RISE.beam + 0.45], [-1.04, RISE.beam], [-0.08, RISE.beam], [-0.08, RISE.beam + 0.4], [0, RISE.beam + 0.44], [0, O], [0.07, O + 0.03], [0.07, O + 0.5], [0.2, O + 0.56], [0.75, O + 0.42], [1.42, O + 0.02, 0.014], [1.46, O + 0.12, 0.014], [1.3, O + 0.36], [0.84, O + 0.82], [0.46, O + 1.06], [0.3, O + 1.1], [0.3, O + 1.22], [0.18, O + 1.26], [0.18, E], [0, E + 0.04]], 0.02, 1), O + 0.05, O + 0.48, 0.14), { step: 0.55, rough: 0.012, thin: 0.012, band: [{ name: 'scroll-a', y0: RISE.beam + 0.46, y1: O - 0.02, raise: 0 }, { name: 'ganas', y0: O + 0.045, y1: O + 0.49, raise: 0 }, { name: 'cornice', y0: O + 0.38, y1: O + 1.06, raise: 0 }, { name: 'scroll-c', y0: O + 1.27, y1: E - 0.02, raise: 0 }] })
  run(c, way, worn([[0, RISE.last - 0.55], [0.1, RISE.last - 0.5], [0.1, RISE.last - 0.2], [0.3, RISE.last - 0.24], [0.42, RISE.last - 0.2], [0.42, RISE.last - 0.08], [0.2, RISE.last + 0.12], [0.2, RISE.last + 0.26], [-0.3, RISE.last + 0.3]], 0.018, 1), { step: 1.4, rough: 0.025, band: { name: 'creeper', y0: RISE.last - 0.49, y1: RISE.last - 0.21, raise: 0 } })
  for (const [i, g] of way.legs.entries()) {
    const f = new Face(g.b, g.a), m = f.l / 2, far = { near: false }
    for (const q of [0.9, 2.3, f.l - 0.9]) bracket(c, f, q, O + 0.5, 0.07, 0.85, 0.42, far)
    pilaster(c, f, 0, E, RISE.last - 0.5, 0.5, 0.2, { kind: i % 3, ...far })
    const kind = i % 3; if (kind === 0) { shrineNiche(c, f, m, E + 0.6, 0.78, STANDING_ONES[(i * 5 + 1) % 8], { ...far, deep: 0.45, seed: i, fine: 0.045, error: 0.012, frame: 0, gable: false, head: 'flat' }) }
    else if (kind === 1) for (const s of [-1, 1]) shrineNiche(c, f, m + s * 0.92, E + 0.75, 0.82, SEATED[(i * 3 + s + 8) % 8], { ...far, deep: 0.4, seed: i + s, fine: 0.045, error: 0.012, gable: false, head: 'flat' })
    else { kudu(c, f, m, E + 0.5, 0.86, { near: false, name: SEATED[(i * 7) % 8], seed: i }); for (const s of [-1, 1]) kudu(c, f, m + s * 1.42, E + 0.5, 0.36, { near: false, seed: i + s }) }
    f.wall(c, E, RISE.last, ashlar, { step: 2, foot: 0, head: RISE.last })
  }
}
/* ------------------------------------------------------------------ the five tiers */
/** The middle of the bare stretch of a face's wall that lies nearest to the face's own middle: between two flights, or what a single one leaves free. */
export function bareOf(f, t) {
  const taken = P.CROSSINGS.filter((x) => x.tier === t).flatMap((x) => { const l = [...x.top, x.q].map(([a, b]) => [(a - f.left[0]) * f.R[0] + (b - f.left[1]) * f.R[1], (a - f.left[0]) * f.F[0] + (b - f.left[1]) * f.F[1]]); return l.every(([e, d]) => d > -0.1 && d < P.FLIGHT.deep + 0.1 && e > -1 && e < f.l + 1) && Math.abs(x.out[0] * f.F[0] + x.out[1] * f.F[1]) > 0.99 ? [[Math.min(...l.map(([e]) => e)), Math.max(...l.map(([e]) => e))]] : [] }).sort((a, b) => a[0] - b[0])
  let from = 0; const free = []; for (const [a, b] of [...taken, [f.l, f.l]]) { if (a - from > 0.9) free.push((from + a) / 2); from = Math.max(from, b) }
  return free.sort((a, b) => Math.abs(a - f.l / 2) - Math.abs(b - f.l / 2))[0] ?? f.l / 2
}
/** Where, going down the main flight, one comes below the terrace over tier t: from there to its edge it stands beside the steps as a wall. */
const headOf = (t) => S.z0 - ((t * W.tierH) / S.drop) * (S.z0 - S.z1)
function tiers(c) {
  for (let t = 0; t < W.tiers; t++) {
    const y1 = -t * W.tierH, y0 = y1 - W.tierH, way = new Way(edges[t]), q = edges[t + 1], wet = t === W.tiers - 1
    if (!wet) floor(c, [...edges[t], ...[...q].reverse()], [], y0, limestone, 1, true)
    const all = new Way([[w, headOf(t)], ...edges[t], [-w, headOf(t)]]), cheek = all.legs[0].l, wall = finer(worn([[0, y0 - 0.02], [0.09, y0 - 0.02], [0.09, y0 + 0.2], [0.03, y0 + 0.27], [0, y0 + 0.3], [0, y1 - 0.98], [0.05, y1 - 0.95], [0.05, y1 - 0.88], [0.015, y1 - 0.86], [0.015, y1 - 0.46], [0.05, y1 - 0.43], [0.05, y1 - 0.36], [0, y1 - 0.33], [0, y1 - 0.24], [0.07, y1 - 0.18], [0.07, y1 - 0.035], [0, y1]], 0.022, 2), y1 - 0.85, y1 - 0.47, 0.1), how = { rough: 0.016, mat: wet ? basalt : limestone, thin: 0.01, seed: t, band: { name: ['scroll-a', 'blocks', 'scroll-c', 'creeper', 'blocks'][t], y0: y1 - 0.855, y1: y1 - 0.465, raise: 0.6 } }
    // where one goes past a step away, the wall is another: its edges are knocked about, and on the first tier and the third a creeper cut deep and fine, with its flowers, stands in the place of the
    // calm one. It goes round the corner and on beside the main flight until the steps have risen over it. The two kinds meet behind the landing of the next stair, where nobody sees it; on a face without one, two strides and a half round the corner, and there the deeper cut ends against an upright edge of the wall
    const heads = (g, last) => P.CROSSINGS.filter((x) => x.tier === t).flatMap((x) => { const on = x.top.map((p) => [(p[0] - g.a[0]) * g.T[0] + (p[1] - g.a[1]) * g.T[1], (p[0] - g.a[0]) * g.F[0] + (p[1] - g.a[1]) * g.F[1]]).filter(([e, d]) => Math.abs(d) < 0.3 && e > -0.1 && e < g.l + 0.1).map(([e]) => (last ? g.l - e : e)); return on.length > 1 ? [(Math.min(...on) + Math.max(...on)) / 2] : [] }), bare = (g) => !heads(g).length, meet = (g, last) => (bare(g) ? Math.min(2.25, g.l * 0.42) : Math.min(...heads(g, last)))
    const own = t === 0 || t === 2, hard = finer((own ? wall.map(([d, y, p, q]) => [y > y1 - 0.87 && y < y1 - 0.45 && d < 0.03 ? d - 0.026 : d, y, p, q]) : wall), y1 - 0.85, y1 - 0.47, own ? 0.035 : 0.1).map(([d, y, p, q]) => [d, y, d < 0.012 ? p * 0.2 : p, q]) // what lies back in the wall is not knocked about: only what stands forward gets the blows
    let a = cheek + meet(all.legs[1], false), b = cheek + meet(all.legs.at(-2), true), A0 = a + (a > cheek && !bare(all.legs[1]) ? 0.03 : 0), B0 = all.long - b - (b > cheek && !bare(all.legs.at(-2)) ? 0.03 : 0)
    // where the wall stays bare, between the feet of two flights or beside a single one, somebody sits and looks at the water; the wall is open before each hollow, and runs on under it and over it
    const sits = way.legs.flatMap((g, i) => { const f = new Face(g.b, g.a), p = f.at(f.l / 2, 0, 0.3), n = all.legs.find((q) => q.a === g.a && q.b === g.b); if (f.l < 5 || (Math.abs(p[0]) < 4.4 && p[2] < C[1])) return []; const q = bareOf(f, t), name = SEATED[(i * 3 + t * 5) % 8], { w: e, h } = heightOf(name), foot = y0 + 0.62, w = 0.7; return [{ f, q, name, foot, w, seed: i + t * 9, from: n.s + f.l - q - w / 2, to: n.s + f.l - q + w / 2, top: foot + (w * h) / e + 0.04 }] })
    const upTo = (y) => [...wall.filter((p) => p[1] < y - 1e-4), [0, y, 1, 0]], fromOn = (y) => [[0, y, 1, 0], ...wall.filter((p) => p[1] > y + 1e-4)]; for (const n of sits) { if (n.from < A0) a = A0 = n.from; if (n.to > B0) { B0 = n.to; b = all.long - B0 } } /* who sits close beside the main flight has the knocked wall up to the hollow */ let at = A0
    for (const n of sits) { if (n.from > at) run(c, all, wall, { ...how, from: at, to: n.from, step: 0.4, ends: [at === A0, false] }); for (const l of [upTo(n.foot), fromOn(n.top)]) run(c, all, l, { ...how, from: n.from, to: n.to, step: 0.4, ends: false }); at = n.to; nook(c, n.f, n.q, n.foot, n.w, n.name, wet ? basalt : limestone, n.seed) }
    if (B0 > at) run(c, all, wall, { ...how, from: at, to: B0, step: 0.4, ends: [at === A0, true] })
    if (own) for (const [g, e, d] of [[all.legs[1], a - cheek, 1], [all.legs.at(-2), all.legs.at(-2).l - (b - cheek), -1]]) if (bare(g)) { const v = (o, y) => [g.a[0] + g.T[0] * e + g.F[0] * o, y, g.a[1] + g.T[1] * e + g.F[1] * o], p = v(-0.14, y1 - 0.88), q = v(0.02, y1 - 0.88), r = v(0.02, y1 - 0.44), z = v(-0.14, y1 - 0.44), m = [-g.T[0] * d, -g.T[1] * d], up = (q[0] - p[0]) * m[1] - (q[2] - p[2]) * m[0]; c.quad(...(up > 0 ? [p, q, r, z] : [q, p, z, r]), limestone) }
    for (const [k, [from, to]] of [[0, a + (bare(all.legs[1]) ? 0.045 : 0)], [all.long - b - (bare(all.legs.at(-2)) ? 0.045 : 0), all.long]].entries()) run(c, all, hard, { ...how, from, to, step: wet ? 0.3 : own ? 0.032 : 0.07, rough: 0.024, flakes: true, thin: own ? 0.0025 : 0.004, seed: t * 2 + k + 20, band: own ? { ...how.band, name: k === (t ? 0 : 1) ? 'stair-a' : 'stair-b', at: 0.7 * k + 0.45 * t, raise: 1 } : { ...how.band, at: 0.7 * k + 0.4 * t, raise: 1 } })
  }
}
/* ------------------------------------------------------------------ every stair */
/** One worn step: a tread hollowed where people walk, a round nose, a riser under it. at(u, d): across -1 to 1, d metres on from its front edge. */
function step(c, at, y, rise, tread, seed, n = 6, mat = limestone, sink = 0.05 /* how far its riser goes into the step below */) { const dip = (u) => 0.026 * Math.exp(-((u * 1.6 + 0.3 * (hash(seed) - 0.5)) ** 2)) + 0.006 * hash(seed * 7 + Math.round(u * 9)), L = [[-tread - 0.03, 0], [-0.055, 0], [-0.025, -0.005], [0, -0.019], [-0.012, -rise - sink]]; c.patch((u, _, i, j) => { const x = u * 2 - 1, [d, h] = L[j], e = i === 0 || i === n ? 0 : 1; return at(x, d - (j === 2 || j === 3 ? 0.008 * hash(seed * 3 + i) : 0), y + h - (j < 4 ? dip(x) * e : 0)) }, n, 4, mat) }
function steps(c) {
  /* the main flight: seventy-two steps */
  { const n = 72, d = (S.z0 - S.z1) / n, h = S.drop / n; for (let k = 0; k < n; k++) { const z = S.z0 - (k + 1) * d, y = -(k + 0.5) * h; step(c, (u, e, v) => [u * (w + 0.02), v, z - e], y, h, d, k, 10)
    // its flanks where it lies over a terrace, cut along the very line of the step, so that it is closed to the last finger's breadth; where a terrace lies over it, the terrace's own wall comes round the corner (tiers)
    const X = w + 0.02, low = y - h - 0.05, f0 = z + 0.012, f1 = z + d + 0.012, cuts = [f0, ...edges.slice(0, W.tiers).map((e) => e[0][1]).filter((q) => q > f0 + 1e-4 && q < f1 - 1e-4).sort((p, q) => p - q), f1]
    for (const s of [-1, 1]) { let open = false, i = s > 0 ? 10 : 0, nose = () => 0.008 * hash(k * 3 + i)
      for (let q = 1; q < cuts.length; q++) { const [n0, n1] = [cuts[q - 1], cuts[q]], m = (n0 + n1) / 2, t = edges.slice(0, W.tiers).filter((e) => e[0][1] > m).length, g = t < W.tiers ? -t * W.tierH : P.groundY(s * (w + 0.06), m, 0.5) ?? 0; if (y - g < 0.004) continue; open = true; const lo = g < W.shelf + 0.1 ? W.bed - 0.02 : g - 0.03, [p, r] = s > 0 ? [n1, n0] : [n0, n1]; if (lo < low - 1e-4) c.quad([s * X, lo, p], [s * X, lo, r], [s * X, low, r], [s * X, low, p], limestone) }
      if (open) { const L = [[f1, low], [f1, y], [z + 0.055, y], [z + 0.025 + nose(), y - 0.005], [z + nose(), y - 0.019], [f0, low]].map(([q, v]) => [s * X, v, q]); for (let q = 1; q < 5; q++) { const [p, r] = s > 0 ? [L[q + 1], L[q]] : [L[q], L[q + 1]]; c.quad(L[0], p, r, r, limestone) } } } }
    // under the fall the wall of the deep water and that of the tier above stand in one line, so the plan lays it in tall tiles that pass the shelf, and those are left out here: between them a slit was open, half a metre high. Two stones close it, a finger behind the wall
    for (const s of [-1, 1]) { const [tip, end] = [P.LANE.p[0], P.LANE.p[1]], T = [(end[0] - tip[0]) / Math.hypot(end[0] - tip[0], end[1] - tip[1]), (end[1] - tip[1]) / Math.hypot(end[0] - tip[0], end[1] - tip[1])], long = Math.hypot(end[0] - tip[0], end[1] - tip[1]), back = 0.015, F2 = [T[1], -T[0]], spot = (e, y) => [s * (tip[0] + T[0] * e + F2[0] * back), y, tip[1] + T[1] * e + F2[1] * back]
      c.patch((u, v) => spot(-0.12 + (long + 0.24) * (s > 0 ? u : 1 - u), W.shelf - 2.7 + 2.8 * v), 4, 3, ashlar /* as the wall before it */, { normal: () => [-s * F2[0], 0, -F2[1]] }) }
    // its foot: a footing under the last step, down to the bed of the pool. Without it a swimmer looked in under the whole stair
    const X = w + 0.02, y = -(n - 0.5) * h - h - 0.05, z = S.z1 + 0.012, Q = S.z1 - 0.2, y0 = W.bed - 0.02; c.patch((u, v) => [X - 2 * X * u, y0 + (y - y0) * v, Q], 10, 3, limestone, { normal: () => [0, 0, -1], orn: (i, j) => [(X * 2 * i) / 10 / 6.4, 0.02 + (j * 0.9) / 3, 14, 1] })
    c.quad([-X, y, z], [X, y, z], [X, y, Q], [-X, y, Q], limestone); c.quad([X, y0, z], [X, y0, Q], [X, y, Q], [X, y, z], limestone); c.quad([-X, y0, Q], [-X, y0, z], [-X, y, z], [-X, y, Q], limestone)
    // and its head: the first riser, from the first step up to the sill
    c.quad([w, -0.2, S.z0], [-w, -0.2, S.z0], [-w, 0.003, S.z0], [w, 0.003, S.z0], limestone) }
  flanks(c)
  /* the crossing stairs, flat against their walls: thirteen risers, all alike, on a body of their own that reaches the terrace below */
  for (const [i, x] of P.CROSSINGS.entries()) {
    const alone = x.from === 'main' || (x.from === 'corner' && (x.face === 6 || x.face === 9)), told = alone && !!COMPANY[x.tier] && (x.from === 'main' || x.tier === 2), { risers: n, tread: d, kerb: K } = P.FLIGHT, l = n * d, wet = x.tier === W.tiers - 1, stone = wet ? basalt : limestone, D = [(x.q[0] - x.p[0]) / l, (x.q[1] - x.p[1]) / l], R = [-D[1], D[0]], h = (x.y0 - x.y1) / n, hw = x.w / 2, open = Math.sign(R[0] * x.out[0] + R[1] * x.out[1]) /* the side away from the wall */, foot = x.y1 - (wet ? 0.07 : 0.01)
    const top = (k) => x.y0 - k * h - (i % 2) * 0.002, side = (u) => (u === open ? hw : hw + 0.03 /* it goes into the wall */), at = (s, u, y) => { const a = u * side(Math.sign(u)); return [x.p[0] + D[0] * s + R[0] * a, y, x.p[1] + D[1] * s + R[1] * a] }
    // the tread under riser k reaches from half a tread before k to half a tread beyond it: the slope one walks on goes through its middle
    for (let k = 1; k < n; k++) { const s0 = (k - 0.5) * d, s1 = s0 + d; step(c, (u, e, y) => at(s1 + e, u, y), top(k), h, d, i * 13 + k, 3, stone, k === n - 1 && wet ? 0.07 : 0.05)
      const a = at(s0, open, 0), b = at(s1, open, 0), [p, q] = open > 0 ? [b, a] : [a, b], g = new Face([p[0], p[2]], [q[0], q[2]]), S0 = open > 0 ? -s1 : s0; c.patch((e, v) => [p[0] + (q[0] - p[0]) * e, foot + (top(k) - foot) * v, p[2] + (q[2] - p[2]) * e], 1, 1, stone, { normal: () => [-g.F[0], 0, -g.F[1]], orn: (e, v) => [(S0 + d * e + i * 1.7) / 6.4, 0.01 + (x.tier * 0.17 + ((top(k) - foot) * v) / 6.4) % 0.98, 14, 1] }) }
    // on the open side a raking kerb, a hand above the noses of the steps, so that nobody looks past the edge into the depth; it goes from the landing's edge to the front of the last step, and has a string under its coping, except where a creeper takes that place (beside)
    { const u = open, a0 = 0.5 * d, s1 = (n - 0.5) * d + 0.02, m = Math.max(2, Math.round(((s1 - a0) / d) * 0.8)), S = (q) => a0 + ((s1 - a0) * q) / m, nose = (s) => x.y0 - (s / d - 0.5) * h, high = (s) => nose(s) + 0.2 + 0.008 * Math.sin(s * 3.1 + i), on = (s, o, y) => [x.p[0] + D[0] * s + R[0] * u * (hw + o), y, x.p[1] + D[1] * s + R[1] * u * (hw + o)]
      const line = (s) => [[K, foot], ...(told ? [[K, high(s) - 0.03]] : [[K, high(s) - 0.19], [K + 0.04, high(s) - 0.15], [K + 0.04, high(s) - 0.035]]), [K - 0.025 + (told ? 0 : 0.04), high(s)], [0.02, high(s)], [-0.008, high(s) - 0.03], [-0.008, nose(s) - h * 1.7]], rows = [...Array(m + 1)].map((_, q) => line(S(q)).map(([o, y]) => on(S(q), o, Math.max(foot, y)))); const J = rows[0].length - 1; c.patch((_, __, q, j) => rows[q][j], m, J, stone, { flat: true, flip: u < 0, orn: (q, j) => [(S(q) + i * 1.7 + u) / 6.4, 0.02 + (x.tier * 0.17) % 0.5 + (j < 1 ? 0 : 0.3 + 0.02 * j), 14, 1] })
      for (const q of [0, m]) { const r = rows[q], f = q === 0 === u > 0; const b = on(S(q), -0.008, foot), mid = told ? null : on(S(q), -0.008, r[1][1]) /* the coping stands out over the wall under it, so each is closed by itself */; for (const l of mid ? [[r[0], r[1], mid, b], [mid, ...r.slice(1, -1)]] : [[...r, b]]) for (let j = 1; j < l.length - 1; j++) c.quad(...(f ? [l[0], l[j], l[j + 1], l[j + 1]] : [l[0], l[j + 1], l[j], l[j]]).map((p) => [...p]), stone) } }
    // the landing it starts from. Its side at the wall is in the rock, and that on which it meets its other half inside the stone; under the edge from which the stair goes down only the first riser shows
    const names = x.top.map((_, k) => (k === 0 ? 'wall' : k === 1 ? 'stair' : k === x.top.length - 1 ? (alone ? 'end' : 'joint') : 'front')), area = x.top.reduce((s, a, k) => { const b = x.top[(k + 1) % x.top.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0), N = x.top.length, o = area > 0 ? [...x.top].reverse() : [...x.top], name = area > 0 ? [...Array(N)].map((_, k) => names[(2 * N - 2 - k) % N]) : names, y = x.y0 - 0.004
    floor(c, o, [], y, limestone); if (told) beside(c, x, cheekOf(o, name), foot, y, D, R, i)
    for (let k = 0; k < N; k++) { const a = o[k], b = o[(k + 1) % N], low = name[k] === 'stair' ? y - h - 0.06 : foot; if (name[k] === 'stair' || (!told && (name[k] === 'front' || name[k] === 'end'))) c.quad([a[0], low, a[1]], [b[0], low, b[1]], [b[0], y, b[1]], [a[0], y, a[1]], stone) }
  }
  strings(c)
}
/** What runs level round the side walls of two stairs that share a landing: a foot like that of the terrace's wall, a string halfway up, and under the landing's edge a cornice. Round the inner corners the frieze of the terrace's wall runs on under the cornice, and in the star's points another stands on the string. The two walls and the landing between them lie in one line, or in two that meet where the landing's halves do. */
function strings(c) {
  const { deep, risers, tread, kerb } = P.FLIGHT, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), foot = (x) => { const l = far(x.p, x.q), D = [(x.q[0] - x.p[0]) / l, (x.q[1] - x.p[1]) / l], e = (risers - 0.5) * tread + 0.02, o = x.w / 2 + kerb; return [x.p[0] + D[0] * e + x.out[0] * o, x.p[1] + D[1] * e + x.out[1] * o] }
  for (const [i, x] of P.CROSSINGS.entries()) {
    const alone = x.from === 'main' || (x.from === 'corner' && (x.face === 6 || x.face === 9)), told = alone && (x.from === 'main' || x.tier === 2), J = x.top.at(alone ? -2 : -1), mate = alone ? null : P.CROSSINGS.find((y, k) => k > i && y.tier === x.tier && y.from === x.from && far(y.top.at(-1), J) < 0.01); if (!alone && !mate) continue // its mate has drawn them
    const mat = x.tier === W.tiers - 1 ? basalt : limestone, y0 = x.y1, y1 = x.y0, run0 = (risers - 1) * tread, back = [J[0] - x.out[0] * deep, J[1] - x.out[1] * deep]
    let pts = told ? [foot(x), x.top[1].map((v, k) => v + x.out[k] * (deep + 0.05))] : alone ? [foot(x), x.top.at(-1), back] : [foot(x), J, foot(mate)]
    const T = [pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]], turned = T[1] * x.out[0] - T[0] * x.out[1] < 0; if (turned) pts = pts.reverse()
    const way = new Way(pts), rise = (y) => ((y - y0 - 0.43) / (y1 - y0)) * risers * tread /* so far from its foot the wall is y high */, cut = (r) => ({ from: turned && (told || alone) ? 0 : r, to: turned || mate ? way.long - r : way.long }), o = { mat, step: 0.7, rough: 0.012, seed: i }
    run(c, way, worn([[0, y0], [0.08, y0], [0.08, y0 + 0.17], [0.03, y0 + 0.24], [0, y0 + 0.27]], 0.018, 1), { ...o, from: 0, to: way.long })
    const m = y1 - 1.46; run(c, way, worn([[0, m], [0.035, m + 0.03], [0.035, m + 0.08], [0.075, m + 0.12], [0.075, m + 0.19], [0, m + 0.21]], 0.012, 1), { ...o, ...cut(rise(m + 0.21 + 0.24)) })
    if (mate) { const wide = x.from === 'corner', [yb, yt] = wide ? [y1 - 0.855, y1 - 0.465] : [y1 - 1.19, y1 - 0.89], names = ['scroll-a', 'blocks', 'scroll-c', 'creeper', 'blocks']
      run(c, way, finer(worn([[0, yb - 0.055], [0.04, yb - 0.035], [0.04, yb - 0.005], [0.012, yb], [0.012, yt], [0.04, yt + 0.005], [0.04, yt + 0.03], [0, yt + 0.05]], 0.01, 1), yb, yt, 0.1), { ...o, ...cut(rise(yt + 0.29)), step: 0.35, band: { name: names[(x.tier + (wide ? 0 : 2)) % 5], y0: yb, y1: yt, raise: 0.6 } }) }
    if (x.from === 'corner' && !told) run(c, way, worn([[0, y1 - 0.4], [0.05, y1 - 0.37], [0.05, y1 - 0.24], [0.09, y1 - 0.19], [0.09, y1 - 0.045], [0, y1 - 0.004]], 0.016, 1), { ...o, ...cut(run0 + 0.02) })
  }
}
/**
 * The main flight between walls of its own. Where it lies over a terrace a wall rakes down beside it, a foot and a half over the noses of its steps, to a pier; where the terrace comes level with it one goes through; and
 * where the terrace lies over it a low coping runs along the terrace's edge to a pier on its corner. So on either side from the sill to the water.
 */
function flanks(c) {
  const X = w + 0.02, thick = 0.24, fall = S.drop / (S.z0 - S.z1), z = (a) => S.z0 - a, nose = (a) => -a * fall + 0.1, edge = (t) => S.z0 - edges[t][0][1], level = (t) => ((t + 1) * W.tierH) / fall, P0 = 0.28, free = 0.67
  const side = (s, a0, a1, top, foot, inner, mat, seed) => { const m = Math.max(2, Math.round((a1 - a0) / 0.35)), at = (q) => a0 + ((a1 - a0) * q) / m, line = (a) => { const t = top(a) + 0.006 * Math.sin(a * 3.7 + seed); return [[thick, foot], [thick, t - 0.19], [thick + 0.035, t - 0.155], [thick + 0.035, t - 0.04], [thick, t], [0.03, t], [0, t - 0.03], [0, inner(a)]] }
    const rows = [...Array(m + 1)].map((_, q) => line(at(q)).map(([o, y]) => [s * (X + o), Math.max(foot, y), z(at(q))])); c.patch((_, __, q, j) => rows[q][j], m, 7, mat, { flat: true, flip: s < 0, orn: (q, j) => [(at(q) + seed * 1.3) / 6.4, 0.03 + (seed * 0.17) % 0.5 + (j < 1 ? 0 : 0.2 + 0.02 * j), 14, 1] }) }
  /** A squat pier: a foot, a shaft, a slab, and on it a bud. */
  const pier = (s, a, y0, y1, mat) => { const m = [s * (X + thick / 2), z(a + P0 / 2)], sq = (h, lo, hi, up = true) => { const [x0, x1, z0, z1] = [m[0] - h, m[0] + h, m[1] - h, m[1] + h], q = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]; q.forEach((p, k) => { const r = q[(k + 1) % 4]; c.quad([p[0], lo, p[1]], [r[0], lo, r[1]], [r[0], hi, r[1]], [p[0], hi, p[1]], mat) }); if (up) c.quad([x0, hi, z1], [x1, hi, z1], [x1, hi, z0], [x0, hi, z0], mat) }
    sq(0.165, y0, y0 + 0.14); sq(0.135, y0 + 0.14, y1 - 0.09, false); c.quad([m[0] - 0.165, y1 - 0.09, m[1] - 0.165], [m[0] + 0.165, y1 - 0.09, m[1] - 0.165], [m[0] + 0.165, y1 - 0.09, m[1] + 0.165], [m[0] - 0.165, y1 - 0.09, m[1] + 0.165], mat); sq(0.165, y1 - 0.09, y1); c.lathe(m[0], m[1], [[0.075, y1 - 0.005], [0.1, y1 + 0.03], [0.105, y1 + 0.07], [0.07, y1 + 0.125], [0.012, y1 + 0.165]], 12, mat) }
  for (const s of [-1, 1]) {
    for (let t = -1; t < W.tiers; t++) { const floorY = -(t + 1) * W.tierH, wet = t === W.tiers - 1, mat = wet ? basalt : limestone
      if (t >= 0) { const a0 = edge(t), a1 = wet ? S.z0 - S.z1 - P0 : level(t) - free - P0; side(s, a0 - 0.02, a1 + 0.05, (a) => nose(a) + 0.3, floorY - 0.02, (a) => nose(a) - 0.36, mat, t + 3 + s); pier(s, a1, floorY - 0.02, nose(a1) + 0.44, mat) }
      if (!wet) { const a1 = edge(t + 1) - 0.02 - P0, a0 = t < 0 ? 0.04 : level(t) + free; if (a1 - a0 > P0 + 0.5 /* with less, the pier on the corner stands alone */) { pier(s, a0, floorY - 0.02, floorY + 0.5, limestone); side(s, a0 + P0 - 0.05, a1 + 0.05, () => floorY + 0.36, floorY - 0.02, () => floorY - 0.02, limestone, t + 9 + s) } pier(s, a1, floorY - 0.02, floorY + 0.5, limestone) }
    }
  }
}
/**
 * The landings one passes on the way down the main flight: the side of each that faces the flight, and the one round its corner that looks at the water. `line`: its corners from the reader's left to the
 * right; `big`: which of the two faces the flight.
 */
function cheekOf(o, name) { const n = o.length, k = name.findIndex((q, i) => /end|front/.test(q) && /end|front/.test(name[(i + 1) % n])); return { line: [0, 1, 2].map((i) => o[(k + i) % n]), big: name[k] === 'end' ? 0 : 1 } }
/** Who stands in them, as in the queen's well at Patan: somebody great between two who dance. Never the same beside each other or across the way. */
const COMPANY = { 0: [['dancer-a', 'vishnu', 'dancer-b'], ['dancer-g', 'mother', 'dancer-a']], 1: [['dancer-b', 'harihara', 'dancer-g'], ['dancer-a', 'shiva', 'dancer-b']], 2: [['dancer-g', 'half', 'dancer-a'], ['dancer-b', 'mother', 'dancer-g']] }
/**
 * One band of carving on such a landing, at the height at which the walls of the terraces have theirs: three small niches between posts, a sill under them, a creeper over them that goes on down
 * the side of its stair. Everything else is dressed stone, its corner worn and here and there a piece gone.
 */
function beside(c, x, { line, big }, y0, y1, D, R, seed) {
  const way = new Way([...line].reverse()), faces = [new Face(line[0], line[1]), new Face(line[1], line[2])], f = faces[big], e = 0.06, side = line[1][0] > 0 ? 1 : 0, mat = limestone, o = { mat, step: 0.06, rough: 0.016, flakes: true, seed, thin: 0.003 }
  run(c, way, worn([[0, y0], [0.08, y0], [0.08, y0 + 0.21], [0.03, y0 + 0.28], [0, y0 + 0.31]], 0.02, 1), { ...o, rough: 0.022 })
  run(c, way, worn([[0, y1 - 1.46], [0.035, y1 - 1.43], [0.035, y1 - 1.38], [0.075, y1 - 1.34], [0.075, y1 - 1.27], [0, y1 - 1.25]], 0.012, 1), o)
  run(c, way, finer(worn([[0, y1 - 0.45], [0.055, y1 - 0.43], [0.055, y1 - 0.245], [0.09, y1 - 0.2], [0.09, y1 - 0.04], [0, y1]], 0.016, 2), y1 - 0.415, y1 - 0.255, 0.02), { ...o, step: 0.025, rough: 0.02, band: { name: seed % 2 ? 'stair-a' : 'stair-b', y0: y1 - 0.42, y1: y1 - 0.25, at: seed * 0.31, raise: 1 } })
  // the niches, reckoned from the free corner
  const free = big ? 0 : f.l, s = big ? 1 : -1, small = P.FLIGHT.deep / 1.3 /* they were drawn for a side of 1.3 m */, foot = y1 - 1.25, who = COMPANY[x.tier][side], at = (q) => free + s * q
  for (const [i, [q, wide]] of [[0.25, 0.28], [0.67, 0.4], [1.09, 0.28]].map((p) => p.map((v) => v * small)).entries()) {
    const h = stood(c, f, at(q), foot, wide, who[big ? i : 2 - i], mat), top = foot + h
    if (i !== 1) for (const [k, t] of [[0, 0.03], [1, 0.075], [2, 0.12]]) f.block(c, at(q) - wide * (0.5 - k * 0.13), top + t - 0.02, at(q) + wide * (0.5 - k * 0.13), top + t + 0.03, 0.045 - k * 0.012, mat, { r: 0.008, step: 9 }) // a roof of three beds over the lower ones
  }
  for (const [i, q] of [0.075, 0.43, 0.91, 1.26].map((v) => v * small).entries()) if (q + 0.035 < f.l) turned(c, f, at(q), foot - 0.01, y1 - 0.43, 0.078, 0.056, { kind: (seed + i) % 3, seed: seed + i, mat })
  for (const [k, g] of faces.entries()) g.wall(c, y0, y1, mat, { from: k ? e : 0, to: k ? g.l : g.l - e, step: 3, foot: y0, head: y0 + 6.4 })
  chipped(c, line[1], [-faces[0].R[0], -faces[0].R[1]], faces[1].R, y0, y1, e, seed, mat)
  // and down the side of the stair, under its kerb, the same creeper between two fillets, drawn from the reader's left to the right on either side, a bar across each end
  const d = Math.hypot(x.q[0] - x.p[0], x.q[1] - x.p[1]), hw = x.w / 2 + 0.12, u = Math.sign(R[0] * x.out[0] + R[1] * x.out[1]), high = (t) => x.y0 - (t / d) * (x.y0 - x.y1) + 0.31, t0 = P.FLIGHT.tread / 2 + 0.03, t1 = d * (1 - 0.7 / (x.y0 - x.y1)) - 0.25, B = heightOf(u > 0 ? 'stair-a' : 'stair-b'), tall = 0.24, bed = 0.017, rim = 0.04, n = Math.round((t1 - t0 - 0.07) / 0.03), m = 9
  const T = [t0, t0 + 0.004, t0 + 0.031, ...[...Array(n + 1)].map((_, i) => t0 + 0.035 + ((t1 - t0 - 0.07) * i) / n), t1 - 0.031, t1 - 0.004, t1]; if (u < 0) T.reverse()
  const rows = [[-0.01, 0.4], [rim, 0.395], [rim, 0.37], ...[...Array(m + 1)].map((_, k) => [bed, 0.365 - (tall * k) / m]), [rim, 0.12], [rim, 0.095], [-0.01, 0.09]], k0 = 3, k1 = 3 + m, uv = (t, r) => [B.u0 + ((t * u + seed * 0.37) / ((B.w * tall) / B.h)) * (B.u1 - B.u0), B.v0 + ((B.v1 - B.v0) * (0.365 - r)) / tall]
  const out = (i, j) => { const e = Math.min(i, T.length - 1 - i), [q, r] = rows[j]; if (e === 0) return -0.01; if (e < 3) return Math.min(rim, j === 0 || j === rows.length - 1 ? q : rim); return j > k0 && j < k1 && e > 3 ? bed + B.lift(...uv(T[i], r), 0.02) * (tall / B.h) : q - (j === 1 || j === rows.length - 2 ? 0.010 * hash(seed + i * 1.7 + j) : 0) }
  for (const [j0, j1] of [[0, k0], [k0, k1], [k1, rows.length - 1]]) c.patch((_, __, i, k) => { const j = k + j0, t = T[i], a = hw + out(i, j); return [x.p[0] + D[0] * t + R[0] * u * a, high(t) - rows[j][1], x.p[1] + D[1] * t + R[1] * u * a] }, T.length - 1, j1 - j0, mat, { thin: 0.0025, orn: j0 === k0 ? (i, k) => [...uv(T[i], rows[k + k0][1]), B.k, 1] : null })
}
/** Somebody standing in a hollow as deep as a hand is long, cut as deep as the hollow. Says how high it is. */
function stood(c, f, q, foot, wide, name, mat, d = 0.13) {
  const { w: a, h: b } = heightOf(name), h = (wide * b) / a, x0 = q - wide / 2, x1 = q + wide / 2, y1 = foot + h; f.hole(x0, foot, x1, y1); shut(c, f, x0, foot, x1, y1, d); figure(c, name, f.at(q, foot, -d), f.R, f.F, wide, mat, { fine: 0.018, error: 0.003, deep: 1.5 })
  c.quad(f.at(x0, foot, 0), f.at(x0, foot, -d), f.at(x0, y1, -d), f.at(x0, y1, 0), mat); c.quad(f.at(x1, foot, -d), f.at(x1, foot, 0), f.at(x1, y1, 0), f.at(x1, y1, -d), mat); c.quad(f.at(x0, foot, 0), f.at(x1, foot, 0), f.at(x1, foot, -d), f.at(x0, foot, -d), mat); c.quad(f.at(x0, y1, -d), f.at(x1, y1, -d), f.at(x1, y1, 0), f.at(x0, y1, 0), mat); return h
}
/** An upright corner between two walls that end `e` short of it (A, B: the ways they go from it): rubbed off by hands and shoulders, and now and then a flake is gone. */
function chipped(c, p, A, B, y0, y1, e, seed, mat) {
  const n = Math.round((y1 - y0) / 0.055), off = (j) => { const y = y0 + ((y1 - y0) * j) / n, k = Math.floor(y / 0.31 + hash(seed) * 5), gone = hash(k * 3.7 + seed * 1.9) > 0.62 ? Math.max(0, Math.sin(Math.PI * (y / 0.31 + hash(seed) * 5 - k))) ** 0.6 * (0.018 + 0.026 * hash(k * 5.3 + seed)) : 0; return Math.min(e - 0.006, 0.011 + 0.006 * hash(seed + j * 2.3) + gone) }
  const l = Math.hypot(A[0] + B[0], A[1] + B[1]) || 1, N = [-(A[0] + B[0]) / l, 0, -(A[1] + B[1]) / l]; c.patch((_, __, i, j) => { const [W0, a] = i < 2 ? [A, i ? off(j) : e] : [B, i === 2 ? off(j + 0.4) : e]; return [p[0] + W0[0] * a, y0 + ((y1 - y0) * j) / n, p[1] + W0[1] * a] }, 3, n, mat, { flat: true, normal: () => N })
}
/**
 * A stone the water has rolled and rubbed for longer than the palace stands: one round form with a flatter side or two, shallow hollows, no edge and no joint. b is half its height, the
 * same as a boulder's of the desert (rim.mjs), so that the water finds its top where it looks for it.
 */
function rolled(c, x, y, z, [a, b, d], seed, turn = hash(seed) * 6.28) {
  const C = Math.cos(turn), N = Math.sin(turn), nu = Math.max(24, Math.min(56, Math.round(Math.max(a, d) * 44))), nv = Math.round(nu * 0.6), flats = [0, 1, 2, 3, 4].map((k) => { const t = hash(seed * 1.7 + k * 3.1) * 6.283, up = hash(seed * 2.3 + k * 5.7) * 1.1 - 0.35, r = Math.sqrt(1 - up * up); return [r * Math.sin(t), up, r * Math.cos(t), 0.8 + 0.12 * hash(seed * 4.1 + k * 2.9)] })
  c.patch((u, v) => {
    const p = (u % 1) * Math.PI * 2, t = (v - 0.5) * Math.PI, D = [Math.cos(t) * Math.sin(p), Math.sin(t), Math.cos(t) * Math.cos(p)]; let sum = 1; for (const [i, j, k, e] of flats) { const q = i * D[0] + j * D[1] + k * D[2]; if (q > 0.1) sum += (q / e) ** 9 }
    const r = sum ** (-1 / 9) * (1.03 + 0.035 * Math.sin(D[0] * 3.1 + seed) * Math.sin(D[1] * 3.7 + seed * 1.3) + 0.03 * Math.sin(D[2] * 4.3 + D[0] * 2.1 + seed * 2.1) + 0.008 * Math.sin(D[0] * 11 + D[1] * 7 + seed)), X = D[0] * a * r, Q = D[2] * d * r; return [x + X * C - Q * N, y + D[1] * b * r, z + X * N + Q * C]
  }, nu, nv, sandstone, { thin: 0.006, orn: (i, j) => [seed * 0.37 + (i / nu) * Math.max(1, Math.round((2 * Math.PI * a) / 6.4 * 4) / 4), 0.02 + ((seed * 0.29) % 0.5) + (0.45 * j) / nv, 17, 1] })
}
/* ------------------------------------------------------------------ what the water keeps, and the rock the fall breaks on */
function water(c) {
  { const y = W.bed, z = C[1] - 1; c.plane([-4.2, y + 0.03, z + 4.2], [8.4, 0, 0], [0, 0, -8.4], inlay, 2); c.lathe(0, z, [[6.08, y], [6.06, y + 0.1], [5.86, y + 0.1], [5.84, y]], 4, gold, { flat: true, a0: Math.PI / 4, a1: Math.PI * 2.25 })
    c.lathe(0, z, [[1.7, y], [1.7, y + 0.2], [1.5, y + 0.3], [1.35, y + 0.55], [1.75, y + 0.95], [1.62, y + 1.1], [1.2, y + 1.06], [0.9, y + 1.02], [0.05, y + 1.02]], 64, granite, { rad: (a) => 1 + 0.05 * Math.cos(a * 16) })
    for (let k = 0; k < 8; k++) { const a = (k * 45 + 22.5) * DEG; post(c, Math.sin(a) * 6.2, z + Math.cos(a) * 6.2, y, y + 3.1, 0.26, a, k % 4, { seed: k, cap: 0.4, arms: [0.5, 0.35] }) } }
  // boulders the fall brought down, in its basin and beside the stream on the terraces
  for (const [k, [x, z, r]] of [[-5.6, -187.2, 1.0], [5.9, -187.4, 0.85], [-3.6, -187.9, 0.7], [3.4, -187.7, 0.75], [-7.4, -186.4, 0.8], [7.5, -186.6, 0.7], [-1.9, -188.1, 0.5], [2.0, -188.2, 0.45]].entries()) rolled(c, x, -0.35, z, [r * 1.2, r * 0.95, r], k * 7 + 3)
  // and those on which what falls from the ledge breaks: worn round, their tops a hand or two out of the water, flat enough from front to back to stay behind the basin's edge
  for (const [k, [x, z, r]] of BREAKERS.entries()) rolled(c, x, 0.05 + 0.5 * r - r * 0.95, z, [r * 1.15, r * 0.95, r * 0.75], k * 9 + 5, 0.22 * (k % 2 ? 1 : -1))
  // greater blocks that broke from the cliff: at the feet of the two piers, and on the corners of the ledge, out of the diver's way
  for (const [k, [x, y, z, r]] of [[-9.5, -0.2, -187.3, 0.95], [9.4, -0.25, -187.1, 1.05], [-8.7, -0.15, -186.2, 0.5], [8.5, 9.35, -186.5, 0.5], [-8.35, 9.3, -186.6, 0.62], [-7.5, 9.4, -186.2, 0.3], [7.7, 9.4, -186.1, 0.28]].entries()) rolled(c, x, y, z, [r * 1.15, r * 1.1, r * 0.95], k * 11 + 40)
  for (const s of [-1, 1]) pier(c, s * 7.6, F.z + 1.1, -0.1, F.ledgeY - 1.05, 1.22, 5 + s)
}
/* ------------------------------------------------------------------ the mountain over it */
/** A piece of the mountain left standing: seven upright joints bound it, and each has broken off at heights of its own, so that no line goes round it; deep clefts where two of them meet. */
function pier(c, x, z, y0, y1, r, seed) {
  const N = 7, side = [...Array(N)].map((_, k) => { const a = ((k + 0.35 * (hash(seed + k * 3.7) - 0.5)) / N) * 2 * Math.PI, cuts = []; let y = y0 - 1.5 * hash(seed * 2 + k * 5.1); while (y < y1) { cuts.push([y, 0.8 + 0.34 * hash(seed * 7 + k * 13 + cuts.length * 3.3)]); y += 0.9 + 2.2 * hash(seed * 11 + k * 17 + cuts.length * 7.7) } return { a, cuts } })
  const how = ({ cuts }, y) => { let e = cuts[0][1]; for (let i = 1; i < cuts.length; i++) { const t = Math.max(0, Math.min(1, (y - cuts[i][0]) / 0.09 + 0.5)); e = e * (1 - t) + cuts[i][1] * t } return e }
  const rows = 64, cols = 56, foot = (y) => 0.26 * Math.max(0, 1 - (y - y0) / 1.1) ** 2 + 0.55 * Math.max(0, 1 - (y1 - y) / 1.5) ** 2
  const R = (a, y) => { let sum = 0; for (const s of side) { const q = Math.cos(a - s.a - 0.05 * Math.sin(y * 0.8 + s.a * 3)); if (q > 0.08) sum += (how(s, y) / q) ** -30 } const cleft = side.reduce((m, s, k) => { const b = side[(k + 1) % N].a + (k === N - 1 ? 2 * Math.PI : 0), e = (s.a + b) / 2 + 0.09 * Math.sin(y * 0.9 + k * 2), d = Math.abs(((a - e + 3 * Math.PI) % (2 * Math.PI)) - Math.PI); return Math.max(m, (k % 2 ? 0.2 : 0.09) * Math.max(0, 1 - d / 0.13)) }, 0); return r * (sum ** (-1 / 30) - cleft + foot(y) + 0.018 * Math.sin(a * 9 + y * 5) * Math.sin(y * 7.3 - a * 4)) }
  c.patch((u, v) => { const a = u * 2 * Math.PI, y = y0 + (y1 - y0) * v, d = R(a, y); return [x + Math.sin(a) * d, y, z + Math.cos(a) * d] }, cols, rows, sandstone, { thin: 0.012, orn: (i, j) => [(i / cols) * 1.25, 0.003 + 0.99 * (j / rows), 15, 1] })
}
/* ------------------------------------------------------------------ the ledge from which one dives */
function ledge(c) {
  const y = F.ledgeY, z0 = F.z - F.back, z1 = F.z + F.ledge, z2 = z1 + F.tongue, w = F.wide, y1 = y + F.h, arc = [...Array(13)].map((_, k) => { const x = w - (k * w) / 6; return [x, C[1] - Math.sqrt(W.half ** 2 - x * x)] })
  // the hollow in the rock: a foot, a string under its roof, a shrine to the water in the middle, a lotus on either side
  const walls = [new Face([-w, arc[12][1]], [-w, z0]), new Face([-w, z0], [w, z0]), new Face([w, z0], [w, arc[0][1]])], back = walls[1]; back.hole(w + 7.72, y - 1, 2 * w + 1, y + 2.36)
  const foot = (line, o, to = 2 * w) => { for (const f of walls) run(c, new Way([f.xz(f === back ? to : f.l), f.xz(0)]), line, { mat: sandstone, step: 0.9, rough: 0.012, ...o }) }
  foot(worn([[0, y - 0.02], [0.14, y - 0.02], [0.14, y + 0.24], [0.06, y + 0.34], [0.06, y + 0.68], [0.12, y + 0.72], [0.12, y + 0.8], [0, y + 0.84]], 0.018, 1), { band: { name: 'blocks', y0: y + 0.36, y1: y + 0.67, raise: 0 } }, w + 7.6)
  foot(worn([[0, y1 - 0.9], [0.12, y1 - 0.86], [0.12, y1 - 0.5], [0.24, y1 - 0.44], [0.24, y1 - 0.3], [0.1, y1 - 0.24], [0.1, y1 + 0.01]], 0.018, 1), { band: { name: 'scroll-a', y0: y1 - 0.85, y1: y1 - 0.51, raise: 0 } })
  shrineNiche(c, back, w, y + 1.0, 1.05, 'mother', { deep: 0.55, seed: 5, frame: 0, gable: false, head: 'cusp' }); for (const [i, q] of [2.1, 5.2, 12.8, 15.4].entries()) { kudu(c, back, q, y + 1.3, 0.62, { seed: i, name: i % 3 ? null : SEATED[i + 1] }) }
  for (const q of [0.3, 3.65, 6.9, 11.1, 14.1, 16.45]) pilaster(c, back, q, y + 0.82, y1 - 0.88, 0.42, 0.16, { kind: 1, seed: q }); for (const f of [walls[0], walls[2]]) { shrineNiche(c, f, f.l / 2, y + 1.15, 0.95, SEATED[f.left[0] > 0 ? 2 : 5], { deep: 0.4, seed: 3, gable: false, head: 'flat' }); for (const q of [0.45, f.l - 0.45]) pilaster(c, f, q, y + 0.82, y1 - 0.88, 0.42, 0.16, { kind: 1, seed: q }) }
  for (const f of walls) f.wall(c, y, y1, ashlar, { step: 1.4, foot: y, head: y + 6.4 })
  // a carved jamb on either side of its mouth, from the eave below up into the cliff: it closes the wall's end against the broken rock
  for (const g of [-1, 1]) { const X = w + 0.33, Z = C[1] - Math.sqrt(W.half ** 2 - X * X) - 1.3, f = new Face([X * g - 0.9, Z], [X * g + 0.9, Z]); pilaster(c, f, 0.9, 7.3, y1 + 0.35, 0.74, 1.62, { kind: 2, seed: 8 + g }); f.block(c, 0.28, 7.17, 1.52, 7.32, 1.9, sandstone, { r: 0.02, rough: 0.008, seed: g + 3, back: -0.1 }); c.quad(f.at(1.6, 7.17, -0.05), f.at(0.2, 7.17, -0.05), f.at(0.2, y1 + 0.36, -0.05), f.at(1.6, y1 + 0.36, -0.05), sandstone); c.quad(f.at(0.2, 7.17, -0.04), f.at(1.6, 7.17, -0.04), f.at(1.6, y1 + 0.36, -0.04), f.at(0.2, y1 + 0.36, -0.04), sandstone) // on a plinth, closed below and behind
    // and beside it a shelf of stone over the end of the cloister's ceiling
    const P0 = (x) => [x * g, C[1] - Math.sqrt(36.7 ** 2 - x * x)], [l, r] = g > 0 ? [P0(9.6), P0(12)] : [P0(12), P0(9.6)], k = new Face(l, r); k.block(c, 0, W.h - 0.5, k.l, W.h + 0.13, 1.78, sandstone, { r: 0.03, step: 0.6, rough: 0.014, seed: 4 + g }) }
  floor(c, [[-w, z0], [w, z0], ...arc], [], y1, ashlar, -1); for (const x of [-4.5, 0, 4.5]) lotus(c, x, y1, z0 + 1.9, x ? 0.75 : 1.05, sandstone)
  // the ledge itself and its tongue, with a worn lip all round; under it ribs from the piers to its edge
  const rim = [[w, arc[0][1]], [w, z1], [1.5, z1], [1.1, z2], [-1.1, z2], [-1.5, z1], [-w, z1], [-w, arc[12][1]]], under = y - 1.1, e = 0.42
  floor(c, [[-w, z0], [w, z0], ...rim], [], y, limestone, 1, true)
  run(c, new Way(rim), finer(worn([[-e, under], [-0.14, under + 0.05], [-0.06, under + 0.18], [0, under + 0.24], [0, y - 0.38], [0.1, y - 0.33], [0.17, y - 0.27], [0.17, y - 0.09], [0.1, y - 0.004], [0.02, y - 0.004], [-0.1, y - 0.014]], 0.022, 1), under + 0.25, y - 0.39, 0.12), { step: 0.4, rough: 0.02, thin: 0.012, mat: sandstone, band: { name: 'ganas', y0: under + 0.25, y1: y - 0.39, raise: 0.8 } })
  floor(c, [...arc.map(([x, z]) => [Math.max(-w + e, Math.min(w - e, x)), z]).reverse(), [w - e, z1 - e], [1.53 - e, z1 - e], [1.13 - e, z2 - e], [e - 1.13, z2 - e], [e - 1.53, z1 - e], [e - w, z1 - e]], [], under, ashlar, -1)
  for (let k = 1; k < arc.length; k++) { const [a, b] = [arc[k - 1], arc[k]]; c.quad([a[0], under, a[1]], [b[0], under, b[1]], [b[0], W.h + 0.02, b[1]], [a[0], W.h + 0.02, a[1]], ashlar) }
  for (const x of [-5.1, -2.4, 0, 2.4, 5.1]) rib(c, [x, arc[6][1] + 0.1 + Math.abs(x) * 0.06], [x, x ? z1 - e : z2 - 1.2], [[0.24, under + 0.01], [0.24, under - 0.26], [0.18, under - 0.33]], sandstone, { seed: x + 6, rough: 0.012, step: 0.8 })
}
function above(c) {
  const R = W.half, per = 2 * Math.PI * R, az = (s) => -s / R, X = (s) => Math.abs(R * Math.sin(az(s))), north = (s) => Math.cos(az(s)) > 0
  // beside the fall the wall does not end at the brow: it goes on up the face of the mountain, wherever that stands, so that the cliff of the fall grows out of it
  const face = new Map(), OUT = 24, up = (s) => { const key = Math.round(s * 1000); let q = face.get(key); if (q) return q; const a = az(s) / DEG, m = []; let t = -1e9; for (let i = 0; i <= OUT * 4; i++) m.push((t = Math.max(t, H(...on(R + i / 4, a))))); let e = 0; while (e < OUT * 4 - 8 && !(m[e] > 25 && m[e + 8] - m[e] < 1.2)) e++; const ok = north(s) && X(s) > 4 && m[14] > m[0] + 2.5; q = { m, foot: m[0], head: ok ? Math.max(m[0], m[e] - 0.4) : m[0], ok }; face.set(key, q); return q }
  const steps = Math.round(per / 0.5), brink = [1, -1].map((g) => { let w = 0; for (let i = 0; i <= steps; i++) { const s = (per * i) / steps, x = R * Math.sin(az(s)) * g; if (north(s) && x > w && up(s).ok) w = x } return w }), fade = (s) => { const x = R * Math.sin(az(s)), w = brink[x > 0 ? 0 : 1]; return Math.max(0, Math.min(1, (w - Math.abs(x)) / 2.6)) }
  const head = (s) => { const q = up(s); return q.ok ? q.foot + (q.head - q.foot) * fade(s) ** 0.6 : q.foot }
  // over the ledge the whole cliff stands a little forward, the fall's part as well as its sides: no line shows where the one becomes the other
  // and outward it goes under the mountain's skin bed by bed, one reaching three metres further than the next
  const ends = (s, y) => { const t = y / 2.3 + 0.4 * Math.sin(y), j = Math.floor(t), far = (k) => 0.3 + 3.6 * hash(k * 7.9 + (Math.sin(az(s)) > 0 ? 3 : 40)), u = smooth(0.75, 1, t - j), w = brink[Math.sin(az(s)) > 0 ? 0 : 1] - (far(j) * (1 - u) + far(j + 1) * u); return -1.3 + 3 * smooth(w + 0.9, w, X(s)) }
  const lies = (s, y) => { const { m, foot, ok } = up(s), near = smooth(-0.2, 2.4, head(s) - y), out = -0.9 * smooth(14, 17.5, y) * near * (north(s) ? smooth(brink[R * Math.sin(az(s)) > 0 ? 0 : 1] + 0.5, brink[R * Math.sin(az(s)) > 0 ? 0 : 1] - 3, X(s)) : 0); if (!ok || y <= foot) return out; let i = 1; while (i < m.length - 1 && m[i] < y) i++; const t = (y - m[i - 1]) / Math.max(1e-6, m[i] - m[i - 1]); return Math.max(out, (i - 1 + Math.max(0, Math.min(1, t))) / 4 - ends(s, y) * near) }
  // the rock either side of the water hangs over, block by block, each storey broken at places of its own
  const juts = (s, y) => { if (!north(s) || X(s) > 19 || y < 14.5) return 0; const x = R * Math.sin(az(s)), t = (y + 1.1 * Math.sin(x * 0.31)) / 3.3, j = Math.floor(t), part = (n) => { const i = Math.floor(x / 2.7 + hash(n * 5.3) * 3), h = hash(i * 7.1 + n * 13.7); return h > 0.42 ? 0.35 + 1.5 * (h - 0.42) : 0 }, u = smooth(0.8, 1, t - j); return (part(j) * (1 - u) + part(j + 1) * u) * smooth(4.2, 7.5, X(s)) * smooth(19, 14, X(s)) * smooth(14.5, 17.5, y) * smooth(0.3, 3.2, head(s) - y) }
  const pale = (s) => { const y = head(s); return y < 13 || !north(s) ? 0 : Math.min(9, (y - 13) * 0.45) * (X(s) < F.half + 0.6 ? 0.45 : 1) + 24 * smooth(9.5, 17, X(s)) * smooth(16, 30, y) }
  // the river has worn its lip: a notch here, a harder block there, nowhere one level line; to either side it goes over into the brow
  const mouth = (s) => { const x = R * Math.sin(az(s)); if (!north(s) || X(s) > F.half + 1.4) return null; const cut = (n, wide) => { const t = x / wide + 0.5 * Math.sin(x * 0.8 + n), i = Math.floor(t), u = smooth(0.7, 1, t - i); return hash(i * 5.3 + n) * (1 - u) + hash((i + 1) * 5.3 + n) * u }, k = smooth(F.half + 1.4, F.half - 0.6, X(s)); return [0.5 + k * (1.25 * cut(3, 2.6) + 0.55 * cut(11, 1.1)), 0.35 + k * (0.75 * cut(17, 1.9) - 0.3 * cut(23, 0.9) - 0.1)] }
  crag(c, (s, d, y) => { const a = az(s), r = R - d + lies(s, y) - juts(s, y); return [C[0] + r * Math.sin(a), y, C[1] - r * Math.cos(a)] }, 0, per, { y0: 7.5, step: 0.5, even: true, seed: 3, closed: true, top: head, from: (s) => (north(s) && X(s) < F.wide + 0.1 ? F.ledgeY + F.h - 0.05 : north(s) && X(s) < 11.9 ? 7.5 : RISE.last + 0.22), wild: (s) => (north(s) && X(s) < 16 ? 1.25 : north(s) && X(s) < 26 ? 0.9 : 0.62), thick: [0.6, 2.9], cap: { mat: land, deep: pale }, lip: mouth, sole: (s) => (north(s) && X(s) < 11.9 ? 1.2 : 0) })
  // stones too hard for the river, still standing in its lip: the water parts round them
  for (const [k, [x, y, d, r]] of [[-4.9, 45.5, 0.2, 0.85], [-2.1, 45.5, 0.5, 0.5], [1.2, 45.6, 0.2, 0.66], [3.3, 45.3, 0.7, 0.42], [5.6, 45.45, 0.2, 1.0]].entries()) boulder(c, x, y, F.z - d + 0.6, [r * 1.25, r * 0.8, r], k * 13 + 80, land)
  // kiosks on the brow, where nobody stands
  for (let k = 0; k < 24; k++) { const a = k * 15; if (a < 26 || a > 334 || (k % 2 && k % 3)) continue; const [x, z] = on(38.4, a); if (H(x, z) > 18.5) continue; chhatri(c, x, H(x, z) - 0.35, z, k % 3 ? 1.1 : 1.5, sandstone, sandstone, k % 3 ? 4 : 8, true) }
}
/** Somebody sitting in a shallow hollow whose frame hardly stands out: one walks close by. */
function nook(c, f, q, foot, w, name, mat, seed) {
  const { w: a, h: b } = heightOf(name), h = (w * b) / a, d = 0.32, x0 = q - w / 2, x1 = q + w / 2, y1 = foot + h + 0.04; f.hole(x0, foot, x1, y1); shut(c, f, x0, foot, x1, y1, d); figure(c, name, f.at(q, foot, -d), f.R, f.F, w, mat, { fine: 0.045, error: 0.012 })
  c.quad(f.at(x0, y1 - 0.04, -d), f.at(x1, y1 - 0.04, -d), f.at(x1, y1, -d), f.at(x0, y1, -d), mat); c.quad(f.at(x0, foot, 0), f.at(x0, foot, -d), f.at(x0, y1, -d), f.at(x0, y1, 0), mat); c.quad(f.at(x1, foot, -d), f.at(x1, foot, 0), f.at(x1, y1, 0), f.at(x1, y1, -d), mat); c.quad(f.at(x0, foot, 0), f.at(x1, foot, 0), f.at(x1, foot, -d), f.at(x0, foot, -d), mat); c.quad(f.at(x0, y1, -d), f.at(x1, y1, -d), f.at(x1, y1, 0), f.at(x0, y1, 0), mat)
  for (const s of [-1, 1]) for (const [o, t, p] of [[0.05, 0.1, 0.05], [0.14, 0.08, 0.025]]) f.block(c, q + s * (w / 2 + o) - t / 2, foot - 0.02, q + s * (w / 2 + o) + t / 2, y1, p, mat, { r: 0.012, step: 9, seed })
  f.block(c, x0 - 0.2, foot - 0.13, x1 + 0.2, foot - 0.02, 0.07, mat, { r: 0.02, step: 9 }); f.block(c, x0 - 0.2, y1, x1 + 0.2, y1 + 0.1, 0.06, mat, { r: 0.015, step: 9 }); f.block(c, x0 - 0.08, y1 + 0.1, x1 + 0.08, y1 + 0.19, 0.045, mat, { r: 0.015, step: 9 })
}
