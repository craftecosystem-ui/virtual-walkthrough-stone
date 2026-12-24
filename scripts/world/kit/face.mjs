/**
 * A wall as somebody sees it who stands before it: q metres from its left end, y up, d out of the wall. On it: pilasters, niches with figures, eaves, brackets.
 */
import { cusp } from './arches.mjs'
import { round, run, Way, worn } from './lines.mjs'
import { climb, figure, heightOf, vine } from './scans.mjs'
import { sandstone } from './stone.mjs'
import { hash } from './vec.mjs'

export class Face {
  /** From the reader's left to the right. */
  constructor(left, right) { const l = Math.hypot(right[0] - left[0], right[1] - left[1]); this.left = left; this.l = l; this.R = [(right[0] - left[0]) / l, (right[1] - left[1]) / l]; this.F = [-this.R[1], this.R[0]]; this.holes = [] }
  at(q, y, d = 0) { return [this.left[0] + this.R[0] * q + this.F[0] * d, y, this.left[1] + this.R[1] * q + this.F[1] * d] }
  xz(q, d = 0) { const p = this.at(q, 0, d); return [p[0], p[2]] }
  hole(q0, y0, q1, y1) { this.holes.push([q0, y0, q1, y1]) }
  /**
   * The wall itself, cut round its holes. `disp(q, y)` pushes the stone back. It is dressed with sheet 14: picked in courses that run level through all walls of a room, worn at the
   * height of hands, stained under what stands out above (`foot` and `head`: the heights between which the sheet lies once). `dress: 0` leaves it plain; a face that has a `dress` of its own takes that sheet instead.
   */
  wall(c, y0, y1, mat, { step = 1.2, disp = null, top = null, from = 0, to = this.l, dress = this.dress ?? 14, foot = y0, head = Math.max(y1, y0 + 5) } = {}) {
    const along = (this.left[0] + this.left[1] * 1.7) / 6.4
    c.plane(this.at(from, y0), [this.R[0] * (to - from), 0, this.R[1] * (to - from)], [0, y1 - y0, 0], mat, step, { holes: this.holes.map(([a, b, e, f]) => [a - from, b - y0, e - from, f - y0]).filter((h) => h[2] > 0 && h[0] < to - from && h[3] > 0 && h[1] < y1 - y0), disp, top, orn: dress ? (u, v) => [along + (from + u) / 6.4, Math.min(0.998, Math.max(0.002, (y0 + v - foot) / (head - foot))), dress, 1] : null })
  }
  /** A line of stone going out from the wall, along the front and back: what a pilaster, an eave or a sill is drawn along. */
  round(q0, q1, d, back = -0.06, cut = 0) { return new Way(cut ? [this.xz(q1, back), this.xz(q1, d - cut), this.xz(q1 - cut, d), this.xz(q0 + cut, d), this.xz(q0, d - cut), this.xz(q0, back)] : [this.xz(q1, back), this.xz(q1, d), this.xz(q0, d), this.xz(q0, back)]) }
  /** A block with its edges off. */
  block(c, q0, y0, q1, y1, d, mat = sandstone, { r = 0.02, back = -0.06, step = 1.5, rough = 0, seed = 1, foot = true } = {}) { run(c, this.round(q0, q1, 0, back), worn([[0, y0], [d, y0], [d, y1], [0, y1]].filter((_, i) => foot || i), r, 2), { mat, step, rough, seed, ends: false }); for (const [y, s] of [[y1, 1], [y0, -1]]) if (s > 0 || foot) { const a = this.at(q0, y, back), b = this.at(q1, y, back), e = this.at(q1, y, 0.001), f = this.at(q0, y, 0.001); s > 0 ? c.quad(f, e, b, a, mat) : c.quad(a, b, e, f, mat) } }
}
/** More rows on a line between two heights, for carving to rise from. */
export const finer = (line, y0, y1, step) => { const o = [line[0]]; for (let k = 1; k < line.length; k++) { const a = line[k - 1], b = line[k], cuts = []; for (let y = y0; y <= y1 + 1e-6; y += (y1 - y0) / Math.ceil((y1 - y0) / step)) { const t = (y - a[1]) / (b[1] - a[1] || 1e9); if (t > 0.02 && t < 0.98) cuts.push(t) } for (const t of cuts.sort((p, q) => p - q)) { const x = a[2] + (b[2] - a[2]) * t, z = a[3] + (b[3] - a[3]) * t, l = Math.hypot(x, z) || 1; o.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, x / l, z / l]) } o.push(b) } return o }

/** A pilaster's line from foot to head, `t` tall, for one `w` wide. Three kinds; `fineness` 2 for one that people stand before, 1 for a small one, 0 for one seen from afar. */
function postLine(t, w, kind, fineness) {
  const k = Math.min(1, t / 4.2), a = 0.16 * k + w * 0.06; if (!fineness) return worn([[0, 0], [a, 0], [a, 0.32 * k], [0, 0.6 * k], [0, t - 0.8 * k], [kind === 1 ? 0.16 * k : 0.05, t - 0.6 * k], [kind === 1 ? 0.04 : 0.13 * k, t - 0.4 * k], [0.2 * k, t - 0.27 * k], [0.25 * k, t], [0.05, t]], 0.018, 1)
  const full = fineness > 1, foot = [[0, 0], [a, 0], [a, 0.26 * k], [a * 0.55, 0.3 * k], ...(full ? [[a * 0.55, 0.36 * k], ...round(a * 0.55, 0.43 * k, 0.07 * k, -80, 80, 3)] : []), [a * 0.3, 0.52 * k], [0, 0.6 * k]]
  const head = [...(full ? [[0, t - 0.92 * k], [0.035, t - 0.9 * k], [0.035, t - 0.82 * k], [0, t - 0.8 * k]] : []), ...(kind === 1 ? [...(full ? [] : [[0, t - 0.8 * k]]), [0.02, t - 0.72 * k], ...round(0.0, t - 0.56 * k, 0.13 * k, -70, 70, full ? 5 : 3), [0.02, t - 0.4 * k]] : [[0, t - 0.66 * k], [0.13 * k, t - 0.42 * k]]), [0.05 * k, t - 0.38 * k], ...(full ? [[0.05 * k, t - 0.33 * k]] : []), [0.2 * k, t - 0.27 * k], [0.2 * k, t - 0.17 * k], [0.12 * k, t - 0.15 * k], [0.25 * k, t], [0.05, t]]
  return worn([...foot, ...(kind === 2 && full ? [[0, t * 0.42], [0.03, t * 0.42 + 0.02], [0.03, t * 0.42 + 0.2 * k], [0, t * 0.42 + 0.22 * k]] : []), ...head], 0.018, 1)
}
/**
 * The same with every swelling round and every corner worn: a plinth, a full and a slender ring with a hollow between them, a shaft whose corners a thumb would find soft, a string of
 * beads at the neck, and over it a ribbed cushion (kinds 1 and 2) or a bell of leaves (kind 0) under the slab. The section goes from square to nearly round and back.
 */
function swelling(c, f, q, y0, y1, w, d, kind, mat, open) {
  const t = y1 - y0, k = Math.min(1, t / 4.2), a = 0.16 * k + w * 0.06, h0 = w / 2, S = 0.12, bell = kind === 0
  // height, how far out, how round its corners (0 square, 1 as round as it can be), ribs
  const arc = (x, y, r, from, to, n, soft, rib = 0) => [...Array(n + 1)].map((_, i) => { const g = ((from + ((to - from) * i) / n) * Math.PI) / 180; return [y + Math.sin(g) * r, x + Math.cos(g) * r, soft, rib] }), hollow = (ya, xa, yb, xb, n, sa, sb) => [...Array(n + 1)].map((_, i) => { const g = i / n; return [ya + (yb - ya) * g, xb + (xa - xb) * (1 - Math.sin((g * Math.PI) / 2)), sa + (sb - sa) * g, 0] })
  const belt = kind === 2 ? [[t * 0.42 - 0.012, 0, S, 0], [t * 0.42 + 0.004, 0.03, S, 0], [t * 0.42 + 0.02, 0.036, S, 0], [t * 0.42 + 0.19 * k, 0.036, S, 0], [t * 0.42 + 0.206 * k, 0.03, S, 0], [t * 0.42 + 0.222 * k, 0, S, 0]] : []
  const P = [[0, a, 0.1, 0], [0.012, a, 0.1, 0], [0.15 * k, a, 0.1, 0], [0.164 * k, a - 0.004, 0.1, 0], [0.17 * k, a * 0.86, 0.2, 0], [0.171 * k, a * 0.62 + 0.022 * k, 0.35, 0], ...arc(a * 0.62, 0.226 * k, 0.052 * k, -60, 80, 9, 0.5), [0.284 * k, a * 0.62, 0.45, 0], [0.298 * k, a * 0.62, 0.45, 0], ...hollow(0.304 * k, a * 0.58, 0.392 * k, a * 0.3, 7, 0.4, 0.3), ...arc(a * 0.3, 0.418 * k, 0.024 * k, -80, 80, 7, 0.4), [0.446 * k, a * 0.24, 0.3, 0], ...hollow(0.452 * k, a * 0.22, 0.56 * k, 0, 6, 0.25, S), [0.6 * k, 0, S, 0], ...belt,
    [t - 0.935 * k, 0, S, 0], [t - 0.925 * k, 0.006, 0.2, 0], ...arc(0.008, t - 0.895 * k, 0.026 * k, -80, 80, 7, 0.3), [t - 0.86 * k, 0.008, 0.3, 0], ...arc(0.004, t - 0.838 * k, 0.016 * k, -75, 75, 5, 0.3), [t - 0.815 * k, 0, 0.3, 0],
    ...(bell ? [...Array(12)].map((_, i) => { const g = i / 11; return [t - 0.74 * k + 0.33 * k * g, 0.15 * k * g ** 2.2, 0.3 + 0.35 * g, Math.min(1, g * 6, (1 - g) * 9)] }) : arc(-0.01, t - 0.575 * k, 0.155 * k, -84, 84, 15, 0.75, 1).map((l, i) => [l[0], l[1], 0.35 + 0.4 * Math.sin((Math.PI * i) / 15), Math.sin((Math.PI * i) / 15) ** 0.6])),
    [t - 0.4 * k, 0.05 * k, 0.4, 0], [t - 0.385 * k, 0.062 * k, 0.3, 0], [t - 0.335 * k, 0.062 * k, 0.2, 0], [t - 0.328 * k, 0.08 * k, 0.15, 0], [t - 0.275 * k, 0.19 * k, 0.1, 0], [t - 0.262 * k, 0.2 * k, 0.1, 0], [t - 0.178 * k, 0.2 * k, 0.1, 0], [t - 0.168 * k, 0.19 * k, 0.1, 0], [t - 0.155 * k, 0.125 * k, 0.1, 0], [t - 0.135 * k, 0.125 * k, 0.1, 0], [t - 0.05 * k, 0.2 * k, 0.1, 0], [t - 0.012, 0.25 * k, 0.1, 0], [t, 0.246 * k, 0.1, 0], [t, 0.05, 0.1, 0]]
  // once round the front: from the wall along one side, about the corner, across, about the other corner and back
  const C = 9, N = 15, at = [['b', 0], ['b', 0.5], ...[...Array(C)].map((_, i) => ['r', i / (C - 1)]), ...[...Array(N)].map((_, i) => ['f', (i + 1) / (N + 1)]), ...[...Array(C)].map((_, i) => ['l', i / (C - 1)]), ['c', 0.5], ['c', 1], ...(open ? [['b', 0]] : [])].reverse()
  c.patch((_, __, i, j) => {
    const [y, o, s, rib] = P[j], H = h0 + o, D = d + o, r = Math.max(0.006, s * Math.min(H, D) * 0.96), [e, g] = at[i]; let x, z, nx = 0, nz = 0
    if (e === 'b') [x, z] = [H, -0.05 + (D - r + 0.05) * g]; else if (e === 'c') [x, z] = [-H, D - r - (D - r + 0.05) * g]; else if (e === 'f') [x, z, nz] = [(H - r) * (1 - 2 * g), D, 1]
    else { const b = (g * Math.PI) / 2, R = e === 'r'; nx = R ? Math.cos(b) : -Math.sin(b); nz = R ? Math.sin(b) : Math.cos(b); x = (R ? 1 : -1) * (H - r) + nx * r; z = D - r + nz * r }
    if (rib) { const u = i / (at.length - 1), m = -0.022 * k * rib * (0.5 + 0.5 * Math.cos(u * Math.PI * 2 * 12)); x += nx * m; z += nz * m }
    return f.at(q + x, y0 + y, z)
  }, at.length - 1, P.length - 1, mat, { thin: 0.0012, even: true, sound: true })
}
export function pilaster(c, f, q, y0, y1, w, d, { kind = 0, near = true, seed = 1, mat = sandstone, fine = w > 0.3 /* seen from an arm's length: every bend round */, deep = false /* a creeper drawn to climb, carved into the stone */, plant /* and which: scans.mjs, climb */, points = {} /* how fine: its step, error and high */, soft = false /* mouldings that are round, for one that people stand beside */ } = {}) {
  if (soft) fine = true
  const fineness = !near ? 0 : fine ? 2 : 1, leaves = fineness > 1 || (fineness && w > 0.25 && y1 - y0 > 2.4) /* a creeper lies on its front, which is then even */, line = postLine(y1 - y0, w, kind, fineness).map(([a, y, ...n]) => [a, y0 + y, ...n]), path = f.round(q - w / 2, q + w / 2, d, -0.05, fineness > 1 ? Math.min(0.05, w * 0.12) : 0), past = Math.max(...line.map((l) => l[0])), open = q - w / 2 < past || q + w / 2 > f.l - past; if (soft) swelling(c, f, q, y0, y1, w, d, kind, mat, open); else run(c, open ? new Way(path.pts, true) : path /* its foot and head reach round the end of the wall: they have a back */, line, { mat, rough: near ? (leaves ? 0.003 : 0.008) : 0, seed, step: 9, ends: false })
  if (leaves) { const t = y1 - y0, k = Math.min(1, t / 4.2), span = kind === 2 && fineness > 1 ? [0.66 * k, t * 0.42 - 0.04, t * 0.42 + 0.27 * k, t - 0.98 * k] : [0.66 * k, t - 0.98 * k]; for (let i = 0; i < span.length; i += 2) if (span[i + 1] - span[i] > 0.4) { const a = y0 + span[i], b = y0 + span[i + 1], v = w - Math.min(0.14, w * 0.3); if (deep) climb(c, f, q, a, b, v, d, mat, { seed: seed * 3 + i + kind * 1.7, plant, ...points }); else vine(c, f, q, a, b, v, d, `vine-${'abcd'[(kind + 2 * Math.floor(hash(seed) * 2)) % 4]}`, mat, hash(seed * 3 + i)); if (fineness > 1) sunk(c, f, q - v / 2, a, q + v / 2, b, d, mat) } }
}
/**
 * A slender round pilaster, more than half of a post turned on the lathe, in the place of a flat one: a square foot, a round belly between two rings, a shaft that grows thinner upwards, a girdle
 * where it is tall enough, a cushion and a square head. Three kinds. `d`: how far its shaft stands out; some 900 triangles, where turnedPost (pillars.mjs) with its leaves and channels has 7,000.
 */
export function turned(c, f, q, y0, y1, w, d, { kind = 0, seed = 1, mat = sandstone } = {}) {
  const r = w / 2, t = y1 - y0, s = Math.min(r / 0.085, t / 1.5), pad = 0.075 * s, cap = 0.07 * s, u = t - pad - cap, ring = (y, b, h, o) => round(b, y, h, -90, 90, o ?? 4), out = d - r, turn = Math.atan2(f.F[0], f.F[1])
  const mid = u * [0.55, 0.62, 0.48][kind % 3], girdle = u < 1.5 * s ? [] : kind === 1 ? [...ring(mid - 0.035 * s, 0.80, 0.011 * s, 3), ...ring(mid, 0.84, 0.02 * s), ...ring(mid + 0.035 * s, 0.80, 0.011 * s, 3)] : [...ring(mid - 0.014 * s, 0.80, 0.012 * s, 3), ...ring(mid + 0.014 * s, 0.80, 0.012 * s, 3)]
  // out in shares of r, up in metres over the foot: `round` gives metres out, so its bulge is brought to the same measure
  const fix = (l, b) => l.map(([a, y]) => [b + (a - b) / r, y]), belly = (y, b, k, h) => [...Array(7)].map((_, i) => { const a = (-80 + (160 * i) / 6) * (Math.PI / 180); return [b + k * Math.cos(a), y + h * Math.sin(a)] }), slim = (y) => 0.80 - 0.10 * (y / u)
  const line = [[1.0, 0], ...fix(ring(0.018 * s, 1.0, 0.014 * s, 3), 1.0), [0.84, 0.036 * s], ...belly(0.105 * s, 0.72, kind === 2 ? 0.30 : 0.42, 0.058 * s), [0.78, 0.172 * s], ...fix(ring(0.186 * s, 0.80, 0.011 * s, 3), 0.80), [0.76, 0.204 * s], ...(girdle.length ? fix(girdle, kind === 1 ? 0.82 : 0.80) : []), [slim(u - 0.24 * s), u - 0.24 * s], ...fix(ring(u - 0.222 * s, 0.74, 0.012 * s, 3), 0.74), [0.70, u - 0.2 * s], [0.72, u - 0.172 * s], ...belly(u - 0.105 * s, 0.66, kind === 1 ? 0.52 : 0.40, 0.052 * s), [0.74, u - 0.044 * s], [0.98, u - 0.018 * s], [1.12, u]].map(([a, y]) => [a * r, y0 + pad + y])
  const [x, z] = f.xz(q, out); c.pad(); const base = c.verts, first = c.i.length; c.lathe(x, z, line, 12, mat, { a0: turn - 1.95, a1: turn + 1.95 }); c.sound(base, first)
  for (const [a, b, k] of [[y0, y0 + pad, 1.16], [y1 - cap, y1, 1.2]]) f.block(c, q - r * k, a, q + r * k, b, out + r * k, mat, { r: 0.008, step: 9, seed })
}
/** How much of an arris is gone `y` metres over the floor: it wanders, is rubbed most where hands reach it, and has a few chips. */
export const wear = (y, k) => { const s = y + k * 7.3, hand = Math.exp(-(((y - 1.25) / 0.38) ** 2)), cell = Math.floor(s / 0.31), h = hash(cell * 3.7 + k), t = (s / 0.31 - cell - 0.2 - 0.6 * hash(h * 71)) / (0.10 + 0.14 * hash(h * 37)), chip = h > 0.72 && Math.abs(t) < 1 ? (0.006 + 0.012 * hash(h * 53)) * (1 - t * t) ** 0.7 : 0; return 0.002 * (1 + 0.6 * Math.sin(s * 5.1) + 0.4 * Math.sin(s * 13.7 + 1)) + 0.006 * hand * (0.8 + 0.2 * Math.sin(s * 9)) + chip }
/** A raised edge round carving that lies on a wall or a pilaster, so that it is seen to lie deep. */
export function sunk(c, f, q0, y0, q1, y1, d, mat = sandstone, { w = 0.026, out = 0.032, old = null /* { y0: the floor, seed }: rubbed and chipped by those who stand beside it */ } = {}) {
  if (old) { const n = Math.max(1, Math.round((y1 - y0) / 0.045)); for (const [e, q] of [q0, q1].entries()) c.patch((_, __, i, j) => { const y = y0 + ((y1 - y0) * j) / n, g = Math.min(out * 0.8, wear(y - old.y0, old.seed * 2 + e + 0.5) * 0.9), [a, b] = [[-w / 2, -0.01], [-w / 2, out * 0.55 - g * 0.5], [-w / 2 + 0.004 + g * 0.4, out - g], [w / 2 - 0.004 - g * 0.4, out - g], [w / 2, out * 0.55 - g * 0.5], [w / 2, -0.01]][i]; return f.at(q + a, y, d + b) }, 5, n, mat, { thin: 0.0009, sound: true }) } else
  for (const q of [q0, q1]) run(c, f.round(q - w / 2, q + w / 2, d + out, d - 0.01, 0.006), [[0, y0, 1, 0], [0, y1, 1, 0]], { mat, step: 9, ends: false })
  for (const [y, s] of [[y0, -1], [y1, 1]]) run(c, f.round(q0 - w / 2, q1 + w / 2, d + out, d - 0.01), worn([[-out, y + (s < 0 ? -w : 0)], [0.002, y + (s < 0 ? -w : 0)], [0.002, y + (s < 0 ? 0 : w)], [-out, y + (s < 0 ? 0 : w)]], 0.006, 1), { mat, step: 9, ends: false })
}
/** A drawn creeper in a raised edge on a slab of its own, for a wall that is uneven: the slab reaches into it, so that nothing gapes at its sides or its foot. */
export function trellis(c, f, q, y0, y1, w, mat, { seed = 1, plant, d = 0.03, edge = 0.024, points = {} } = {}) {
  run(c, f.round(q - w / 2 - edge, q + w / 2 + edge, d, -0.06, 0.006), [[-d - 0.06, y0 - edge, 0, -1], [0, y0 - edge, 0, -1], [0, y0 - edge, 1, 0], [0, y1 + edge, 1, 0], [0, y1 + edge, 0, 1], [-d - 0.06, y1 + edge, 0, 1]], { mat, step: 9, ends: false })
  climb(c, f, q, y0, y1, w, d, mat, { seed, plant, ...points }); sunk(c, f, q - w / 2, y0, q + w / 2, y1, d, mat, { w: edge, out: 0.026 })
}
/** A field cut a hand's breadth into the wall and filled with a scan's carving from edge to edge: `sheet` is one of the whole sheets, w x h metres large. The wall must be drawn after it. */
export function field(c, f, q, y0, w, h, sheet, { deep = 0.07, part = [0, 0, 1, 1], mat = sandstone } = {}) {
  const a = q - w / 2, b = q + w / 2, y1 = y0 + h, [u0, v0, u1, v1] = part; f.hole(a, y0, b, y1); c.patch((u, v) => f.at(a + w * u, y0 + h * v, -deep), 1, 1, mat, { orn: (i, j) => [u0 + (u1 - u0) * (i ? 0.996 : 0.004), v0 + (v1 - v0) * (j ? 0.998 : 0.002), sheet, 1] })
  c.quad(f.at(a, y0, 0), f.at(a, y0, -deep), f.at(a, y1, -deep), f.at(a, y1, 0), mat); c.quad(f.at(b, y0, -deep), f.at(b, y0, 0), f.at(b, y1, 0), f.at(b, y1, -deep), mat); c.quad(f.at(a, y0, 0), f.at(b, y0, 0), f.at(b, y0, -deep), f.at(a, y0, -deep), mat); c.quad(f.at(a, y1, -deep), f.at(b, y1, -deep), f.at(b, y1, 0), f.at(a, y1, 0), mat)
  sunk(c, f, a - 0.035, y0 - 0.035, b + 0.035, y1 + 0.035, 0, mat, { w: 0.06, out: 0.045 })
}
/** A sloping eave over an opening: thin at its edge, drawn along three sides, with a row of small brackets under it. */
export function eave(c, f, q0, q1, y, d, { near = true, seed = 1, mat = sandstone, brackets = true, tall = 0.42 } = {}) {
  run(c, f.round(q0, q1, 0.02), worn([[0, y - tall * 0.55], [d * 0.35, y - tall * 0.5], [d * 0.92, y - tall * 0.86], [d, y - tall * 0.92, 0.012], [d * 1.02, y - tall * 0.72, 0.012], [d * 0.62, y - tall * 0.22], [d * 0.3, y], [d * 0.3, y + 0.05], [d * 0.18, y + 0.07], [d * 0.18, y + 0.14], [0, y + 0.14]], 0.015, 1), { mat, step: near ? 0.8 : 9, rough: near ? 0.007 : 0, seed, ends: false })
  if (brackets) { const n = Math.max(2, Math.round((q1 - q0) / (near ? 0.55 : 0.8))); for (let i = 0; i <= n; i++) bracket(c, f, q0 + 0.08 + ((q1 - q0 - 0.16) * i) / n, y - tall * 0.5, 0.05, d * 0.62, tall * 0.62, { mat, near }) }
}
/** A bracket whose side is a double roll, `hw` half its width, reaching `d` out at its top y, `h` high, `back` of it in the wall: more where the wall behind steps back. */
export function bracket(c, f, q, y, hw, d, h, { mat = sandstone, near = true, back = 0.04 } = {}) {
  const S = near ? [[0.1, -1], [0.22, -0.97], [0.3, -0.86], [0.27, -0.72], [0.33, -0.58], [0.5, -0.52], [0.62, -0.42], [0.62, -0.3], [0.7, -0.2], [0.88, -0.17], [0.98, -0.09], [1, 0]] : [[0.1, -1], [0.3, -0.85], [0.35, -0.55], [0.62, -0.4], [0.72, -0.18], [1, -0.06], [1, 0]], m = S.length - 1, p = (j, x) => f.at(q + x, y + S[j][1] * h, S[j][0] * d)
  c.patch((_, __, i, j) => p(j, i ? hw : -hw), 1, m, mat); for (const s of [-1, 1]) c.patch((_, __, i, j) => (i === (s > 0 ? 0 : 1) ? p(j, s * hw) : f.at(q + s * hw, y + S[j][1] * h, -back)), 1, m, mat)
  if (back !== 0.04) c.quad(f.at(q - hw, y - h, -back), f.at(q + hw, y - h, -back), f.at(q + hw, y - h, 0.1 * d), f.at(q - hw, y - h, 0.1 * d), mat)
}
/** Told to collide.mjs: this opening is no place for a body. What lies in it is not felt, a plate closes it, and who jumps at it slides off instead of being wedged beside the figure. */
export const shut = (c, f, a, y0, b, y1, deep) => (c.shut ??= []).push({ at: f.at(a, y0, 0), R: f.R, F: f.F, w: b - a, h: y1 - y0, deep })
/**
 * A niche cut `deep` into the wall, with a figure of the scans in it, framed as a small shrine: posts, sill, eave and a stepped gable of three beds. The wall must be drawn after it.
 * `frame`: 0 an eave and a stepped gable, 1 a horseshoe window, 2 three little houses, 3 a broad border of creepers. w: width of the opening; foot: where the figure's feet are.
 */
export function shrineNiche(c, f, q, foot, w, name, { deep = 0.5, near = true, gable = true, head = 'cusp', seed = 1, mat = sandstone, frame = gable ? Math.floor(hash(seed * 1.31 + 0.7) * 4) : 0, fine = near ? 0.026 : 0.05, error = near ? 0.006 : 0.016, tall = 0, fore = 0, drawn = null /* how fine (`points` of a trellis): its border of creepers is drawn, in a frame that stands on the sill */, posts = pilaster /* or `turned`: round ones */ } = {}) {
  const { w: W, h: H } = heightOf(name), h = Math.max(tall, (H * w) / W + (head === 'cusp' ? w * 0.16 : 0.04)), a = q - w / 2, b = q + w / 2, y1 = foot + h, o = 0.035
  f.hole(a, foot, b, y1); shut(c, f, a, foot, b, y1, deep); const fh = figure(c, name, f.at(q, foot, -deep), f.R, f.F, w, mat, { fine, error })
  if (h - fh > 0.02) c.quad(f.at(a, foot + fh, -deep), f.at(b, foot + fh, -deep), f.at(b, y1, -deep), f.at(a, y1, -deep), mat)
  // the cut into the rock: cheeks a little splayed, sill, head
  c.quad(f.at(a, foot, 0), f.at(a, foot, -deep), f.at(a, y1, -deep), f.at(a, y1, 0), mat); c.quad(f.at(b, foot, -deep), f.at(b, foot, 0), f.at(b, y1, 0), f.at(b, y1, -deep), mat); c.quad(f.at(a, foot, 0), f.at(b, foot, 0), f.at(b, foot, -deep), f.at(a, foot, -deep), mat); c.quad(f.at(a, y1, -deep), f.at(b, y1, -deep), f.at(b, y1, 0), f.at(a, y1, 0), mat)
  if (head === 'cusp') cusp(c, f.at(q, foot, o), f.R, f.F, w + 0.02, h + 0.01, w * 0.86, h - w * 0.52, 0.14, mat, { foils: near ? 7 : 5, rim: mat, both: near })
  const pw = Math.max(0.1, w * 0.13), pd = near ? 0.13 : 0.12; for (const s of [-1, 1]) posts(c, f, q + s * (w / 2 + pw * 0.55), foot - 0.02, y1 + 0.04, pw, pd, { kind: Math.floor(hash(seed) * 3), near, seed: seed + s, mat })
  const e = w / 2 + pw * 1.6, coarse = { mat, step: near ? 0.8 : 9, seed, ends: false }; run(c, f.round(q - e - (drawn && frame === 3 ? 0.32 : 0), q + e + (drawn && frame === 3 ? 0.32 : 0), 0.0), worn([[0, foot - 0.34], [0.09 + fore, foot - 0.3], [0.12 + fore, foot - 0.22], [0.2 + fore, foot - 0.14], [0.2 + fore, foot - 0.02], [0, foot - 0.02]], 0.014, 1), { ...coarse, rough: near ? 0.006 : 0 })
  if (gable && frame !== 0) {
    // a beam of creepers instead of the eave, and on it one of three things
    const y = y1 + 0.04, t = 0.16 + w * 0.12; run(c, f.round(q - e, q + e, 0.0), worn([[0, y], [0.15, y + 0.01], [0.15, y + t], [0.22, y + t + 0.03], [0.24, y + t + 0.09], [0, y + t + 0.12]], 0.012, 1), { ...coarse, rough: near ? 0.005 : 0, band: { name: 'creeper', y0: y + 0.02, y1: y + t - 0.01, raise: 0 } })
    const up = y + t + 0.12
    if (frame === 1) { // a horseshoe window with an open lotus in it
      const r1 = w * 0.46, r0 = r1 * 0.66, n = near ? 14 : 9, m = up + r1 * 0.72, A = (u) => -0.72 + (Math.PI + 1.44) * u, p = (r, a, d) => f.at(q + Math.cos(a) * r, m + Math.sin(a) * r, d); c.patch((u, _, __, k) => p([r1 * 1.04, r1, (r0 + r1) / 2, r0, r0][k], A(u), [-0.02, 0.13, 0.17, 0.13, -0.02][k]), n, 4, mat)
      c.patch((u, v) => { const a = Math.PI * 2 * u, t = r0 * 0.86 * v * (0.84 + 0.16 * Math.abs(Math.cos(a * 4))); return f.at(q + Math.sin(a) * t, m + Math.cos(a) * t, [0.09, 0.075, 0.1, 0.085, -0.01][Math.round(v * 4)]) }, near ? 32 : 16, 4, mat, { flip: false }); c.patch((u, v) => p(r1 * (1 + 0.5 * v * Math.sin(Math.PI * u)), Math.PI / 2 - 0.22 + 0.44 * u, 0.1 - 0.05 * v), 4, 2, mat, { flip: true }); return up + r1 * 2.2
    }
    if (frame === 2) { const s = w * 0.5; for (const k of [-1, 0, 1]) { const [x, z] = f.xz(q + k * w * 0.46, 0.02); house(c, x, z, up - 0.02, k ? s * 0.72 : s, f.F, 1, mat) } return up + s * 1.45 } // three little houses
    for (const s of [-1, 1]) if (drawn) trellis(c, f, q + s * (e + 0.16), foot + 0.01, up - 0.04, 0.24, mat, { seed: seed + s / 2, points: drawn }); else vine(c, f, q + s * (e + 0.16), foot - 0.1, up - 0.1, 0.24, 0, s > 0 ? 'vine-a' : 'vine-b', mat, hash(seed + s)); run(c, f.round(q - e - 0.3, q + e + 0.3, 0), worn([[0, up - 0.02], [0.18, up], [0.3, up + 0.12], [0.3, up + 0.2], [0.1, up + 0.27], [0, up + 0.28]], 0.014, 1), { ...coarse, rough: near ? 0.006 : 0 }); return up + 0.28 // a broad flat border
  }
  eave(c, f, q - e, q + e, y1 + 0.3, (near ? 0.36 : 0.42) + fore, { near, seed, mat, brackets: near })
  if (gable) for (let k = 0; k < 3; k++) { const u = e * [0.86, 0.6, 0.34][k], y = y1 + 0.42 + k * w * 0.2, t = w * 0.2; run(c, f.round(q - u, q + u, 0.0), worn([[0, y - 0.03], [0.2 - k * 0.03, y], [0.2 - k * 0.03, y + t * 0.3], ...round(0.12 - k * 0.03, y + t * 0.52, t * 0.24, -60, 80, near ? 3 : 2), [0.1 - k * 0.02, y + t * 0.8], [0.1 - k * 0.02, y + t], [0, y + t]], 0.012, 1), { mat, step: near ? 0.8 : 9, rough: near ? 0.005 : 0, seed: seed + k, ends: false }) }
  return y1 + (gable ? 0.42 + w * 0.6 : 0.45)
}

/** A little house on an eave: walls, a rolled roof with a window in it, a vase. */
export function house(c, x, z, y, s, F, long = 1, mat = sandstone) {
  const R = [-F[1], F[0]], at = (q, d) => [x + R[0] * q + F[0] * d, z + R[1] * q + F[1] * d], w = 0.5 * s * long, d = 0.42 * s, way = new Way([at(-w, -d), at(-w, d), at(w, d), at(w, -d)], true), h = s
  run(c, way, worn([[0.06 * s, y], [0.06 * s, y + 0.08 * h], [0, y + 0.1 * h], [0, y + 0.42 * h], [0.05 * s, y + 0.44 * h], [0.2 * s, y + 0.4 * h], [0.21 * s, y + 0.45 * h], [0.02 * s, y + 0.58 * h], [-0.03 * s, y + 0.6 * h], [-0.03 * s, y + 0.68 * h], [0.06 * s, y + 0.7 * h], ...round(-0.12 * s, y + 0.84 * h, 0.17 * s, -20, 78, 3), [-0.36 * s, y + 1.12 * h]], 0.01, 1), { mat, step: 9 })
  { const u = w - 0.35 * s, v = d - 0.35 * s, p = (q, e) => { const [a, b] = at(q, e); return [a, y + 1.118 * h, b] }; c.quad(p(-u, v), p(u, v), p(u, -v), p(-u, -v), mat) } // the ridge is closed
  { const u = w + 0.06 * s, v = d + 0.06 * s, p = (q, e) => { const [a, b] = at(q, e); return [a, y + 0.003, b] }; c.quad(p(-u, v), p(-u, -v), p(u, -v), p(u, v), mat, true) } // and its floor, which is seen where it stands over somebody's head
  c.lathe(x, z, [[0.12, 1.06], [0.16, 1.14], [0.07, 1.2], [0.1, 1.27], [0.004, 1.42]].map(([r, t]) => [r * s, y + t * h]), 8, mat)
  // the window in the roof's front: a horseshoe standing on the eave
  const o = [x + F[0] * d, z + F[1] * d], n = 10, p = (r, a, e) => { const q = Math.cos(a) * r, t = Math.sin(a) * r; return [o[0] + R[0] * q + F[0] * e, y + 0.72 * h + t, o[1] + R[1] * q + F[1] * e] }, r0 = 0.12 * s, r1 = 0.24 * s, A = (i) => -0.5 + ((Math.PI + 1) * i) / n
  c.patch((_, __, i, j) => p([r1, r1, r0, r0][j], A(i), [-0.05, 0.12, 0.1, -0.02][j] * s), n, 3, mat, { flip: true })
}

