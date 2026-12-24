/**
 * The Upper Walk: the round gallery over the Ambulatory, opened to the court through the folds of its wall. Pilasters and ribs that follow the curve, a niche for each of the nine
 * works, bays with pillars and sloping seat backs, a balcony in every point of the star, and the bridge to the tower.
 */
import * as P from '../../../src/stone/world/plan.ts'
import { cusp } from '../kit/arches.mjs'
import { benches } from '../kit/benches.mjs'
import { coffer } from '../kit/ceilings.mjs'
import { bracket, eave, Face, field, house, pilaster, shrineNiche } from '../kit/face.mjs'
import { floor } from '../kit/floors.mjs'
import { round, run, Way, worn } from '../kit/lines.mjs'
import { bowl, lamp, lotus } from '../kit/pillars.mjs'
import { behindJambs, azOf, meets, on, rib, RoundWall, strip } from '../kit/ringed.mjs'
import { SEATED, STANDING_ONES, vine } from '../kit/scans.mjs'
import { ashlar, limestone, paving, sandstone } from '../kit/stone.mjs'
import { Face as Slab, worn as edged } from '../kit/surface.mjs'
import { hash } from '../kit/vec.mjs'
import { coffers, dress, ribs } from './ring.mjs'

const R = P.RING, Y = R.up, TOP = Y + R.uh, STAIR = 2.41176, C1 = P.C1
/** The sheet its walls are dressed with: squared blocks with the blows of the point in leaning beds. */
const BLOWS = 40
const pair = (a, b) => { const p = azOf(a), q = azOf(b); return (((q - p) % 360) + 360) % 360 < 180 ? [p, q] : [q, p] }
/** Where the Nave's great round window opens in the outer wall: it looks due west, and the wall stands aslant to it. */
const EYE = (() => { const a = (Math.acos((C1[1] - P.WINDOW.z) / R.r1) * 180) / Math.PI; return { az: a, half: ((P.WINDOW.r / Math.sin((a * Math.PI) / 180) + 0.42) / R.r1) * 57.296 } })()
/** The last two corners of a bay lie inside the gallery; its cheeks end where they meet the gallery's wall. */
const hits = (shape) => { const q = shape.p, n = q.length; return [meets(q[0], q[n - 1], R.r0), meets(q[n - 3], q[n - 2], R.r0)] }

export function carve(Z) {
  const c = Z.upper.mapped(); c.floor = Y
  const bays = [...P.FOLDS.map((az) => ({ ...P.fold(az), az, h: 5, kind: 'fold' })), ...P.WINDOWS.map((w) => ({ ...w, az: +w.id.split('-')[1], h: 4, kind: 'window', pillars: [] })), ...P.OPEN_POINTS.map((az) => ({ ...P.balcony(az), az, h: P.portal(az).up, kind: 'balcony', pillars: [] }))].map((b) => ({ ...b, hits: hits(b.shape) }))
  const heads = P.STAIRS.filter((s) => s.b === 'upper').map((s) => ({ span: strip({ p: on(41, s.head), q: on(45, s.head), w: 1.5 }, R.r0), y1: STAIR, whole: true, theirs: true }))
  const inner = new RoundWall({ r: R.r0, y0: Y, y1: TOP, out: false, piece: 2.6, dress: BLOWS, gaps: [...bays.map((b) => ({ span: pair(...b.hits), y1: b.h, bay: b, theirs: true })), ...heads] })
  const feet = P.STAIRS.filter((s) => s.a === 'upper'), outs = feet.map((s) => ({ span: strip({ p: s.c, q: [s.c[0] + 5 * Math.sin((s.foot * Math.PI) / 180), s.c[1] - 5 * Math.cos((s.foot * Math.PI) / 180)], w: 1.51 /* its cheeks a hair behind the stair's own */ }, R.r1), y1: STAIR, whole: true }))
  const stands = P.SLOTS.filter((s) => s.zone === 'upper').map((s) => { const lord = s.id === 'upper-5'; return { az: azOf([s.x, s.z]), half: lord ? 2.2 : 1.75, lord } }), outer = new RoundWall({ r: R.r1, y0: Y, y1: TOP, out: true, piece: 3.2, dress: BLOWS, gaps: [...outs, { span: [EYE.az - EYE.half, EYE.az + EYE.half], y1: R.uh, whole: true, theirs: true, eye: true }], marks: stands.map(({ az, half, lord }) => ({ lord, span: [az - (half / R.r1) * 57.296, az + (half / R.r1) * 57.296], stand: true, whole: true })) })
  floor(c, outer.corners(), [inner.corners()], Y, limestone, 1, true); floor(c, outer.corners(), [inner.corners(), ...coffers(c, inner, R.r1, TOP)], TOP, ashlar, -1)
  dress(c, inner, { y0: Y, y1: TOP, small: SEATED, tall: STANDING_ONES, frieze: 'scroll-b' })
  for (const f of outer.pieces) if (f.stand) alcove(c, f); else if (f.eye) eye(c, f)
  dress(c, outer, { y0: Y, y1: TOP, small: SEATED, tall: STANDING_ONES, frieze: 'scroll-c' })
  ribs(c, inner, R.r1, TOP, 0.42)
  for (const az of P.POINTS) if (az % 45 === 0) { const [x, z] = on((R.r0 + R.r1) / 2, az); lotus(c, x, TOP, z, 0.8, sandstone) }
  bays.forEach((b, i) => bay(c, b, i, inner)); benches(c, 'upper'); bridge(c)
  P.lampsIn('upper').forEach((l) => (l.reach ? bowl(c, [l.wall[0], l.ledge, l.wall[1]], sandstone) /* in the turning stairs */ : lamp(c, { ...l, hang: l.hang + 0.5 }))) // up into the sunk fields of the ceiling
  // at the head of each stair from the Ambulatory the plan's floor and this one do not share their edge: a plate of the same stone a finger under both
  for (const s of P.STAIRS.filter((s) => s.a === 'ring')) { const w = (1.7 / R.r0) * (180 / Math.PI); floor(c, [on(R.r0 + 0.7, s.head - w), on(R.r0 + 0.7, s.head + w), on(R.r0 - 1.3, s.head + w), on(R.r0 - 1.3, s.head - w)], [], Y - 0.01, limestone, 1); behindJambs(c, on(R.r0, s.head), s.head, Y, STAIR) }
  for (const s of feet) { const a = s.foot - 180, w = (1.7 / R.r1) * (180 / Math.PI); floor(c, [on(R.r1 + 1.3, a - w), on(R.r1 + 1.3, a + w), on(R.r1 - 0.7, a + w), on(R.r1 - 0.7, a - w)], [], Y - 0.01, limestone, 1); behindJambs(c, on(R.r1, a), s.foot, Y, STAIR) } // and the same where the two to the Rim begin
  P.WALK_BOWLS.forEach((b) => bowl(c, b, limestone))
  c.leave = (x, y, z) => { const r = Math.hypot(x - C1[0], z - C1[1]), a = azOf([x, z]); return (r > R.r1 + 0.03 && y < P.RIM.y + 0.02) || (r < R.r0 - 0.03 && r > 30 && P.STAIRS.some((s) => s.b === 'upper' && s.a === 'ring' && Math.abs(((a - s.head + 540) % 360) - 180) < 4 && r < R.r0 - 0.03)) }
  c.sector = (x, y, z) => (Math.hypot(x - C1[0], z - C1[1]) < 36 && Math.abs(x) < 3 && z < C1[1] ? 8 : Math.floor(azOf([x, z]) / 45))
}
/**
 * The Nave's great window, from the Walk's side. The round of it is higher than the Walk, so here it is cut off by a lintel and by a parapet as high as a rail, over which one looks down
 * the whole Nave; from these the throat widens to the full round. The parapet is the wall itself, on both sides of it the foot of the gallery goes through.
 */
function eye(c, f) {
  const { x, y, z, r } = P.WINDOW, sill = Y + 1.04, head = TOP - 0.46 /* the ribs of the ceiling end over it */, back = x - 0.05, S = (q, b, d) => f.at(q, b, d), w = new Slab(c, S, { step: 0.9 }), q0 = (z - f.left[1]) / f.R[1], n = 72
  const T = [...Array(n + 1)].map((_, k) => (k / n) * 2 * Math.PI), soft = (...l) => l.reduce((m, v) => m + v ** -12, 0) ** (-1 / 12) // the round, the lintel and the parapet go over into one another
  const far = (t) => { const s = Math.sin(t); return soft(r, s > 1e-3 ? (head - y) / s : 99, s < -1e-3 ? (sill - y) / s : 99) }, at = (t) => { const k = far(t); return [q0 + (k * Math.cos(t)) / f.R[1], y + k * Math.sin(t)] } // seen along the window's own way, which the wall crosses aslant
  const loop = T.map(at), line = loop.slice(0, -1), m = n, deep = (p) => Math.min(0.36, (Math.max(back, p[0] + 0.05) - p[0]) * 0.6)
  // the thickness of the wall, with leaves round it, and then the throat, widening to the round one the Nave begins with; it ends a hand outside of that, so that no light comes through where they meet
  const E = 3.1, reveal = new Slab(c, (a, b, d) => { const t = a / E, p = S(...at(t), 0), g = 1 - d / far(t); return [p[0] + (b / 0.36) * deep(p), y + (p[1] - y) * g, z + (p[2] - z) * g] }, { step: 0.3 })
  reveal.field(0, 0, 2 * Math.PI * E, 0.36, { n: [n, 2], cut: { band: 'scroll' } })
  c.patch((_, v, i) => { const p = S(...loop[i], 0), e = [Math.max(back + 0.06, p[0] + 0.05), y + (r + 0.02) * Math.sin(T[i]), z + (r + 0.02) * Math.cos(T[i])], b = [p[0] + deep(p), p[1], p[2]]; return b.map((a, k) => a + (e[k] - a) * v) }, m, 2, ashlar, { normal: (i) => [0, -Math.sin(T[i]), -Math.cos(T[i])], orn: (i, j) => [(i / m) * 3.3, 0.02 + j * 0.06, BLOWS, 1] })
  // the hand's breadth between the two, closed by a ring on the very corners of the Nave's round (64 of them), or a hair of light stands there
  { const end = (t) => { const k = (t / (2 * Math.PI)) * n, i = Math.min(n - 1, Math.floor(k)), X = (q) => Math.max(back + 0.06, S(...loop[q], 0)[0] + 0.05); return X(i) + (X(i + 1) - X(i)) * (k - i) - 0.004 }
    c.patch((u, v) => { const t = u * 2 * Math.PI, step = Math.PI / 32, k = (r * Math.cos(step / 2)) / Math.cos((t % step) - step / 2) - 0.0005 + v * 0.032; return [end(t), y + k * Math.sin(t), z + k * Math.cos(t)] }, 128, 1, ashlar, { normal: () => [-1, 0, 0] }) }
  // the wall round it, out to its four edges
  const box = [[0, Y], [f.l, Y], [f.l, TOP], [0, TOP]], rim = ([a, b]) => { const u = a - q0, v = b - y; return Math.min(u > 0 ? (f.l - q0) / u : u < 0 ? -q0 / u : 9e9, v > 0 ? (TOP - y) / v : v < 0 ? (Y - y) / v : 9e9) }, ways = [...line.map((p) => [Math.atan2(p[1] - y, p[0] - q0), p]), ...box.map((e) => { const a = Math.atan2(e[1] - y, e[0] - q0); let k = 0; for (let i = 0; i < m; i++) { const u = loop[i], v = loop[i + 1], cross = (p) => (p[0] - q0) * Math.sin(a) - (p[1] - y) * Math.cos(a), g = cross(u), h = cross(v), t = g / (g - h); if (g * h <= 0 && t >= 0 && t <= 1) { const p = [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]; if ((p[0] - q0) * Math.cos(a) + (p[1] - y) * Math.sin(a) > 0) k = p } } return [a, k] })].sort((a, b) => a[0] - b[0]).map((e) => e[1]), all = [...ways, ways[0]], along = (f.left[0] + f.left[1] * 1.7) / 6.4
  const wall = (i, v) => { const p = all[i], k = rim(p); return [q0 + (p[0] - q0) * (1 + (k - 1) * v), y + (p[1] - y) * (1 + (k - 1) * v)] }
  c.patch((_, v, i) => S(...wall(i, v), 0), all.length - 1, 3, ashlar, { normal: () => [f.F[0], 0, f.F[1]], orn: (i, j) => { const [q, h] = wall(i, j / 3); return [along + q / 6.4, Math.min(0.998, Math.max(0.002, (h - Y) / R.uh)), BLOWS, 1] } })
  // its frame: leaves between two rounds, as on the Nave's side, and the gallery's foot under it
  const round_ = [...line].reverse(); w.sweep(round_, edged([[0, -0.03], [0, 0.05], [0.03, 0.08], [0.06, 0.08], [0.08, 0.04], [0.185, 0.04], [0.205, 0.08], [0.225, 0.08], [0.236, -0.02]], 0.01), { closed: true, step: 9, sharp: 1.2, cut: { band: 'creeper', from: 0.085, to: 0.18 } })
  run(c, new Way([f.xz(f.l), f.xz(0)]), worn([[0, Y - 0.03], [0.12, Y - 0.03], [0.12, Y + 0.2], ...round(0.05, Y + 0.32, 0.08, -80, 80, 3), [0.04, Y + 0.44], [0.07, Y + 0.47], [0.07, Y + 0.74], [0, Y + 0.8]], 0.016, 1), { step: 1.5, rough: 0.01, ends: false, band: { name: 'blocks', y0: Y + 0.46, y1: Y + 0.75, raise: 0 } })
}
/**
 * A shrine for one of the nine who stand along the outer wall: hollowed like a shell so that the figure has shadow behind it, a rayed halo at the height of the head, a cusped arch
 * between carved pilasters, a sill of leaves, an eave with its little houses. The fifth, for Vishnu, is wider and taller and begins at the floor, and the others lead up to it.
 */
function alcove(c, f) {
  const lord = f.lord, w = lord ? 3.0 : 2.3, m = f.l / 2, y0 = Y + (lord ? 0.3 : 0.8), y1 = Y + (lord ? 4.12 : 3.72), d = 0.5, a = m - w / 2, b = m + w / 2, seg = 12, post = lord ? 0.4 : 0.3; f.hole(a, y0, b, y1)
  c.patch((u, v) => { const q = -Math.cos(u * Math.PI); return f.at(m + (q * w) / 2, y0 + (y1 - y0) * v, -d * Math.sqrt(Math.max(0, 1 - q * q))) }, seg, 1, sandstone, { orn: (i, j) => [0.13 * f.i + (i / seg) * (w / 6.4), 0.1 + (j * (y1 - y0)) / 6.4, 14, 1] }); for (const [y, up] of [[y0, 1], [y1, -1]]) floor(c, [...Array(seg + 1)].map((_, k) => { const q = -Math.cos((k / seg) * Math.PI); return f.xz(m + (q * w) / 2, -d * Math.sqrt(Math.max(0, 1 - q * q))) }), [], y, sandstone, up)
  // the halo: rays or petals round a plain disc, in the back of the shell
  const hy = Y + (lord ? 2.72 : 2.72), hr = lord ? 0.92 : 0.62, n = lord ? 24 : [16, 12, 20][f.i % 3], back = (q) => -d * Math.sqrt(Math.max(0, 1 - ((2 * q) / w) ** 2)); c.patch((u, _, i, j) => { const t = u * Math.PI * 2, e = [0, 0.56, 0.6, 0.66, 0.7, 0.96, 1][j], q = hr * e * (j > 4 ? 0.93 + 0.07 * Math.abs(Math.cos((t * n) / 2)) ** 0.6 : 1), x = Math.sin(t) * q; return f.at(m + x, hy + Math.cos(t) * q, back(x) + [0.03, 0.03, 0.06, 0.06, 0.035, 0.045 + 0.025 * Math.abs(Math.cos((t * n) / 2)), -0.02][j]) }, n * 4, 6, sandstone)
  cusp(c, f.at(m, y0, 0.03), f.R, f.F, w + 0.02, y1 - y0 + 0.01, w * 0.9, y1 - y0 - w * 0.5, 0.15, sandstone, { foils: lord ? 9 : 7, rim: sandstone, both: true })
  for (const s of [-1, 1]) pilaster(c, f, m + s * (w / 2 + post / 2 + 0.02), lord ? Y : y0 - 0.02, y1 + 0.05, post, 0.16, { kind: lord ? 2 : f.i % 3, seed: f.i + s })
  const e = post + 0.08; if (!lord) run(c, f.round(a - e, b + e, 0), worn([[0, y0 - 0.02], [0.2, y0 - 0.02], [0.2, y0 - 0.12], [0.13, y0 - 0.18], [0.13, y0 - 0.56], [0.16, y0 - 0.6], [0.16, y0 - 0.68], [0, y0 - 0.72]].reverse(), 0.014, 1), { step: 1.2, rough: 0.006, ends: false, band: { name: 'ganas', y0: y0 - 0.55, y1: y0 - 0.19, raise: 0 } })
  eave(c, f, a - e, b + e, y1 + 0.32, 0.44, { near: true, seed: f.i }); if (!lord) for (const k of [-1, 0, 1]) { const [x, z] = f.xz(m + k * w * 0.36, 0.03); house(c, x, z, y1 + 0.42, k ? 0.26 : 0.34, f.F, k ? 1 : 1.6) }
}
/** A bay's ceiling, its outline q: ribs across it and along it, square to the gallery it opens from, and a field sunk upwards in every square of them that has room. Gives back the fields' mouths.
 * `point`: in a point of the star the court's own corner, its air, stands over this ceiling: no field goes up through its walls. */
function ceiled(c, q, [a, b], top, seed, point = null) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), U = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], V = [-U[1], U[0]], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], to = ([x, z]) => [(x - m[0]) * U[0] + (z - m[1]) * U[1], (x - m[0]) * V[0] + (z - m[1]) * V[1]], from = (u, v) => [m[0] + U[0] * u + V[0] * v, m[1] + U[1] * u + V[1] * v], Q = q.map(to), tip = point && to(point), W = point ? [Q[0], tip, ...Q.slice(1)] : Q
  /** Where a line at u (or at v, by `w`) lies inside the outline: pairs of beginnings and ends. */
  const cuts = (at, w) => { const o = []; Q.forEach((p, k) => { const s = Q[(k + 1) % Q.length]; if (p[w] > at !== s[w] > at) o.push(p[1 - w] + ((s[1 - w] - p[1 - w]) * (at - p[w])) / (s[w] - p[w])) }); return o.sort((x, y) => x - y).reduce((r, x, k, L) => (k % 2 ? [...r, [L[k - 1], x]] : r), []) }
  const room = ([x, z]) => { let d = 9, inside = false; W.forEach((p, k) => { const s = W[(k + 1) % W.length], e = [s[0] - p[0], s[1] - p[1]], t = Math.max(0, Math.min(1, ((x - p[0]) * e[0] + (z - p[1]) * e[1]) / (e[0] ** 2 + e[1] ** 2 || 1))); d = Math.min(d, Math.hypot(p[0] + e[0] * t - x, p[1] + e[1] * t - z)); if (p[1] > z !== s[1] > z && x < p[0] + (e[0] * (z - p[1])) / e[1]) inside = !inside }); return inside ? d : -d }
  const span = (w) => { const v = Q.map((p) => p[w]), lo = Math.min(...v), hi = Math.max(...v), mid = w ? (lo + hi) / 2 : 0, half = w ? (hi - lo) / 2 : Math.max(-lo, hi), n = Math.max(1, Math.round((half * 2) / 1.6)); return { n, p: (half * 2) / n, o: mid - half } }, A = span(0), B = span(1), deep = 0.17, holes = [], half = [[0.12, top + 0.01], [0.12, top - deep * 0.45], [0.09, top - deep * 0.55], [0.09, top - deep * 0.8], [0.05, top - deep]]
  for (const [S, w] of [[A, 0], [B, 1]]) for (let k = 1; k < S.n; k++) { const at = S.o + k * S.p; for (const [s, e] of cuts(at, w)) if (e - s > 0.5) rib(c, ...[s + 0.01, e - 0.01].map((t) => (w ? from(t, at) : from(at, t))), w ? half.map(([d, y]) => [d, y - 0.005]) /* where two cross, one lies over the other */ : half, sandstone, { seed: k + seed, rough: 0.006, step: 1.2, thin: 0.006, ends: true }) }
  for (let i = 0; i < A.n; i++) for (let j = 0; j < B.n; j++) {
    // as large as the walls leave it: a square cut by a cheek draws back from it until it fits, or stays plain
    const u = A.o + (i + 0.5) * A.p, v = B.o + (j + 0.5) * B.p; let hu = A.p / 2 - 0.24, hv = B.p / 2 - 0.24, o = null
    for (let t = 0; t < 5 && !o; t++) { for (const [x, z] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) { const f = 1 - t * 0.12, cu = u + x * (1 - f) * hu, cv = v + z * (1 - f) * hv, p = [[-1, -1], [-1, 1], [1, 1], [1, -1]].map(([a, b]) => [cu + a * hu * f, cv + b * hv * f]); if (p.concat(p.map((e, k) => [(e[0] + p[(k + 1) % 4][0]) / 2, (e[1] + p[(k + 1) % 4][1]) / 2])).every((e) => room(e) > 0.12) && !(tip && Math.abs(tip[0] - cu) < hu * f + 0.12 && Math.abs(tip[1] - cv) < hv * f + 0.12)) { o = p; break } } }
    if (!o) continue; o = o.map((p) => from(...p)); holes.push(o); coffer(c, o, top, { kind: (i + j + seed) % 2, step: 0.1, seed: i + j, r: (i + j + seed) % 2 ? null : 0 })
  }
  return holes
}
/** A way out to the court: cheeks through the rock with figures, its floor and ceiling, pillars, and what keeps one from falling. */
function bay(c, b, i, W) {
  const { edge, hits: [h0, h1], h, az, kind, pillars } = b, great = kind === 'balcony' && az % 90 === 0, top = Y + h, last = edge.length - 1
  const wallLine = kind === 'balcony' ? [edge[0], on(P.COURT.r, az), edge[last]] : kind === 'fold' ? [edge[0], P.PROWS.includes(az) ? on(prow, az) : null, ...(P.PROWS.includes(az) ? [] : edge.slice(1, -1)), edge[last]].filter(Boolean) : [edge[0], edge[last]]
  // the bay's floor ends where the gallery's begins, piece for piece of its wall
  const seam = W.pieces.filter((f) => f.bay === b && !f.first).map((f) => on(W.r, f.a)), back = Math.hypot(seam.length ? seam[0][0] - h1[0] : 0, seam.length ? seam[0][1] - h1[1] : 0) > Math.hypot(seam.length ? seam.at(-1)[0] - h1[0] : 0, seam.length ? seam.at(-1)[1] - h1[1] : 0) ? [...seam].reverse() : seam
  floor(c, [...edge, h1, ...back, h0], [], Y, limestone, 1, true)
  const tail = [h1, ...back, h0], over = [...(kind === 'balcony' ? [edge[0], edge[last]] : wallLine), ...tail], sky = kind === 'window' ? [] : ceiled(c, over, [h0, h1], top, i, kind === 'balcony' ? on(P.COURT.r, az) : null); floor(c, over, sky, top, ashlar, -1)
  // the cheeks: at the reader's left the one at the greater azimuth, for the reader stands in the gallery and looks out
  for (const [p, q, s] of [[h0, edge[0], 0], [edge[last], h1, 1]]) {
    const f = new Face(...(facing(p, q, b) ? [p, q] : [q, p])), k = i * 2 + s; f.dress = BLOWS; if (f.l < 1) { f.wall(c, Y, top, ashlar); continue }
    pilaster(c, f, 0.26, Y, top - 0.36, 0.3, 0.12, { kind: k % 3, seed: k }); pilaster(c, f, f.l - 0.26, Y, top - 0.36, 0.3, 0.12, { kind: k % 3, seed: k + 1 })
    run(c, new Way([f.xz(f.l), f.xz(0)]), worn([[0, top - 0.42], [0.06, top - 0.4], [0.06, top - 0.14], [0.14, top - 0.08], [0.14, top]], 0.014, 1), { step: 1.6, rough: 0.006, ends: false, band: { name: 'creeper', y0: top - 0.395, y1: top - 0.145, raise: 0 } })
    if (f.l > 2.3 && (kind === 'fold' ? k % 3 !== 2 : great && s === 0)) shrineNiche(c, f, f.l / 2, Y + 1.25, Math.min(1.0, f.l - 1.5), k % 2 ? STANDING_ONES[(k * 5 + 1) % 8] : SEATED[(k * 3) % 8], { deep: 0.32, gable: false, head: k % 3 ? 'cusp' : 'flat', seed: k, fine: 0.04, error: 0.014 }); else if (f.l > 1.4) { const w = f.l > 2.3 ? 1.12 : 0.56, h = Math.min(2.4, top - Y - 1.6); field(c, f, f.l / 2, Y + 0.75, w, h, 27, { part: [k % 2 ? 0.5 : 0, 0.03, w > 1 ? (k % 2 ? 1.5 : 1) : (k % 2 ? 1 : 0.5), 0.03 + h / 2.5] }) } f.wall(c, Y, top, ashlar, { step: 2.4 })
  }
  for (const [n, p] of pillars.entries()) post(c, p, Y, top, 0.24, i + n, az)
  if (kind === 'balcony') balcony(c, b, i, great, top); else {
    const L = edge.map((p) => inward(p, 0.05)), air = [...L].reverse()
    seat(c, new Way(outward(air, az) ? air : L), i)
    if (P.PROWS.includes(az)) nose(c, edge.slice(1, -1), az, i, top)
  }
}
const prow = (P.COURT.r * Math.SQRT1_2) / Math.cos(((45 - 45 / P.COURT.turns) * Math.PI) / 180)
const inward = ([x, z], d) => { const r = Math.hypot(x - C1[0], z - C1[1]); return on(r + d, azOf([x, z])) }
/** Whether walking along these points one has the court to the left. */
const outward = (q, az) => { const a = q[0], b = q.at(-1), T = [b[0] - a[0], b[1] - a[1]], F = [T[1], -T[0]], D = on(1, az); return F[0] * (D[0] - C1[0]) + F[1] * (D[1] - C1[1]) < 0 }
/** Whether a wall from p on the left to q on the right looks into its bay. */
const facing = (p, q, b) => { const m = b.edge.concat(b.hits).reduce((s, v) => [s[0] + v[0], s[1] + v[1]], [0, 0]).map((v) => v / (b.edge.length + 2)), F = [-(q[1] - p[1]), q[0] - p[0]]; return F[0] * (m[0] - p[0]) + F[1] * (m[1] - p[1]) > 0 }
/** The parapet of a bay: a low wall of leaves with a seat's back leaning out over it, as one sits in the halls of temples. */
function seat(c, way, seed) {
  const y = Y; run(c, way, worn([[0, y - 0.02], [0, y + 0.1], [-0.03, y + 0.13], [-0.03, y + 0.5], [0.02, y + 0.53], [0.02, y + 0.6], [0.05, y + 0.86], [0.09, y + 0.9], [0.08, y + 0.98], [-0.04, y + 0.98], [-0.08, y + 0.92], [-0.12, y + 0.6], [-0.17, y + 0.56], [-0.17, y + 0.5], [-0.14, y + 0.46], [-0.14, y + 0.12], [-0.17, y + 0.08], [-0.17, y]], 0.014, 1), { step: 0.8, rough: 0.007, seed, band: [{ name: ['scroll-a', 'scroll-b', 'blocks'][seed % 3], y0: y + 0.135, y1: y + 0.495, raise: 0 }, { name: 'creeper', y0: y + 0.61, y1: y + 0.85, raise: 0 }] })
}
/** A pierced parapet: a foot, turned balusters, a rail. */
function balusters(c, way, seed, y0 = () => Y, step = 0.27) {
  for (const g of way.legs) { if (g.l < 0.15) continue; const n = Math.max(1, Math.round(g.l / step)), kind = seed % 3
    for (let k = 0; k < n; k++) { const t = ((k + 0.5) / n) * g.l, p = way.at(g, t, -0.085, 0), y = y0(p[0], p[2]) + 0.13, L = [[[0.055, 0], [0.055, 0.05], [0.03, 0.08], [0.062, 0.24], [0.035, 0.4], [0.05, 0.44], [0.035, 0.48], [0.055, 0.6], [0.055, 0.68]], [[0.06, 0], [0.06, 0.08], [0.035, 0.12], [0.035, 0.28], [0.06, 0.34], [0.035, 0.4], [0.035, 0.56], [0.06, 0.6], [0.06, 0.68]], [[0.05, 0], [0.065, 0.14], [0.03, 0.31], [0.055, 0.34], [0.03, 0.37], [0.065, 0.54], [0.05, 0.68]]][kind]; c.lathe(p[0], p[2], L.map(([r, h]) => [r, y + h]), 6, sandstone) }
    for (const [lo, hi, d] of [[-0.02, 0.144, 0.004], [0.8, 0.954, 0.042]]) { const a = way.at(g, 0, 0, 0), b = way.at(g, g.l, 0, 0), leg = new Way([[a[0], a[2]], [b[0], b[2]]]), ya = y0(a[0], a[2]), yb = y0(b[0], b[2]); sloped(c, leg, [[-0.17 - d, lo], [-0.17 - d, hi], [d, hi], [d, lo]], ya, yb, g, [g === way.legs[0] && !g.k0, g === way.legs.at(-1) && !g.k1]) } }
}
/** A square rail between two heights: outer side, top, inner side, and its under side, for it may stand out over the edge of its floor. */
function sloped(c, way, q, ya, yb, g, open) {
  const f = way.legs[0], at = (i, t) => { const [d, y] = q[i], u = t ? f.l + d * g.k1 : -d * g.k0; return way.at(f, u, d, (t ? yb : ya) + y) }, side = (i, j) => c.quad(at(i, 0), at(j, 0), at(j, 1), at(i, 1), sandstone); side(3, 2); side(2, 1); side(1, 0); side(0, 3)
  // where the rail ends one would look into it
  const cap = (o, t) => c.quad(...o.map((i) => { const [d, y] = q[i]; return way.at(f, t ? f.l - 0.003 : 0.003, d, (t ? yb : ya) + y) }), sandstone); if (open?.[0]) cap([2, 3, 0, 1], 0); if (open?.[1]) cap([3, 2, 1, 0], 1)
}
/** What hangs over the court in a point of the star: a floor on a rolled corbel, two posts or three, a sloping eave of thin stone. */
function balcony(c, b, i, great, top) {
  const { edge, posts, az } = b, L = [...edge].reverse(), way = new Way(L), y = Y, kind = i % 3, deep = great ? 1.5 : 1.15, inset = great ? 0.9 : 0.42
  const under = worn([[-inset, y - deep], [-inset * 0.82, y - deep + 0.05], ...round(-inset * 0.72, y - deep * 0.8, 0.12, -70, 80, 3), [-inset * 0.5, y - deep * 0.62], ...round(-inset * 0.42, y - deep * 0.5, 0.14, -70, 80, 3), [-0.12, y - 0.36], [0.02, y - 0.34], [0.02, y - 0.1], [0.06, y - 0.08], [0.06, y], [-0.1, y - 0.006]], 0.014, 1)
  run(c, way, under, { step: 0.8, rough: 0.008, seed: i, ends: false, band: { name: ['creeper', 'scroll-c', 'scroll-a'][kind], y0: y - 0.335, y1: y - 0.105, raise: 0 } })
  floor(c, [...corners(way, -inset + 0.001), L.at(-1), on(P.COURT.r + 0.06, az), L[0]], [], y - deep, sandstone, -1) // back into the point of the star, or whoever stands in the portal below looks up through the floor
  const line = new Way(L.map((p) => inward(p, 0.05))); if (az === 0) { const g = P.BRIDGE.w / 2 + 0.1, z = line.legs[2].a[1], q = line.pts; balusters(c, new Way([...q.slice(0, 3), [q[2][0] > 0 ? g : -g, z]]), i); balusters(c, new Way([[q[2][0] > 0 ? -g : g, z], ...q.slice(3)]), i) } else if (kind === 1) seat(c, line, i); else balusters(c, line, i)
  const y1 = top - 0.5; for (const p of posts) post(c, p, y, y1 + 0.06, 0.12, i, az)
  // the roof: a flat stone, its eave drawn out thin and low, a crest on it
  const roof = new Way(L.map((p) => inward(p, -0.02))), drop = 0.16 + 0.05 * kind, reach = 0.4 + 0.08 * ((i * 7) % 3)
  run(c, roof, worn([[-0.24, y1 - 0.0], [0.04, y1 - 0.01], [reach - 0.04, y1 - drop, 0.01], [reach, y1 - drop + 0.05, 0.01], [0.16, y1 + 0.16], [0.02, y1 + 0.2], [0.02, y1 + 0.26], [-0.08, y1 + 0.3], [-0.08, y1 + 0.4], [-0.3, y1 + 0.46]], 0.012, 1), { step: 0.6, rough: 0.008, seed: i, ends: false })
  const cover = corners(roof, -0.23), lid = corners(roof, -0.29), tip = on(P.COURT.r, az); floor(c, cover, [], y1, sandstone, -1); floor(c, lid, [], y1 + 0.46, sandstone) 
  lintel(c, edge[0], edge.at(-1), y1 - 0.06, top + 0.02, 0.3, az); floor(c, [edge[0], tip, edge.at(-1)], [], top + 0.02, sandstone); floor(c, [edge[0], tip, edge.at(-1)], [], top - 0.004 /* a hair under the edge of the court's wall, or one sees the wall's back over it */, sandstone, -1); const m = on(P.COURT.r - (great ? 2.9 : 2.0), az); lotus(c, m[0], y1, m[1], great ? 0.8 : 0.45, sandstone)
}
/** The beam from wall to wall over a balcony's mouth: it closes what the roof leaves open. */
function lintel(c, a, b, y0, y1, deep, az) {
  const p = [inward(a, deep / 2), inward(a, -deep / 2), inward(b, -deep / 2), inward(b, deep / 2)]; floor(c, p, [], y0, sandstone, -1); for (const [u, v, s] of [[p[1], p[2], -1], [p[0], p[3], 1]]) { const D = on(1, az), F = [-(v[1] - u[1]), v[0] - u[0]], out = F[0] * (D[0] - C1[0]) + F[1] * (D[1] - C1[1]), [m, n] = out * s > 0 ? [u, v] : [v, u]; c.quad([m[0], y0, m[1]], [n[0], y0, n[1]], [n[0], y1, n[1]], [m[0], y1, m[1]], sandstone) }
}
/** The corners of a line moved out by d (in, if below nothing), in order. */
const corners = (way, d) => way.legs.map((g) => way.at(g, -d * g.k0, d, 0)).concat([way.at(way.legs.at(-1), way.legs.at(-1).l + d * way.legs.at(-1).k1, d, 0)]).map(([x, , z]) => [x, z])
/** The oriel on a prow: floor, roof and two posts beyond the wall's own line. */
function nose(c, q, az, i, top) {
  const way = new Way([...q].reverse()), y = Y, y1 = top - 0.5, back = on(prow + 0.02, az)
  run(c, way, worn([[-0.5, y - 1.2], ...round(-0.4, y - 0.98, 0.16, -80, 80, 4), [-0.2, y - 0.66], ...round(-0.18, y - 0.5, 0.13, -70, 80, 3), [0.02, y - 0.34], [0.02, y - 0.1], [0.07, y - 0.07], [0.07, y], [-0.1, y]], 0.014, 1), { step: 0.8, rough: 0.008, seed: i, ends: false, band: { name: 'scroll-a', y0: y - 0.335, y1: y - 0.105, raise: 0 } }); floor(c, [...corners(way, -0.49), back], [], y - 1.2, sandstone, -1)
  const roof = new Way(way.pts.map((p) => inward(p, -0.1))); run(c, roof, worn([[-0.2, y1], [0.05, y1 - 0.01], [0.44, y1 - 0.24, 0.01], [0.48, y1 - 0.18, 0.01], [0.18, y1 + 0.14], [0.02, y1 + 0.2], [-0.08, y1 + 0.3], [-0.08, y1 + 0.4], [-0.26, y1 + 0.46]], 0.012, 1), { step: 0.6, rough: 0.008, seed: i })
  lintel(c, q[0], q.at(-1), y1 - 0.06, top + 0.02, 0.3, az)
  floor(c, corners(roof, -0.19), [], y1, sandstone, -1); floor(c, corners(roof, -0.25), [], y1 + 0.46, sandstone); for (const p of [q[1], q[4]]) post(c, inward(p, 0.2), y, y1 + 0.06, 0.11, i, az)
}
/** A pillar for one hand's round: square foot, a shaft with eight, sixteen or no sides, a cushion, a cross of brackets. No two neighbours alike. */
function post(c, [x, z], y0, y1, r, seed, az) {
  const h = y1 - y0, k = seed % 4, n = r > 0.2 ? 16 : 8, a = (az * Math.PI) / 180, sq = (b) => 1 / Math.max(Math.abs(Math.cos(b)), Math.abs(Math.sin(b))) * 0.92, many = (m) => (b) => { const s = (Math.PI * 2) / m, q = ((b % s) + s) % s - s / 2; return Math.cos(s / 2) / Math.cos(q) }, sh = [many(8), () => 1, (b) => 1 + 0.05 * Math.cos(b * 8), many(8)][k], one = () => 1
  const L = [[1.42, 0, sq], [1.42, 0.05, sq], [1.24, 0.065, sq], [1.24, k === 3 ? 0.3 : 0.16, sq], [1.0, k === 3 ? 0.33 : 0.19, sh], [0.94, 0.5, sh], [1.1, 0.51, one], [1.1, 0.535, one], [0.92, 0.545, sh], [0.86, 0.72, sh], [1.05, 0.735, one], [0.8, 0.76, one], [1.28, 0.81, one], [1.32, 0.835, one], [0.92, 0.87, one], [1.45, 0.89, sq], [1.45, 0.93, sq]]
  for (let j = 1; j < L.length; j++) { const [r0, t0, f0] = L[j - 1], [r1, t1, f1] = L[j]; if (Math.abs(t1 - t0) < 1e-4) continue; c.lathe(x, z, [[r0 * r, y0 + t0 * h], [r1 * r, y0 + t1 * h]], n, sandstone, { flat: (f0 === f1 && f0 !== one) || f0 === sq, a0: -a + Math.PI / n, a1: -a + Math.PI / n + Math.PI * 2, rad: (b, i) => (i ? f1 : f0)(b + a) }) }
  // the cross of brackets that takes the beam
  const D = [Math.sin(a), -Math.cos(a)], T = [Math.cos(a), Math.sin(a)]; for (const V of [D, [-D[0], -D[1]], T, [-T[0], -T[1]]]) bracket(c, { at: (q, y, d) => [x + V[0] * d + V[1] * q, y, z + V[1] * d - V[0] * q] }, 0, y1, r * 0.55, r * 3.4, h * 0.075, { near: r > 0.2 })
}
/** The bridge: a thin slab with a band of leaves, on two slender piers whose brackets reach out under it like hands; pierced sides. */
function bridge(c) {
  const B = P.BRIDGE, z0 = C1[1] - B.from - 0.3, z1 = C1[1] - B.ledge, w = B.w / 2 + 0.14, deck = (z) => B.y0 + (B.y1 - B.y0) * Math.max(0, Math.min(1, (z - (z0 + 0.3)) / (z1 - z0 - 0.3))), n = 14, at = (x, z, d) => [x, deck(z) + d, z], T = (u) => z0 + (z1 - z0) * u
  c.patch((u, v) => at(-w + 2 * w * u, T(1 - v), -0.005), 1, n, paving); c.patch((u, v) => at(-w + 0.25 + 2 * (w - 0.25) * u, T(v), -B.deck), 1, n, sandstone)
  const L = worn([[-0.25, -B.deck], [-0.04, -B.deck + 0.03], [-0.04, -0.1], [0.03, -0.07], [0.03, -0.01], [0, 0]], 0.014, 2)
  for (const s of [-1, 1]) c.patch((u, v, i, j) => { const [d, y] = L[j]; return at(s * (w + d), T(s > 0 ? 1 - u : u), y) }, 60, L.length - 1, sandstone, { normal: (i, j) => [s * L[j][2], L[j][3], 0], orn: (i, j) => { const y = Math.max(0.001, Math.min(0.999, (L[j][1] + B.deck - 0.05) / (B.deck - 0.17))); return [((i / 60) * (z1 - z0)) / 2.5, 0.861 + 0.129 * y, 8, 1] } })
  for (const s of [-1, 1]) { const x = s * (w - 0.005), a = [x, z0 + 0.3], b = [x, z1]; balusters(c, new Way(s > 0 ? [b, a] : [a, b]), 0, (_, z) => deck(z)) }
  for (const [i, z] of B.piers.entries()) {
    const [px, pz] = B.pier, y = deck(z) - B.deck
    const pier = new Way([[-px, z - pz], [px, z - pz], [px, z + pz], [-px, z + pz]], true), foot = P.MONO.bed
    run(c, pier, worn([[0, foot], [0, -0.02], [0.18, 0], [0.18, 0.3], ...round(0.08, 0.4, 0.09, -80, 80, 3), [0.03, 0.52], [0, 0.6], [0, 2.3], [0.05, 2.34], [0.05, 2.7], [0, 2.74], [0, y - 1.15], [0.06, y - 1.1], [0.06, y - 0.98], [0.14, y - 0.92], [0.14, y]], 0.016, 1), { step: 0.4, rough: 0.012, seed: i, band: { name: 'creeper', y0: 2.36, y1: 2.68, raise: 0 } })
    for (const g of pier.legs) { const f = new Face(g.b, g.a); vine(c, f, f.l / 2, 0.75, 2.2, f.l * 0.6, 0, i ? 'vine-a' : 'vine-b', sandstone, i * 0.4); vine(c, f, f.l / 2, 2.85, y - 1.25, f.l * 0.6, 0, 'vine-c', sandstone, i * 0.3 + 0.2) }
    // three reaching out along the bridge, one above the other, and one to each side
    for (const s of [-1, 1]) { for (const [j, [d, h]] of [[0.95, 0.95], [1.75, 0.6], [2.6, 0.3]].entries()) bracket(c, { at: (q, h1, e) => [s * q, h1, z + s * (pz + e)] }, 0, deck(z + s * d) - B.deck + 0.02, 0.3 - j * 0.04, d, h, {}); bracket(c, { at: (q, h1, e) => [s * (px + e), h1, z - s * q] }, 0, y + 0.02, 0.2, w - px - 0.05, 0.6, {}) }
  }
}
