/** The ways from room to room behind the court: cut through the rock from wall to wall, with a foot, a string of creepers and a flower over one's head. One room of the two carves each of them. */
import * as P from '../../../src/stone/world/plan.ts'
import { outline } from '../../../src/stone/world/outline.ts'
import { flower } from './ceilings.mjs'
import { Face, pilaster, sunk } from './face.mjs'
import { floor } from './floors.mjs'
import { round, run, Way, worn } from './lines.mjs'
import { medal } from './open.mjs'
import { vine } from './scans.mjs'
import { granite, marble, paving, sandstone } from './stone.mjs'
import { hash } from './vec.mjs'

export const ORDER = ['ante', 'star', 'frieze', 'lotus', 'quarry', 'moon', 'dawn', 'colossus', 'hall'], room = (id) => P.LAYOUT.rooms.find((r) => r.id === id), INTO = 0.05, IN = 0.012
/** Every way: which room carves it, and its four corners: [side][end], from wall to wall. */
export const WAYS = P.LAYOUT.doors.filter((d) => !d.b.startsWith('cell')).flatMap((d) => {
  const zone = ORDER.find((z) => z === d.a || z === d.b); if (!zone) return []
  const l = Math.hypot(d.q[0] - d.p[0], d.q[1] - d.p[1]), u = [(d.q[0] - d.p[0]) / l, (d.q[1] - d.p[1]) / l], v = [-u[1], u[0]], half = d.w / 2 - IN, at = (t, s) => [d.p[0] + u[0] * t + v[0] * s * half, d.p[1] + u[1] * t + v[1] * s * half], outs = [d.a, d.b].map((id) => outline(room(id).shape))
  // from the middle of the rock towards either room, as far as its wall
  const mid = (s) => { let best = [-9, l / 2]; for (let t = 0; t <= l; t += 0.02) { const p = at(t, s), e = -Math.max(...outs.map((o) => o.depth(...p))); if (e > best[0]) best = [e, t] } return best[1] }
  const ends = [-1, 1].map((s) => { const m = mid(Math.sign(s)); return [-1, 1].map((k) => { const o = outs[k < 0 ? 0 : 1]; let t = m; while (t > -2 && t < l + 2 && o.depth(...at(t, s)) < -INTO) t += k * 0.01; return t }) })
  // and a hand's breadth further to either side, along the room's own wall
  const lap = (half + 0.3) / half, wings = [-lap, lap].map((s) => { const m = mid(Math.sign(s)); return [-1, 1].map((k) => { const o = outs[k < 0 ? 0 : 1]; let t = m; while (t > -2 && t < l + 2 && o.depth(...at(t, s)) < -INTO) t += k * 0.01; return at(Math.abs(t - m) < 0.02 || t <= -2 || t >= l + 2 ? ends[s < 0 ? 0 : 1][k < 0 ? 0 : 1] : t, s) }) })
  return [{ d, zone, l, u, v, half, at, ends, wings, corner: ends.map((e, i) => e.map((t) => at(t, i ? 1 : -1))) }]
})
/** Whether a place lies in a way that a carved room cuts itself: there the plan's own stone goes. */
export const taken = (x, y, z, plain) => WAYS.some((w) => { if (plain?.has(w.zone) || y > w.d.h + 0.1) return false; const a = (x - w.d.p[0]) * w.u[0] + (z - w.d.p[1]) * w.u[1], b = Math.abs((x - w.d.p[0]) * w.v[0] + (z - w.d.p[1]) * w.v[1]); return a > -2 && a < w.l + 2 && b < w.d.w / 2 + 0.1 })
/** The sill of a doorway: one stone from side to side over the joint of two floors, a little hollow where people step, its edges worn. p, q: its ends, `into`: a place in the room it looks to. */
export function threshold(c, p, q, into, { mat = granite, out = 0.06, back = 0.32, high = 0.02 } = {}) {
  const f = new Way([p, q]).legs[0], way = f.F[0] * (into[0] - p[0]) + f.F[1] * (into[1] - p[1]) > 0 ? new Way([p, q]) : new Way([q, p])
  run(c, way, worn([[out, -0.03], [out, high - 0.008], [out - 0.014, high], [out - 0.1, high - 0.003], [0.1 - back, high - 0.003], [0.014 - back, high], [-back, high - 0.008], [-back, -0.03]], 0.004, 1), { mat, step: 0.3, rough: 0.003, seed: Math.round(p[0] * 7 + p[1] * 3) })
}
/** All ways of one room. */
export function ways(c, zone, { mat = sandstone, ground = paving } = {}) {
  for (const [i, w] of WAYS.filter((w) => w.zone === zone).entries()) {
    const h = w.d.h - IN, [[a0, a1], [b0, b1]] = w.corner, long = Math.min(...w.ends.map(([p, q]) => q - p)), seed = i + Math.round(w.d.p[0])
    // the floor goes on a little under either room's own
    const on = (s, k) => w.at(w.ends[s][k] + (k ? 0.45 : -0.45), s ? 1 : -1); floor(c, [on(0, 0), on(0, 1), on(1, 1), on(1, 0)], [], -0.004, ground, 1, true); if (long < 0.05) continue
    // behind the edge of either room's wall the rock goes on, so that no light comes through the joint
    for (const [i, side] of w.corner.entries()) for (const [k, p] of side.entries()) { const q = w.wings[i][k], n = [w.u[0] * (k ? 1 : -1), w.u[1] * (k ? 1 : -1)], e = [q[0] - p[0], q[1] - p[1]], y1 = h + 0.3, P4 = [[...p, -0.05], [...q, -0.05], [...q, y1], [...p, y1]].map(([x, z, y]) => [x, y, z]); c.quad(...(-e[1] * n[0] + e[0] * n[1] > 0 ? P4 : [P4[1], P4[0], P4[3], P4[2]]), mat) }
    for (const k of [0, 1]) { const [p, q] = [w.corner[0][k], w.corner[1][k]], n = [w.u[0] * (k ? 1 : -1), w.u[1] * (k ? 1 : -1)], e = [q[0] - p[0], q[1] - p[1]], P4 = [[...p, h], [...q, h], [...q, h + 0.3], [...p, h + 0.3]].map(([x, z, y]) => [x, y, z]); c.quad(...(-e[1] * n[0] + e[0] * n[1] > 0 ? P4 : [P4[1], P4[0], P4[3], P4[2]]), mat) }
    for (const k of [0, 1]) { const p = w.corner[0][k], q = w.corner[1][k], s = k ? 1 : -1; threshold(c, p, q, [p[0] + w.u[0] * s, p[1] + w.u[1] * s], { mat: [w.d.a, w.d.b].some((r) => r === 'marble' || r === 'dome') ? marble : granite, back: Math.min(0.32, long / 2 - 0.02) }) }
    lined(c, [a0, a1, b1, b0], h, seed, mat)
  }
}
/** The ceiling and the two long sides of a way, carved. flat: its corners a0, a1, b1, b0: along one side and back along the other; h: how high; seed: no two alike. */
export function lined(c, flat, h, seed, mat = sandstone) {
  const [a0, a1, b1, b0] = flat, sides = [[a0, a1], [b0, b1]].map(([p, q]) => Math.hypot(q[0] - p[0], q[1] - p[1])), long = Math.min(...sides), half = Math.hypot(a0[0] - b0[0], a0[1] - b0[1]) / 2, u = [0, 1].map((k) => (a1[k] - a0[k]) / sides[0])
  const m = [0, 1].map((k) => flat.reduce((s, p) => s + p[k] / 4, 0)); floor(c, flat, [], h, mat, -1); const n = Math.max(1, Math.floor(long / 3)), r = Math.min(half * 0.55, long * 0.36); if (long > 1.2) for (let k = 0; k < n; k++) { const t = ((k + 0.5) / n - 0.5) * long; flower(c, [m[0] + u[0] * t, m[1] + u[1] * t], h, Math.min(r, (long / n) * 0.42), { mat }) }
  for (const [p, q] of [[a0, a1], [b0, b1]]) {
    const f0 = new Face(p, q), into = (f0.F[0] * (m[0] - p[0]) + f0.F[1] * (m[1] - p[1])) > 0, f = into ? f0 : new Face(q, p), o = { mat, ends: false, step: 1.2 }, along = new Way([f.xz(f.l, 0), f.xz(0, 0)])
    f.wall(c, -0.01, h, mat, { step: 2, foot: 0, head: 6.4 }); if (f.l < 0.5) continue
    run(c, along, worn([[0, -0.01], [0.09, -0.01], [0.09, 0.2], ...round(0.03, 0.31, 0.06, -80, 80, 3), [0, 0.42]], 0.014, 1), { ...o, rough: 0.008, ends: true }); run(c, along, worn([[0, h - 0.62], [0.07, h - 0.6], [0.07, h - 0.3], [0.16, h - 0.22], [0.2, h - 0.1], [0.2, h + 0.01]], 0.014, 1), { ...o, rough: 0.006, ends: true, band: { name: seed % 2 ? 'creeper' : 'scroll-b', y0: h - 0.59, y1: h - 0.31, raise: 0 } })
    // pilasters, and between them carving: nobody passes a wall as closely as here
    const e = f.l > 2.2 ? Math.max(1, Math.round(f.l / 2.6)) : 0, posts = [...Array(e)].map((_, k) => ((k + 0.5) * f.l) / e), side = p === a0 ? 0 : 1; for (const [k, q0] of posts.entries()) pilaster(c, f, q0, 0, h - 0.58, 0.4, 0.09, { kind: Math.floor(hash(seed + k) * 3), seed: seed + k, mat })
    const stops = [-0.2, ...posts, f.l + 0.2]; for (let k = 0; k + 1 < stops.length; k++) beside(c, f, stops[k] + 0.2, stops[k + 1] - 0.2, 0.56, h - 0.74, seed * 5 + k * 3 + side, mat)
  }
}
/** What is carved on a stretch a..b of a door's side: narrow, one creeper; wider, two of them with an open lotus between, or three abreast; no two alike. */
export function beside(c, f, a, b, y0, y1, seed, mat) {
  const w = b - a, m = (a + b) / 2, r = (k) => hash(seed * 1.7 + k), name = (k) => `vine-${'abcd'[Math.floor(r(k) * 4)]}`, strip = (q, v, u0, u1, k) => { vine(c, f, q, u0, u1, v, 0, name(k), mat, r(k + 9)); sunk(c, f, q - v / 2, u0, q + v / 2, u1, 0, mat) }
  if (w < 0.42) return
  if (w < 0.85) return strip(m, Math.min(0.34, w - 0.2), y0, y1, 1)
  if (w < 1.15 || seed % 3 === 0) { const n = w < 1.15 ? 2 : 3, v = Math.min(0.42, (w - 0.16 * (n + 1)) / n), t = (w - n * v) / (n + 1); for (let k = 0; k < n; k++) strip(a + t + v / 2 + k * (v + t), v, y0, y1, k); return }
  const v = 0.2, R = Math.min(0.46, (w - 0.84) / 2), y = y0 + 0.95 + 0.25 * r(4), top = y + R * 1.2 + 0.14, low = y - R * 1.2 - 0.14; for (const s of [-1, 1]) strip(m + s * (w / 2 - 0.1 - v / 2), v, y0, y1, 5 + s)
  const g = Math.min(0.42, w - 0.72); if (R > 0.15) medal(c, f, m, y, R, seed, mat); if (low - y0 > 0.4) strip(m, g, y0, low, 7); if (y1 - top > 0.4) strip(m, g, top, y1, 8)
}
