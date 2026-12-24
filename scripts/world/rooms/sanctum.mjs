/**
 * THE SANCTUM: the small dark room in the foot of the tower, and the way in through its wall. The finest cutting in the palace, for one lamp: a worked foot, posts with creepers in the corners,
 * one lord on either side, a frieze of the merry host under the ceiling, and over all of it a ceiling of sunk fields and a dome in lobed courses with an open lotus. Between them the wall stays quiet.
 */
import * as P from '../../../src/stone/world/plan.ts'
import { cusp } from '../kit/arches.mjs'
import { coffer, flower } from '../kit/ceilings.mjs'
import { Face, finer, pilaster, shrineNiche, sunk } from '../kit/face.mjs'
import { floor } from '../kit/floors.mjs'
import { round, run, Way, worn } from '../kit/lines.mjs'
import { bowl, lamp } from '../kit/pillars.mjs'
import { vine } from '../kit/scans.mjs'
import { basalt, gold, granite } from '../kit/stone.mjs'
import { torana } from '../kit/torana.mjs'
import { turningStair } from '../kit/turn.mjs'
import { hash, noise, smooth } from '../kit/vec.mjs'
import { proud } from '../pillar.mjs'

const M = P.MONO, A = M.cella, H = M.cellaH, Z0 = M.z - A, Z1 = M.z + A, W = M.doorW, T = M.doorH, FRONT = M.z + M.half * 0.965, mat = basalt, STAIR = [0.75, 2.60714], LEFT = [0, 0, 0.5, 1], RIGHT = [0.5, 0, 1, 1]
const box = (x, z, a, b = a) => [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]]

export function carve(Z) {
  const c = Z.sanctum.mapped(), north = new Face([-A, Z0], [A, Z0]), east = new Face([A, Z0], [A, Z1]), south = new Face([A, Z1], [-A, Z1]), west = new Face([-A, Z1], [-A, Z0]), o = { mat, seed: 5 }
  floor(c, box(0, M.z, A), [], 0, granite, 1, true); floor(c, [[-W, Z1], [W, Z1], [W, M.z + M.half], [-W, M.z + M.half]], [], 0, granite, 1, true); threshold(c)
  turningStair(c, P.STAIRS.find((s) => s.id === 'tower'), [{ left: [STAIR[0], Z0], right: [-STAIR[0], Z0], h: STAIR[1] }, { left: [-STAIR[0], M.z - 8.454], right: [STAIR[0], M.z - 8.454], h: 2.345 }], { mat, tread: mat, sealed: true, lift: 0.008, rail: 0.014, niches: P.NICHES.filter((q) => q.stair === 'tower') }); c.quad([-STAIR[0], -0.01, Z0], [STAIR[0], -0.01, Z0], [STAIR[0], 0.005, Z0], [-STAIR[0], 0.005, Z0], mat) // the hidden stair, whole: from the little door to the terrace of the tower
  south.hole(A - W, -1, A + W, T); north.hole(A - STAIR[0], -1, A + STAIR[0], STAIR[1])
  /* ---- foot and frieze, all the way round */
  const way = new Way([[-A, Z0], [-A, Z1], [A, Z1], [A, Z0]], true), L = 2 * A, door = [1.5 * L, W + 0.35], stair = [3.5 * L, STAIR[0] + 0.82]
  const foot = finer(worn([[0, -0.02], [0.24, -0.02], [0.24, 0.16], [0.18, 0.2], ...round(0.1, 0.33, 0.1, -80, 80, 5), [0.08, 0.46], [0.08, 0.5], [0.1, 0.52], [0.1, 0.86], [0.16, 0.9], [0.16, 0.98], [0, 1.04]], 0.014, 2), 0.53, 0.85, 0.045)
  for (const [from, to] of [[0, door[0] - door[1]], [door[0] + door[1], stair[0] - stair[1]], [stair[0] + stair[1], way.long]]) run(c, way, foot, { ...o, from, to, step: 0.13, rough: 0.006, thin: 0.004, band: { name: 'scroll-c', y0: 0.525, y1: 0.855 } })
  // beside the little door the wall's foot steps back: between it and the altar there is just room to pass
  for (const [a, b] of [[-stair[1], -STAIR[0] - 0.15], [STAIR[0] + 0.15, stair[1]]]) run(c, way, worn([[0, -0.02], [0.05, -0.02], [0.05, 0.42], [0.03, 0.46], [0.03, 0.9], [0.05, 0.92], [0.05, 0.99], [0, 1.03]], 0.01, 1), { ...o, from: stair[0] + a, to: stair[0] + b, step: 0.13, rough: 0.004 })
  run(c, way, finer(finer(worn([[0, 5.3], [0.1, 5.33], [0.1, 5.43], [0.06, 5.46], [0.06, 5.86], [0.18, 5.92], [0.18, 6.27], [0.3, 6.33], [0.3, 6.44], [0.26, H]], 0.014, 2), 5.47, 5.85, 0.05), 5.93, 6.26, 0.045), { ...o, step: 0.13, rough: 0.006, thin: 0.004, band: [{ name: 'scroll-a', y0: 5.465, y1: 5.855 }, { name: 'ganas', y0: 5.93, y1: 6.265 }] })
  /* ---- a lord on either side between two fields of creepers */
  for (const [f, who, k] of [[west, 'half', 0], [east, 'harihara', 1]]) {
    shrineNiche(c, f, A, 1.46, 1.16, who, { deep: 0.5, seed: 210 + k, frame: 1, fine: 0.013, error: 0.0022, mat })
    for (const s of [-1, 1]) { pilaster(c, f, A + s * 1.22, 0, 5.34, 0.34, 0.12, { kind: 1, seed: 220 + k * 4 + s, mat }); relief(c, f, A + s * 2.14, 1.42, 0.8, 2.4, 70 + k, { part: s < 0 ? LEFT : RIGHT, out: 0.066, fine: 0.011 }) }
  }
  /* ---- behind the altar the small door to the stair, a short post on a corbel on either side of it, and on their beam half an open lotus among flames: from the way in it stands round her head */
  frame(c, north, A, STAIR[0], STAIR[1], 1, 41, 0.028); torana(c, north, A, STAIR[1] + 0.53, { mat }); for (const s of [-1, 1]) { const q = A + s * 1.17; pilaster(c, north, q, 1.98, 2.8, 0.24, 0.1, { kind: 1, seed: 44 + s, mat }); run(c, north.round(q - 0.15, q + 0.15, 0), worn([[0, 1.8], [0.05, 1.82], [0.09, 1.86], [0.12, 1.92], [0.17, 1.94], [0.17, 1.99], [0, 2]], 0.01, 2), { ...o, step: 0.05, ends: false }) }
  for (const [s, who] of [[-1, 'ganesha-h'], [1, 'teacher']]) shrineNiche(c, north, A + s * 2.12, 2.42, 0.82, who, { deep: 0.36, seed: 230 + s, frame: s < 0 ? 0 : 2, fine: 0.012, error: 0.002, mat })
  hollow(c, north, A - 2.12, 1.36)
  /* ---- the way out, seen from within */
  frame(c, south, A, W, T, 2, 42); for (const s of [-1, 1]) relief(c, south, A + s * 2.27, 1.9, 0.8, 2.4, s < 0 ? 70 : 71, { part: s < 0 ? [1, 0, 0.5, 1] : [0.5, 0, 0, 1], out: 0.066, fine: 0.011 })
  for (const [i, f] of [north, east, south, west].entries()) { for (const s of [-1, 1]) pilaster(c, f, A + s * (A - 0.5), 0, 5.34, 0.44, 0.16, { kind: 2, seed: 240 + i * 2 + s, mat }); f.wall(c, 0, 5.4, mat, { step: 2, head: 6.4 }) }
  ceiling(c); passage(c); for (const l of P.lampsIn('sanctum')) if (l.reach) bowl(c, [l.wall[0], l.ledge, l.wall[1]], mat) /* in the hidden stair */; else if (l.ledge) bowl(c, [l.p[0], l.ledge, l.p[2]], mat); else lamp(c, l)
  offering(c); for (const b of P.ALTAR_BOWLS) bowl(c, b, b[1] > 1 ? mat : gold)
}
/** A field sunk into the wall and filled from edge to edge with a scan's carving, truly raised, so that a lamp beside it finds every leaf. `sheet` is one of the whole sheets, w x h metres large. The wall must be drawn after it. */
function relief(c, f, q, y0, w, h, sheet, { deep = 0.085, out = 0.078, part = [0, 0, 1, 1], fine = 0.014 } = {}) {
  const a = q - w / 2, b = q + w / 2, y1 = y0 + h, [u0, v0, u1, v1] = part, nu = Math.round(w / fine), nv = Math.round(h / fine), U = (i) => u0 + (u1 - u0) * (0.004 + 0.992 * (i / nu)), V = (j) => v0 + (v1 - v0) * (0.002 + 0.996 * (j / nv)), up = []; f.hole(a, y0, b, y1)
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) up.push(proud(sheet, U(i), V(j), 0.008)); const all = [...up].sort((p, q) => p - q), lo = all[Math.floor(all.length * 0.06)], hi = all[Math.floor(all.length * 0.98)], span = Math.max(1e-3, hi - lo)
  const back = u1 < u0, I = back ? (i) => nu - i : (i) => i // a mirrored picture is laid from its other end, for the light falls along the picture
  c.patch((_, v, q, j) => { const i = I(q); return f.at(a + (w * i) / nu, y0 + h * v, -deep + (i && j && i < nu && j < nv ? out * Math.max(0, Math.min(1.08, (up[j * (nu + 1) + i] - lo) / span)) : 0)) }, nu, nv, mat, { flip: back, thin: 0.0028, orn: (q, j) => [U(I(q)), V(j), sheet, back ? -1 : 1] })
  c.quad(f.at(a, y0, 0), f.at(a, y0, -deep), f.at(a, y1, -deep), f.at(a, y1, 0), mat); c.quad(f.at(b, y0, -deep), f.at(b, y0, 0), f.at(b, y1, 0), f.at(b, y1, -deep), mat); c.quad(f.at(a, y0, 0), f.at(b, y0, 0), f.at(b, y0, -deep), f.at(a, y0, -deep), mat); c.quad(f.at(a, y1, -deep), f.at(b, y1, -deep), f.at(b, y1, 0), f.at(a, y1, 0), mat)
  sunk(c, f, a - 0.035, y0 - 0.035, b + 0.035, y1 + 0.035, 0, mat, { w: 0.06, out: 0.045 })
}
/** The stone one steps over into the Sanctum, trodden hollow in the middle, and before it a half round of lotus petals, all but gone where everybody walks. */
function threshold(c) {
  const z0 = Z1 + 0.03, z1 = Z1 + 0.47, X = W + 0.02, wear = (x) => Math.exp(-(((x - 0.06) / 0.46) ** 2)), high = (x, z) => 0.036 - 0.026 * wear(x) - 0.003 * noise(x * 3, z * 5, 7), off = [[0, -0.03], [0, -0.008], [0.004, -0.002], [0.014, 0], ...[1, 2, 3, 4, 5, 6, 7].map((k) => [0.014 + (k * (z1 - z0 - 0.028)) / 8, 0]), [z1 - z0 - 0.014, 0], [z1 - z0 - 0.004, -0.002], [z1 - z0, -0.008], [z1 - z0, -0.03]]
  c.patch((u, _, __, j) => { const x = -X + 2 * X * u, [d, y] = off[j], z = z1 - d + (d ? 0 : 0.006 * noise(x * 4, 3, 9)); return [x, y < -0.02 ? y : high(x, z) + y, z] }, 60, off.length - 1, mat)
  const m = z1 + 0.045, R = 0.94, nr = 124, na = 300, n = 11; c.patch((u, _, i, j) => {
    const a = Math.PI * (1 - Math.max(0, Math.min(1, (i - 1) / (na - 2)))), r = j === nr ? R : (R * j) / (nr - 1), x = r * Math.cos(a), z = m + r * Math.sin(a), keep = 1 - 0.82 * Math.exp(-(((x - 0.04) / 0.34) ** 2)); let d = 0
    for (const [r0, r1, turn] of [[0.3, 0.6, 0], [0.62, 0.86, 0.5]]) if (r > r0 && r < r1) { const q = (a / Math.PI) * n + turn, k = Math.floor(q) * 2.7 + r0 * 31, w = Math.abs(q - Math.floor(q) - 0.5 - 0.05 * (hash(k) - 0.5)), t = Math.min(1, ((r - r0) / (r1 - r0)) * (0.98 + 0.09 * hash(k + 5))), half = 0.47 * (t < 0.55 ? 0.8 + 0.2 * Math.sin((t / 0.55) * Math.PI * 0.5) : Math.sqrt(1 - ((t - 0.55) / 0.45) ** 2)), g = w / Math.max(0.01, half); if (g < 1) d = ((0.0065 + 0.0045 * g * g) * smooth(1, 0.7, g) + 0.0022 * smooth(0.16, 0, g)) * (0.75 + 0.4 * hash(k + 9)) }
    if (r < 0.27) d = 0.006 + 0.004 * Math.sqrt(1 - (r / 0.27) ** 2); if (r > 0.88) d = 0.008; return [x, j === nr || !i || i === na ? -0.02 : 0.009 + d * keep - (j === nr - 1 ? 0.004 : 0), z] }, na, nr, mat, { flip: true, thin: 0.0006 })
}
/** A small hollow for a lamp, as every old shrine has them, with a cusped head, a lip worn by oil, and a bowl left in it. */
function hollow(c, f, q, y) {
  const w = 0.3, h = 0.4, deep = 0.2, a = q - w / 2, b = q + w / 2, y1 = y + h; f.hole(a, y, b, y1); c.quad(f.at(a, y, -deep), f.at(b, y, -deep), f.at(b, y1, -deep), f.at(a, y1, -deep), mat); c.quad(f.at(a, y, 0), f.at(a, y, -deep), f.at(a, y1, -deep), f.at(a, y1, 0), mat); c.quad(f.at(b, y, -deep), f.at(b, y, 0), f.at(b, y1, 0), f.at(b, y1, -deep), mat); c.quad(f.at(a, y, 0), f.at(b, y, 0), f.at(b, y, -deep), f.at(a, y, -deep), mat); c.quad(f.at(a, y1, -deep), f.at(b, y1, -deep), f.at(b, y1, 0), f.at(a, y1, 0), mat)
  cusp(c, f.at(q, y, 0.03), f.R, f.F, w + 0.02, h + 0.01, w * 0.86, h - w * 0.52, 0.1, mat, { foils: 5, rim: mat, both: true }); sunk(c, f, a - 0.03, y - 0.005, b + 0.03, y1 + 0.03, 0, mat, { w: 0.05, out: 0.04 })
  run(c, f.round(a - 0.07, b + 0.07, 0), worn([[0, y - 0.09], [0.05, y - 0.08], [0.08, y - 0.05], [0.08, y - 0.014], [0, y - 0.004]], 0.01, 2), { mat, step: 0.05, rough: 0.005, seed: 5, ends: false }); const [x, , z] = f.at(q + 0.03, y, -0.09); bowl(c, [x, y, z], mat)
}
/** The low sill before the altar on which the oil lamps stand: one stone, its corners cut, its edge rounded by hands and cloths. */
function offering(c) {
  const y = P.ALTAR_BOWLS[0][1], way = new Way([[0.94, -5.02], [0.94, -4.79], [0.82, -4.635], [0.4, -4.55], [-0.42, -4.555], [-0.8, -4.63], [-0.94, -4.8], [-0.94, -5.02]], true), top = way.legs.map((g) => way.at(g, 0.026 * g.k0, -0.026, 0)).map(([x, , z]) => [x, z])
  run(c, way, worn([[0.004, -0.01], [0.004, y - 0.02], [-0.006, y - 0.005], [-0.026, y]], 0.006, 2), { mat: granite, step: 0.09, rough: 0.004, seed: 77 }); floor(c, top, [], y, granite)
}
/** Jamb within jamb round a door, creepers on them, and a lintel over it. Low enough that a board beside the door hangs before it. */
function frame(c, f, q, half, h, n, seed, proud0 = 0.06) {
  const w = 0.17, o = { mat, ends: false, seed }
  for (let i = 0; i < n; i++) { const lap = i ? 0 : 0.006, a = half + i * w - lap, d = proud0 + 0.05 * i, lo = h + i * w - lap, e = a + w + lap
    for (const s of [-1, 1]) { const m = q + s * (a + (w + lap) / 2); run(c, f.round(m - (w + lap) / 2, m + (w + lap) / 2, d, -0.1, 0.012), [[0, 0, 1, 0], [0.03, 0, 1, 0], [0.03, 0.3, 0.9, 0.44], [0, 0.36, 0.9, 0.44], [0, lo, 1, 0]], { ...o, step: 9 }); vine(c, f, m, 0.4, h - 0.02, w * 0.8, d, i ? 'vine-b' : 'vine-a', mat, 0.2 + 0.3 * i + 0.2 * s) }
    run(c, f.round(q - e, q + e, d, -0.1), worn([[0, lo], [0, h + (i + 1) * w - 0.02], [-0.02, h + (i + 1) * w]], 0.01, 1), { ...o, step: 0.8, rough: 0.004, band: { name: i ? 'scroll-c' : 'creeper', y0: h + i * w + 0.015, y1: h + (i + 1) * w - 0.02, raise: 0 } }); c.quad(f.at(q - a, lo, d), f.at(q - a, lo, -0.1), f.at(q + a, lo, -0.1), f.at(q + a, lo, d), mat) }
  const e = half + n * w, y = h + n * w; run(c, f.round(q - e - 0.08, q + e + 0.08, 0), worn([[0, y], [0.2, y + 0.02], [0.2, y + 0.2], [0.27, y + 0.24], [0.27, y + 0.3], [0, y + 0.33]], 0.012, 2), { ...o, step: 0.8, rough: 0.005, band: { name: n > 1 ? 'ganas' : 'scroll-b', y0: y + 0.03, y1: y + 0.19, raise: 0 } })
}
/** Twelve sunk fields round a square, in it a round of lobed courses, each a hand further in and up, sixteen ribs, and the lotus. */
function ceiling(c) {
  const small = [], z = M.z, n = 64, R = 2.05, y0 = 6.75; for (const [a, b] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) small.push(box(a * 2.76, z + b * 2.76, 0.36)); for (const s of [-1, 1]) for (const t of [-1, 1]) small.push(box(t * 1.13, z + s * 2.76, 0.94, 0.36), box(s * 2.76, z + t * 1.13, 0.36, 0.94))
  const mouth = box(0, z, 2.14); floor(c, box(0, z, A), [mouth, ...small], H, mat, -1); for (const [i, q] of small.entries()) coffer(c, q, H, { step: 0.09, mat, seed: i, ...(i > 3 ? { r: 0.3 } : {}) })
  const rim = [...Array(n)].map((_, k) => { const a = (k / n) * Math.PI * 2; return [Math.sin(a) * R, z + Math.cos(a) * R] })
  run(c, new Way([[-2.14, z - 2.14], [-2.14, z + 2.14], [2.14, z + 2.14], [2.14, z - 2.14]], true), finer([[0, H, 1, 0], [0, y0, 1, 0]], H + 0.02, y0 - 0.02, 0.05), { mat, step: 0.12, thin: 0.004, band: { name: 'creeper', y0: H + 0.015, y1: y0 - 0.015 } }); floor(c, mouth, [rim], y0, mat, -1)
  for (const a of [-1, 1]) for (const b of [-1, 1]) flower(c, [a * 1.79, z + b * 1.79], y0, 0.3, { petals: 8, mat, two: false })
  const line = [[2.05, y0], [2.05, 6.95], [1.96, 6.98], [1.96, 7.1], [1.74, 7.15], [1.7, 7.3], [1.62, 7.33], [1.42, 7.38], [1.38, 7.53], [1.3, 7.56], [1.1, 7.61], [1.06, 7.74], [0.98, 7.77], [0, 7.84]]
  c.lathe(0, z, line, n, mat, { flip: true, rad: (a, j) => (j < 3 || j > 12 ? 1 : 0.955 + 0.045 * Math.abs(Math.sin(a * 8)) ** 0.7) })
  const bow = [[1.99, 6.99], [1.86, 7.05], [1.62, 7.2], [1.32, 7.42], [1.02, 7.62], [0.86, 7.74]]; for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, u = [Math.sin(a), Math.cos(a)], v = [u[1], -u[0]]
    c.patch((_, __, i, j) => { const [r, y] = bow[j], q = [-0.05, -0.036, 0.036, 0.05][i], d = i % 3 ? 0 : 0.16; return [u[0] * (r + d * 0.5) + v[0] * q, y + d, z + u[1] * (r + d * 0.5) + v[1] * q] }, 3, bow.length - 1, mat, { normal: (i, j) => { const s = [-0.7, -0.35, 0.35, 0.7][i], l = Math.sqrt(1 - s * s), e = j ? 0.62 : 0.8; return [v[0] * s - u[0] * l * e, -l * Math.sqrt(1 - e * e), v[1] * s - u[1] * l * e] } }) }
  flower(c, [0, z], 7.82, 0.94, { petals: 16, mat }); c.lathe(0, z, [[0.004, 7.36], [0.05, 7.39], [0.075, 7.45], [0.05, 7.52]], 12, gold)
}
/** Five metres through the tower's wall: on either side a guardian across from a field of flowers, and three sunk fields overhead. */
function passage(c) {
  const mid = (Z1 + FRONT) / 2, l = FRONT - Z1, holes = [-1, 0, 1].map((k) => box(0, mid + (k * l) / 3, 0.8, 0.64)); floor(c, box(0, mid, W, l / 2), holes, T, mat, -1); holes.forEach((q, i) => coffer(c, q, T, { step: 0.1, mat, seed: i + 1 }))
  for (const [f, k, who] of [[new Face([-W, FRONT], [-W, Z1]), 0, 'mother'], [new Face([W, Z1], [W, FRONT]), 1, 'dancer-b']]) {
    const along = new Way([f.xz(f.l), f.xz(0)]), o = { mat, seed: 60 + k, rough: 0.006 }, near = k ? f.l * 0.27 : f.l * 0.73, far = f.l - near
    run(c, along, worn([[0, -0.01], [0.1, -0.01], [0.1, 0.2], ...round(0.03, 0.31, 0.07, -80, 80, 4), [0.02, 0.42], [0.02, 0.7], [0.08, 0.74], [0.08, 0.82], [0, 0.86]], 0.014, 2), { ...o, step: 0.8, band: { name: 'blocks', y0: 0.43, y1: 0.69, raise: 0 } })
    run(c, along, finer(worn([[0, T - 0.6], [0.06, T - 0.57], [0.06, T - 0.27], [0.15, T - 0.2], [0.18, T - 0.09], [0.18, T]], 0.014, 2), T - 0.56, T - 0.28, 0.045), { ...o, step: 0.13, thin: 0.004, band: { name: 'scroll-b', y0: T - 0.565, y1: T - 0.275 } })
    shrineNiche(c, f, near, 1.24, 0.84, who, { deep: 0.36, seed: 250 + k, frame: 3, fine: 0.012, error: 0.002, mat }); relief(c, f, far, 1.2, 0.9, 2.1, 72, { part: k ? RIGHT : LEFT, out: 0.066, fine: 0.011 })
    for (const q of [0.3, f.l / 2, f.l - 0.3]) pilaster(c, f, q, 0, T - 0.56, 0.32, 0.09, { kind: 2, seed: 260 + k + Math.round(q), mat }); f.wall(c, 0, T, mat, { step: 2, head: 6.4 })
  }
}
