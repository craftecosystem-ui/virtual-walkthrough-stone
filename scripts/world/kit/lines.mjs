/** Mouldings that run along a wall: lines of stone with their edges worn round, drawn along straight walls, round corners and round curves. */
import { sandstone } from './stone.mjs'
import { hash, norm } from './vec.mjs'
import { heightOf } from './scans.mjs'

/** A line of [out, up] points with its corners worn round: [out, up, and the way the stone faces]. The stone lies to the left of the line's way: up a wall that faces the reader's right. */
export function worn(pts, r = 0.02, n = 3) {
  const out = []
  for (let k = 0; k < pts.length; k++) {
    const p = pts[k], a = pts[k - 1], b = pts[k + 1], way = (q, w) => { const x = w[0] - q[0], y = w[1] - q[1], l = Math.hypot(x, y); return [x / l, y / l, l] }, D = a && way(a, p), E = b && way(p, b), n1 = D && [D[1], -D[0]], n2 = E && [E[1], -E[0]]
    if (!D) { out.push([p[0], p[1], ...n2]); continue } if (!E) { out.push([p[0], p[1], ...n1]); continue }
    const turn = Math.atan2(D[0] * E[1] - D[1] * E[0], D[0] * E[0] + D[1] * E[1]); if (Math.abs(turn) < 0.12) { const m = Math.hypot(n1[0] + n2[0], n1[1] + n2[1]); out.push([p[0], p[1], (n1[0] + n2[0]) / m, (n1[1] + n2[1]) / m]); continue }
    const q = Math.min((p[2] ?? r) * Math.tan(Math.abs(turn) / 2), D[2] * 0.45, E[2] * 0.45), rr = q / Math.tan(Math.abs(turn) / 2), s = Math.sign(turn), cx = p[0] - D[0] * q - n1[0] * rr * s, cy = p[1] - D[1] * q - n1[1] * rr * s
    for (let j = 0; j <= n; j++) { const t = j / n; let x = n1[0] * (1 - t) + n2[0] * t, y = n1[1] * (1 - t) + n2[1] * t; const l = Math.hypot(x, y) || 1; x /= l; y /= l; out.push([cx + x * rr * s, cy + y * rr * s, x, y]) }
  }
  return out
}
/** Points of a round: from angle a to b (degrees, 0 = outward, 90 = up) about [x, y]. */
export const round = (x, y, r, a, b, n = 6) => [...Array(n + 1)].map((_, k) => { const t = ((a + ((b - a) * k) / n) * Math.PI) / 180; return [x + Math.cos(t) * r, y + Math.sin(t) * r] })

/** A way along the foot of a wall: corners [x, z], the air to its left hand as one goes. Lengths count from its beginning. */
export class Way {
  constructor(pts, closed = false) {
    this.pts = pts; this.closed = closed; const n = pts.length, m = closed ? n : n - 1; this.legs = []; let s = 0
    for (let i = 0; i < m; i++) { const a = pts[i], b = pts[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), T = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; this.legs.push({ a, b, l, s, T, F: [T[1], -T[0]] }); s += l }
    this.long = s
    // where two walls meet, what stands `d` proud of both stands this much further along: + shorter (a corner that comes forward has its line longer)
    for (const [i, g] of this.legs.entries()) { const p = this.legs[i - 1] ?? (closed ? this.legs[m - 1] : null), q = this.legs[i + 1] ?? (closed ? this.legs[0] : null), lean = (u, v) => { const c = u.T[0] * v.T[0] + u.T[1] * v.T[1], x = u.T[0] * v.F[0] + u.T[1] * v.F[1]; return x / (1 + c) }; g.k0 = p ? lean(p, g) : 0; g.k1 = q ? lean(g, q) : 0 }
  }
  /** Place on leg g, `t` metres along it, `d` proud. */
  at(g, t, d, y) { return [g.a[0] + g.T[0] * t + g.F[0] * d, y, g.a[1] + g.T[1] * t + g.F[1] * d] }
}
/** A curve as a way of short straight legs whose stone shades as round. */
export const arcWay = (pts) => Object.assign(new Way(pts), { bent: true })

/** The section of a moulding in level strips, [y0, y1, d from and to below, d from and to above]: an eave that hangs over itself has stone, air and stone again at one height. */
function section(line, back) {
  const Y = [...new Set(line.map((q) => Math.round(q[1] * 1e5) / 1e5))].sort((a, b) => a - b), out = []
  for (let k = 1; k < Y.length; k++) {
    const [lo, hi] = [Y[k - 1], Y[k]], mid = (lo + hi) / 2, at = (p, q, y) => p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]), X = []
    for (let j = 1; j < line.length; j++) { const p = line[j - 1], q = line[j]; if ((p[1] < mid) !== (q[1] < mid)) X.push([at(p, q, lo), at(p, q, hi)]) }
    X.sort((a, b) => a[0] + a[1] - b[0] - b[1]); if (X.length % 2) X.unshift([back, back]); for (let j = 1; j < X.length; j += 2) out.push([lo, hi, X[j - 1][0], X[j][0], X[j - 1][1], X[j][1]])
  }
  return out
}
/**
 * Draws a worn line along a way from `from` to `to`, ending in the corners where it reaches them and cut square elsewhere. `step`: metres between its points; `rough`: how far
 * its edges are knocked about, and with `flakes` whole pieces are gone from an edge, all its rows together, so that it nowhere folds over itself; `band`: { name, y0, y1, d?, scale? } a scan's carving laid between two heights, raised in the stone when `step` is fine enough to follow it.
 */
export function run(c, way, line, { from = 0, to = way.long, step = 1.2, mat = sandstone, rough = 0, band = null, seed = 1, thin = 0, ends = true, flakes = false, back = null, reach = 0, lie = null } = {}) {
  // `lie`: how far it lies back at a place along the way, where it laps under another line
  // `reach`: an end that is cut stands so far beyond its place, its carving stretched by as much: against a face it would else lie in one plane with
  // the edges of the line: rows that lie within a finger's breadth of one another
  const edges = []; if (flakes) line.forEach(([d, y, nd, ny], j) => { const o = line[j - 1], e = o && Math.hypot(d - o[0], y - o[1]) < 0.03 ? edges[j - 1] : { id: j, n: 0, out: 0, up: 0, face: 0 }; e.n++; e.out = Math.max(e.out, d); e.up += ny; e.face = Math.max(e.face, nd); edges.push(e) })
  const flake = (s, j) => { const e = edges[j]; if (!e || e.n < 2 || e.face < 0.5 || e.out < 0.03) return 0; const x = s / 0.23 + hash(seed * 1.3 + e.id * 2.9) * 7, k = Math.floor(x), h = hash(k * 3.1 + seed * 17 + e.id * 5.3); return h > 0.84 ? Math.min(e.out * 0.5, rough * (0.7 + 5 * (h - 0.84))) * Math.sin(Math.PI * (x - k)) ** 0.7 * Math.max(0, Math.min(1, (line[j][0] / e.out - 0.35) / 0.3)) : 0 }
  for (const g of way.legs) {
    const a = Math.max(0, from - g.s), b = Math.min(g.l, to - g.s); if (b - a < 0.002) continue
    const k0 = a < 1e-6 ? g.k0 : 0, k1 = b > g.l - 1e-6 ? g.k1 : 0, n = Math.max(1, Math.round((b - a) / step)), Bs = band ? [band].flat().map(where) : null, on = (y) => Bs?.find((b) => y > b.y0 && y < b.y1), many = line.length
    const knock = rough ? (t, j) => { const q = (g.s + t) * 1.7 + seed * 13, e = Math.sin(q) * 0.5 + Math.sin(q * 2.63 + 1) * 0.3 + Math.sin(q * 5.1 + j) * 0.2, chip = hash(Math.floor((g.s + t) / 0.21) + seed * 31 + Math.floor(j / 4) * 7) > 0.9 && !flakes ? 1.4 : 0; return -rough * (0.35 + 0.35 * e + chip) } : () => 0
    const put = (i, j) => { const [d, y, nd] = line[j], u = i / n, t = (a - d * k0) * (1 - u) + (b + d * k1) * u - (i === 0 && a > 1e-6 ? reach : 0) + (i === n && b < g.l - 1e-6 ? reach : 0), edge = j === 0 || j === many - 1 || i === 0 || i === n; let e = edge ? 0 : knock(a + (b - a) * u, j) * Math.max(0, nd); const B = !edge && on(y); if (B && B.raise) e += B.lift(g.s + t, y); const gone = flakes && !edge && !B ? flake(g.s + a + (b - a) * u, j) : 0; return way.at(g, t, d + e - gone - (lie ? lie(g.s + t) : 0), gone ? y - gone * 0.3 * Math.sign(edges[j].up) : y) }
    const N = (j) => { const [, , x, y] = line[j]; return norm([g.F[0] * x, y, g.F[1] * x]) }
    // each band is a patch of its own, so that no triangle lies on two of them
    const of = (j) => on((line[j][1] + line[j + 1][1]) / 2) ?? null; for (let j0 = 0; j0 < many - 1; ) {
      const B = of(j0); let j1 = j0 + 1; while (j1 < many - 1 && of(j1) === B) j1++; const J = (j) => j + j0, I = B?.mirror ? (i) => n - i : (i) => i // the tangent of the stone points along the picture
      c.patch((_, __, i, j) => put(I(i), J(j)), n, j1 - j0, mat, { normal: way.bent ? (q, j) => { const i = I(q), h = way.legs[way.legs.indexOf(g) + (i ? 1 : -1)] ?? g, m = [g.F[0] + h.F[0], g.F[1] + h.F[1]], l = Math.hypot(...m), [, , x, y] = line[J(j)]; return norm([(m[0] / l) * x, y, (m[1] / l) * x]) } : (_, j) => N(J(j)), orn: B ? (i, j) => B.orn(g.s + (a + (b - a) * (I(i) / n)), line[J(j)][1]) : null, thin, sound: thin > 0 }); j0 = j1
    }
    // a line cut short shows its section
    if (ends) for (const [t, s, on] of [[a, 1, a > 1e-6 || (!way.closed && g === way.legs[0])], [b, -1, b < g.l - 1e-6 || (!way.closed && g === way.legs.at(-1))]]) if (on && ends[s > 0 ? 0 : 1] !== false) { for (const [y0, y1, a0, b0, a1, b1] of section(line, back ?? Math.min(...line.map((q) => q[0])) - 0.02)) { const e = t + (s > 0 ? (a > 1e-6 ? -reach : 0) : b < g.l - 1e-6 ? reach : 0); c.quad(way.at(g, e, a0, y0), way.at(g, e, b0, y0), way.at(g, e, b1, y1), way.at(g, e, a1, y1), mat, s > 0) } }
  }
}
/** Where a band of a scan lies on a moulding: its place on the sheet, and how far the stone comes forward there. A way goes to the left of who looks at it, so the pictures of a band stand mirrored; `mirror` turns them back. `long`: metres for its whole length instead of its own. `sink`: so far its lowest row goes on down, into the ledge its feet stand on. */
export function where({ name, y0, y1, at = 0, raise = 1, mirror = false, long = 0, sink = 0 }) {
  const { k, u0, v0, u1, v1, w, h, lift } = heightOf(name), tall = y1 - y0, across = long || (w * tall) / h, u = (s) => (mirror ? u1 - ((s + at) / across) * (u1 - u0) : u0 + ((s + at) / across) * (u1 - u0)), v = (y) => v0 + ((y - y0) / tall) * (v1 - v0)
  return { y0: y0 - sink, y1, raise, mirror, lift: (s, y) => lift(u(s), sink ? Math.max(v0, v(y)) : v(y), 0.02) * (tall / h) * raise, orn: (s, y, side = mirror ? 1 : -1) => [u(s), Math.max(v0 - 0.004, Math.min(v1 + 0.004, v(y))), k, side] }
}
/** A band of a scan laid flat along a way, `d0` to `d1` from its line (outward counted plus), on a floor (up 1) or under a ledge (up -1): mitred at the corners. */
export function flat(c, way, y, d0, d1, name, { up = 1, mat = sandstone } = {}) {
  const { k, u0, v0, u1, v1, w, h } = heightOf(name), long = (w * Math.abs(d1 - d0)) / h, V = (e) => v0 + (v1 - v0) * (0.01 + 0.98 * e)
  for (const g of way.legs) { const p = (t, d) => way.at(g, t ? g.l + d * g.k1 : -d * g.k0, d, y), n = Math.max(1, Math.ceil(g.l / 4)); c.patch((u, v) => { const d = d0 + (d1 - d0) * v, a = p(0, d), b = p(1, d); return [a[0] + (b[0] - a[0]) * u, y, a[2] + (b[2] - a[2]) * u] }, n, 1, mat, { normal: () => [0, up, 0], orn: (i, j) => [u0 + ((g.s + (g.l * i) / n) / long) * (u1 - u0), V(j), k, up * Math.sign(d1 - d0)] }) }
}
