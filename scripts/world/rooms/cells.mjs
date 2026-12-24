/** The nine cells: each a small shrine for one work. A threshold, a frame at the back wall, a lamp's niche by the door, a lotus overhead. */
import { outline } from '../../../src/stone/world/outline.ts'
import * as P from '../../../src/stone/world/plan.ts'
import { kudu } from '../kit/doors.mjs'
import { eave, Face, pilaster } from '../kit/face.mjs'
import { floor } from '../kit/floors.mjs'
import { round, run, Way, worn } from '../kit/lines.mjs'
import { lamp, lotus, turnedPost } from '../kit/pillars.mjs'
import { about } from '../kit/ringed.mjs'
import { vine } from '../kit/scans.mjs'
import { ashlar, limestone, sandstone } from '../kit/stone.mjs'
import { hash } from '../kit/vec.mjs'

const D = P.CELL, { on } = about(P.C2)
export function carve(Z) {
  const c = Z.cells.mapped()
  for (const [i, az] of P.CELLS.entries()) {
    const room = P.LAYOUT.rooms.find((r) => r.id === `cell${i + 1}`), ring = outline(room.shape).rings()[0], mid = [0, 1].map((k) => ring.reduce((s, p) => s + p[k], 0) / ring.length), a = (az * Math.PI) / 180, F = [Math.sin(a), -Math.cos(a)], R = [-F[1], F[0]], h = D.h, at = (u, v) => [mid[0] + R[0] * u + F[0] * v, mid[1] + R[1] * u + F[1] * v]
    const u = D.w / 2, v = Math.max(...ring.map((p) => (p[0] - mid[0]) * F[0] + (p[1] - mid[1]) * F[1])), box = [at(-u, -v), at(u, -v), at(u, v), at(-u, v)]
    floor(c, box, [], 0, limestone, 1, true); floor(c, [at(-u - 0.03, -v - 0.03), at(u + 0.03, -v - 0.03), at(u + 0.03, v + 0.03), at(-u - 0.03, v + 0.03)], [], h, ashlar, -1) /* it reaches into the walls, or a hairline of light would run round it */; lotus(c, ...((p) => [p[0], h, p[1]])(at(0, 0)), 0.9 + 0.1 * hash(i), sandstone)
    const back = new Face(at(-u, v), at(u, v)), left = new Face(at(-u, -v), at(-u, v)), right = new Face(at(u, v), at(u, -v)), front = new Face(at(u, -v), at(-u, -v)), all = [back, right, front, left], way = new Way([at(u, v), at(-u, v), at(-u, -v), at(u, -v)], true)
    front.hole(u - D.door / 2, -1, u + D.door / 2, D.doorH)
    const run1 = (line, o) => { const l = way.legs[2], s = l.s + l.l / 2; run(c, way, line, { from: 0, to: s - D.door / 2 - 0.02, step: 0.8, rough: 0.008, seed: i, ...o }); run(c, way, line, { from: s + D.door / 2 + 0.02, to: way.long, step: 0.8, rough: 0.008, seed: i, ...o }) }
    run1(worn([[0, -0.02], [0.07, -0.02], [0.07, 0.16], ...round(0.03, 0.24, 0.05, -80, 80, 3), [0.02, 0.32], [0.05, 0.34], [0.05, 0.52], [0, 0.56]], 0.012, 1), { band: { name: ['blocks', 'creeper', 'scroll-c'][i % 3], y0: 0.345, y1: 0.515, raise: 0 } })
    run(c, way, worn([[0, h - 0.5], [0.05, h - 0.48], [0.05, h - 0.2], [0.14, h - 0.14], [0.14, h - 0.04], [0.05, h]], 0.012, 1), { step: 0.8, rough: 0.006, band: { name: ['ganas', 'scroll-a', 'scroll-b'][i % 3], y0: h - 0.47, y1: h - 0.21, raise: 0 } })
    for (const [k, f] of all.entries()) for (const q of [0.17, f.l - 0.17]) pilaster(c, f, q, 0, h - 0.46, 0.3, 0.09, { kind: (i + k) % 3, seed: i * 9 + k, fine: true })
    /* the frame behind the work: posts, an eave or a horseshoe, never twice the same beside each other */
    const q = back.l / 2, w = 0.78, top = 2.25; for (const s of [-1, 1]) { const m = q + s * (w + 0.1), r = 0.105, [px, , pz] = back.at(m, 0, 0.135); for (const [a, b] of [[0.53, 0.64], [top - 0.07, top + 0.01]]) back.block(c, m - r * 1.22, a, m + r * 1.22, b, 0.135 + r * 1.22, sandstone, { r: 0.014, back: -0.02 }); turnedPost(c, px, pz, 0.635, top - 0.066, r, sandstone, (i + 1) % 3); vine(c, back, q + s * (w - 0.1), 0.62, top - 0.06, 0.15, 0, s > 0 ? 'vine-a' : 'vine-b', sandstone, hash(i * 5 + s)) }
    if (i % 2) eave(c, back, q - w - 0.3, q + w + 0.3, top + 0.28, 0.4, { seed: i }); else { run(c, back.round(q - w - 0.28, q + w + 0.28, 0), worn([[0, top - 0.02], [0.18, top], [0.18, top + 0.16], [0.24, top + 0.2], [0, top + 0.24]], 0.012, 1), { step: 0.8, rough: 0.006, ends: false, band: { name: 'creeper', y0: top + 0.01, y1: top + 0.15, raise: 0 } }); kudu(c, back, q, top + 0.2, 0.3, { seed: i, rich: true }) }
    // the shelf it stands on, for lamps and flowers, with a creeper along its edge
    { const deep = D.r1 - D.shelf; back.block(c, 0.012, -0.02, back.l - 0.012, D.shelfH, deep, limestone, { r: 0.03, back: -0.02, foot: false }); run(c, back.round(0.34, back.l - 0.34, deep), worn([[-0.01, 0.1], [0.03, 0.12], [0.03, 0.42], [-0.01, 0.44]], 0.01, 1), { step: 0.8, rough: 0.006, mat: limestone, seed: i, band: { name: ['creeper', 'scroll-c', 'blocks'][i % 3], y0: 0.13, y1: 0.41, raise: 0 } }) }
    /* where the lamp stands: a small hollow in the side wall it is nearest to */
    const L = P.LAMPS.filter((l) => Math.hypot(l.p[0] - mid[0], l.p[2] - mid[1]) < 2.2); for (const l of L) { const f = [left, right].reduce((m, g) => (Math.abs((l.p[0] - g.left[0]) * g.F[0] + (l.p[2] - g.left[1]) * g.F[1]) < Math.abs((l.p[0] - m.left[0]) * m.F[0] + (l.p[2] - m.left[1]) * m.F[1]) ? g : m)), s = (l.p[0] - f.left[0]) * f.R[0] + (l.p[2] - f.left[1]) * f.R[1]; f.block(c, s - 0.24, 1.5, s + 0.24, 1.62, 0.2, sandstone); kudu(c, f, s, 1.62, 0.34, { seed: i, rich: true }) }
    // the short way in, cut through the rock from the cloister
    { const g = D.door / 2, w = Math.sqrt((P.WELL.r1 + 0.16) ** 2 - g * g), out = (s) => [P.C2[0] + F[0] * w + R[0] * g * s, P.C2[1] + F[1] * w + R[1] * g * s], [a0, a1, b1, b0] = [out(-1), out(1), at(g, -v), at(-g, -v)]
      floor(c, [a0, a1, b1, b0], [], 0, limestone, 1, true); floor(c, [a0, a1, b1, b0], [], D.doorH, ashlar, -1); new Face(a0, b0).wall(c, 0, D.doorH, ashlar, { step: 1, foot: 0, head: 6 }); new Face(b1, a1).wall(c, 0, D.doorH, ashlar, { step: 1, foot: 0, head: 6.2 }) }
    // the threshold one steps over
    { const f = new Face(on(41.4, az - 1.4), on(41.4, az + 1.4)), m = f.l / 2; f.block(c, m - D.door / 2, -0.02, m + D.door / 2, 0.07, 0.3, limestone, { r: 0.03, back: -0.02, foot: false }) }
    for (const [k, f] of all.entries()) f.wall(c, 0, h, ashlar, { step: 2, foot: 0, head: 5 + k * 0.01 })
  }
  P.lampsIn('cells').forEach((l) => lamp(c, l))
  c.sector = (x, y, z) => Math.min(2, Math.floor((((Math.atan2(x - P.C2[0], P.C2[1] - z) * 180) / Math.PI + 360) % 360 - 271) / 19))
}
