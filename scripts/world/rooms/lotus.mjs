/**
 * The Lotus Court: small, green and shut in. One walks round a star of water under a long eave that is cut from the rock with its posts; between them are seats, a lotus or a creeper in each,
 * and in the middle of the western wall a deep shrine before which Ganesha stands. Out of the water rises a lotus of white stone, and over the eave the mountain steps back in benches.
 */
import * as P from '../../../src/stone/world/plan.ts'
import { flower } from '../kit/ceilings.mjs'
import { kudu } from '../kit/doors.mjs'
import { bracket, Face, finer, pilaster, shut, turned } from '../kit/face.mjs'
import { round, run, worn } from '../kit/lines.mjs'
import { court, frames, rock } from '../kit/open.mjs'
import { post } from '../kit/posts.mjs'
import { SEATED, vine } from '../kit/scans.mjs'
import { ashlar, granite, limestone, marble, sandstone } from '../kit/stone.mjs'
import { hash } from '../kit/vec.mjs'
import { medal } from '../kit/open.mjs'

const TOP = 5.42, L = P.LOTUS, HON = P.HONOUR, DEG = Math.PI / 180
export function carve(Z) {
  const c = Z.lotus.mapped(), h = HON.yaw * DEG, wall = [HON.at[0] - Math.sin(h) * 0.95, HON.at[1] + Math.cos(h) * 0.95]
  const { W } = court(c, 'lotus', { y1: TOP, piece: 2.9, marks: [{ at: wall, w: 4.4, honour: true }] }), n = W.pieces.length
  // of the plan's plain drum under the flower only what lies below the carved one stays: its upper tiles reach out of the water, and half of each would stand round the petals as a comb
  { const water = c.leave; c.leave = (x, y, z) => water(x, y, z) && !(y > -0.3 && Math.hypot(x - L.c[0], z - L.c[1]) < L.flower + 0.02) }
  /* a foot all round, a beam over the posts, a frieze of dwarfs, a deep eave and over it a low string */
  W.around(c, finer(worn([[0, -0.03], [0.2, -0.03], [0.2, 0.2], ...round(0.1, 0.32, 0.09, -80, 80, 3), [0.08, 0.45]], 0.018, 1), 0.02, 0.19, 0.1), { step: 0.6, rough: 0.012 })
  W.around(c, finer(worn([[-0.05, 3.62], [0.42, 3.62], [0.42, 3.98], [0.36, 4.0], [0.36, 4.38], [0.5, 4.46], [1.05, 4.34], [1.5, 4.04, 0.012], [1.54, 4.13, 0.012], [1.36, 4.34], [0.9, 4.66], [0.42, 4.84], [0.42, 4.95], [0.2, 5.0], [0.2, 5.28], [0.28, 5.31], [0.28, TOP - 0.02], [0, TOP]], 0.018, 1), 4.01, 4.37, 0.11), { step: 0.5, rough: 0.01, thin: 0.012, band: [{ name: 'creeper', y0: 3.65, y1: 3.95, raise: 0 }, { name: 'ganas', y0: 4.005, y1: 4.375, raise: 0.8 }, { name: 'cornice', y0: 4.3, y1: 4.82, raise: 0 }, { name: 'scroll-c', y0: 5.01, y1: 5.27, raise: 0 }], only: (f) => !f.gap || f.top < 3.6 })
  for (const f of W.pieces) {
    const k = f.i, next = W.pieces[(k + 1) % n], m = f.l / 2
    // a post before every joint; where two walls meet, a pilaster in each
    const bare = (g) => !g.gap && !g.honour; if (!f.gap && !next.gap && !f.corner1) { const [x, z] = f.xz(f.l, 0.16), a = Math.atan2(f.F[0], -f.F[1]); post(c, x, z, 0, 3.64, 0.21, a, [1, 3, 2, 0][k % 4], { seed: k, mat: sandstone, arms: [0.72, 0.3], cap: 0.46, error: 0.008 }) }
    if (f.corner0) pilaster(c, f, 0.26, 0.44, 3.64, 0.42, 0.22, { kind: 1, seed: k }); if (f.corner1) pilaster(c, f, f.l - 0.26, 0.44, 3.64, 0.42, 0.22, { kind: 1, seed: k + 1 })
    for (const q of [0.35, m, f.l - 0.35]) if (!f.gap) bracket(c, f, q, 4.42, 0.06, 0.9, 0.36, { near: false })
    if (f.honour) { shrine(c, f, m); continue } if (!bare(f) || f.l < 1.9) continue
    // a seat in the rock between two posts
    const w = Math.min(1.0, m - 0.5), a = m - w, b = m + w, y0 = 0.5, y1 = 3.1, d = 0.5; f.hole(a, y0, b, y1); shut(c, f, a, y0, b, y1, d); const back = new Face(f.xz(a, -d), f.xz(b, -d)), g = back.l / 2
    c.quad(f.at(a, y0, 0), f.at(b, y0, 0), f.at(b, y0, -d), f.at(a, y0, -d), sandstone); c.quad(f.at(a, y1, -d), f.at(b, y1, -d), f.at(b, y1, 0), f.at(a, y1, 0), sandstone); for (const [p, q] of [[f.xz(a, 0), f.xz(a, -d)], [f.xz(b, -d), f.xz(b, 0)]]) new Face(p, q).wall(c, y0, y1, sandstone, { step: 2, foot: 0, head: 6.4 })
    f.block(c, a - 0.08, y0 - 0.07, b + 0.08, y0 + 0.015, 0.12, limestone, { r: 0.02, step: 0.6 }); run(c, f.round(a - 0.12, b + 0.12, 0), worn([[0, y1 - 0.02], [0.1, y1], [0.1, y1 + 0.17], [0.16, y1 + 0.21], [0.16, y1 + 0.27], [0, y1 + 0.3]], 0.012, 1), { step: 0.7, rough: 0.006, ends: false, band: { name: 'creeper', y0: y1 + 0.01, y1: y1 + 0.165, raise: 0 } }); for (const s of [-1, 1]) turned(c, f, m + s * (w + 0.1), 0.47, y1 + 0.02, 0.17, 0.13, { kind: k % 3, seed: k + s })
    if (k % 3 === 0) medal(c, back, g, 1.95, 0.62, k, sandstone); else if (k % 3 === 1) { for (const s of [-0.5, 0, 0.5]) vine(c, back, g + s, 0.7, 2.95, 0.3, 0, s ? (s > 0 ? 'vine-a' : 'vine-b') : 'dancers', sandstone, hash(k + s)) } else kudu(c, back, g, 1.1, 0.72, { seed: k, name: SEATED[(k * 5 + 3) % 8] })
    back.wall(c, y0, y1, sandstone, { step: 2, foot: 0, head: 6.4 })
  }
  frames(c, W, (d) => (d.a === 'bazaar' ? { k: 3, crown: 1, big: 0.9, lord: 'yogini' } : { k: 6, crown: 1, big: 0.9, lord: 'uma' }))
  W.walls(c, ashlar); rock(c, W, { zone: 'lotus', from: TOP - 0.02, seed: 31, wild: () => 0.75, step: 0.5 }); lily(c)
  c.sector = (x, y, z) => Math.floor((Math.atan2(x - L.c[0], -(z - L.c[1])) * 180) / Math.PI / 45) + (y > TOP ? 10 : 0)
}
/** The place of honour: a niche as deep as a man is tall, between two pairs of posts, with a ceiling of its own. */
function shrine(c, f, m) {
  const w = 1.25, d = 1.05, a = m - w, b = m + w, y1 = 3.3; f.hole(a, -1, b, y1); shut(c, f, a, 0, b, y1, d); const back = new Face(f.xz(a, -d), f.xz(b, -d)), g = back.l / 2, L0 = new Face(f.xz(a, 0), f.xz(a, -d)), R0 = new Face(f.xz(b, -d), f.xz(b, 0))
  c.quad(f.at(a, 0, 0), f.at(b, 0, 0), f.at(b, 0, -d), f.at(a, 0, -d), granite); c.quad(f.at(a, y1, -d), f.at(b, y1, -d), f.at(b, y1, 0), f.at(a, y1, 0), sandstone); flower(c, f.xz(m, -d / 2), y1, 0.42, { mat: sandstone })
  for (const s of [-1, 1]) { pilaster(c, back, g + s * 1.02, 0, 2.7, 0.3, 0.12, { kind: 1, seed: s + 4, fine: true }); pilaster(c, f, m + s * (w + 0.2), 0, y1 + 0.06, 0.34, 0.24, { kind: 2, seed: s + 9 }); vine(c, back, g + s * 0.72, 0.5, 2.6, 0.2, 0, s > 0 ? 'vine-a' : 'vine-b', sandstone, 0.4) }
  for (const q of [L0, R0]) vine(c, q, q.l / 2, 0.5, 2.9, 0.34, 0, 'dancers', sandstone, 0.2); run(c, back.round(0.02, back.l - 0.02, 0), worn([[0, 2.68], [0.16, 2.7], [0.16, 2.9], [0.22, 2.94], [0.22, 3.0], [0, 3.04]], 0.012, 1), { step: 0.7, rough: 0.005, ends: false, band: { name: 'scroll-b', y0: 2.715, y1: 2.89, raise: 0 } }); kudu(c, back, g, 1.65, 0.46, { seed: 2 })
  for (const q of [back, L0, R0]) q.wall(c, 0, y1, sandstone, { step: 2, foot: 0, head: 6.4 })
}
/** The lotus that never closes: four rounds of petals over the water, the seed head with its pits, and on the water flat leaves of green stone. */
function lily(c) {
  const [x, z] = L.c, y = -0.1; c.lathe(x, z, [[0.5, -0.82], [0.34, -0.5], [0.4, -0.2], [0.55, y]], 16, marble); c.lathe(x, z, [[L.flower + 0.012, -0.34], [L.flower + 0.012, -0.03], [L.flower - 0.03, -0.016], [0.3, -0.016]], 32, marble)
  for (const [i, [n, r0, r1, y0, y1, bend]] of [[12, 0.42, 1.15, 0.0, 0.2, 0.28], [12, 0.38, 0.98, 0.06, 0.42, 0.24], [8, 0.32, 0.76, 0.12, 0.62, 0.16], [8, 0.26, 0.5, 0.2, 0.75, 0.08]].entries()) for (let k = 0; k < n; k++) { const a0 = ((k + (i % 2) / 2) / n) * 2 * Math.PI, half = (Math.PI / n) * 1.18
    for (const under of [0, 1]) c.patch((u, v) => { const s = (u - 0.5) * 2, wide = Math.sin(Math.PI * (0.16 + 0.84 * v)) ** 0.62, a = a0 + s * half * wide, r = r0 + (r1 - r0) * v, cup = 0.13 * s * s * (1 - v * 0.5); return [x + Math.sin(a) * r, y + 0.05 + y0 + (y1 - y0) * v ** 1.5 + cup - bend * 0.25 * v ** 6 - under * 0.018, z - Math.cos(a) * r] }, 6, 8, marble, { flip: !!under }) }
  c.lathe(x, z, [[0.12, y + 0.1], [0.2, y + 0.42], [0.25, y + 0.56], [0.24, y + 0.6], [0.02, y + 0.61]], 20, limestone)
  for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.4, r = 2.0 + 1.5 * hash(k * 3.7), q = 0.3 + 0.24 * hash(k * 5.1), X = x + Math.sin(a) * r, Q = z - Math.cos(a) * r; c.patch((u, v) => { const t = 0.22 + u * (2 * Math.PI - 0.44), e = q * v; return [X + Math.sin(t + a) * e, -0.066 + 0.03 * v ** 4 + 0.004 * k / 7, Q - Math.cos(t + a) * e] }, 18, 3, granite) }
}
