/** The ways from room to room behind the court: cut through the rock from wall to wall, with a foot, a string of creepers and a flower over one's head. One room of the two carves each of them. */
import * as P from '../../../src/stone/world/plan.ts'
import { outline } from '../../../src/stone/world/outline.ts'
import { flower } from './ceilings.mjs'
import { Face, pilaster } from './face.mjs'
import { floor } from './floors.mjs'
import { round, run, Way, worn } from './lines.mjs'
import { paving, sandstone } from './stone.mjs'
import { hash } from './vec.mjs'

export const ORDER = ['ante', 'star', 'frieze', 'lotus', 'quarry', 'moon', 'dawn', 'colossus', 'hall'], room = (id) => P.LAYOUT.rooms.find((r) => r.id === id), INTO = 0.05, IN = 0.012
/** Every way: which room carves it, and its four corners: [side][end], from wall to wall. */
export const WAYS = P.LAYOUT.doors.filter((d) => !d.b.startsWith('cell')).flatMap((d) => {
  const zone = ORDER.find((z) => z === d.a || z === d.b); if (!zone) return []
  const l = Math.hypot(d.q[0] - d.p[0], d.q[1] - d.p[1]), u = [(d.q[0] - d.p[0]) / l, (d.q[1] - d.p[1]) / l], v = [-u[1], u[0]], half = d.w / 2 - IN, at = (t, s) => [d.p[0] + u[0] * t + v[0] * s * half, d.p[1] + u[1] * t + v[1] * s * half], outs = [d.a, d.b].map((id) => outline(room(id).shape))
  // from the middle of the rock towards either room, as far as its wall
  const mid = (s) => { let best = [-9, l / 2]; for (let t = 0; t <= l; t += 0.02) { const p = at(t, s), e = -Math.max(...outs.map((o) => o.depth(...p))); if (e > best[0]) best = [e, t] } return best[1] }
  const ends = [-1, 1].map((s) => { const m = mid(s); return [-1, 1].map((k) => { const o = outs[k < 0 ? 0 : 1]; let t = m; while (t > -2 && t < l + 2 && o.depth(...at(t, s)) < -INTO) t += k * 0.01; return t }) })
  return [{ d, zone, l, u, v, half, at, ends, corner: ends.map((e, i) => e.map((t) => at(t, i ? 1 : -1))) }]
})
/** Whether a place lies in a way that a carved room cuts itself: there the plan's own stone goes. */
export const taken = (x, y, z, plain) => WAYS.some((w) => { if (plain?.has(w.zone) || y > w.d.h + 0.1) return false; const a = (x - w.d.p[0]) * w.u[0] + (z - w.d.p[1]) * w.u[1], b = Math.abs((x - w.d.p[0]) * w.v[0] + (z - w.d.p[1]) * w.v[1]); return a > -2 && a < w.l + 2 && b < w.d.w / 2 + 0.1 })
/** All ways of one room. */
export function ways(c, zone, { mat = sandstone, ground = paving } = {}) {
  for (const [i, w] of WAYS.filter((w) => w.zone === zone).entries()) {
    const h = w.d.h - IN, [[a0, a1], [b0, b1]] = w.corner, long = Math.min(...w.ends.map(([p, q]) => q - p)), seed = i + Math.round(w.d.p[0])
    // the floor goes on a little under either room's own
    const on = (s, k) => w.at(w.ends[s][k] + (k ? 0.45 : -0.45), s ? 1 : -1); floor(c, [on(0, 0), on(0, 1), on(1, 1), on(1, 0)], [], -0.004, ground, 1, true); if (long < 0.05) continue
    const flat = [a0, a1, b1, b0], m = [0, 1].map((k) => flat.reduce((s, p) => s + p[k] / 4, 0)); floor(c, flat, [], h, mat, -1); const n = Math.max(1, Math.floor(long / 3)), r = Math.min(w.half * 0.55, long * 0.36); if (long > 1.2) for (let k = 0; k < n; k++) { const t = ((k + 0.5) / n - 0.5) * long; flower(c, [m[0] + w.u[0] * t, m[1] + w.u[1] * t], h, Math.min(r, (long / n) * 0.42), { mat }) }
    for (const [p, q] of [[a0, a1], [b0, b1]]) {
      const f0 = new Face(p, q), into = (f0.F[0] * (m[0] - p[0]) + f0.F[1] * (m[1] - p[1])) > 0, f = into ? f0 : new Face(q, p), o = { mat, ends: false, step: 1.2 }, along = new Way([f.xz(f.l, 0), f.xz(0, 0)])
      f.wall(c, -0.01, h, mat, { step: 2, foot: 0, head: 6.4 }); if (f.l < 0.5) continue
      run(c, along, worn([[0, -0.01], [0.09, -0.01], [0.09, 0.2], ...round(0.03, 0.31, 0.06, -80, 80, 3), [0, 0.42]], 0.014, 1), { ...o, rough: 0.008, ends: true }); run(c, along, worn([[0, h - 0.62], [0.07, h - 0.6], [0.07, h - 0.3], [0.16, h - 0.22], [0.2, h - 0.1], [0.2, h + 0.01]], 0.014, 1), { ...o, rough: 0.006, ends: true, band: { name: seed % 2 ? 'creeper' : 'scroll-b', y0: h - 0.59, y1: h - 0.31, raise: 0 } })
      if (f.l > 2.2) for (let k = 0, e = Math.max(1, Math.round(f.l / 2.6)); k < e; k++) pilaster(c, f, ((k + 0.5) * f.l) / e, 0, h - 0.58, 0.4, 0.09, { kind: Math.floor(hash(seed + k) * 3), seed: seed + k, mat })
    }
  }
}
