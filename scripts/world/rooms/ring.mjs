/** The Ambulatory: the round gallery in the rock between the court and the halls. Two walls, a rib over every pair of pilasters, figures where the light of a door falls. */
import * as P from '../../../src/stone/world/plan.ts'
import { benches } from '../kit/benches.mjs'
import { coffer } from '../kit/ceilings.mjs'
import { field, finer, pilaster, shrineNiche, sunk } from '../kit/face.mjs'
import { floor } from '../kit/floors.mjs'
import { round, worn } from '../kit/lines.mjs'
import { bowl, lamp, lotus } from '../kit/pillars.mjs'
import { behindJambs, azOf, on, rib, RoundWall, strip } from '../kit/ringed.mjs'
import { SEATED, STANDING_ONES, vine } from '../kit/scans.mjs'
import { ashlar, paving, sandstone } from '../kit/stone.mjs'
import { beside } from '../kit/ways.mjs'
import { hash } from '../kit/vec.mjs'

const R = P.RING, doors = P.LAYOUT.doors.filter((d) => d.a === 'ring' || d.b === 'ring'), STAIR = 2.41176
/** The rooms that line their own way out to the Ambulatory's wall. The court does so at its portals, and the plan at the turning stairs. */
const LINED = new Set(['cleft', 'nave', 'marble', 'workshop', 'bazaar'])
export function carve(Z) {
  const c = Z.ring.mapped(), stair = P.STAIRS.filter((s) => s.a === 'ring').map((s) => ({ span: strip({ p: on(41, s.foot), q: on(45, s.foot), w: 1.5 }, R.r0), y1: STAIR, stair: true, whole: true, theirs: true }))
  const inner = new RoundWall({ r: R.r0, y0: 0, y1: R.h, out: false, piece: 3.1, gaps: [...P.OPEN_POINTS.map((az) => ({ span: strip({ p: on(41, az), q: on(45, az), w: P.portal(az).w }, R.r0), y1: P.portal(az).h, whole: true, court: az, theirs: true })), ...stair] })
  const stands = P.SLOTS.filter((s) => s.zone === 'ring').map((s) => azOf([s.x, s.z])), outs = doors.filter((d) => d.a !== 'court' && d.b !== 'court').map((d) => ({ span: strip(d, R.r1), y1: d.h, whole: true, door: d, theirs: [d.a, d.b].some((z) => LINED.has(z)) })), far = (az, g) => Math.min(...[g.span[0], g.span[1]].map((q) => Math.abs(((az - q + 540) % 360) - 180))) * (Math.PI / 180) * R.r1
  const outer = new RoundWall({ r: R.r1, y0: 0, y1: R.h, out: true, piece: 3.3, gaps: outs, marks: stands.filter((az) => outs.every((g) => far(az, g) > 1.65)).map((az) => ({ span: [az - 1.7, az + 1.7], stand: true, whole: true })) })
  // the ways of the Nave and the White Gallery bring their floor in as far as five centimetres before the wall, in four pieces: ours ends on the same points
  const IN = R.r1 - 0.05, ground = outer.pieces.flatMap((f) => { const d = f.door, a = on(R.r1, f.a); if (!d || ![d.a, d.b].some((z) => z === 'nave' || z === 'marble')) return [a]; const b = on(R.r1, f.b), side = Math.sign(a[0] - P.C1[0]), p = (z) => [P.C1[0] + side * Math.sqrt(IN * IN - (z - P.C1[1]) ** 2), z]; return [a, ...[0, 1, 2, 3, 4].map((k) => p(a[1] + ((b[1] - a[1]) * k) / 4))] })
  floor(c, ground, [inner.corners()], 0, paving, 1, true); const fields = coffers(c, inner, R.r1, R.h); floor(c, outer.corners(), [inner.corners(), ...fields], R.h, ashlar, -1)
  // at the foot of each turning stair the plan's floor and this one do not share their edge: a plate a finger under both, or daylight comes up through the gaps
  for (const s of P.STAIRS.filter((s) => s.a === 'ring')) { const w = (1.7 / R.r0) * (180 / Math.PI); floor(c, [on(R.r0 + 0.7, s.foot - w), on(R.r0 + 0.7, s.foot + w), on(R.r0 - 1.3, s.foot + w), on(R.r0 - 1.3, s.foot - w)], [], -0.01, paving, 1); behindJambs(c, on(R.r0, s.foot), s.foot, 0, STAIR) }
  // and where a way as high as the Ambulatory opens in the outer wall, the two ceilings meet along lines that are not quite the same: a plate a finger over both, or one looks out through the slit
  for (const g of outs) if (g.door.h > R.h - 0.01) { const [p, q] = g.span, m = (0.05 / R.r1) * (180 / Math.PI); floor(c, [on(R.r1 - 0.2, p - m), on(R.r1 - 0.2, q + m), on(R.r1 + 0.2, q + m), on(R.r1 + 0.2, p - m)], [], R.h + 0.01, ashlar, -1) }
  dress(c, inner, { y0: 0, y1: R.h, small: SEATED, tall: STANDING_ONES, ends: true }); dress(c, outer, { y0: 0, y1: R.h, small: SEATED, tall: STANDING_ONES, ends: true })
  ribs(c, inner, R.r1, R.h, 0.5); benches(c, 'ring'); P.lampsIn('ring').forEach((l) => (l.reach ? bowl(c, [l.wall[0], l.ledge, l.wall[1]], sandstone) : lamp(c, l)))
  for (const az of P.OPEN_POINTS) if (az % 45 === 0) { const [x, z] = on((R.r0 + R.r1) / 2, az); lotus(c, x, R.h, z, 0.95, sandstone) }
  // what the plan's own volumes still give here: the turning stairs, and the ways to rooms that do not line them yet
  c.leave = (x, y, z, plain) => { const r = Math.hypot(x - P.C1[0], z - P.C1[1]); return r < R.r0 - 0.03 ? P.STAIRS.some((s) => s.a === 'ring' && Math.hypot(x - s.c[0], z - s.c[1]) < 5.2 && Math.abs(((azOf([x, z]) - s.foot + 540) % 360) - 180) < 4) : r > R.r1 + 0.03 && !(x > 0 && z < 0 && z > -30 ? !plain.has('nave') : x < 0 && z < 5 && z > -12 ? !plain.has('marble') : z > 10 && Math.abs(x) > 20 ? !plain.has(x > 0 ? 'workshop' : 'bazaar') : false) }
  c.sector = (x, y, z) => Math.floor(azOf([x, z]) / 45)
}
/** What both galleries have in common: a foot, pilasters, figures and quiet wall by turns, a frieze under the ceiling. */
export function dress(c, W, { y0, y1, small, tall, frieze = 'scroll-a', quiet = false, ends = false /* creepers beside every way out, where one passes closest, and a field over the low ways of the stairs */ }) {
  const n = W.pieces.length, t = y1
  W.around(c, worn([[0, y0 - 0.03], [0.12, y0 - 0.03], [0.12, y0 + 0.2], ...round(0.05, y0 + 0.32, 0.08, -80, 80, 3), [0.04, y0 + 0.44], [0.07, y0 + 0.47], [0.07, y0 + 0.74], [0, y0 + 0.8]], 0.016, 1), { step: 1.5, rough: 0.01, band: { name: 'blocks', y0: y0 + 0.46, y1: y0 + 0.75, raise: 0 } })
  W.around(c, worn([[0, t - 0.86], [0.1, t - 0.82], [0.1, t - 0.76], [0.06, t - 0.74], [0.06, t - 0.4], [0.16, t - 0.34], [0.26, t - 0.3], [0.26, t - 0.16], [0.2, t - 0.12], [0.2, t]], 0.016, 1), { step: 1.6, rough: 0.008, band: { name: frieze, y0: t - 0.735, y1: t - 0.405, raise: 0 } })
  for (const f of W.pieces) {
    const k = f.i, next = W.pieces[(k + 1) % n], q = W.out ? f.l : 0 // the end at the greater azimuth
    if (!f.gap && !next.gap) pilaster(c, f, q + (W.out ? -0.02 : 0.02), y0, y1 - 0.8, 0.44, 0.17, { kind: (k >> 1) % 3, seed: k })
    else for (const [g, s] of [[f, 1], [next, -1]]) if (!g.gap && !(s > 0 ? f : next).gap) pilaster(c, g, s > 0 === W.out ? g.l - 0.3 : 0.3, y0, y1 - 0.8, 0.56, 0.3, { kind: k % 3, seed: k + s })
    if (f.gap) { if (ends && f.top < y1 - 3 && f.l > 1.4) { const y = f.top + 0.45, h = y1 - 1.15 - y; field(c, f, f.l / 2, y, Math.min(0.9, h / 2.33), h, 22, { part: k % 2 ? [0, 0, 1, 1] : [1, 0, 0, 1] }) } continue }
    if (f.stand || f.l < 1.7 || quiet) continue
    const kind = (k * 5 + (W.out ? 2 : 0)) % 4, wide = hash(k * 1.31 + 0.7) >= 0.75 /* shrineNiche's broad border of creepers */, lie = [wide ? 1.02 : 0.92, 0.98, wide ? 0.95 : 0.76, 0.7][kind], ways = ends ? [[W.pieces[(k + n - 1) % n], W.out ? -1 : 1], [next, W.out ? 1 : -1]].filter(([g]) => g.gap).map(([, e]) => e) : [], M = ways.length !== 1 ? f.l / 2 : f.l / 2 - ways[0] * Math.min(Math.max(0, 1.22 + lie - f.l / 2), Math.max(0, f.l / 2 - 0.22 - lie)) // beside a way out it moves over, so that a creeper has its place at the end of the wall
    const m = M + (ways.length ? 0 : (hash(k * 7 + (W.out ? 3 : 0)) - 0.5) * 0.12)
    if (kind === 0) shrineNiche(c, f, m, y0 + 1.25, 1.0, tall[(k * 3) % tall.length], { deep: 0.42, seed: k, head: k % 2 ? 'cusp' : 'flat', fine: 0.036, error: 0.013, gable: y1 - y0 > 6 }); else if (kind === 2) shrineNiche(c, f, m, y0 + 1.5, 0.9, small[(k * 5 + 1) % 8], { deep: 0.34, seed: k, head: k % 3 ? 'flat' : 'cusp', fine: 0.036, error: 0.012 })
    else if (kind === 1) { field(c, f, M, y0 + 1.15, 0.76, 1.77, 22); for (const e of [-1, 1]) { const q = M + e * 0.78; vine(c, f, q, y0 + 1.12, y0 + 2.95, 0.3, 0, `vine-${'abcd'[(k + e + 4) % 4]}`, sandstone, hash(k + e)); sunk(c, f, q - 0.17, y0 + 1.09, q + 0.17, y0 + 2.98, 0) } } // irises between two creepers
    else field(c, f, M, y0 + 1.05, 1.12, Math.min(2.4, y1 - y0 - 2.5), 27, { part: [0, 0.06, 1, 0.06 + Math.min(2.4, y1 - y0 - 2.5) / 2.56] })
    for (const e of ways) { const [a, b] = e > 0 ? [m + lie, f.l - 0.66] : [0.66, m - lie]; if (b - a > 0.42) beside(c, f, a, b, y0 + 0.98, y1 - 1.02, k * 7 + (e > 0 ? 3 : 0), sandstone) }
  }
  W.walls(c, ashlar)
}
/** Between every two ribs the ceiling goes up in fields: two square ones, or one long one with three flowers. Gives back the holes it needs. */
export function coffers(c, W, r1, top, big = 1) {
  const ribs = W.pieces.filter((f) => !f.gap || f.last).map((f) => f.b).sort((a, b) => a - b), holes = [], r0 = W.r
  for (const [k, a] of ribs.entries()) {
    const b = ribs[(k + 1) % ribs.length] + (k === ribs.length - 1 ? 360 : 0), side = (r) => ((0.42 / r) * 180) / Math.PI, wide = ((b - a) * Math.PI * r0) / 180; if (wide < 1.7) continue
    const parts = wide > 4.4 ? 2 : 1, kind = (k * 2 + (k >> 2)) % 3
    for (let p = 0; p < parts; p++) for (const [s, e] of kind === 2 ? [[0.62, r1 - r0 - 0.62]] : [[0.62, (r1 - r0) / 2 - 0.2], [(r1 - r0) / 2 + 0.2, r1 - r0 - 0.62]]) {
      const at = (r, t) => { const lo = a + ((b - a) * p) / parts + side(r) * (p ? 0.5 : 1), hi = a + ((b - a) * (p + 1)) / parts - side(r) * (p < parts - 1 ? 0.5 : 1); return on(r, t ? hi : lo) }, q = [at(r0 + s, 0), at(r0 + s, 1), at(r0 + e, 1), at(r0 + e, 0)]; holes.push(q); coffer(c, q, top, { kind: kind === 1 ? 1 : 0, seed: k, step: 0.13 * big })
    }
  }
  return holes
}
/** Ribs from wall to wall, with a boss on the middle of every other one. */
export function ribs(c, W, r1, top, deep, mat = sandstone) {
  W.pieces.forEach((f, i) => { if (f.gap && !f.last) return; const a = on(W.r + 0.02, f.b), b = on(r1 - 0.02, f.b), w = 0.24; rib(c, a, b, [[w, top], [w, top - deep * 0.34], [w - 0.03, top - deep * 0.4], [w - 0.03, top - deep * 0.72], [w - 0.07, top - deep * 0.86], [w - 0.12, top - deep]], mat, { seed: i, rough: 0.008, step: 1 }) })
}
