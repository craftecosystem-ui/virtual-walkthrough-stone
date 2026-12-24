/**
 * The Quarry: where the stone of the palace came from, left as it was on the last day. The walls stop where the last blocks came off, the rock over them goes up in benches with wedge holes
 * along their edges; on the floor stand the blocks that were cut and never fetched, and in the western wall a dancer waits, half out of the rock.
 */
import { outline } from '../../../src/stone/world/outline.ts'
import * as P from '../../../src/stone/world/plan.ts'
import { bent } from '../kit/curved.mjs'
import { court, rock } from '../kit/open.mjs'
import { block, chips, pillarRough, quarried, wedged } from '../kit/quarry.mjs'
import { figure, heightOf } from '../kit/scans.mjs'
import { ashlar, basalt, limestone, sandstone } from '../kit/stone.mjs'
import { Face, worn } from '../kit/surface.mjs'
import { hash } from '../kit/vec.mjs'
import { boulder } from './rim.mjs'

const RING = P.LAYOUT.rooms.find((r) => r.id === 'quarry').shape.p, RAD = Math.PI / 180, [cx, cz] = P.C1, R = 56, A0 = 111, A1 = 94
/** The four sides, the air to the left hand of each one's way: the bow towards the Nave, the north, the far end, and the long side towards the Workshop. */
const line = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [t[1], -t[0]]; return { l, at: (a, d) => [p[0] + t[0] * a + n[0] * d, p[1] + t[1] * a + n[1] * d], p, t, n } }
export function carve(Z) {
  const c = Z.quarry.mapped(), room = court(c, 'quarry', { y1: 5.4, piece: 3.4, stone: sandstone, slabs: 15, under: 1.6 }), { W, doors } = room, turn = RING.reduce((s, a, i) => { const b = RING[(i + 1) % RING.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0) > 0, ring = turn ? [...RING].reverse() : RING
  // the straight sides are those longer than a chord of the bow
  const long = ring.map((a, i) => [a, ring[(i + 1) % ring.length]]).filter(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]) > 3).map(([a, b]) => line(a, b)), sweep = (A0 - A1) * RAD * R, polar = (r, a) => [cx + r * Math.sin(a), cz - r * Math.cos(a)]
  // the bow, seen from the court, whose air lies outside the circle
  const bow = { l: sweep, at: (a, d) => polar(R + d, A0 * RAD - (a / sweep) * (A0 - A1) * RAD), bow: true }, probe = bow.at(1, 0.5); if (!P.walkable(probe[0], probe[1], 0) && P.zoneAt(probe[0], probe[1], 1) !== 'quarry') throw new Error('the bow of the Quarry faces the wrong way')
  const S = (s) => (a, b, d) => { const [x, z] = s.at(a, d); return [x, b, z] }, rough = { mat: sandstone, lift: 1.35, long: 2.9, rough: 0.13, step: 0.17, far: 0.3 }
  for (const [k, s] of [bow, ...long].entries()) {
    const f = new Face(c, S(s), { mat: sandstone, marks: 1 }), holes = s.bow ? [] : doors.flatMap((d) => { const e = [d.p, d.q].map((p) => [(p[0] - s.p[0]) * s.t[0] + (p[1] - s.p[1]) * s.t[1], (p[0] - s.p[0]) * s.n[0] + (p[1] - s.p[1]) * s.n[1]]), [u, v] = e; if (u[1] * v[1] > 0) return []; const a = u[0] + ((v[0] - u[0]) * -u[1]) / (v[1] - u[1]); return a > 0 && a < s.l ? [[a - d.w / 2 / Math.abs((v[1] - u[1]) / Math.hypot(v[0] - u[0], v[1] - u[1])), 0, a + d.w / 2 / Math.abs((v[1] - u[1]) / Math.hypot(v[0] - u[0], v[1] - u[1])), d.h]] : [] })
    const own = []; if (s.bow) own.push([s.l * 0.5 - 1.75, 0.5, s.l * 0.5 + 1.75, 5.15]) // where the dancer stands
    // the long side is only a wall between two rooms: nothing deep there
    const thin = doors.some((d) => (d.a === 'workshop' || d.b === 'workshop') && holes.some((h) => h[3] === d.h && h[2] - h[0] < 2.95)), deep = thin ? 0.4 : 0.85, most = thin ? 0.5 : 1.0
    quarried(f, -0.02, 0, s.l + 0.02, 5.24, { ...rough, deep, most, seed: 11 + k * 17, holes: [...holes, ...own], still: [true, true] })
    for (const h of holes) new Face(c, S(s), { mat: sandstone, marks: 0 }).sweep([[h[0], 0], [h[0], h[3]], [h[2], h[3]], [h[2], 0]], worn([[0.004, -0.45], [0, 0.03], [0.03, 0.05], [0.18, 0.05], [0.2, 0.02], [0.22, -0.45]], 0.014))
    if (own.length) dancer(c, s, own[0]); wedged(c, S(s), 0.02, s.l - 0.02, 5.42, { mat: sandstone, seed: k * 7, back: 0.05, band: 0.2 })
    // chips where the hammer has been, and stones that rolled to the foot of the wall
    chips(c, Math.round(s.l * 9), (u, v) => { const a = u * s.l; if (holes.some((h) => a > h[0] - 0.4 && a < h[2] + 0.4)) return null; const [x, z] = s.at(a, 0.04 + 0.75 * v * v); return [x, 0, z] }, sandstone, k * 31, 0.1)
    for (let q = 0; q < s.l / 4; q++) { const a = s.l * hash(k * 7 + q * 3.1), r = 0.1 + 0.13 * hash(q * 5.3 + k); if (holes.some((h) => a > h[0] - 0.9 && a < h[2] + 0.9)) continue; const [x, z] = s.at(a, 0.16 + 0.1 * hash(q)); boulder(c, x, r * 0.35, z, [r * 1.4, r * 0.8, r], k * 9 + q, sandstone) }
  }
  const shop = outline(P.LAYOUT.rooms.find((r) => r.id === 'workshop').shape), wall = (s) => { const [x, z] = W.place(s); return -shop.depth(x, z) < 1.7 } // on the long side the Workshop's own cut wall is not a metre and a half away
  /* over it the benches: the ledges of the plan with their wedge holes, blocks still lying on them, and the faces between as the mountain broke */
  rock(c, W, { zone: 'quarry', from: 5.4, sole: () => 0.14, limit: (s, y) => (y < 17 && wall(s) ? 0.4 : y < 21 && wall(s) ? 0.4 + (y - 17) * 0.4 : 9), seed: 47, wild: () => 0.6, thick: [0.7, 2.2], mat: ashlar })
  // where a block came out just under the rim, the rock over it hangs free: its underside
  for (const g of W.way.legs) { const n = Math.max(1, Math.round(g.l / 1.2)), q = (t, d) => { const [x, z] = [g.a[0] + g.T[0] * t + g.F[0] * d, g.a[1] + g.T[1] * t + g.F[1] * d]; return [x, 5.222, z] }; const under = (t, v) => { let d = 1.15 * v; while (d > 0.05) { const [x, , z] = q(t, -d); if (shop.depth(x, z) < -0.76) break; d -= 0.05 } return q(t, -d) } /* not into the Workshop's cut wall */; bent(c, (u, v) => under(g.l * u, v), n, 1, sandstone, q(g.l / 2, 0).map((v, k) => (k === 1 ? 0 : v)), { orn: (i, j) => [((g.s + (g.l * i) / n) / 6.4) % 1, 0.1 + 0.18 * j, 15, 1] }) }
  for (const b of P.BENCHED.filter((q) => q.zone === 'quarry')) { const [a, a1, k1, c1, c0, k] = b.p, below = P.BENCHED.filter((q) => q.zone === 'quarry' && q.from < b.from).at(-1), front = below ? [below.p[1], below.p[2], below.p[3]] : [a, k, c0], behind = [a1, k1, c1]
    for (const i of [0, 1]) { const p = [front[i], front[i + 1], behind[i + 1], behind[i]];
      const l = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), w = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]), n = Math.floor(l / 3.4); for (let j = 0; j < n; j++) { const e = (j + 0.3 + 0.4 * hash(j * 3 + b.from)) / n, m = [0, 1].map((q) => (p[0][q] + (p[1][q] - p[0][q]) * e) * 0.52 + (p[3][q] + (p[2][q] - p[3][q]) * e) * 0.48), r = Math.min(0.42, w * 0.26); if (hash(j * 7.7 + b.from + i) < 0.45) continue; block(c, m[0], b.from, m[1], 0.5 + 0.5 * hash(j * 5 + i), 0.45 + 0.5 * hash(j * 9 + i), r, -Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]) + 0.1 * (hash(j) - 0.5), sandstone, j * 3 + i + 1, { sheet: 15 }) } } }
  work(c)
  // chips lie everywhere, in drifts; between them lines of wedge holes for blocks that nobody came back for, a hand deep and dark
  const { out } = room; chips(c, 2600, (u, v, k) => { const g = Math.floor(k / 60), m = [56 + 43 * hash(g * 3.1), 1 + 38 * hash(g * 7.7)], a = u * 6.283, r = (0.5 + 2.6 * hash(g * 5.3)) * Math.sqrt(v), x = m[0] + Math.cos(a) * r, z = m[1] + Math.sin(a) * r; return out.depth(x, z) > 0.5 && P.walkable(x, z, 0) ? [x, 0, z] : null }, sandstone, 91, 0.085)
  chips(c, 700, (u, v, k) => { const a = u * 6.283, r = 1.2 + 6.5 * v, x = 90 + Math.cos(a) * r, z = 9.5 + Math.sin(a) * r; void k; return out.depth(x, z) > 0.4 && P.walkable(x, z, 0) ? [x, 0, z] : null }, sandstone, 17, 0.09)
  for (let k = 0; k < 9; k++) { const m = [60 + 36 * hash(k * 4.7 + 2), 5 + 32 * hash(k * 8.3 + 1)], t = (k % 2 ? 125 : 35) * RAD, u = [Math.sin(t), -Math.cos(t)], n = 7 + Math.floor(6 * hash(k)); for (let i = 0; i < n; i++) { const e = (i - n / 2) * 0.26, x = m[0] + u[0] * e, z = m[1] + u[1] * e; if (out.depth(x, z) < 1 || !P.walkable(x, z, 0)) continue; const p = (s, w) => [x + u[0] * s * 0.055 - u[1] * w * 0.03, 0.003, z + u[1] * s * 0.055 + u[0] * w * 0.03]; c.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), basalt, true) } }
  chips(c, 420, (u, v, k) => { const b = P.BEDS[k % P.BEDS.length], t = u * 6.283, e = 1.62 + 0.35 * v * v, x = Math.cos(t), z = Math.sin(t), m = Math.max(Math.abs(x) / b.hx, Math.abs(z) / b.hz), X = (x / m) * (e / 1.6), Q = (z / m) * (e / 1.6), a = -35 * RAD; return [b.c[0] + X * Math.cos(a) + Q * Math.sin(a), 0, b.c[1] - X * Math.sin(a) + Q * Math.cos(a)] }, sandstone, 5, 0.08)
  c.sector = (x, y, z) => Math.floor(((Math.atan2(x - 76, -(z - 16)) + Math.PI) / Math.PI) * 4) + (y > 5.4 ? 10 : 0)
}
/**
 * The work as it was left. Five rows of the bed stand on the floor, each at another point of the way from rock to building stone: a block roped to its sledge and beside it a pillar half
 * brought to the round; a mass taken down in steps with a shaft standing in it; one split into slabs; dressed stones and a great drum; and a mass that has only been marked out.
 */
function work(c) {
  const B = P.BEDS, G = P.SLEDGE, turn = (90 - 125) * RAD, C = Math.cos(turn), N = Math.sin(turn), put = (b, p, q) => [b.c[0] + p * C + q * N, b.c[1] - p * N + q * C], mat = sandstone
  // a stone within the place of bed b: from p0 to p1 along the room, q0 to q1 across it, y0 to y1; a little out of true
  const part = (b, p0, p1, q0, q1, y0, y1, seed, o = {}) => { const [x, z] = put(b, (p0 + p1) / 2, (q0 + q1) / 2); block(c, x, y0, z, (p1 - p0) / 2, y1 - y0, (q1 - q0) / 2, turn + (o.skew ?? 0), o.mat ?? mat, seed, { sheet: o.sheet ?? (seed % 3 ? 15 : 14), broken: o.broken ?? 0, wild: o.wild ?? 1 }) }
  const near = (b) => { // what the hammers threw down: a slope of chips against its foot, larger pieces lowest
    chips(c, 150, (u, v, k) => { const t = u * 6.283, x = Math.cos(t), z = Math.sin(t), m = Math.max(Math.abs(x) / b.hx, Math.abs(z) / b.hz), e = 1 + (0.03 + 0.3 * v * v) / 1.5, h = Math.max(0, 0.16 * (1 - v * 1.4)) * (0.5 + 0.5 * Math.sin(t * 3 + b.c[0])); void k; const [X, Z] = put(b, (x / m) * e, (z / m) * e); return [X, h, Z] }, mat, b.c[0] * 7 + b.c[1], 0.11) }
  B.forEach((b, k) => { if (k !== 15) near(b) })
  // the block on its sledge (the sledge, its ropes and the levers are timber: scripts/world/sledge.mjs)
  block(c, G.c[0], G.y0, G.c[1], G.half[0], G.h, G.half[1], G.turn, mat, 2, { sheet: 14 })
  // the pillar, on two sleepers of stone
  { const m = B[16].c, L = 6.2, r = 0.6, y = 0.93, at = (t, x, h) => [m[0] + (t - L / 2) * C + x * N, y + h, m[1] - (t - L / 2) * N + x * C]; pillarRough(c, at, L, r, { mat, seed: 3, done: 0.32 })
    for (const [t, w] of [[-2.0, 0.36], [1.9, 0.3]]) block(c, m[0] + t * C, 0, m[1] - t * N, w, 0.35, 0.78, turn, mat, 5 + w * 10, { sheet: 15 }); chips(c, 420, (u, v) => { const [x, z] = put(B[16], (u * 2 - 1) * 3.2, (v * 2 - 1) * 1.05); return [x, 0, z] }, mat, 41, 0.11) }
  // a stone marked out, its first cut begun; and three dressed ones waiting for the next sledge
  part(B[17], -1.8, 0.7, -1.05, 1.05, 0, 1.0, 26); part(B[17], 0.76, 1.8, -1.0, 1.05, 0, 0.8, 29, { broken: 0.4 })
  part(B[18], -1.15, 0.05, -0.9, -0.05, 0, 0.44, 45, { sheet: 14, wild: 0.2 }); part(B[18], 0.1, 1.15, -0.85, 0.85, 0, 0.42, 50, { sheet: 14, wild: 0.2 }); part(B[18], -1.1, 0.02, 0.02, 0.9, 0, 0.45, 55, { sheet: 14, wild: 0.2 }); part(B[18], -0.7, 0.55, -0.45, 0.4, 0.44, 0.84, 60, { sheet: 14, wild: 0.2, skew: 0.12 })
  // 0 to 2: the bed itself, taken down to its last lift: one length still fast, one loosened, one lifted out by a corner
  part(B[0], -1.6, 1.6, -1.45, 1.45, 0, 1.15, 32); part(B[1], -1.6, 0.2, -1.45, 1.45, 0, 1.15, 34, { broken: 0.3 }); part(B[1], 0.3, 1.6, -1.4, 1.3, 0, 0.7, 36); part(B[2], -1.6, 1.6, -1.45, -0.1, 0, 1.15, 38); part(B[2], -1.45, 1.35, 0.05, 1.4, 0, 0.95, 31, { skew: -0.06, broken: 0.5 })
  // 3 to 5: taken down in steps; in the middle a shaft that was to be cut free where it stands
  part(B[3], -1.6, 1.6, -1.45, 1.45, 0, 1.25, 7); part(B[3], -1.6, 0.25, -1.45, 1.45, 1.2, 3.1, 10, { broken: 0.4 }); part(B[3], 0.35, 1.5, -1.3, 0.1, 1.2, 1.95, 12, { skew: 0.05 })
  part(B[4], -1.6, 1.6, -1.45, 1.45, 0, 0.75, 4); { const [x, z] = put(B[4], 0, 0), L = 2.5; pillarRough(c, (t, p, q) => [x + p * C + q * N, 0.7 + t, z - p * N + q * C], L, 0.86, { mat, seed: 8, done: 0.12, ends: [false, true] }) }
  part(B[5], -1.6, 1.6, -1.45, 1.45, 0, 2.0, 15); part(B[5], -0.5, 1.6, -1.45, 1.45, 1.95, 3.1, 9, { broken: 0.5 })
  // 6 to 8: split. Slabs that stand like books on a shelf; a block whose upper half has just let go; one with the next cut begun
  for (const [i, [p0, p1, h, s]] of [[-1.6, -1.02, 2.3, 0], [-0.9, -0.44, 2.18, 0.03], [-0.28, 0.14, 2.25, -0.03], [0.34, 0.84, 1.72, 0.05], [1.02, 1.55, 1.15, -0.02]].entries()) part(B[6], p0, p1, -1.4 + 0.1 * (i % 2), 1.4 - 0.13 * (i % 3), 0, h, 21 + i * 2, { skew: s, sheet: 15, broken: i === 3 ? 0.45 : 0 })
  part(B[7], -1.6, 1.6, -1.45, 1.45, 0, 1.2, 6); part(B[7], -1.42, 1.5, -1.3, 1.32, 1.24, 2.3, 13, { skew: 0.055 }); for (const [p, q] of [[-1.2, -1.1], [1.2, -1.0], [-1.1, 1.05], [1.25, 1.1]]) part(B[7], p - 0.12, p + 0.12, q - 0.1, q + 0.1, 1.17, 1.27, 30 + p * 4 + q)
  part(B[8], -1.6, -0.1, -1.45, 1.45, 0, 2.3, 18, { broken: 0.35 }); part(B[8], -0.02, 1.6, -1.45, 1.45, 0, 1.4, 11)
  // 9 to 11: nearly building stone. A great drum with the hole for its pin; two courses of squared stones; a stone that broke at the last blow and was left
  { const [x, z] = put(B[9], 0, 0), rad = (a, j) => 1 + 0.012 * Math.sin(a * 9 + j) + 0.008 * Math.sin(a * 23 + j * 2); c.lathe(x, z, [[1.36, 0], [1.38, 0.3], [1.36, 0.62], [1.4, 0.68], [1.4, 0.98], [1.34, 1.1], [1.24, 1.15], [0.56, 1.13], [0.54, 1.09], [0.17, 1.09], [0.16, 0.92], [0.01, 0.92]], 72, mat, { rad }) }
  for (const [i, [p0, p1, q0, q1, y0, y1]] of [[-1.6, 0.0, -1.45, -0.05, 0, 0.58], [0.04, 1.58, -1.42, -0.02, 0, 0.58], [-1.55, -0.1, 0.02, 1.42, 0, 0.58], [-0.02, 1.6, 0.04, 1.45, 0, 0.58], [-1.35, 0.12, -1.2, 0.1, 0.575, 1.15], [0.2, 1.3, -0.3, 1.1, 0.575, 1.12]].entries()) part(B[10], p0, p1, q0, q1, y0, y1, 40 + i * 5, { sheet: 14, wild: 0.2, skew: i > 3 ? 0.06 * (i - 4.4) : 0 })
  part(B[11], -1.6, -0.15, -1.45, 1.45, 0, 1.15, 25, { broken: 0.3 }); part(B[11], 0.1, 1.6, -1.35, 1.3, 0, 0.95, 28, { skew: 0.07, broken: 0.55 })
  // 12 to 14: hardly begun
  part(B[12], -1.6, 1.6, -1.45, 1.45, 0, 3.1, 16, { broken: 0.25 }); part(B[13], -1.6, 1.6, -1.45, 1.45, 0, 1.7, 23); part(B[13], -1.6, 0.6, -0.4, 1.45, 1.65, 3.1, 14, { broken: 0.3 }); part(B[14], -1.6, 1.6, -1.45, 1.45, 0, 0.9, 3); part(B[14], -0.3, 1.6, -1.45, 1.45, 0.85, 2.0, 19); part(B[14], 0.6, 1.6, -1.45, 0.6, 1.95, 3.1, 24, { broken: 0.4 })
}
/** Somebody half out of the rock: a pit cut round a block, wedge holes along its rim, and in the block a dancer whose upper part has been worked further than the feet. */
function dancer(c, s, [a0, b0, a1, b1]) {
  const m = (a0 + a1) / 2, deep = 0.95, S = (a, b, d) => { const [x, z] = s.at(a, d); return [x, b, z] }, o = { mat: sandstone, lift: 1.1, long: 1.2, deep: 0.1, rough: 0.09, step: 0.13 }
  quarried(new Face(c, (a, b, d) => S(a, b, d - deep), { mat: sandstone, marks: 1 }), a0, b0, a1, b1, { ...o, border: true, seed: 5 })
  for (const [x, k] of [[a0, 1], [a1, -1]]) quarried(new Face(c, (a, b, d) => S(x + k * d, b, -a), { mat: sandstone, marks: 1 }), 0, b0, deep, b1, { ...o, deep: 0.05, border: true, seed: 7 + k })
  for (const [y, k] of [[b0, 1], [b1, -1]]) quarried(new Face(c, (a, b, d) => S(a, y + k * d, -b), { mat: sandstone, marks: 1 }), a0, 0, a1, deep, { ...o, deep: 0.05, border: true, seed: 17 + k })
  // the block in the pit, and the figure on its front
  const w = 1.72, { w: W, h: H } = heightOf('dancer-b'), h = (H * w) / W, front = -0.36, e = w / 2 + 0.16, y1 = Math.min(b1 - 0.22, b0 + h + 0.12), mid = s.at(m, 0), far = s.at(m, 1), F = [far[0] - mid[0], far[1] - mid[1]], T = [F[1], -F[0]]
  for (const k of [-1, 1]) quarried(new Face(c, (a, b, d) => S(m + k * (e + d), b, front - a), { mat: sandstone, marks: 1 }), 0, b0, deep + front, y1, { ...o, deep: 0.06, border: true, seed: 27 + k }); c.quad(S(m - e, y1, front), S(m + e, y1, front), S(m + e, y1, -deep), S(m - e, y1, -deep), sandstone, true)
  const p = S(m, b0, front); quarried(new Face(c, (a, b, d) => S(a, b, front + d), { mat: sandstone, marks: 1 }), m - e, b0, m + e, y1, { ...o, deep: 0.04, border: true, seed: 33, holes: [[m - w / 2, b0, m + w / 2, Math.min(y1, b0 + h)]] })
  figure(c, 'dancer-b', [p[0], b0, p[2]], T, F, w, sandstone, { fine: 0.05, error: 0.02, deep: 0.62 })
}
