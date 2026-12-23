/**
 * The walls of a room of any outline: cut at its corners, at its doors and at what stands before it, and between these into bays of about one width. A curve becomes straight pieces, few
 * enough to be carved like any wall. The same words as for a round wall (ringed.mjs): pieces, around, walls.
 */
import { Face } from './face.mjs'
import { run, Way } from './lines.mjs'

export class Bays {
  /**
   * ring: the outline [x, z], either way round, its air inside (`out: false`: outside). y0, y1: the wall; y1 may be a function of the place. gaps: [{ p, q, w, y1, y0?, … }] doors: a strip from p to q, w wide.
   * marks: [{ at: [x, z], w, … }] a bay of its own there. piece: about how wide a bay is. bend: how sharp a corner has to be, degrees.
   */
  constructor({ ring, y0 = 0, y1, gaps = [], marks = [], piece = 3.2, bend = 14 }) {
    const area = ring.reduce((s, a, i) => { const b = ring[(i + 1) % ring.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0), clean = ring.filter((a, i) => Math.hypot(a[0] - ring[(i + 1) % ring.length][0], a[1] - ring[(i + 1) % ring.length][1]) > 1e-4), pts = area > 0 ? [...clean].reverse() : clean // the air to the left hand
    const n = pts.length, S = [0]; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; S.push(S[i] + Math.hypot(b[0] - a[0], b[1] - a[1])) } const all = S[n]
    Object.assign(this, { y0, y1, long: all }); const mod = (s) => ((s % all) + all) % all
    this.place = (s) => { s = mod(s); let i = 0; while (i < n - 1 && S[i + 1] <= s) i++; const a = pts[i], b = pts[(i + 1) % n], t = (s - S[i]) / (S[i + 1] - S[i]); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t] }
    /** Where along it a place of the plan lies, and how far from it. */
    this.find = ([x, z]) => { let best = [1e9, 0]; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], l = S[i + 1] - S[i], t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / (l * l))), d = Math.hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - z); if (d < best[0]) best = [d, S[i] + l * t] } return best }
    const cross = (p, d) => { let best = null; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], e = [b[0] - a[0], b[1] - a[1]], den = d[0] * e[1] - d[1] * e[0]; if (Math.abs(den) < 1e-9) continue; const t = ((a[0] - p[0]) * e[1] - (a[1] - p[1]) * e[0]) / den, u = ((a[0] - p[0]) * d[1] - (a[1] - p[1]) * d[0]) / den; if (u >= -1e-6 && u <= 1 + 1e-6 && (!best || Math.abs(t) < Math.abs(best[0]))) best = [t, S[i] + (S[i + 1] - S[i]) * u] } return best }
    const set = [], near = (a, b) => { const d = mod(b - a); return d > all / 2 ? d - all : d }
    for (const g of gaps) { const l = Math.hypot(g.q[0] - g.p[0], g.q[1] - g.p[1]), d = [(g.q[0] - g.p[0]) / l, (g.q[1] - g.p[1]) / l], m = this.find(g.p)[0] < this.find(g.q)[0] ? g.p : g.q, e = [-1, 1].map((k) => cross([m[0] - (k * d[1] * g.w) / 2, m[1] + (k * d[0] * g.w) / 2], d)); if (e.some((v) => !v)) throw new Error('a door misses its wall'); const [a, b] = near(e[0][1], e[1][1]) > 0 ? [e[0][1], e[1][1]] : [e[1][1], e[0][1]]; set.push({ ...g, gap: true, a, b: a + near(a, b) }) }
    for (const { at, ...g } of marks) { const s = this.find(at)[1]; set.push({ ...g, a: mod(s - g.w / 2), b: mod(s - g.w / 2) + g.w }) }
    // corners are cuts, unless a door or a bay of its own lies over them
    const inside = (s) => set.some((g) => mod(s - g.a) < g.b - g.a + 1e-6 || mod(g.a - s) < 1e-6), corner = []; for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n], t = Math.abs(Math.atan2((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]), (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]))); if ((t * 180) / Math.PI > bend && !inside(S[i])) corner.push(S[i]) }
    const stops = [...set.map((g) => ({ ...g })), ...corner.map((s) => ({ a: s, b: s, corner: true }))].sort((p, q) => p.a - q.a), list = []; if (!stops.length) stops.push({ a: 0, b: 0, corner: true })
    for (const [i, g] of stops.entries()) {
      const next = stops[(i + 1) % stops.length], to = next.a + (i === stops.length - 1 ? all : 0); if (to < g.b - 1e-5) throw new Error(`two things in one place of a wall, at ${this.place(g.a).map((v) => v.toFixed(1))}: ${[g, next].map((v) => `${v.a.toFixed(2)}–${v.b.toFixed(2)}`)} of ${all.toFixed(1)}`)
      if (g.b - g.a > 1e-6) list.push({ ...g, first: true, last: true }); const free = to - g.b; if (free > 0.02) { const m = Math.max(1, Math.round(free / piece)); for (let k = 0; k < m; k++) list.push({ a: g.b + (free * k) / m, b: g.b + (free * (k + 1)) / m, bare: true, first: k === 0, last: k === m - 1, corner0: k === 0 && !!g.corner, corner1: k === m - 1 && !!next.corner }) }
    }
    const line = list.map((p) => this.place(p.a)); this.way = new Way(line, true)
    this.pieces = list.map((p, i) => { const g = this.way.legs[i], f = new Face(g.b, g.a); return Object.assign(f, p, { i, leg: g, mid: f.xz(f.l / 2) }) })
    for (const f of this.pieces) if (f.gap) { f.top = Math.min(typeof y1 === 'number' ? y1 : 1e9, y0 + f.y1); f.hole(-1, y0 - 1, f.l + 1, f.top) }
  }
  /** Its corners, for a floor or a ceiling. */
  corners() { return this.way.pts }
  /** Mouldings along the wall between two heights, left out where it is open there. `only(f)`: on these bays alone. */
  around(c, line, { only = () => true, ...o } = {}) { const lo = Math.min(...line.map((p) => p[1])), hi = Math.max(...line.map((p) => p[1])), n = this.pieces.length, open = (f) => (f.gap && f.top > lo + 0.01 && this.y0 < hi) || !only(f); for (const f of this.pieces) { if (open(f)) continue; const a = this.pieces[(f.i + n - 1) % n], b = this.pieces[(f.i + 1) % n]; run(c, this.way, line, { ...o, from: f.leg.s + (open(a) ? 0.02 : 0), to: f.leg.s + f.leg.l - (open(b) ? 0.02 : 0) }) } }
  /** The stone between the openings, up to `y1`, and the edge of the rock round each of them, a hand deep. */
  walls(c, mat, { step = 2, foot = this.y0, head, y1 = this.y1, d = -0.16 } = {}) {
    for (const f of this.pieces) { const o = { step, foot, head: head ?? Math.max(y1, foot + 6.4) }; f.wall(c, f.gap ? f.top : this.y0, y1, mat, o); if (!f.gap) continue
      c.quad(f.at(0, this.y0, 0), f.at(0, this.y0, d), f.at(0, f.top, d), f.at(0, f.top, 0), mat); c.quad(f.at(f.l, this.y0, d), f.at(f.l, this.y0, 0), f.at(f.l, f.top, 0), f.at(f.l, f.top, d), mat); c.quad(f.at(0, f.top, d), f.at(f.l, f.top, d), f.at(f.l, f.top, 0), f.at(0, f.top, 0), mat) }
  }
  /** For crag(): a place s metres along, d out of the wall. It goes round corners with both walls. */
  at(s, d, y) { const p = this.place(s), a = this.place(s - 0.6), b = this.place(s + 0.6), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, T = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return [p[0] + T[1] * d, y, p[1] - T[0] * d] }
}
/** The way out of a door for the frame before it: a face as wide as needed, its middle in the door's middle, flat across a curve. */
export const before = (f, half = f.l / 2 + 2.2) => { const m = f.xz(f.l / 2), g = new Face([m[0] - f.R[0] * half, m[1] - f.R[1] * half], [m[0] + f.R[0] * half, m[1] + f.R[1] * half]); return g }
