/**
 * A gallery that runs in a circle: its walls in straight pieces, few enough to be cut like any wall and short enough to be seen as a curve. Openings fall between two pieces' ends,
 * pilasters stand on the ends, and ribs go over the ceiling from one wall's pilasters to the other's.
 */
import * as P from '../../../src/stone/world/plan.ts'
import { bent } from './curved.mjs'
import { Face } from './face.mjs'
import { run, Way } from './lines.mjs'
import { sandstone } from './stone.mjs'

const DEG = Math.PI / 180, turnOf = (a) => ((a % 360) + 360) % 360
/** Everything round one middle. */
export function about(C) {
  const on = (r, az) => [C[0] + r * Math.sin(az * DEG), C[1] - r * Math.cos(az * DEG)]
  const azOf = ([x, z]) => turnOf(Math.atan2(x - C[0], C[1] - z) / DEG)
  /** Where the line from p towards q meets the circle, on q's side of p. */
  function meets(p, q, r) {
    const d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d), u = [d[0] / l, d[1] / l], o = [p[0] - C[0], p[1] - C[1]], b = o[0] * u[0] + o[1] * u[1], c = o[0] ** 2 + o[1] ** 2 - r * r, s = Math.sqrt(b * b - c), t = [-b - s, -b + s].sort((a, b) => Math.abs(a - l / 2) - Math.abs(b - l / 2))[0]
    return [p[0] + u[0] * t, p[1] + u[1] * t]
  }
  /** A door's opening in a round wall: [from, to] in degrees, sunwise. */
  function strip({ p, q, w }, r) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [-(q[1] - p[1]) / l * w / 2, (q[0] - p[0]) / l * w / 2], a = [-1, 1].map((s) => azOf(meets([p[0] + s * n[0], p[1] + s * n[1]], [q[0] + s * n[0], q[1] + s * n[1]], r))); return turnOf(a[1] - a[0]) < 180 ? a : [a[1], a[0]] }

  /**
   * r, y0, y1: the wall; out: true for the outer wall, whose air is inside it. gaps: [{ span: [from, to], y0?, y1, …}] openings, metres above y0; marks: [{ span: [from, to], …}] pieces that must be
   * whole; piece: about how wide the others are.
   */
  class RoundWall {
    constructor({ r, y0, y1, out, gaps, marks = [], piece = 3, dress }) {
      Object.assign(this, { r, y0, y1, out }); const set = [...gaps.map((g) => ({ ...g, gap: true })), ...marks].map((g) => ({ ...g, a: turnOf(g.span[0]), b: turnOf(g.span[0]) + turnOf(g.span[1] - g.span[0]) })).sort((p, q) => p.a - q.a), list = [], wide = (a) => a * DEG * r
      for (const [i, g] of set.entries()) {
        const next = set[(i + 1) % set.length], to = next.a + (i === set.length - 1 ? 360 : 0); if (to < g.b - 1e-6) throw new Error(`two things in one place of a round wall, at ${g.a.toFixed(1)}° and ${next.a.toFixed(1)}°`)
        const cut = (a, b, m, o) => { const n = Math.max(1, Math.round(wide(b - a) / m)); for (let k = 0; k < n; k++) list.push({ ...o, a: a + ((b - a) * k) / n, b: a + ((b - a) * (k + 1)) / n, first: k === 0, last: k === n - 1, n }) }
        cut(g.a, g.b, g.whole ? 1e3 : 4.2, g); if (wide(to - g.b) > 0.01) cut(g.b, to, piece, { bare: true })
      }
      this.pieces = list.map((p, i) => { const A = on(r, p.a), B = on(r, p.b), f = out ? new Face(A, B) : new Face(B, A); return Object.assign(f, p, { i, mid: (p.a + p.b) / 2 }, dress ? { dress } : {}) })
      const pts = this.pieces.map((p) => on(r, p.a)); this.way = new Way(out ? [pts[0], ...pts.slice(1).reverse()] : pts, true)
      for (const g of this.way.legs) { const f = this.pieces.find((f) => (out ? near(f.left, g.b) && near(f.xz(f.l), g.a) : near(f.left, g.b) && near(f.xz(f.l), g.a))); if (!f) throw new Error('a piece of the wall has no line'); f.leg = g }
      for (const f of this.pieces) if (f.gap) { f.top = Math.min(y1, y0 + f.y1); f.hole(-1, y0 - 1, f.l + 1, f.top) }
    }
    /** Mouldings along the wall between two heights, left out where it is open there. */
    around(c, line, o = {}) { const lo = Math.min(...line.map((p) => p[1])), hi = Math.max(...line.map((p) => p[1])), open = (f) => f?.gap && f.top > lo + 0.01 && this.y0 < hi; for (const f of this.pieces) { if (open(f)) continue; const n = this.pieces.length, near = [this.pieces[(f.i + 1) % n], this.pieces[(f.i + n - 1) % n]], [atA, atB] = this.out ? near : [near[1], near[0]]; run(c, this.way, line, { ...o, from: f.leg.s + (open(atA) ? 0.026 : 0), to: f.leg.s + f.l - (open(atB) ? 0.026 : 0) }) } }
    /** The stone between the openings, and the edge of the rock round each of them, a hand deep; not where the room beyond brings the reveal itself (`theirs`): one door, one owner. */
    walls(c, mat, step = 2) {
      for (const f of this.pieces) {
        if (!f.gap || f.top < this.y1 - 0.02) f.wall(c, f.gap ? f.top : this.y0, this.y1, mat, { step }); if (!f.gap || f.theirs) continue; const d = -0.16
        if (this.out ? f.first : f.last) c.quad(f.at(0, this.y0, 0), f.at(0, this.y0, d), f.at(0, f.top, d), f.at(0, f.top, 0), mat); if (this.out ? f.last : f.first) c.quad(f.at(f.l, this.y0, d), f.at(f.l, this.y0, 0), f.at(f.l, f.top, 0), f.at(f.l, f.top, d), mat)
        if (f.top < this.y1 - 0.02) c.quad(f.at(0, f.top, d), f.at(f.l, f.top, d), f.at(f.l, f.top, 0), f.at(0, f.top, 0), mat)
        if (this.out) c.quad(f.at(0, this.y0 - 0.009, 0), f.at(f.l, this.y0 - 0.009, 0), f.at(f.l, this.y0 - 0.009, d), f.at(0, this.y0 - 0.009, d), 4)
      }
    }
    corners() { return this.pieces.map((p) => on(this.r, p.a)) }
  }
  return { on, azOf, meets, strip, RoundWall }
}
/** Round the court. */
export const { on, azOf, meets, strip, RoundWall } = about(P.C1)
const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6
/** A rib under a ceiling from one place to another. `line`: its half section from the ceiling down to the middle, [half width, height]. */
export function rib(c, a, b, half, mat, o = {}) {
  const way = new Way([a, b]), left = half.map(([d, y]) => [-d, y]), line = [...left, ...[...half].reverse().map(([d, y]) => [d, y])], n = line.map((p, k) => { const q = line[Math.max(0, k - 1)], s = line[Math.min(line.length - 1, k + 1)], x = s[1] - q[1], y = -(s[0] - q[0]), l = Math.hypot(x, y) || 1; return [...p, x / l, y / l] })
  run(c, way, n, { mat, ends: false, step: 1.6, ...o })
}
/** Where a turning stair opens into the round, the plan's cheeks and soffit end in steps of a tile before the carved wall: a cheek a finger behind either and a lid a finger over them, or one looks out beside the posts and over the lintel. `m`: the middle of the opening on the wall's line; `az`: which way one leaves the stair there. */
export function behindJambs(c, m, az, y, high) {
  const a = az * DEG, at = (d, q, h) => [m[0] + d * Math.sin(a) + q * Math.cos(a), y + h, m[1] - d * Math.cos(a) + q * Math.sin(a)], d0 = -0.7, d1 = -0.006, w = 0.767, top = high + 0.012, eye = at(-0.3, 0, high / 2)
  for (const s of [-1, 1]) bent(c, (u, v) => at(d0 + (d1 - d0) * u, s * w, -0.02 + (top + 0.02) * v), 1, 1, sandstone, eye)
  bent(c, (u, v) => at(d0 + (d1 - d0) * u, w * (2 * v - 1), top), 1, 1, sandstone, eye)
  bent(c, (u, v) => at(d0, w * (2 * u - 1), high - 0.0628 + 0.0748 * v), 1, 1, sandstone, eye) // down to the stair's own soffit, which lies six centimetres lower
}
