/**
 * The Quarry: where the stone of the palace came from, left as it was on the last day. The walls stop where the last blocks came off, the rock over them goes up in benches with wedge holes
 * along their edges; on the floor stand the blocks that were cut and never fetched, and in the western wall a dancer waits, half out of the rock.
 */
import * as P from '../../../src/stone/world/plan.ts'
import { floor } from '../kit/floors.mjs'
import { court, rock } from '../kit/open.mjs'
import { block, chips, quarried, wedged } from '../kit/quarry.mjs'
import { figure, heightOf } from '../kit/scans.mjs'
import { ashlar, limestone, sandstone } from '../kit/stone.mjs'
import { Face, worn } from '../kit/surface.mjs'
import { hash } from '../kit/vec.mjs'
import { boulder } from './rim.mjs'

const RING = P.LAYOUT.rooms.find((r) => r.id === 'quarry').shape.p, RAD = Math.PI / 180, [cx, cz] = P.C1, R = 56, A0 = 111, A1 = 94
/** The four sides, the air to the left hand of each one's way: the bow towards the Nave, the north, the far end, and the long side towards the Workshop. */
const line = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [t[1], -t[0]]; return { l, at: (a, d) => [p[0] + t[0] * a + n[0] * d, p[1] + t[1] * a + n[1] * d], p, t, n } }
export function carve(Z) {
  const c = Z.quarry.mapped(), { W, doors } = court(c, 'quarry', { y1: 5.4, piece: 3.4 }), turn = RING.reduce((s, a, i) => { const b = RING[(i + 1) % RING.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0) > 0, ring = turn ? [...RING].reverse() : RING
  // the straight sides are those longer than a chord of the bow
  const long = ring.map((a, i) => [a, ring[(i + 1) % ring.length]]).filter(([a, b]) => Math.hypot(a[0] - b[0], a[1] - b[1]) > 4).map(([a, b]) => line(a, b)), sweep = (A0 - A1) * RAD * R, polar = (r, a) => [cx + r * Math.sin(a), cz - r * Math.cos(a)]
  // the bow, seen from the court, whose air lies outside the circle
  const bow = { l: sweep, at: (a, d) => polar(R + d, A0 * RAD - (a / sweep) * (A0 - A1) * RAD), bow: true }, probe = bow.at(1, 0.5); if (!P.walkable(probe[0], probe[1], 0) && P.zoneAt(probe[0], probe[1], 1) !== 'quarry') throw new Error('the bow of the Quarry faces the wrong way')
  const S = (s) => (a, b, d) => { const [x, z] = s.at(a, d); return [x, b, z] }, rough = { mat: sandstone, lift: 1.35, long: 2.9, rough: 0.13, step: 0.17, far: 0.3 }
  for (const [k, s] of [bow, ...long].entries()) {
    const f = new Face(c, S(s), { mat: sandstone, marks: 1 }), holes = s.bow ? [] : doors.flatMap((d) => { const e = [d.p, d.q].map((p) => [(p[0] - s.p[0]) * s.t[0] + (p[1] - s.p[1]) * s.t[1], (p[0] - s.p[0]) * s.n[0] + (p[1] - s.p[1]) * s.n[1]]), [u, v] = e; if (u[1] * v[1] > 0) return []; const a = u[0] + ((v[0] - u[0]) * -u[1]) / (v[1] - u[1]); return a > 0 && a < s.l ? [[a - d.w / 2 / Math.abs((v[1] - u[1]) / Math.hypot(v[0] - u[0], v[1] - u[1])), 0, a + d.w / 2 / Math.abs((v[1] - u[1]) / Math.hypot(v[0] - u[0], v[1] - u[1])), d.h]] : [] })
    const own = []; if (s.bow) own.push([s.l * 0.5 - 1.75, 0.5, s.l * 0.5 + 1.75, 5.15]) // where the dancer stands
    // the long side is only a wall between two rooms: nothing deep there
    const thin = doors.some((d) => (d.a === 'workshop' || d.b === 'workshop') && holes.some((h) => h[3] === d.h && h[2] - h[0] < 2.95)), deep = thin ? 0.4 : 0.85, most = thin ? 0.5 : 1.0
    quarried(f, -0.02, 0, s.l + 0.02, 5.42, { ...rough, deep, most, seed: 11 + k * 17, holes: [...holes, ...own], still: [true, true] })
    for (const h of holes) new Face(c, S(s), { mat: sandstone, marks: 0 }).sweep([[h[0], 0], [h[0], h[3]], [h[2], h[3]], [h[2], 0]], worn([[0.004, -0.45], [0, 0.03], [0.03, 0.05], [0.18, 0.05], [0.2, 0.02], [0.22, -0.45]], 0.014))
    if (own.length) dancer(c, s, own[0]); wedged(c, S(s), 0.02, s.l - 0.02, 5.42, { mat: sandstone, seed: k * 7, back: 0.05, band: 0.2 })
    // chips where the hammer has been, and stones that rolled to the foot of the wall
    chips(c, Math.round(s.l * 9), (u, v) => { const a = u * s.l; if (holes.some((h) => a > h[0] - 0.4 && a < h[2] + 0.4)) return null; const [x, z] = s.at(a, 0.04 + 0.75 * v * v); return [x, 0, z] }, sandstone, k * 31, 0.1)
    for (let q = 0; q < s.l / 4; q++) { const a = s.l * hash(k * 7 + q * 3.1), r = 0.1 + 0.13 * hash(q * 5.3 + k); if (holes.some((h) => a > h[0] - 0.9 && a < h[2] + 0.9)) continue; const [x, z] = s.at(a, 0.16 + 0.1 * hash(q)); boulder(c, x, r * 0.35, z, [r * 1.4, r * 0.8, r], k * 9 + q, sandstone) }
  }
  /* over it the benches: the ledges of the plan with their wedge holes, blocks still lying on them, and the faces between as the mountain broke */
  rock(c, W, { zone: 'quarry', from: 5.4, seed: 47, wild: () => 0.6, thick: [0.7, 2.2], mat: ashlar })
  for (const b of P.BENCHED.filter((q) => q.zone === 'quarry')) { const [a, a1, k1, c1, c0, k] = b.p, below = P.BENCHED.filter((q) => q.zone === 'quarry' && q.from < b.from).at(-1), front = below ? [below.p[1], below.p[2], below.p[3]] : [a, k, c0], behind = [a1, k1, c1]
    for (const i of [0, 1]) { const p = [front[i], front[i + 1], behind[i + 1], behind[i]]; const area = p.reduce((s, u, j) => { const v = p[(j + 1) % 4]; return s + u[0] * v[1] - v[0] * u[1] }, 0); floor(c, area > 0 ? [...p].reverse() : p, [], b.from + 0.004, sandstone)
      const l = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), w = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]), n = Math.floor(l / 3.4); for (let j = 0; j < n; j++) { const e = (j + 0.3 + 0.4 * hash(j * 3 + b.from)) / n, m = [0, 1].map((q) => (p[0][q] + (p[1][q] - p[0][q]) * e) * 0.52 + (p[3][q] + (p[2][q] - p[3][q]) * e) * 0.48), r = Math.min(0.42, w * 0.26); if (hash(j * 7.7 + b.from + i) < 0.45) continue; block(c, m[0], b.from, m[1], 0.5 + 0.5 * hash(j * 5 + i), 0.45 + 0.5 * hash(j * 9 + i), r, -Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]) + 0.1 * (hash(j) - 0.5), sandstone, j * 3 + i + 1) } } }
  /* the blocks on the floor, one line of wedge holes along each; between them the trenches are swept, and full of chips further back */
  for (const [k, b] of P.BEDS.entries()) { block(c, b.c[0], 0, b.c[1], b.hx, b.h, b.hz, (90 - 125) * RAD, k % 4 === 2 ? limestone : sandstone, k * 2 + 1) }
  chips(c, 420, (u, v, k) => { const b = P.BEDS[k % P.BEDS.length], t = u * 6.283, e = 1.62 + 0.35 * v * v, x = Math.cos(t), z = Math.sin(t), m = Math.max(Math.abs(x) / b.hx, Math.abs(z) / b.hz), X = (x / m) * (e / 1.6), Q = (z / m) * (e / 1.6), a = -35 * RAD; return [b.c[0] + X * Math.cos(a) + Q * Math.sin(a), 0, b.c[1] - X * Math.sin(a) + Q * Math.cos(a)] }, sandstone, 5, 0.08)
  c.sector = (x, y, z) => Math.floor(((Math.atan2(x - 76, -(z - 16)) + Math.PI) / Math.PI) * 4) + (y > 5.4 ? 10 : 0)
}
/** Somebody half out of the rock: a pit cut round a block, wedge holes along its rim, and in the block a dancer whose upper part has been worked further than the feet. */
function dancer(c, s, [a0, b0, a1, b1]) {
  const m = (a0 + a1) / 2, deep = 0.95, S = (a, b, d) => { const [x, z] = s.at(a, d); return [x, b, z] }, o = { mat: sandstone, lift: 1.1, long: 1.2, deep: 0.1, rough: 0.09, step: 0.13 }
  quarried(new Face(c, (a, b, d) => S(a, b, d - deep), { mat: sandstone, marks: 1 }), a0, b0, a1, b1, { ...o, border: true, seed: 5 })
  for (const [x, k] of [[a0, 1], [a1, -1]]) quarried(new Face(c, (a, b, d) => S(x + k * d, b, -a), { mat: sandstone, marks: 1 }), 0, b0, deep, b1, { ...o, deep: 0.05, border: true, seed: 7 + k })
  for (const [y, k] of [[b0, 1], [b1, -1]]) quarried(new Face(c, (a, b, d) => S(a, y + k * d, -b), { mat: sandstone, marks: 1 }), a0, 0, a1, deep, { ...o, deep: 0.05, border: true, seed: 17 + k })
  // the block in the pit, and the figure on its front
  const w = 1.72, { w: W, h: H } = heightOf('dancer-b'), h = (H * w) / W, front = -0.36, e = w / 2 + 0.16, y1 = Math.min(b1 - 0.22, b0 + h + 0.12), mid = s.at(m, 0), far = s.at(m, 1), F = [far[0] - mid[0], far[1] - mid[1]], T = [-F[1], F[0]]
  for (const k of [-1, 1]) quarried(new Face(c, (a, b, d) => S(m + k * (e + d), b, front - a), { mat: sandstone, marks: 1 }), 0, b0, deep + front, y1, { ...o, deep: 0.06, border: true, seed: 27 + k }); c.quad(S(m - e, y1, front), S(m + e, y1, front), S(m + e, y1, -deep), S(m - e, y1, -deep), sandstone, true)
  const p = S(m, b0, front); quarried(new Face(c, (a, b, d) => S(a, b, front + d), { mat: sandstone, marks: 1 }), m - e, b0, m + e, y1, { ...o, deep: 0.04, border: true, seed: 33, holes: [[m - w / 2, b0, m + w / 2, Math.min(y1, b0 + h)]] })
  figure(c, 'dancer-b', [p[0], b0, p[2]], T, F, w, sandstone, { fine: 0.05, error: 0.02, deep: 0.62 })
}
