/** The Rim: the level place on the shoulder of the mountain. Its pavement breaks off into the rock it was cut from, and only a low worn wall says where it ends. */
import * as P from '../../../src/stone/world/plan.ts'
import { cusp } from '../kit/arches.mjs'
import { onion } from '../kit/balconies.mjs'
import { benches } from '../kit/benches.mjs'
import { bracket, Face, finer, house, sunk } from '../kit/face.mjs'
import { flower } from '../kit/ceilings.mjs'
import { flag, floor } from '../kit/floors.mjs'
import { arcWay, round, run, Way, worn } from '../kit/lines.mjs'
import { post } from '../kit/posts.mjs'
import { medal } from '../kit/open.mjs'
import { land, marble, paving, sandstone } from '../kit/stone.mjs'
import { brink, skinAt } from '../kit/skin.mjs'
import { hash, noise } from '../kit/vec.mjs'

const T = P.RIM, L = P.LOOKOUT, y = T.y, H = P.mountainY
/** A stone as it lies: what is left of a block when a dozen faces have broken off it, their edges worn round and their surfaces rough. */
export function boulder(c, x, yy, z, [a, b, d], seed, mat = land, turn = hash(seed) * 6.28, fineness = Math.max(18, Math.min(44, Math.round(Math.max(a, d) * 30)))) {
  const C = Math.cos(turn), S = Math.sin(turn), big = Math.max(a, d), planes = [...Array(15)].map((_, k) => { const t = hash(seed * 1.7 + k * 3.1) * 6.283, y = hash(seed * 2.3 + k * 5.7) * 2 - 1, r = Math.sqrt(1 - y * y); return [r * Math.sin(t), y, r * Math.cos(t), 0.70 + 0.28 * hash(seed * 4.1 + k * 2.9)] })
  const rough = (p) => (Math.sin(p[0] * 5.1 + seed) * Math.sin(p[1] * 6.3 + seed * 1.3) * Math.sin(p[2] * 5.7 + seed * 2.1) * 0.05 + Math.sin(p[0] * 13 + p[1] * 9 + seed) * Math.sin(p[2] * 14 - p[1] * 11) * 0.02)
  // the nearest face wins, but not sharply: where two meet the edge is rubbed off
  c.patch((u, v) => { const p = u * Math.PI * 2, t = (v - 0.5) * Math.PI, D = [Math.cos(t) * Math.sin(p), Math.sin(t), Math.cos(t) * Math.cos(p)]; let sum = 1.12 ** -26; for (const [i, j, k, e] of planes) { const q = i * D[0] + j * D[1] + k * D[2]; if (q > 0.05) sum += (e / q) ** -26 } const r = sum ** (-1 / 26) * (1 + rough(D)), X = D[0] * a * r, Q = D[2] * d * r; return [x + X * C - Q * S, yy + D[1] * b * r, z + X * S + Q * C] }, fineness, Math.round(fineness * 0.6), mat, { thin: 0.006 + 0.006 * big })
}
/** A small flat piece that closes from below what would stand open there. */
const cover = (c, q, mat = sandstone) => { const [a, b, e] = q; c.quad(...((b[2] - a[2]) * (e[0] - a[0]) - (b[0] - a[0]) * (e[2] - a[2]) < 0 ? q : [...q].reverse()), mat) }
export function carve(Z) {
  const c = Z.terrain, sides = [[[T.x0, T.z0], [T.x0, T.z1]], [[T.x0, T.z1], [T.x1, T.z1]], [[T.x1, T.z1], [T.x1, T.z0]], [[T.x1, T.z0], [T.x0, T.z0]]] // the open air to the right hand
  // the pavement's own edge: slab by slab, some whole, some gone
  const rag = []; let n = 0; for (const [a, b] of sides) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], o = [-u[1], u[0]]; for (let t = 0; t < l - 0.4; ) { const w = Math.min(l - t, 0.8 + hash(++n * 3.7) * 1.1), d = 0.25 + 0.75 * hash(n * 5.3) ** 1.4; for (const e of [0.04, w - 0.04]) rag.push([a[0] + u[0] * (t + e) + o[0] * d, a[1] + u[1] * (t + e) + o[1] * d]); t += w } }
  const cx = (T.x0 + T.x1) / 2, cz = (T.z0 + T.z1) / 2, away = (p) => { const s = rag.reduce((q, r, i) => q + r[0] * rag[(i + 1) % rag.length][1] - rag[(i + 1) % rag.length][0] * r[1], 0); return s > 0 ? p : [...p].reverse() }, line = away(rag)
  const holes = P.STAIRS.filter((s) => s.b === 'rim').map((s) => s.c).filter(([x, z]) => x > T.x0 - 3 && x < T.x1 + 3 && z > T.z0 - 3 && z < T.z1 + 3); rock(c, rag, holes.map(([x, z]) => [...Array(24)].map((_, k) => [x + 2.1 * Math.sin((k * Math.PI) / 12), z + 2.1 * Math.cos((k * Math.PI) / 12)])), holes)
  { const w = new Way(line, true), good = w.legs[0].F[0] * (w.legs[0].a[0] - cx) + w.legs[0].F[1] * (w.legs[0].a[1] - cz) > 0 ? w : new Way([...line].reverse(), true); run(c, good, worn([[-0.05, y - 0.7], [0, y - 0.2], [0.02, y - 0.03], [0, y], [-0.07, y], [-0.08, y - 0.08]], 0.012, 2), { mat: paving, step: 0.5, rough: 0.03, ends: false }) }
  // the low wall outside it: lengths that still stand, and between them stones that rolled there or were never moved
  for (const [k, [a, b]] of sides.entries()) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], o = [-u[1], u[0]], at = (t, d) => [a[0] + u[0] * t + o[0] * d, a[1] + u[1] * t + o[1] * d]; let t = 0.5, i = k * 20
    while (t < l - 0.6) {
      const near = k === 3 ? T.x1 - (L.x + L.half + 0.1) - t : 99; if (near < 0.4) break // there the look-out begins
      const w = Math.min(l - 0.4 - t, near, 2.2 + 2.6 * hash(++i * 2.9)), tall = 0.52 + 0.2 * hash(i * 7.1), d = 0.18
      if (hash(i * 6.7) < 0.3) { const [x, z] = at(t + w / 2, 0.75 + 0.3 * hash(i)); boulder(c, x, y - 0.25, z, [w * 0.62, (0.95 + 0.4 * hash(i * 3)) * (k === 3 ? 0.62 : 1), 1.0 + 0.5 * hash(i * 8)], i * 5 + 3, land, -Math.atan2(u[1], u[0])) } else if (w > 1.2) low(c, [at(t, d), at(t + w, d), at(t + w, d + 0.42), at(t, d + 0.42)], y, tall, i)
      t += w + 0.15; const gap = 0.5 + 0.9 * hash(i * 4.3); if (t < l - 0.6 && near > w + gap) for (let q = 0; q < 2; q++) { const r = 0.24 + 0.2 * hash(i * 9 + q), [x, z] = at(t + gap * (0.25 + 0.5 * q), 0.42 + 0.1 * q); boulder(c, x, y + r * 0.35, z, [r * 1.25, r * 0.8, r], i * 5 + q) } t += gap
    }
    // further out the shoulder's own rock, lying where it broke
    for (let q = 0; q < l / 1.3; q++) { const e = hash(k * 91 + q * 3.3), f = 0.95 + 5.5 * hash(k * 17 + q * 7.7) ** 1.8, [x, z] = at(l * e, f), r = 0.25 + 0.75 * hash(k * 5 + q * 11.3) ** 2; if (Math.hypot(x - P.C1[0], z - P.C1[1]) < P.COURT.r + 1.2 || holes.some(([p, s]) => Math.hypot(x - p, z - s) < 3.4) || Math.abs(x - P.cleftX(z)) < P.cleftHalf(z) + 1.4 || (Math.abs(x - L.x) < L.half + 1.6 && z < T.z0) || skinAt(x, z) + r > brink(x, z) + 0.3) continue; boulder(c, x, skinAt(x, z) + r * 0.12, z, [r * 1.4, r * 0.75, r], k * 33 + q) }
  }
  // round the mouth of each stair a low curved wall, open where one steps out
  for (const s of P.STAIRS.filter((s) => s.b === 'rim')) { // the post the stair turns about comes up through its mouth and ends in a closed lotus: a hand finds it there, and nobody looks down into it
    c.lathe(s.c[0], s.c[1], [[0.352, y - 0.2], [0.352, y + 0.5], [0.4, y + 0.53], [0.4, y + 0.58], [0.34, y + 0.62], [0.3, y + 0.68], [0.37, y + 0.78], [0.38, y + 0.86], [0.32, y + 0.97], [0.18, y + 1.07], [0.06, y + 1.12], [0.004, y + 1.13]], 40, sandstone, { rad: (a, j) => (j > 5 && j < 10 ? 0.93 + 0.07 * Math.abs(Math.cos(a * 4)) : 1) })
    const from = s.head + 36, n = 18, arc = [...Array(n + 1)].map((_, k) => { const a = ((from + (288 * k) / n) * Math.PI) / 180; return [s.c[0] + (s.r + 0.24) * Math.sin(a), s.c[1] - (s.r + 0.24) * Math.cos(a)] }); run(c, arcWay(arc), worn([[0, y - 0.1], [0.05, y - 0.1], [0.05, y + 0.14], [0, y + 0.18], [0, y + 0.78], [0.05, y + 0.82], [0.05, y + 0.93], [-0.02, y + 0.99], [-0.22, y + 0.99], [-0.24, y + 0.9], [-0.24, y - 0.1]], 0.02, 1), { step: 0.7, rough: 0.012, band: { name: 'scroll-b', y0: y + 0.2, y1: y + 0.76, raise: 0 } }) }
  lookout(c); kiosk(c, cx, y, T.z1 - 5, 2.7); benches(c, 'rim')
  // the mountain's skin itself, and the heads of the stairs, are the plan's; its flat floor is not needed under the pavement
  c.leave = (x, yy, z) => !P.BENCHES.some((b) => b.zone === 'rim' && Math.hypot(x - b.x, z - b.z) < b.along + 0.3 && yy < y + P.BENCH.h + 0.05 && yy > y - 0.3) && !(x > T.x0 && x < T.x1 && z > T.z0 && z < T.z1 && Math.abs(yy - y) < 0.12) && !(Math.abs(x - L.x) < L.half + 0.1 && z > L.z - 0.1 && z < T.z0 + 0.1 && yy > y - 0.12)
}
/**
 * A length of the low wall, where every hand lies: its body with a foot and sunk fields, an open lotus in each; over it coping stones laid end to end, crowned so that rain runs off, their edge
 * a roll rubbed flat where people lean, and under the edge a row of hanging lotus petals. No sheet of relief lies on the terrace's stone: all of it stands in the stone itself. q: its corners,
 * the first two on the side towards the visitor.
 */
function low(c, q, y, tall, seed) {
  const mid = [0, 1].map((k) => (q[0][k] + q[2][k]) / 2), top = y + tall - 0.15, long = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), wide = Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1])
  const faces = q.map((p, k) => { const r = q[(k + 1) % 4], f = new Face(p, r); return f.F[0] * (p[0] + r[0] - 2 * mid[0]) + f.F[1] * (p[1] + r[1] - 2 * mid[1]) > 0 ? f : new Face(r, p) }), ring = new Way(q, true), body = ring.legs[0].F[0] * (ring.legs[0].a[0] - mid[0]) + ring.legs[0].F[1] * (ring.legs[0].a[1] - mid[1]) > 0 ? ring : new Way([...q].reverse(), true)
  run(c, body, worn([[0, y - 0.35], [0.05, y - 0.35], [0.05, y + 0.07], [0.035, y + 0.095], [0, y + 0.11], [0, top - 0.085], [0.012, top - 0.07], [0.03, top - 0.02], [0.03, top + 0.01], [-0.21, top + 0.01]], 0.014, 1), { step: 0.45, rough: 0.012, seed, thin: 0.004 })
  // the fields: a raised frame, in it an open lotus; the side over the drop stays quiet
  for (const [k, f] of faces.entries()) { if (k === 2) continue
    const lo = y + 0.135, hi = top - 0.105, h = hi - lo, n = k ? 1 : Math.max(1, Math.round(f.l / 0.62)), each = (f.l - 0.12) / n; if (h < 0.14) continue
    for (let e = 0; e < n; e++) { const m = 0.06 + each * (e + 0.5), g = each / 2 - 0.035, B = 0.022, D = 0.016; if (hash(seed * 3.7 + e * 1.9 + k) < 0.12) continue // here the front has scaled off long ago
      const out = [[m - g, lo], [m + g, lo], [m + g, hi], [m - g, hi]], in_ = [[m - g + B, lo + B], [m + g - B, lo + B], [m + g - B, hi - B], [m - g + B, hi - B]], slope = (P, d) => P.map(([u, v]) => [u + Math.sign(m - u) * d, v + Math.sign((lo + hi) / 2 - v) * d])
      const O1 = slope(out, 0.006), I1 = slope(in_, -0.005); for (let j = 0; j < 4; j++) { const r = (j + 1) % 4, at = ([u, v], d) => f.at(u, v, d); c.quad(at(out[j], -0.004), at(out[r], -0.004), at(O1[r], D), at(O1[j], D), sandstone); c.quad(at(O1[j], D), at(O1[r], D), at(I1[r], D), at(I1[j], D), sandstone); c.quad(at(I1[j], D), at(I1[r], D), at(in_[r], -0.004), at(in_[j], -0.004), sandstone) }
      rosette(c, f, m, (lo + hi) / 2, Math.min(h / 2 - B - 0.02, g - B - 0.02, 0.15), seed + e * 3 + k)
    }
  }
  // the petals under the edge, hanging, each hollowed along its middle; the odd one has gone
  for (const [k, f] of faces.entries()) { if (k === 2) continue; const n = Math.round((f.l - 0.02) / 0.092), w = (f.l - 0.02) / n
    for (let e = 0; e < n; e++) { if (hash(seed * 5.1 + e * 2.3 + k * 7) < 0.07) continue; const m = 0.01 + w * (e + 0.5), tip = 0.088 + 0.01 * hash(seed + e * 4.1)
      c.patch((u, v) => { const x = u * 2 - 1, half = (w / 2 - 0.004) * Math.sqrt(Math.max(0, 1 - v ** 3)), bulge = 0.02 * (1 - x * x) * (0.5 + 0.5 * Math.sin(Math.PI * Math.min(1, v * 1.1))) - 0.006 * Math.exp(-((x / 0.22) ** 2)) * (1 - v); return f.at(m + x * half, top - 0.004 - tip * v, 0.034 * (1 - v) ** 0.8 + 0.004 + bulge) }, 6, 4, sandstone, { flip: true }) } }
  // the coping: stones two to four spans long, a hair of a joint between them, none quite level with its neighbour
  const from = q[0], U = [(q[1][0] - q[0][0]) / long, (q[1][1] - q[0][1]) / long], V = [(q[3][0] - q[0][0]) / wide, (q[3][1] - q[0][1]) / wide], n = Math.max(1, Math.round(long / 0.95)), over = 0.06, cuts = [...Array(n + 1)].map((_, k) => (k === 0 ? -over : k === n ? long + over : (long * k) / n + 0.16 * (hash(seed * 2.7 + k) - 0.5)))
  // round the section from under the near edge over the top to under the far edge: how far across, how high
  const W = wide + over, S = [[0.05, 0], [-over + 0.012, 0], [-over, 0.018], [-over - 0.008, 0.045], [-over, 0.075], [-over + 0.02, 0.098], [-over + 0.055, 0.112], [wide * 0.28, 0.136], [wide * 0.5, 0.142], [wide * 0.72, 0.136], [W - 0.055, 0.112], [W - 0.02, 0.098], [W, 0.075], [W + 0.008, 0.045], [W, 0.018], [W - 0.012, 0], [wide - 0.05, 0]]
  for (let k = 0; k < n; k++) {
    const a = cuts[k] + (k ? 0.004 : 0), b = cuts[k + 1] - (k < n - 1 ? 0.004 : 0), m = Math.max(5, Math.round((b - a) / 0.13)), sit = 0.007 * (hash(seed * 1.9 + k * 3.3) - 0.5), lean = 0.012 * (hash(seed * 6.1 + k) - 0.5), gone = [0, 1].map((e) => (hash(seed * 8.3 + k * 2.1 + e) < 0.45 ? 0.02 + 0.035 * hash(seed + k * 5 + e) : 0.006)), side = [0, 1].map((e) => (hash(seed * 4.9 + k * 6.7 + e) < 0.5 ? -1 : 1))
    const point = (i, j) => {
      const along = (b - a) * (i / m), [x0, h0] = S[j], cross_ = (x0 / wide) * 2 - 1, near = [along, b - a - along], rise = h0 / 0.142
      // corners broken off, a mouth knocked out of the edge here and there, the crown worn where one leans or sits
      let bite = 0; for (const e of [0, 1]) bite = Math.max(bite, gone[e] * Math.max(0, 1 - near[e] / 0.16) * Math.max(0, 0.35 + 0.65 * side[e] * cross_))
      const edge = Math.abs(cross_) > 0.8 ? 1 : 0, chip = edge * 0.016 * Math.max(0, noise((a + along) * 5 + seed * 7, cross_ * 2 + j * 0.15, 95) - 0.62) * 2.6, hand = 0.011 * Math.max(0, noise((a + along) * 1.4 + seed * 3, 0.5, 96) - 0.35) * (cross_ < 0.4 ? 1 : 0.3)
      const x = x0 - Math.sign(cross_) * (bite * 0.9 + chip), h = h0 - rise * (bite * 0.9 + chip * 0.6 + hand) + 0.003 * (noise((a + along) * 9, x0 * 9 + seed, 97) - 0.5) * rise, t = a + along
      return [from[0] + U[0] * t + V[0] * x, top + 0.004 + sit + lean * (along / (b - a) - 0.5) + h, from[1] + U[1] * t + V[1] * x]
    }
    const out = (i, j) => { const P = point(i, j), r = point(Math.min(m, i + 1), j), l = point(Math.max(0, i - 1), j), g = point(i, Math.min(S.length - 1, j + 1)), o = point(i, Math.max(0, j - 1)), D = [r[0] - l[0], r[1] - l[1], r[2] - l[2]], E = [g[0] - o[0], g[1] - o[1], g[2] - o[2]], N = [D[1] * E[2] - D[2] * E[1], D[2] * E[0] - D[0] * E[2], D[0] * E[1] - D[1] * E[0]], L_ = Math.hypot(...N) || 1, heart = [from[0] + U[0] * ((a + b) / 2) + V[0] * (wide / 2), top + 0.06, from[1] + U[1] * ((a + b) / 2) + V[1] * (wide / 2)], along = (P[0] - heart[0]) * U[0] + (P[2] - heart[2]) * U[1], R = [P[0] - heart[0] - U[0] * along, P[1] - heart[1], P[2] - heart[2] - U[1] * along], way = N[0] * R[0] + N[1] * R[1] + N[2] * R[2] < 0 ? -1 : 1; return N.map((v) => (v / L_) * way) }
    c.patch((_, __, i, j) => point(i, j), m, S.length - 1, sandstone, { normal: out, thin: 0.0015 })
    for (const [i, d] of [[0, -1], [m, 1]]) c.patch((_, v, j) => { const P = point(i, j % S.length), M = point(i, 8); return v ? [M[0], top + 0.05, M[2]] : P }, S.length, 1, sandstone, { normal: () => [U[0] * d, 0, U[1] * d] })
    for (const [i, g] of [...(k ? [] : [[0, 1]]), ...(k < n - 1 ? [] : [[m, m - 1]])]) { const s = (0.058 * m) / (b - a), in_ = (j) => { const P = point(i, j), Q = point(g, j); return P.map((v, e) => v + (Q[e] - v) * s) }; cover(c, [point(i, 0), point(i, S.length - 1), in_(S.length - 1), in_(0)]) } // where it stands out over the end of the wall it has an under side
  }
}
/** An open lotus of two rows and a seed-head, light enough for a wall that has many: r its radius. */
function rosette(c, f, q, h, r, seed) {
  if (r < 0.04) return
  for (const [n, r0, r1, d, k0] of [[10, 0.42, 1, 0.012, 0], [8, 0.2, 0.62, 0.026, 0.5]]) for (let k = 0; k < n; k++) { const mid = ((k + k0 + 0.3 * hash(seed)) / n) * 2 * Math.PI, half = Math.PI / n; c.patch((u, v) => { const x = u * 2 - 1, w = Math.sin(Math.PI * Math.min(1, 0.24 + v * 0.76)) ** 0.6 * 0.95, a = mid + x * half * w, R = r * (r0 + (r1 - r0) * v); return f.at(q + Math.sin(a) * R, h + Math.cos(a) * R, d * (1 - 0.75 * v * v) + 0.1 * r * (1 - x * x) * (0.6 + 0.4 * v) - (v === 1 ? 0.012 : 0)) }, 4, 3, sandstone, { flip: false }) }
  c.patch((u, v) => { const a = u * Math.PI * 2, t = 1 - v; return f.at(q + Math.sin(a) * r * 0.24 * t, h + Math.cos(a) * r * 0.24 * t, 0.026 + 0.12 * r * Math.sqrt(Math.max(0, 1 - t * t))) }, 12, 3, sandstone, { flip: true })
}
/**
 * The look-out over the court: a tongue of stone with a prow, carried out over the brink on mouldings, its parapet as high as one's hip, creepers on its sides and turned balusters before the court, a lotus bud on every
 * corner. One leans over it and has the whole court under one.
 */
function lookout(c) {
  const pts = L.shape.p.map(([x, z]) => [x, Math.min(z, T.z0 - 0.02)]), t = 0.24, X = (x) => L.x + (x - L.x) * (1 - t / L.half), inner = pts.map(([x, z], i) => [i === 2 || i === 3 ? x - Math.sign(x - L.x) * 0.1 : X(x), i === 0 || i === 5 ? z : z + (i === 2 || i === 3 ? t : 0.07)])
  // a way has the open air to its left hand
  const open = (list, out) => { const w = new Way(list), g = w.legs[0], away = (g.F[0] * (g.a[0] - L.x) > 0) === out; return away ? w : new Way([...list].reverse()) }, o = { mat: sandstone, step: 0.6, rough: 0.012 }
  // low enough that one looks over it down into the court. The Rim's stone lies in the open and wears no sheets of relief (its chunk has no map): what is carved here must stand out of the stone itself
  const under = [[-0.35, y - 8], [-0.35, y - 1.75], [-0.2, y - 1.62], [-0.2, y - 1.25], ...round(-0.14, y - 1.05, 0.13, -80, 80, 4), [0.03, y - 0.72], [0.06, y - 0.6], [0.06, y - 0.4], [0, y - 0.36], [0, y + 0.02], [0.05, y + 0.05], [0.05, y + 0.1]], leaf = { name: 'creeper', y0: y - 0.34, y1: y + 0.0 }
  const fine = (line, w, a, b, step) => finer(worn(line, w, a > y ? 2 : 1), a, b, step), O = open(pts, true), I = open(inner, false), sides = (w, line, q) => { for (const [from, to] of [[0, w.legs[1].s], [w.legs[4].s, w.long]]) run(c, w, line, { ...q, from, to }) }, prow = (w, line, q) => run(c, w, line, { ...q, from: w.legs[1].s, to: w.legs[4].s, ends: false })
  // the two long sides: a wall in framed fields, an open lotus in each
  sides(O, fine([...under, [0.05, y + 0.12], [0, y + 0.15], [0, y + 0.61], [0.05, y + 0.65], [0.07, y + 0.75], [0, y + 0.81], [-0.15, y + 0.82]], 0.018, y - 0.33, y - 0.01, 0.1), { ...o, step: 0.3, seed: 91 })
  sides(I, worn([[0.04, y - 0.05], [0.04, y + 0.07], [0.028, y + 0.085], [0, y + 0.1], [0, y + 0.62], [0.022, y + 0.632], [0.03, y + 0.65], [0.055, y + 0.668], [0.055, y + 0.74], [0.03, y + 0.775], [-0.02, y + 0.81], [-0.15, y + 0.822]], 0.012, 2), { ...o, step: 0.12, rough: 0.006, seed: 92 })
  for (const [w, out] of [[I, false], [O, true]]) for (const g of [w.legs[0], w.legs[4]]) {
    const f = { at: (q, h, d) => w.at(g, q, d, h), round: (a, b, d, back = -0.1) => new Way([[a, back], [a, d], [b, d], [b, back]].map(([t, e]) => { const p = w.at(g, t, e, 0); return [p[0], p[2]] })) }
    const a = 0.27, n = 4, wide = (g.l - 2 * a) / n; for (let k = 0; k < n; k++) { const q = a + (k + 0.5) * wide, h = wide / 2 - 0.045, e = 0.026, bar = (q0, q1, y0, y1) => { const P4 = [[q0, y0], [q1, y0], [q1, y1], [q0, y1]], u = [(q0 + q1) / 2, (y0 + y1) / 2], top = P4.map(([t, v]) => f.at(t + Math.sign(u[0] - t) * 0.007, v + Math.sign(u[1] - v) * 0.007, e)), low = P4.map(([t, v]) => f.at(t, v, -0.01)); quadOut(c, top, g.F); for (let i = 0; i < 4; i++) quadOut(c, [low[i], low[(i + 1) % 4], top[(i + 1) % 4], top[i]], g.F, f.at(...u, -0.01)) }
      for (const s of [-1, 1]) bar(q + s * h - 0.018, q + s * h + 0.018, y + 0.135, y + 0.585); for (const v of [y + 0.135, y + 0.549]) bar(q - h + 0.018, q + h - 0.018, v, v + 0.036)
      if (!out) { medal(c, { at: (u, v, d) => f.at(2 * q - u, v, d * 0.42) }, q, y + 0.36, 0.148, k + (g.s > 1 ? 5 : 1)); for (const s of [-1, 1]) for (const t of [-1, 1]) bead(c, f, q + s * (h - 0.07), y + 0.36 + t * 0.152, 0.024) }
    }
  }
  // the three bays of the prow: a sill, turned balusters and a rail, so that one sees the court between them and the tower down to its foot
  prow(O, fine([...under.slice(0, -2), [0.03, y + 0.04], [0.02, y + 0.07], [-0.13, y + 0.075]], 0.016, y - 0.33, y - 0.01, 0.06), { ...o, step: 0.12, seed: 91, thin: 0.004, band: leaf }); prow(I, worn([[0.04, y - 0.05], [0.04, y + 0.045], [0.02, y + 0.07], [-0.13, y + 0.077]], 0.014, 2), { ...o, step: 0.12, rough: 0.006, seed: 93 })
  // the rail is slim: a broad one would lie just before the tower's lower half
  const mid = pts.map(([a, b], i) => [(a + inner[i][0]) / 2, (b + inner[i][1]) / 2]), M = open(mid.slice(1, 5), true)
  // one round section from post to post, broad above and flatter below, worn a little hollow where hands lie on it
  for (const [k, g] of M.legs.entries()) { const n = Math.max(3, Math.round(g.l / 0.14)); c.patch((u, v) => { const a = -v * Math.PI * 2 - Math.PI / 2, C = Math.cos(a), S = Math.sin(a), soft = (q, e) => Math.sign(q) * Math.abs(q) ** e, wear = 0.004 * (noise(u * g.l * 3 + k * 9, 0.5, 71) - 0.3) * Math.max(0, S); return M.at(g, u * g.l, 0.07 * soft(C, 0.72), y + 0.777 + 0.043 * soft(S, S > 0 ? 0.9 : 0.6) - wear) }, n, 28, sandstone) }
  const turned = [[0.05, 0.06], [0.05, 0.15], [0.044, 0.158], [0.03, 0.17], [0.026, 0.182], [0.034, 0.192], [0.034, 0.204], [0.027, 0.214], [0.036, 0.245], [0.045, 0.285], [0.047, 0.32], [0.042, 0.37], [0.032, 0.43], [0.025, 0.49], [0.022, 0.535], [0.031, 0.548], [0.033, 0.562], [0.026, 0.576], [0.024, 0.6], [0.036, 0.624], [0.045, 0.644], [0.05, 0.655], [0.05, 0.672], [0.036, 0.686], [0.034, 0.7], [0.048, 0.716], [0.048, 0.745]]
  for (const [k, g] of M.legs.entries()) { const a = 0.24, n = Math.round((g.l - 2 * a) / 0.165); for (let i = 0; i < n; i++) { const p = M.at(g, a + ((i + 0.5) * (g.l - 2 * a)) / n, 0, 0), size = 0.96 + 0.07 * hash(k * 17 + i * 3.1); c.lathe(p[0], p[2], turned.map(([r, h]) => [r * size, y + h]), 22, sandstone) } }
  floor(c, pts, [], y + 0.004, paving, 1, true)
  for (const [i, [a0, b0]] of pts.entries()) { // the posts
    const [u, v] = inner[i], m = [(a0 + u) / 2, (b0 + v) / 2 - (i === 0 || i === 5 ? 0.09 : 0)], r = 0.17, sq = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([p, q]) => [m[0] + p, m[1] + q]), w = new Way(sq, true), way = w.legs[0].F[0] * (w.legs[0].a[0] - m[0]) + w.legs[0].F[1] * (w.legs[0].a[1] - m[1]) > 0 ? w : new Way([...sq].reverse(), true)
    run(c, way, worn([[0, y - 0.4], [0, y + 0.8], [0.02, y + 0.82], [0.045, y + 0.85], [0.045, y + 0.89], [0, y + 0.92], [-0.05, y + 0.93], [-0.16, y + 0.935]], 0.012, 2), { ...o, step: 0.12, rough: 0.005, seed: 95 + i })
    for (const [k, p] of sq.entries()) { const q = sq[(k + 1) % 4], a = new Face(p, q), f = a.F[0] * (p[0] + q[0] - 2 * m[0]) + a.F[1] * (p[1] + q[1] - 2 * m[1]) > 0 ? a : new Face(q, p); if ([pts[i - 1], pts[i + 1]].some((n) => n && ((n[0] - a0) * f.F[0] + (n[1] - b0) * f.F[1]) / Math.hypot(n[0] - a0, n[1] - b0) > 0.85)) continue /* there the parapet runs into it */; medal(c, { at: (u, v, d) => f.at(u, v, d * 0.3) }, r, y + 0.44, 0.095, i + k); sunk(c, f, r - 0.115, y + 0.1, r + 0.115, y + 0.77, 0, sandstone, { w: 0.02, out: 0.02 }) }
    closed(c, m[0], y + 0.925, m[1], i)
  }
}
/** A closed lotus on its cushion: a smooth heart, and round it two rows of eight petals, each with a keel down its middle and its point lying close. Hands have rubbed it, no two petals end at just one height. */
function closed(c, x, y, z, seed) {
  const L = [[0.03, 0.07], [0.055, 0.092], [0.105, 0.098], [0.15, 0.08], [0.19, 0.05], [0.225, 0.02], [0.25, 0.002]], thick = (h) => { let k = 1; while (k < L.length - 1 && L[k][0] < h) k++; const [a, p] = L[k - 1], [b, q] = L[k], t = (h - a) / (b - a), m = (n) => (L[Math.min(L.length - 1, n + 1)][1] - L[Math.max(0, n - 1)][1]) / (L[Math.min(L.length - 1, n + 1)][0] - L[Math.max(0, n - 1)][0]) * (b - a), u = t * t, w = u * t; return p * (2 * w - 3 * u + 1) + m(k - 1) * (w - 2 * u + t) + q * (3 * u - 2 * w) + m(k) * (w - u) }
  c.lathe(x, z, [[0.085, 0], [0.1, 0.004], [0.108, 0.014], [0.108, 0.022], [0.1, 0.032], [0.078, 0.038], [0.068, 0.046]].map(([r, h]) => [r, y + h]), 40, sandstone)
  c.lathe(x, z, [...Array(13)].map((_, k) => { const h = 0.03 + 0.22 * (k / 12); return [Math.max(0.002, thick(h) - 0.002), y + h] }), 32, sandstone)
  for (const [row, foot, tip, out] of [[0, 0.036, 0.222, 0.006], [1, 0.032, 0.165, 0.014]]) for (let k = 0; k < 8; k++) {
    const mid = ((k + row / 2) * Math.PI) / 4, top = tip + 0.012 * (hash(seed * 11 + k * 3.7 + row) - 0.5)
    c.patch((u, v) => { const s = u * 2 - 1, wide = (Math.PI / 8) * (row ? 0.98 : 1.1) * Math.sqrt(Math.max(0, 1 - v ** 2.6)), h = foot + (top - foot) * v * (1 - 0.05 * s * s), a = mid + s * wide, r = thick(h) + out * (1 - s * s) ** 0.6 * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, v * 1.2))) * (1 - 0.8 * v ** 5) + 0.0035 * Math.max(0, 1 - Math.abs(s) * 3.5) - 0.0015; return [x + Math.sin(a) * r, y + h, z + Math.cos(a) * r] }, 8, 10, sandstone)
  }
}
/** Four corners as one face, turned so that it looks along F, or away from `mid`. */
function quadOut(c, q, F, mid) {
  const [a, b, d] = q, u = b.map((v, k) => v - a[k]), w = d.map((v, k) => v - a[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], m = [0, 1, 2].map((k) => (q[0][k] + q[1][k] + q[2][k] + q[3][k]) / 4), way = mid ? m.map((v, k) => v - mid[k]) : [F[0], 0, F[1]]
  c.quad(...(n[0] * way[0] + n[1] * way[1] + n[2] * way[2] > 0 ? q : [q[1], q[0], q[3], q[2]]), sandstone)
}
/** A round bead lying half in the stone. */
const bead = (c, f, q, h, r) => c.patch((u, v) => { const a = u * Math.PI * 2, t = (v * Math.PI) / 2; return f.at(q + Math.sin(a) * r * Math.cos(t), h + Math.cos(a) * r * Math.cos(t), r * 0.8 * Math.sin(t) - 0.002) }, 14, 4, sandstone)
/**
 * The ground of the terrace: flagstones laid in rows, every joint over the middle of a stone in the row before. In the middle and on the ways the bond is whole; towards the edges stones have
 * sunk, cracked across or gone, and there and in the joints lie sand and grit on the shoulder's own rock.
 */
function rock(c, rag, mouths, holes) {
  floor(c, rag, mouths, y - 0.045, land) // felt as level: nothing on it is higher than a finger
  const K = [(T.x0 + T.x1) / 2, T.z1 - 5], far = ([x, z], [a, b], [p, q]) => { const l = (p - a) ** 2 + (q - b) ** 2, t = Math.max(0, Math.min(1, ((x - a) * (p - a) + (z - b) * (q - b)) / l)); return Math.hypot(x - a - (p - a) * t, z - b - (q - b) * t) }, ways = holes.map((h) => [h, K])
  const free = ([x, z], r) => holes.every(([a, b]) => Math.hypot(x - a, z - b) > 2.45 + r) && Math.hypot(x - K[0], z - K[1]) > 3.72 + r, edge = ([x, z]) => Math.min(x - T.x0, T.x1 - x, z - T.z0, T.z1 - z), level = () => y, W0 = 1.18, D0 = 0.82
  const slabs = [], put = (m, w, d, n, mat, o) => { slabs.push([m, w / 2, d / 2]); flag(c, m, w, d, n, level, mat, o) }
  for (let z = T.z0 + 0.02, row = 0; z < T.z1 - 0.25; row++) {
    const d = Math.min(T.z1 - z - 0.02, D0 * (0.86 + 0.28 * hash(row * 3.3))); let x = T.x0 + 0.02, k = 0; while (x < T.x1 - 0.2) {
      const n = row * 41 + k, w = Math.min(T.x1 - 0.02 - x, k === 0 && row % 2 ? W0 / 2 : W0 * (0.84 + 0.32 * hash(n * 1.7))), m = [x + w / 2, z + d / 2]; x += w; k++; if (w < 0.25 || !free(m, Math.min(w, d) / 2)) continue
      const path = Math.min(...ways.map(([a, b]) => far(m, a, b))), hurt = 1.05 - edge(m) / 4.6 - 0.5 * Math.max(0, 1 - path / 2.6) + 0.75 * (noise(m[0] * 0.27 + 9, m[1] * 0.27, 41) - 0.5), one = hash(n * 5.9), mat = hash(n * 13.7) < 0.1 ? sandstone : paving
      const o = { turn: (0.012 + 0.09 * Math.max(0, hurt - 0.35)) * (hash(n * 3.9) - 0.5), gap: 0.007 + 0.012 * hash(n * 2.9), lean: 0.006 + 0.03 * Math.max(0, hurt - 0.3), whole: hurt < 0.5 }
      if (one < (hurt - 0.52) * 1.25) continue // gone
      if (one < (hurt - 0.18) * 0.9 && w > 0.8) { // cracked across, its halves apart
        const t = 0.36 + 0.28 * hash(n * 4.7), g = 0.02 + 0.03 * hash(n * 6.3); put([x - w + (w * t) / 2, m[1]], w * t - g, d, n + 7000, mat, { ...o, lean: Math.max(0.018, o.lean), sunk: 0.003 + 0.009 * hash(n * 9.1), whole: false }); put([x - (w * (1 - t)) / 2, m[1] + 0.03 * (hash(n) - 0.5)], w * (1 - t) - g, d, n + 9000, mat, { ...o, lean: Math.max(0.018, o.lean), sunk: 0.003 + 0.008 * hash(n * 2.3), whole: false }); continue
      }
      put(m, w, d, n, mat, { ...o, sunk: 0.006 + 0.008 * hash(n * 9.1) })
    }
    z += d
  }
  // sand and grit between the stones, up to their rims in the joints, blown here and there over an edge or half a stone, lower where one is gone; it ends under the outer row
  const nx = Math.round((T.x1 - T.x0 - 0.3) / 0.12), nz = Math.round((T.z1 - T.z0 - 0.3) / 0.12), X = (i) => T.x0 + 0.15 + ((T.x1 - T.x0 - 0.3) * i) / nx, Z = (j) => T.z0 + 0.15 + ((T.z1 - T.z0 - 0.3) * j) / nz
  const out = (x, z) => { const t = Math.max(0, Math.min(1, (Math.min(...holes.map(([a, b]) => Math.hypot(x - a, z - b))) - 2.72) / 0.5)); return t * t * (3 - 2 * t) } // round the mouth of a stair it runs out on the rock, or its edge would stand there as a step
  const bed = (x, z) => { let d = 9; for (const [m, a, b] of slabs) { const u = Math.abs(x - m[0]) - a, v = Math.abs(z - m[1]) - b; if (u < d && v < d) d = Math.max(u, v) } const s = (a, b, t) => { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t) }
    const e = s(0.15, 0.8, edge([x, z])); return 0.018 + 0.02 * e - 0.024 * e * s(0.02, 0.4, d) + 0.038 * e * s(0.6, 0.76, noise(x * 0.55, z * 0.55, 45)) * (0.35 + 0.65 * s(0.42, 0.6, noise(x * 1.6, z * 1.6, 47))) + 0.007 * (noise(x * 3.7, z * 3.7, 46) - 0.5) }
  c.patch((_, __, i, j) => [X(i), y - 0.052 + out(X(i), Z(j)) * bed(X(i), Z(j)), Z(j)], nx, nz, land, { flip: true, thin: 0.004, skip: (i, j) => holes.some(([a, b]) => Math.hypot(X(i + 0.5) - a, Z(j + 0.5) - b) < 2.4) })
}
/**
 * The kiosk at the look-out: eight posts that go from square to round on a moulded floor, cusped arches, a frieze of dwarfs and one of leaves over them, a deep eave on brackets with a
 * little house at each corner, a drum of petals, a ribbed dome of white stone. Under its ceiling an open lotus.
 */
function kiosk(c, x, y0, z, r) {
  const n = 8, ring = (R) => [...Array(n)].map((_, k) => { const a = ((k + 0.5) / n) * Math.PI * 2; return [x + Math.sin(a) * R, z + Math.cos(a) * R] }), out = (R) => { const q = ring(R), w = new Way(q, true); return w.legs[0].F[0] * (w.legs[0].a[0] - x) + w.legs[0].F[1] * (w.legs[0].a[1] - z) > 0 ? w : new Way([...q].reverse(), true) }, h = 3.5, top = y0 + 0.3 + h, wide = 2 * r * Math.sin(Math.PI / n)
  run(c, out(r * 1.3), worn([[0, y0 - 0.05], [0.06, y0 - 0.05], [0.06, y0 + 0.08], [0.02, y0 + 0.11], [0.02, y0 + 0.15], [0, y0 + 0.15]], 0.014, 1), { step: 0.7, rough: 0.012, seed: 2 }); floor(c, ring(r * 1.3 + 0.001), [ring(r * 1.17)], y0 + 0.15, paving); run(c, out(r * 1.17), worn([[0, y0 + 0.13], [0.03, y0 + 0.15], [0.03, y0 + 0.24], [0.06, y0 + 0.26], [0.05, y0 + 0.296], [-0.03, y0 + 0.296]], 0.012, 1), { step: 0.7, rough: 0.01, seed: 3 }); floor(c, ring(r * 1.17 - 0.028), [], y0 + 0.3, paving)
  for (const [k, [a, b]] of ring(r).entries()) post(c, a, b, y0 + 0.3, top + 0.02, 0.15, Math.PI - ((k + 0.5) / n) * Math.PI * 2, k % 2 ? 1 : 3, { seed: k + 40, mat: sandstone, arms: [0.42, 0.3], cap: 0.34, error: 0.01 })
  const W = out(r + 0.14), I = new Way([...out(r - 0.14).pts].reverse(), true)
  for (const g of W.legs) { const f = new Face(g.b, g.a); cusp(c, f.at(f.l / 2, y0 + 0.3, -0.02), f.R, f.F, wide - 0.1, h, wide - 0.52, h - 1.35, 0.24, sandstone, { foils: 7, rim: sandstone, both: true, y0: h - 1.75 }); for (const s of [-1, 1]) cover(c, [[0.02, 0], [0.03, 0.05], [0.1, 0.05], [0.11, 0]].map(([q, d]) => f.at(f.l / 2 + s * ((wide - 0.52) / 2 + q), y0 + 0.3 + h - 1.75, d - 0.02))); for (let k = 0; k < 4; k++) bracket(c, f, f.l * (0.14 + 0.24 * k), top + 0.86, 0.055, 0.62, 0.4) }
  // over the arches: dwarfs who carry, leaves, the eave drawn out thin
  const E = top + 0.86; run(c, W, worn([[-0.2, top - 0.01], [0, top], [0.04, top + 0.03], [0.04, top + 0.09], [0, top + 0.11], [0, top + 0.43], [0.05, top + 0.45], [0.05, top + 0.5], [0.02, top + 0.52], [0.02, E - 0.02], [0.3, E - 0.02], [1.0, E - 0.34, 0.012], [1.03, E - 0.26, 0.012], [0.62, E + 0.02], [0.22, E + 0.17], [0.06, E + 0.19], [0.06, E + 0.25], [-0.2, E + 0.3]], 0.012, 1), { step: 0.5, rough: 0.008, seed: 5, band: [{ name: 'ganas', y0: top + 0.12, y1: top + 0.42, raise: 0 }, { name: 'scroll-b', y0: top + 0.53, y1: E - 0.03, raise: 0 }] })
  run(c, I, worn([[-0.2, top - 0.01], [0, top], [0, top + 0.05], [0.04, top + 0.08], [0.04, top + 0.42], [0.12, top + 0.5], [0.12, top + 0.6]], 0.012, 1), { step: 1, rough: 0.006, band: { name: 'creeper', y0: top + 0.09, y1: top + 0.41, raise: 0 } }); floor(c, ring(r), [], top + 0.6, sandstone, -1); flower(c, [x, z], top + 0.6, 1.25, { petals: 16 })
  for (const [k, [a, b]] of ring(r + 0.3).entries()) { const t = ((k + 0.5) / n) * Math.PI * 2; house(c, a, b, E + 0.12, 0.46, [Math.sin(t), Math.cos(t)]) }
  // the drum: a moulding, a band of leaves, two rows of petals; then the dome with its ribs
  const D = E + 0.28, R = r * 0.92, turned = (L, seg, o = {}) => c.lathe(x, z, L.map(([a, b]) => [a, b]), seg, sandstone, o); floor(c, ring(r), [], D, sandstone); run(c, out(R), worn([[0.06, D - 0.02], [0.06, D + 0.08], [0, D + 0.12], [0, D + 0.42], [0.07, D + 0.46], [0.07, D + 0.54], [-0.1, D + 0.58]], 0.012, 1), { step: 0.6, rough: 0.008, band: { name: 'scroll-a', y0: D + 0.125, y1: D + 0.415, raise: 0 } })
  turned([[R * 0.86, D + 0.56], [R, D + 0.56]], 32) // the round drum stands out over the eight sides under it, and this is its under side
  turned([[R * 1.0, D + 0.56], ...round(R * 0.93, D + 0.68, 0.12, -60, 80, 4), [R * 0.9, D + 0.82]], 32); for (const [s, q, m] of [[1.0, 0, 0], [0.955, 0.16, 0.5]]) c.patch((u, v, i, j) => { const a = u * Math.PI * 2, w = Math.abs(Math.cos(((a * 24) / Math.PI / 2 + m) * Math.PI)), p = R * s * [0.9, 1.0, 1.06, 0.99][j] * (j > 1 ? 0.97 + 0.03 * w : 1); return [x + Math.sin(a) * p, D + 0.76 + q + [0, 0.05, 0.16 + 0.05 * w, 0.2 + 0.05 * w][j], z + Math.cos(a) * p] }, 96, 3, sandstone)
  onion(c, x, D + 0.98, z, R * 0.9, marble, 32)
}
