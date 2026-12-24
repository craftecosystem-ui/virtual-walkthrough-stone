/**
 * The White Gallery and its Rotunda. A long bent hall of white marble in slabs: on the outer side every work has a cusped bay of its own, no two neighbours
 * alike, with irises at the foot as in the palaces of Agra; on the inner side pierced screens; a shallow vault on carved bands, open down its length to the sky.
 * The rotunda beyond is round, sixteen bays wide, under a dome of lotus leaves that hang free of it, one row over the other, up to a bud at the top.
 */
import * as P from '../../../src/stone/world/plan.ts'
import { beyondDoors } from '../kit/beyond.mjs'
import { benches } from '../kit/benches.mjs'
import { kerb, shaft } from '../kit/light.mjs'
import { lamp } from '../kit/pillars.mjs'
import { basalt, gold, inlay, limestone, marble, sandstone } from '../kit/stone.mjs'
import { BAND, box, Face, foiled, worn } from '../kit/surface.mjs'
import { threshold } from '../kit/ways.mjs'

const G = P.MARBLE, [CX, CZ] = P.C1, RAD = Math.PI / 180, H = P.mountainY, pol = (r, az) => [CX + r * Math.sin(az * RAD), CZ - r * Math.cos(az * RAD)], MID = (G.r0 + G.r1) / 2, WIDE = G.r1 - G.r0, RISE = 1.55, SLOT = [G.a0 + 3, G.a1 - 12], SIDES = [-1, 1]
const D = [G.domeX, G.domeZ], R = G.domeR
/** The way through to the rotunda and the way in from the Ambulatory, as the plan draws them. */
const gate = P.LAYOUT.doors.find((d) => d.a === 'marble' && d.b === 'dome'), front = P.LAYOUT.doors.find((d) => d.a === 'ring' && d.b === 'marble')

/* ------------------------------------------------------------------ mouldings */
const PLINTH = worn([[0, 0.13], [0.16, 0.13], [0.19, 0.09], [0.25, 0.09], [0.28, 0.04], [0.32, 0.04], [0.34, -0.012]], 0.014)
const LEDGE = worn([[0, -0.012], [0.02, 0.05], [0.06, 0.07], [0.11, 0.07], [0.13, 0.03], [0.17, 0.02], [0.18, -0.012]], 0.01)
const FRAME = worn([[0, -0.02], [0, 0.035], [0.02, 0.05], [0.045, 0.05], [0.06, 0.018], [0.2, 0.018], [0.215, 0.05], [0.24, 0.05], [0.26, -0.012]], 0.008), FRAMED = { from: 0.062, to: 0.198 }
const CROWN = worn([[0, -0.012], [0.03, 0.05], [0.09, 0.05], [0.11, 0.03], [0.41, 0.03], [0.43, 0.09], [0.5, 0.2], [0.58, 0.28], [0.7, 0.28], [0.74, 0.22], [0.78, 0.22], [0.8, -0.03]], 0.014), CROWNED = { from: 0.115, to: 0.405 }

/** A pot with irises growing from it, in a frame: the dado of the palaces. */
function iris(f, x, y, w, k, d = 0, far = false) { const h = w * 2.32; f.field(x - w / 2, y, x + w / 2, y + h, { d: d + 0.016, step: far ? 0.14 : 0.075, cut: { sheet: 22, u0: k % 2, u1: 1 - (k % 2), deep: far ? 0.8 : 1 } }); f.sweep(box(x - w / 2, y, x + w / 2, y + h).reverse(), worn([[0, -0.0], [0, 0.034], [0.02, 0.046], [0.05, 0.046], [0.07, -0.012]], 0.006), { closed: true, d }); return h }
/** One of six plants of sheet 42 in a fine frame, as they stand along the walls of the Taj: shallow, white on white. w: its breadth. */
function plant(f, x, y, w, k, d = 0) { const h = (w * 1.43) / 0.95, col = k % 3, row = Math.floor(k / 3) % 2, turned = Math.floor(k / 6) % 2, u = [col / 3 + 0.004, (col + 1) / 3 - 0.004]; if (turned) u.reverse(); f.field(x - w / 2, y, x + w / 2, y + h, { d: d + 0.012, step: 0.075, cut: { sheet: 42, u0: u[0], u1: u[1], v0: row / 2 + 0.003, v1: row / 2 + 0.497, deep: 1 } }); f.sweep(box(x - w / 2, y, x + w / 2, y + h).reverse(), worn([[0, -0.0], [0, 0.022], [0.012, 0.031], [0.03, 0.031], [0.036, 0.022], [0.052, 0.018], [0.06, -0.012]], 0.004), { closed: true, d }) }
/** Whether a place lies under an arch, or so near it that a hole there would show. */
const under = (arch, near) => (a, b) => { for (let i = 1; i < arch.length; i++) { const [p, q] = [arch[i - 1], arch[i]]; if (a >= p[0] && a < q[0]) return b < Math.max(p[1], q[1]) + near } return a > arch[0][0] - near && a < arch.at(-1)[0] + near && b < arch[1][1] }
/** The sill of a recess: the stone one sees at its foot. */
const sill = (f, a, b, y, deep) => f.sweep([[a, y], [b, y]], worn([[0, 0.0], [0, -deep]], 0), { step: 1.1 })
/** A half column with a pot at its foot, a bell of leaves above and a square cap: drawn as rings on the wall. */
function column(f, x, y0, y1, r = 0.17) {
  const T = y1 - y0, L = [[0, 1.5], [0.12, 1.5], [0.13, 1.2], [0.2, 1.2], [0.24, 0.85], [0.34, 1.25], [0.5, 1.42], [0.66, 1.2], [0.76, 0.86], [0.8, 1.0], [0.84, 1.0], [0.88, 0.8], [T * 0.5, 0.78], [T * 0.5 + 0.04, 0.95], [T * 0.5 + 0.1, 0.95], [T * 0.5 + 0.14, 0.76], [T - 0.86, 0.7], [T - 0.82, 0.9], [T - 0.76, 0.9], [T - 0.72, 0.72], [T - 0.58, 1.02], [T - 0.4, 1.3], [T - 0.32, 1.12], [T - 0.29, 0.95], [T - 0.26, 1.45], [T - 0.14, 1.6], [T, 1.6]], n = 14, leaf = (j, t) => (j >= 4 && j <= 8 || j >= 19 && j <= 22 ? 1 + 0.07 * Math.abs(Math.sin(t * 6)) : j >= 11 && j <= 16 ? 1 - 0.05 * Math.abs(Math.cos(t * 8)) : 1)
  f.c.patch((u, _, i, j) => { const t = Math.PI * u, [y, q] = L[j], s = q * r * leaf(j, t); return f.S(x - s * Math.cos(t), y0 + y, s * Math.sin(t) * 1.15 - 0.015) }, n, L.length - 1, marble, { flip: hand(f, x, y0) })
}
const hand = (f, a, b) => { const [A, B, N] = f.ways(a, b, 0); return (A[1] * B[2] - A[2] * B[1]) * N[0] + (A[2] * B[0] - A[0] * B[2]) * N[1] + (A[0] * B[1] - A[1] * B[0]) * N[2] < 0 }

export function carve(Z) {
  const c = Z.marble.mapped(); c.leave = beyondDoors('marble')
  floors(c); outer(c); inner(c); ends(c); vault(c); passage(c); rotunda(c); dome(c)
  for (const l of P.lampsIn('marble')) lamp(c, l); benches(c, 'marble', marble)
}

/* ------------------------------------------------------------------ floors, inlaid; a border of plain slabs along the walls */
function floors(c) {
  c.patch((u, v) => { const [x, z] = pol(G.r0 - 0.02 + (WIDE + 0.04) * v, G.a0 + (G.a1 - G.a0) * u); return [x, 0, z] }, 60, 10, inlay, { normal: () => [0, 1, 0] })
  c.patch((u, v) => { const t = u * 2 * Math.PI, r = (R + 0.02) * v; return [D[0] + r * Math.sin(t), 0, D[1] + r * Math.cos(t)] }, 64, 6, inlay, { normal: () => [0, 1, 0] })
}
/** A wall that bends with the hall. a: metres along it from the azimuth 275, towards the rotunda; r: how far out; way: 1 faces the middle of the hall from outside. */
const bent = (c, r, way) => new Face(c, (a, b, d) => { const [x, z] = pol(r - way * d, 275 + a / r / RAD); return [x, b, z] }, { mat: marble, step: 1.1 }), along = (r, az) => (az - 275) * RAD * r

/* ------------------------------------------------------------------ one bay: a niche of its own kind behind each work, and what stands above it */
const TOP = 7.15
function bay(f, x, w, k, { tall = 5.75, slab = 1.15, grows = -1 /* which plant stands in its field; -1: none, a work stands before it */ } = {}) {
  const kind = k % 3, deep = 0.3, hw = Math.min(1.42, w / 2 - 0.5), y0 = 0.34, q = [x - hw, y0, x + hw, y0 + tall], a = x - w / 2, b = x + w / 2, high = [x - hw - 0.1, TOP + 0.42, x + hw + 0.1, 9.0]
  const m = 0.284, t = Math.max(0.042, Math.min(0.0735, w / 2 - hw - 0.175 - m)), over_ = [x - hw + 0.06, y0 + tall + 0.5, x + hw - 0.06, y0 + tall + 0.82] // how far off the chain runs and how broad it is, and the flowers over the bay
  f.slabs(a, 0, b, 9.3, { holes: [q, high, over_, [q[0] - m - t, y0 + 0.02, q[0] - m, q[3] + m + t], [q[2] + m, y0 + 0.02, q[2] + m + t, q[3] + m + t], [q[0] - m, q[3] + m, q[2] + m, q[3] + m + t]], seed: k * 7, w: slab }); f.sweep([[a, 0], [b, 0]], PLINTH)
  const B = q[3] - (kind === 1 ? 0.16 : 0.1), arch = foiled({ x, w: 2 * hw - 0.02, y0, spring: B - hw * (kind === 1 ? 0.95 : 1.12), rise: hw * (kind === 1 ? 0.92 : 1.08), foils: [9, 5, 7][kind], deep: [0.075, 0.1, 0.09][kind], fine: 5 })
  if (kind === 2) { f.sweep([[q[0], q[1]], [q[0], q[3]], [q[2], q[3]], [q[2], q[1]]], worn([[0, -deep - 0.02], [0, -0.0]], 0.01)) } else { f.spandrel(arch, q[0], q[2], q[3], { d: 0, spray: [hw, 1.6 * (hw / 1.42)] }); f.sweep([[q[0] - 0.03, q[3]], [q[2] + 0.03, q[3]]], [[-0.03, -0.012, 0.29, 0.96], [0, -0.003, 0.29, 0.96], [0.03, -0.012, 0.29, 0.96]], { step: Math.min(slab * 0.67, 0.9) }); f.sweep(arch, worn([[0, -deep - 0.02], [0, -0.03], [0.018, 0.015], [0.045, 0.028], [0.07, 0.028], [0.09, 0.0]], 0.01)) }
  sill(f, q[0], q[2], y0, deep + 0.02); sill(f, high[0], high[2], high[1], 0.21)
  const up = [x - hw + 0.06, x + hw - 0.06], rail = 2.02, lines = kind === 2 ? [] : [[up[0], 0, up[0] + 0.1695, 99], [up[1] - 0.1695, 0, up[1], 99], [up[0] + 0.1695, rail, up[1] - 0.1695, rail + 0.117]]
  f.slabs(q[0] - 0.01, q[1] - 0.01, q[2] + 0.01, q[3] + 0.01, { d: -deep, w: Math.min(slab, 0.95), h: 1.0, seed: k * 11 + 3, holes: lines })
  // a border of flowers in coloured stone up either side of the field and across it over the irises; between them it stays quiet, for a work stands before it
  if (kind !== 2) { const o = { d: -deep, step: 0.9 }; border(f, [[up[0] + 0.1695, y0 - 0.01], [up[0] + 0.1695, q[3] + 0.01]], 'flowers', { ...o, shift: k * 0.18 }); border(f, [[up[1], y0 - 0.01], [up[1], q[3] + 0.01]], 'flowers', { ...o, shift: k * 0.18 + 0.36 }); border(f, [[up[0] + 0.1695, rail], [up[1] - 0.1695, rail]], 'posies', { ...o, step: Math.min(slab, 0.9), shift: k * 0.12 }) }
  // the frame round it, flowers running up one side and down the other
  f.sweep([[q[0] - 0.02, y0], [q[0] - 0.02, q[3] + 0.02], [q[2] + 0.02, q[3] + 0.02], [q[2] + 0.02, y0]], FRAME, { cut: { band: ['arabesque', 'foliage', 'arabesque'][kind], ...FRAMED, shift: k * 0.7 }, step: Math.min(0.9, slab / 1.5) })
  const g = new Face(f.c, (p, r, d) => f.S(p, r, d - deep), { mat: marble, step: 1.1 })
  if (kind === 2) { // a screen in the upper part, on a sill over three flowers
    const s = y0 + 2.45, n = 3, W = (2 * hw - 0.2) / n; for (let i = 0; i < n; i++) iris(g, q[0] + 0.1 + W * (i + 0.5), y0 + 0.2, Math.min(0.86, W - 0.14), k + i); g.sweep([[q[0], s], [q[2], s]], worn([[-0.1, -0.012], [-0.07, 0.05], [0, 0.09], [0.05, 0.09], [0.08, -0.012]], 0.01)); const arch2 = foiled({ x, w: 2 * hw - 0.22, y0: s + 0.12, spring: q[3] - 1.35, rise: 1.2, foils: 7, deep: 0.08, fine: 5 }); g.spandrel(arch2, q[0], q[2], q[3], { d: 0.12, spray: [hw, 1.6 * (hw / 1.42)] }); for (const e of SIDES) g.field(e < 0 ? q[0] : x + hw - 0.11, s + 0.05, e < 0 ? x - hw + 0.11 : q[2], s + 0.12, { d: 0.12 }); g.sweep(arch2, worn([[0, -0.0], [0, 0.11], [0.018, 0.15], [0.05, 0.15], [0.07, 0.115]], 0.008)); g.lattice(q[0] + 0.1, s + 0.08, q[2] - 0.1, q[3] - 0.08, { d: 0.055, thick: 0.05, pitch: 0.36, bar: 0.05, khatam: k % 2 === 0, inside: under(arch2, 0.3) })
  } else { for (const s of SIDES) iris(g, x + s * (hw - 0.6), y0 + 0.14, 0.62, k + (s > 0 ? 1 : 0)); if (grows >= 0) plant(g, x, rail + 0.26, Math.min(1.05, 2 * hw - 1.3), grows) }
  over(f, a, b, high, k, slab)
  border(f, [[over_[0], over_[1]], [over_[2], over_[1]]], 'flowers', { step: slab * 0.67, wide: 0.32, shift: k * 0.34 })
  // a chain of lozenges and small flowers let in round the bay, as the inlayers of Agra draw it
  border(f, [[q[0] - m, y0 + 0.02], [q[0] - m, q[3] + m], [q[2] + m, q[3] + m], [q[2] + m, y0 + 0.02]], 'chain', { step: slab * 0.67, wide: t })
}
/** A path that goes on a little at both its ends. */
const longer = (path, by) => { const on = (a, b) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]); return [a[0] + ((a[0] - b[0]) * by) / l, a[1] + ((a[1] - b[1]) * by) / l] }; return [on(path[0], path[1]), ...path.slice(1, -1), on(path.at(-1), path.at(-2))] }
/** Coloured stones let in along a line, level with the marble round them (inlay.py): to the left hand of the path, `wide` metres broad. */
function border(f, path, band, { d = 0, step = 0.9, shift = 0, wide = BAND[band][3] } = {}) { for (const line of [[[-0.03, -0.009, -0.29, 0.96], [0, 0, -0.29, 0.96]], [[wide, 0, 0.29, 0.96], [wide + 0.03, -0.009, 0.29, 0.96]]]) f.sweep(longer(path, 0.03), line, { d, step }) /* it goes on a little under the slabs beside it: on a bent wall they are not bent at the same places */; f.sweep(path, [[0, 0, 0, 1], [wide, 0, 0, 1]], { mat: inlay, d, step, cut: { band, from: 0, to: wide, shift: shift * (wide / BAND[band][3]) } }) }
/** Over a bay or a door: a ledge, and a row of small arches with screens or flowers in them. */
function over(f, a, b, high, k, slab) {
  f.sweep([[a, TOP], [b, TOP]], LEDGE); const n = 3, W = (high[2] - high[0]) / n
  f.slabs(high[0] - 0.01, high[1] - 0.01, high[2] + 0.01, high[3] + 0.01, { d: -0.2, seed: k * 5 + 1, w: slab })
  f.sweep(box(...high).reverse(), worn([[-0.03, -0.01], [-0.02, 0.03], [0.05, 0.03], [0.07, -0.012]], 0.008), { closed: true }) // over the joint
  for (let i = 0; i < n; i++) { const X = high[0] + W * (i + 0.5), A = foiled({ x: X, w: W - 0.2, y0: high[1], spring: high[3] - 0.62, rise: 0.5, foils: 5, deep: 0.1, fine: 3 }); f.spandrel(A, X - W / 2, X + W / 2, high[3]); f.sweep(A, worn([[0, -0.21], [0, -0.01], [0.016, 0.022], [0.045, 0.022], [0.06, -0.008]], 0.008)); if ((i + k) % 2) f.lattice(X - W / 2 + 0.09, high[1], X + W / 2 - 0.09, high[3] - 0.06, { d: -0.09, thick: 0.05, pitch: 0.5, bar: 0.055, bevel: 0, khatam: k % 2 === 0, inside: under(A, 0.24) }); else iris(new Face(f.c, (p, r, d) => f.S(p, r, d - 0.2), { mat: marble }), X, high[1] + 0.06, 0.5, i + k, 0, true) }
}
/** A bay with a way out in it, from q0 to q1 along the wall: a carved frame, three irises over it, the row of arches above. */
function doorBay(f, a, b, q0, q1, h, k, slab = 1.15) {
  const x = (q0 + q1) / 2, hw = Math.min(1.42, (b - a) / 2 - 0.5), high = [x - hw - 0.1, TOP + 0.42, x + hw + 0.1, 9.0]; f.slabs(a, 0, b, 9.3, { holes: [[q0, 0, q1, h], high], seed: k * 7, w: slab }); sill(f, high[0], high[2], high[1], 0.21)
  f.sweep([[q0, 0], [q0, h], ...[1, 2, 3, 4, 5].map((i) => [q0 + ((q1 - q0) * i) / 6, h]), [q1, h], [q1, 0]], worn([[0.004, -0.06], [0, 0.03], [0.02, 0.06], [0.05, 0.06], [0.065, 0.02], [0.24, 0.02], [0.255, 0.05], [0.28, -0.012]], 0.01), { cut: { band: 'arabesque', from: 0.07, to: 0.235 }, step: slab / 1.5 })
  for (const [p, q] of [[a, q0 - 0.28], [q1 + 0.28, b]]) if (q - p > 0.05) f.sweep([[p, 0], [q, 0]], PLINTH); for (let i = -1; i <= 1; i++) iris(f, x + i * 1.02, h + 0.52, 0.76, k + i + 1); over(f, a, b, high, k, slab)
}
/** Where the two sides of a way out meet a round wall of radius r about a middle: turns from north by way of east (atan2(x, z) with `south`), the smaller first. */
const sidesOf = (d, own, [mx, mz], r) => { const [p, q] = own === 'a' ? [d.p, d.q] : [d.q, d.p], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return SIDES.map((s) => { const o = [p[0] - t[1] * s * d.w / 2 - mx, p[1] + t[0] * s * d.w / 2 - mz], b = o[0] * t[0] + o[1] * t[1], k = -b + Math.sqrt(b * b - (o[0] ** 2 + o[1] ** 2 - r * r)); return [mx + o[0] + t[0] * k, mz + o[1] + t[1] * k] }) }
const LOTUS = P.LAYOUT.doors.find((d) => d.b === 'marble' && d.a === 'lotus'), MOON = P.LAYOUT.doors.find((d) => d.a === 'dome' && d.b === 'moon')

/** The bare stretches between bays, closed with slabs; the crown of the whole wall, carved, with a thread of gold. */
function crown(f, a0, a1, y = G.h - 0.72) { f.sweep([[a0, y], [a1, y]], CROWN, { cut: { band: 'irises', ...CROWNED }, step: 1.1 }); f.sweep([[a0, y + 0.415], [a1, y + 0.415]], worn([[-0.006, 0.02], [-0.004, 0.036], [0.006, 0.036], [0.008, 0.03]], 0.002), { mat: gold, step: 1.1 }); f.field(a0, y + 0.7, a1, G.h + 0.12, { step: 1.1 }) }

function outer(c) {
  const f = bent(c, G.r1, 1), x = (az) => along(G.r1, az), way = sidesOf(LOTUS, 'b', [CX, CZ], G.r1).map(([X, Z]) => ((Math.atan2(X - CX, CZ - Z) / RAD) + 360) % 360).sort((p, q) => p - q), m = (way[0] + way[1]) / 2, first = [250, m - 2.1, m + 2.1], at = [...first, ...Array.from({ length: 11 }, (_, k) => 262.4 + k * 3.6), G.a1]; at.slice(1).forEach((az, k) => { const p = x(at[k]) - (k ? 0 : 0.02), q = x(az) + (k === at.length - 2 ? 0.02 : 0), w = q - p; if (k === 1) doorBay(f, p, q, x(way[0]), x(way[1]), LOTUS.h, k); else if (w > 3) bay(f, (p + q) / 2, w, k); else plain(f, p, q, k); if (k) column(f, p, 0.02, TOP + 0.03) }); crown(f, x(G.a0) - 0.02, x(G.a1) + 0.02)
}
/** A narrow stretch: slabs, one flower at the foot, a tall sunk panel. */
function plain(f, a, b, k) {
  const x = (a + b) / 2, w = b - a, hw = Math.min(0.75, w / 2 - 0.28); f.sweep([[a, 0], [b, 0]], PLINTH); f.sweep([[a, TOP], [b, TOP]], LEDGE); if (hw < 0.2) return f.slabs(a, 0, b, 9.3, { seed: k * 3 })
  const q = [x - hw, 0.75, x + hw, 6.4]; f.slabs(a, 0, b, 9.3, { seed: k * 3, holes: [q] }); const i = Math.min(0.9, 2 * hw - 0.16), foot = 0.86 + i * 2.32 + 0.25, tall = Math.min(2.05, 6.3 - hw * 0.75 - foot - 0.22), half = tall / 7.2, grown = [x - half, foot + 0.1, x + half, foot + 0.1 + tall]
  f.slabs(q[0] - 0.01, q[1] - 0.01, q[2] + 0.01, q[3] + 0.01, { d: -0.1, seed: k * 9, holes: [grown] }); f.field(...grown, { d: -0.1, mat: inlay, step: 1, cut: { sheet: 34, u0: k % 2 ? 0.5 : 0, u1: k % 2 ? 1 : 0.5 } }) // a lily or an iris grown up in the arch, in coloured stone
  f.sweep(box(...q).reverse(), worn([[0, -0.11], [0, -0.01], [0.02, 0.03], [0.06, 0.03], [0.08, -0.012]], 0.01), { closed: true })
  const g = new Face(f.c, (p, r, d) => f.S(p, r, d - 0.1), { mat: marble }); iris(g, x, 0.86, i, k); const A = foiled({ x, w: 2 * hw - 0.14, y0: foot, spring: 6.3 - hw * 1.3, rise: hw * 1.1, foils: 7, deep: 0.09, fine: 4 }); g.sweep(A, worn([[-0.05, -0.012], [-0.04, 0.03], [0, 0.04], [0.03, 0.04], [0.05, -0.012]], 0.008))
}
function inner(c) {
  const r = G.r0, f = bent(c, r, -1), x = (az) => along(r, az), off = Math.asin(3 / r) / RAD, m = 270, HIGH = front.h, at = [250, 255.5, 259.5, 263.5, m - off - 0.02, m + off + 0.02, ...Array.from({ length: 7 }, (_, k) => 276.75 + k * 3.5), G.a1]
  at.slice(1).forEach((az, k) => {
    const p = x(at[k]) - (k ? 0 : 0.02), q = x(az) + (k === at.length - 2 ? 0.02 : 0), w = q - p; if (k && k !== 4 && k !== 5) column(f, p, 0.02, TOP + 0.03)
    if (k === 4) { f.slabs(p, HIGH, q, 9.3, { seed: 77 }); f.sweep([[p, 0], [p, HIGH], [q, HIGH], [q, 0]], worn([[0, -0.025], [0, 0.03], [0.02, 0.05], [0.05, 0.05], [0.065, 0.02], [0.3, 0.02], [0.32, 0.07], [0.38, 0.09], [0.43, 0.09], [0.46, -0.012]], 0.01), { cut: { band: 'arabesque', from: 0.07, to: 0.295 }, step: 0.9 }); const X = (p + q) / 2; for (let i = -2; i <= 2; i++) iris(f, X + i * 1.12, HIGH + 0.6, 0.7, i + 2) ; return }
    // beside the great door a hand of plain stone, or the bay's frame would lie in the door's
    const lo = k === 5 ? 0.3 : 0, hi = k === 3 ? 0.3 : 0; if (lo || hi) { const [e, g] = lo ? [p, p + lo] : [q - hi, q]; f.slabs(e, 0, g, 9.3, { seed: 91 + k }); f.sweep([[e, TOP], [g, TOP]], LEDGE) }
    if (w > 3) bay(f, (p + lo + q - hi) / 2, w - lo - hi, k + 1); else plain(f, p + lo, q - hi, k)
  }); crown(f, x(G.a0) - 0.02, x(G.a1) + 0.02)
}

/* ------------------------------------------------------------------ the two ends: the door from the Bazaar, the great gate to the rotunda */
/** The end at an azimuth: a is how far out from the ring's middle, d into the hall. */
const across = (c, az, way) => { const u = [Math.sin(az * RAD), -Math.cos(az * RAD)], n = [Math.cos(az * RAD) * way, Math.sin(az * RAD) * way]; return new Face(c, (a, b, d) => [CX + u[0] * a + n[0] * d, b, CZ + u[1] * a + n[1] * d], { mat: marble, step: 1.1 }) }
/** Where a side of a doorway in the plan crosses the end at an azimuth: how far out. */
const crossing = (d, az, side) => { const l = Math.hypot(d.q[0] - d.p[0], d.q[1] - d.p[1]), t = [(d.q[0] - d.p[0]) / l, (d.q[1] - d.p[1]) / l], o = [d.p[0] - t[1] * side * d.w / 2 - CX, d.p[1] + t[0] * side * d.w / 2 - CZ], u = [Math.sin(az * RAD), -Math.cos(az * RAD)], k = t[0] * u[1] - t[1] * u[0]; return { r: (t[0] * o[1] - t[1] * o[0]) / k, o: [o[0] + CX, o[1] + CZ], t } }
const vaultAt = (r) => G.h + RISE * Math.sin((Math.PI * Math.min(1, Math.max(0, (r - G.r0) / WIDE)))) ** 0.8
function lunette(f, k) { const n = 30; f.c.patch((u, v) => { const r = G.r0 - 0.02 + (WIDE + 0.04) * u; return f.S(r, 9.28 + (vaultAt(r) + 0.05 - 9.28) * v, 0) }, n, 2, marble, { normal: () => f.faces([MID, 5, 0], [0, 0, 1]) }); f.sweep([[G.r0, 9.28], [G.r1, 9.28]], CROWN.map(([a, d, ...n]) => [a * 0.72, d * 0.8, ...n]), { cut: { band: 'irises', from: 0.115 * 0.72, to: 0.405 * 0.72 } }); f.field(MID - 0.6, 10.05, MID + 0.6, 11.25, { d: 0.005, step: 0.1, cut: { sheet: 6, deep: 1 } }); void k }
function ends(c) {
  { const f = across(c, G.a0, 1), d = P.LAYOUT.doors.find((e) => e.a === 'bazaar' && e.b === 'marble'), rs = SIDES.map((s) => crossing(d, G.a0, s).r).sort((a, b) => a - b), h = d.h, e = [G.r0 - 0.02, rs[0] - 0.62, rs[1] + 0.62, G.r1 + 0.02]
    f.slabs(e[1], 0, e[2], 9.3, { holes: [[rs[0], 0, rs[1], h]], seed: 5 }); f.sweep([[rs[0], 0], [rs[0], h], [rs[1], h], [rs[1], 0]], worn([[0, -0.022], [0, 0.03], [0.02, 0.06], [0.05, 0.06], [0.065, 0.02], [0.3, 0.02], [0.32, 0.07], [0.38, 0.09], [0.43, 0.09], [0.46, -0.012]], 0.01), { cut: { band: 'arabesque', from: 0.07, to: 0.295 }, step: 0.8 }); for (let i = -1; i <= 1; i++) iris(f, (rs[0] + rs[1]) / 2 + i * 1.2, h + 0.72, 0.72, i + 1); f.sweep([[e[1], TOP], [e[2], TOP]], LEDGE)
    for (const [p, q, k] of [[e[0], e[1], 0], [e[2], e[3], 1]]) { const w = q - p; if (w > 3) bay(f, (p + q) / 2, w, k + 1); else plain(f, p, q, k) } for (const x of [e[1], e[2]]) column(f, x, 0.02, TOP + 0.03); lunette(f, 0) }
  { const f = across(c, G.a1, -1), s = SIDES.map((q) => crossing(gate, G.a1, q)).sort((a, b) => a.r - b.r), rs = s.map((q) => q.r), h = gate.h, out = SIDES.map((k) => (k < 0 ? [G.r0 - 0.02, rs[0]] : [rs[1], G.r1 + 0.02])); f.slabs(G.r0 - 0.02, 0, G.r1 + 0.02, 9.3, { holes: [[rs[0], 0, rs[1], h]], seed: 15 })
    f.sweep([[rs[0], 0], [rs[0], h], [rs[1], h], [rs[1], 0]], worn([[0, -0.02], [0, 0.03], [0.02, 0.06], [0.05, 0.06], [0.065, 0.02], [0.24, 0.02], [0.255, 0.05], [0.28, -0.012]], 0.01), { cut: { band: 'arabesque', from: 0.07, to: 0.235 }, step: 0.8 }); for (const [p, q] of out) { f.sweep([[p, 0], [q, 0]], PLINTH); const x = (p + q) / 2, w = Math.min(0.95, q - p - 0.75); for (const y of [0.62, 3.5]) iris(f, x + (p < 60 ? -0.12 : 0.12), y, w, y > 1 ? 1 : 0) }
    lunette(f, 1)
    // the depth of the gate, from this wall to the round one
    const hit = s.map(({ o, t }) => { const p = [o[0] - D[0], o[1] - D[1]], b = p[0] * t[0] + p[1] * t[1], q = p[0] ** 2 + p[1] ** 2 - R * R, k = -b - Math.sqrt(b * b - q); return [o[0] + t[0] * k, o[1] + t[1] * k] }), from = s.map(({ r }) => pol(r, G.a1)); GATE.hit = hit
    s.forEach((_, k) => { const p = from[k], q = hit[k], o = from[1 - k], n = [q[1] - p[1], p[0] - q[0]], l = Math.hypot(...n), g = (n[0] * (o[0] - p[0]) + n[1] * (o[1] - p[1]) > 0 ? 1 : -1) / l; c.patch((u, v) => [p[0] + (q[0] - p[0]) * (u * 1.0), h * v, p[1] + (q[1] - p[1]) * u], 2, 8, marble, { normal: () => [n[0] * g, 0, n[1] * g] }) })
    c.patch((u, v) => { const p = [from[0][0] + (from[1][0] - from[0][0]) * u, from[0][1] + (from[1][1] - from[0][1]) * u], t = turnOf(hit[0]) + wrap(turnOf(hit[1]) - turnOf(hit[0])) * u, q = [D[0] + R * Math.sin(t), D[1] + R * Math.cos(t)]; return [p[0] + (q[0] - p[0]) * v, h, p[1] + (q[1] - p[1]) * v] }, 16, 2, marble, { normal: () => [0, -1, 0] }); c.patch((u, v) => { const p = [from[0][0] + (from[1][0] - from[0][0]) * u, from[0][1] + (from[1][1] - from[0][1]) * u], t = turnOf(hit[0]) + wrap(turnOf(hit[1]) - turnOf(hit[0])) * u, q = [D[0] + R * Math.sin(t), D[1] + R * Math.cos(t)]; v = v * 1.03 - 0.02 /* a little under both floors */; return [p[0] + (q[0] - p[0]) * v, -0.004, p[1] + (q[1] - p[1]) * v] }, 16, 2, inlay, { normal: () => [0, 1, 0] }) }
}
const GATE = {}, turnOf = ([x, z]) => Math.atan2(x - D[0], z - D[1]), wrap = (t) => { while (t > Math.PI) t -= 2 * Math.PI; while (t < -Math.PI) t += 2 * Math.PI; return t }

/* ------------------------------------------------------------------ the vault: carved bands from wall to wall, sunk fields between them, the long opening */
function vault(c) {
  const S = (a, b, d) => { const r = G.r0 + b, [x, z] = pol(r, a), e = 0.01, s = (vaultAt(r + e) - vaultAt(r - e)) / (2 * e), l = Math.hypot(1, s), [X, Q] = pol(r + (s / l) * d, a); return [X, vaultAt(r) - d / l, Q] }, k = 1 / (MID * RAD), f = new Face(c, (a, b, d) => S(a * k, b, d), { mat: marble, step: 1 }), A = (az) => az / k
  const lo = MID - G.slot - G.r0, hi = MID + G.slot - G.r0, pitch = 2.5, n = Math.round((G.a1 - G.a0) / pitch), open = (az) => az > SLOT[0] && az < SLOT[1]
  // cut on the lines of the opening
  const az = [...new Set([...Array.from({ length: 81 }, (_, i) => G.a0 + ((G.a1 - G.a0) * i) / 80), ...SLOT])].sort((p, q) => p - q), bs = [...Array.from({ length: 9 }, (_, i) => (lo * i) / 8), ...Array.from({ length: 4 }, (_, i) => lo + ((hi - lo) * (i + 1)) / 4), ...Array.from({ length: 8 }, (_, i) => hi + ((WIDE - hi) * (i + 1)) / 8)]
  c.patch((_, __, i, j) => S(az[i], bs[j], 0), az.length - 1, bs.length - 1, marble, { normal: (i, j) => f.faces([az[i] / k, bs[j], 0], [0, 0, 1]), skip: (i, j) => open((az[i] + az[i + 1]) / 2) && bs[j] >= lo - 1e-6 && bs[j + 1] <= hi + 1e-6 })
  const BAND_ = worn([[-0.26, -0.02], [-0.25, 0.05], [-0.17, 0.09], [-0.14, 0.06], [0.14, 0.06], [0.17, 0.09], [0.25, 0.05], [0.26, -0.02]], 0.012), EDGE = worn([[0, -0.03], [0, 0.07], [0.04, 0.1], [0.1, 0.1], [0.13, 0.05], [0.3, 0.05], [0.33, 0.08], [0.38, 0.06], [0.4, -0.02]], 0.012)
  for (let i = 0; i <= n; i++) { const a = G.a0 + 0.24 + ((G.a1 - G.a0 - 0.48) * i) / n, cut = { band: i % 2 ? 'arabesque' : 'foliage', from: -0.135, to: 0.135, shift: i * 0.4 }; const parts = open(a) || open(a - 0.3) || open(a + 0.3) ? [[0.02, lo - 0.36], [hi + 0.36, WIDE - 0.02]] : [[0.02, WIDE - 0.02]]; for (const [p, q] of parts) f.sweep(Array.from({ length: 9 }, (_, j) => [A(a), p + ((q - p) * j) / 8]), BAND_, { step: 9, cut })
    if (i === n) break; const m = G.a0 + 0.24 + ((G.a1 - G.a0 - 0.48) * (i + 0.5)) / n; const beds = open(m) ? [[0.55, lo - 0.6], [hi + 0.6, WIDE - 0.55]] : [[0.55, 4.6], [5.2, 7.8], [WIDE - 4.6, WIDE - 0.55]]
    for (const [p, q] of beds) { const w = 0.86; f.sweep(box(A(m) - w, p, A(m) + w, q).reverse(), worn([[0, -0.012], [0, 0.03], [0.03, 0.05], [0.07, 0.05], [0.1, -0.012]], 0.01), { closed: true, step: 0.8 }); const y = (p + q) / 2, g = 0.62; f.field(A(m) - g, y - g, A(m) + g, y + g, { d: 0.012, step: 0.13, cut: { sheet: 6, deep: 1 } }) } }
  const ring = [[A(SLOT[0]), lo], [A(SLOT[1]), lo], [A(SLOT[1]), hi], [A(SLOT[0]), hi]]; f.sweep(ring.slice().reverse(), EDGE, { closed: true, cut: { band: 'irises', from: 0.135, to: 0.295 }, step: 0.9 })
  // up through the rock to the day, six cusped beams of marble across it
  const edge = az.filter((a) => a >= SLOT[0] && a <= SLOT[1]) /* bent where the vault is */, pts = [...edge.map((a) => pol(MID - G.slot, a)), ...edge.toReversed().map((a) => pol(MID + G.slot, a))]; shaft(c, pts, (x, z) => vaultAt(Math.hypot(x - CX, z - CZ)) - 0.02, H, marble, { step: 1.4 }); kerb(c, pts, H)
  for (let i = 1; i < 7; i++) { const a = SLOT[0] + ((SLOT[1] - SLOT[0]) * i) / 7, g = across(c, a, 1), t = 0.17, y = vaultAt(MID) + 0.35, arch = [...Array(17)].map((_, j) => { const u = j / 16; return [MID - G.slot - 0.02 + (2 * G.slot + 0.04) * u, y + 0.42 * Math.sin(Math.PI * u) ** 0.7 - 0.06 * Math.abs(Math.sin(Math.PI * u * 5))] }); for (const s of SIDES) c.patch((_, v, j) => g.S(arch[j][0], arch[j][1] + (y + 0.75 - arch[j][1]) * v, s * t), 16, 1, marble, { normal: () => g.faces([MID, y, 0], [0, 0, s]) }); c.patch((_, v, j) => g.S(arch[j][0], arch[j][1], t - 2 * t * v), 16, 1, marble, { normal: () => [0, -1, 0] }); c.patch((u, v) => g.S(MID - G.slot + 2 * G.slot * u, y + 0.75, t - 2 * t * v), 1, 1, marble, { normal: () => [0, 1, 0] }) }
}

/* ------------------------------------------------------------------ in from the Ambulatory */
/** Which way four corners [low left, low right], [high left, high right] face, against a direction. */
const cross3 = ([[a, b], [d]], n) => { const u = a.map((v, k) => b[k] - v), w = a.map((v, k) => d[k] - v); return (u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2] }
function passage(c) {
  const w = front.w / 2, h = front.h, z0 = front.p[1], IN = P.RING.r1 - 0.05, x = (r, z) => CX - Math.sqrt(r * r - (z - CZ) ** 2), put = (y, up, mat) => c.patch((u, v) => { const z = z0 - w + 2 * w * v; return [x(IN, z) + (x(G.r0 - 0.018, z) - x(IN, z)) * u, y, z] }, 4, 4, mat, { normal: () => [0, up, 0] }); put(0, 1, inlay); put(h, -1, marble)
  // the gallery's wall ends two fingers beside this way and above it: behind that joint stands an angle of stone on either side and overhead, or one looks through it from top to bottom
  { const e = 0.012, X = x(G.r0, z0 + w) + 0.004, B = X + 0.04, L = (q, n) => c.patch((u, v, i, j) => q[j][i], 1, 1, marble, { normal: () => n, flip: cross3(q, n) < 0 })
    for (const s of SIDES) { const z = z0 + s * (w + e), Z = z0 + s * (w + 0.3); L([[[X, -0.02, z], [B, -0.02, z]], [[X, h + e, z], [B, h + e, z]]], [0, 0, -s]); L([[[B, -0.02, z0 + s * w], [B, -0.02, Z]], [[B, h + 0.3, z0 + s * w], [B, h + 0.3, Z]]], [-1, 0, 0]) }
    L([[[X, h + e, z0 - w - e], [X, h + e, z0 + w + e]], [[B, h + e, z0 - w - e], [B, h + e, z0 + w + e]]], [0, -1, 0]); L([[[B, h, z0 - w], [B, h, z0 + w]], [[B, h + 0.3, z0 - w], [B, h + 0.3, z0 + w]]], [-1, 0, 0]) }
  for (const [r, s] of [[IN, 1], [G.r0, -1]]) { const a = [x(r, z0 - w), z0 - w], b = [x(r, z0 + w), z0 + w]; threshold(c, a, b, [a[0] + s, z0], { mat: marble, out: s > 0 ? 0.1 : 0.12, back: 0.34 }) } // over the joints of the floors
  for (const s of SIDES) { const f = new Face(c, (a, b, d) => [-a, b, z0 + s * (w - d)], { mat: marble, step: 0.9 }), a0 = -x(IN, z0 + s * w), a1 = -x(G.r0 - 0.018, z0 + s * w), l = a1 - a0, q = [a0 + 0.3, 0.75, a1 - 0.34, 5.4], m = (q[0] + q[2]) / 2, W = q[2] - q[0]; f.slabs(a0, 0, a1, h + 0.01, { holes: [q], seed: 60 + s }); f.slabs(q[0] - 0.01, q[1] - 0.01, q[2] + 0.01, q[3] + 0.01, { d: -0.14, seed: 70 + s }); f.sweep(box(...q).reverse(), FRAME.map(([p, d, ...n]) => [p, d < 0 && p < 0.01 ? -0.15 : d, ...n]), { closed: true, cut: { band: 'arabesque', ...FRAMED } }); f.sweep([[a0, 0], [a1, 0]], PLINTH); const g = new Face(c, (a, b, d) => f.S(a, b, d - 0.14), { mat: marble }); for (let i = 0; i < 4; i++) iris(g, m + (i - 1.5) * (W / 4), 0.95, Math.min(0.92, W / 4 - 0.18), i); g.lattice(q[0] + 0.12, 3.5, q[2] - 0.12, 5.28, { d: 0.05, thick: 0.045, pitch: 0.36, bar: 0.05, khatam: s > 0 }); g.sweep([[q[0], 3.36], [q[2], 3.36]], worn([[-0.06, -0.012], [-0.03, 0.06], [0.05, 0.09], [0.1, 0.09], [0.13, -0.012]], 0.01)); void l }
}

/* ------------------------------------------------------------------ the rotunda: fourteen bays and the gate */
function rotunda(c) {
  const f = new Face(c, (a, b, d) => { const t = a / R; return [D[0] + (R - d) * Math.sin(t), b, D[1] + (R - d) * Math.cos(t)] }, { mat: marble, step: 0.6 }), t = GATE.hit.map(turnOf), g0 = t[0], g1 = t[0] + wrap(t[1] - t[0]), [lo, hi] = g0 < g1 ? [g0, g1] : [g1, g0], from = hi * R, to = (lo + 2 * Math.PI) * R, wide = 4.3
  // as many bays as fit on either side of the way out to the court of the moon
  const door = sidesOf(MOON, 'a', D, R).map((p) => { let a = turnOf(p); while (a < hi) a += 2 * Math.PI; return a * R }).sort((p, q) => p - q), m = (door[0] + door[1]) / 2, at = [from]; for (const [p, q] of [[from, m - wide / 2], [m + wide / 2, to]]) { const n = Math.max(1, Math.round((q - p) / 3.75)); if (p !== from) at.push(p); for (let i = 1; i <= n; i++) at.push(p + ((q - p) * i) / n) }
  const plants = { n: 0 }; at.slice(1).forEach((b, k) => { const a = at[k]; if (a < m && b > m) doorBay(f, a, b, door[0], door[1], MOON.h, k, 0.6); else roundBay(f, (a + b) / 2, b - a, k, plants); if (k) column(f, a, 0.02, TOP + 0.03, 0.2) })
  f.slabs(lo * R, gate.h, hi * R, 9.3, { seed: 40, w: 0.6 }); f.sweep(arcs(from - (hi - lo) * R, from, gate, 14), worn([[0, -0.012], [0, 0.03], [0.02, 0.06], [0.05, 0.06], [0.065, 0.02], [0.24, 0.02], [0.255, 0.05], [0.28, -0.012]], 0.01), { cut: { band: 'arabesque', from: 0.07, to: 0.235 }, step: 0.6 })
  crown(f, from, from + 2 * Math.PI * R)
}
const arcs = (a, b, g) => [[a, 0], [a, g.h], [b, g.h], [b, 0]]
function roundBay(f, x, w, k, plants) {
  const kind = k % 2 ? (k % 4 === 1 ? 2 : 0) : 1, p = f.S(x, 0, 1.1), behind = P.SLOTS.some((s) => s.zone === 'marble' && Math.hypot(s.x - p[0], s.z - p[2]) < 1.25); bay(f, x, w, kind, { slab: 0.6, grows: kind === 2 || behind ? -1 : plants.n++ })
}

/** The dome stands clear of the line the plan asks for; six rows of leaves hang in from it, their points free, each row over the next one down. */
function dome(c) {
  const OUT = 0.64, up = (e) => [(R + OUT) * Math.cos(e), G.h + (0.8 * R + OUT) * Math.sin(e)], S = (a, e, d) => { const [r, y] = up(e), n = [Math.cos(e) / (R + OUT), Math.sin(e) / (0.8 * R + OUT)], l = Math.hypot(...n), q = r - (n[0] / l) * d; const p = [q * Math.sin(a), q * Math.cos(a)], o = Math.max(0, p[0] * NEAR[0] + p[1] * NEAR[1] - 9.97 + Math.min(0.06, Math.max(0, d) * 0.2)) /* the hall’s end wall stands there; what stands out from the dome stays before it */; return [D[0] + p[0] - o * NEAR[0], y - (n[1] / l) * d, D[1] + p[1] - o * NEAR[1]] }, NEAR = [-0.5, Math.sqrt(3) / 2], EYE = 1.5
  c.patch((u, v) => S(u * 2 * Math.PI, EYE * v, 0), 96, 26, marble, { flip: hand({ ways: (a, b) => { const e = 1e-3, w = (p, q) => p.map((x, i) => x - q[i]); return [w(S(a + e, b, 0), S(a, b, 0)), w(S(a, b + e, 0), S(a, b, 0)), w(S(a, b, e), S(a, b, 0))] } }, 0, 0.3) })
  c.patch((u, v) => { const p = S(u * 2 * Math.PI, 0, (OUT + 0.02) * (1 - v)); return [p[0], G.h + 0.1, p[2]] }, 96, 1, marble, { normal: () => [0, 1, 0] })
  const F = new Face(c, (a, b, d) => S(a / R, b, d), { mat: marble })
  const rows = [[0.05, 0.4, 32], [0.3, 0.66, 32], [0.56, 0.9, 24], [0.8, 1.1, 24], [1.01, 1.27, 16], [1.19, EYE + 0.01, 16]]
  rows.forEach(([e0, e1, n], j) => { const half = Math.PI / n; for (let i = 0; i < n; i++) petal(c, S, ((i + (j % 2) / 2) / n) * 2 * Math.PI, half * 0.98, e0, e1, 0.2 + 0.01 * j) })
  F.sweep([[0, 0.02], [2 * Math.PI * R, 0.02]], worn([[0, -0.02], [0.002, 0.1], [0.008, 0.14], [0.02, 0.14], [0.026, 0.05], [0.034, -0.02]], 0.0), { step: 0.7 })
  // where the last leaves meet, a lotus in bud, and the rod the lamp hangs from
  const y = up(EYE)[1] + 0.03; c.lathe(...D, [[1.05, y], [1.02, y - 0.08], [0.94, y - 0.13], [0.8, y - 0.13], [0.74, y - 0.09], [0.66, y - 0.2], [0.5, y - 0.34], [0.36, y - 0.38], [0.32, y - 0.34], [0.24, y - 0.5], [0.1, y - 0.6], [0.02, y - 0.61]], 64, marble, { flip: true, rad: (a, j) => (j > 4 && j < 11 ? 1 + 0.07 * Math.abs(Math.sin(a * 8)) : 1) }); c.lathe(...D, [[0.022, 16.2], [0.022, y - 0.55]], 8, gold)
}
/** One leaf: springs from the dome at its upper end, swells, and ends in a point that stands clear of the stone below it. */
function petal(c, S, mid, half, e0, e1, thick) {
  const nu = 8, nv = 9, wide = (t) => (t < 0.45 ? 1 : Math.cos(((t - 0.45) / 0.55) * (Math.PI / 2)) ** 0.62), lift = (s, t) => 0.05 + 0.47 * t ** 1.4 * (0.72 + 0.28 * Math.cos(s * 1.5)) + 0.035 * Math.max(0, 1 - Math.abs(s) * 5) - 0.05 * Math.max(0, 1 - Math.abs(Math.abs(s) - 0.72) * 7) * (t < 0.93 ? 1 : 0)
  const at = (s, t, d) => S(mid + half * wide(Math.min(0.995, t)) * s, e1 + (e0 - e1) * t, d), way = (() => { const o = at(0, 0.3, 0.1), a = at(0.3, 0.3, 0.1), b = at(0, 0.4, 0.1), n = at(0, 0.3, 0.2), x = a.map((v, i) => v - o[i]), y = b.map((v, i) => v - o[i]), z = n.map((v, i) => v - o[i]); return (x[1] * y[2] - x[2] * y[1]) * z[0] + (x[2] * y[0] - x[0] * y[2]) * z[1] + (x[0] * y[1] - x[1] * y[0]) * z[2] < 0 })()
  c.patch((u, v) => at(u * 2 - 1, v, lift(u * 2 - 1, v)), nu, nv, marble, { flip: way })
  const rim = [...Array.from({ length: nv + 1 }, (_, j) => [-1, j / nv]), ...Array.from({ length: nu - 1 }, (_, i) => [-1 + (2 * (i + 1)) / nu, 1]), ...Array.from({ length: nv + 1 }, (_, j) => [1, 1 - j / nv])]; c.patch((_, v, i) => { const [s, t] = rim[i]; return at(s * (1 - 0.12 * v), t - 0.02 * v * t, lift(s, t) - thick * v * (0.25 + 0.75 * t)) }, rim.length - 1, 1, marble, { flip: way }) // its edge has a thickness
}
