/**
 * Work on a surface. A surface is a function (a, b, d) -> point: `a` runs along it, `b` up it, `d` stands proud of it, in metres, whatever its shape:
 * a wall, a vault, a dome. Mouldings are drawn along any line on it with true mitres, panels and arches are laid on it, and each keeps the way its
 * stone faces, so that a moulding goes over a vault as it goes over a wall. Carving (cuts.py, relief.py) lies on what is said to be carved.
 */
import { MARKS, proud, SLAB, TILE } from '../pillar.mjs'
import { inlay, sandstone } from './stone.mjs'
import { cross, hash, len, norm } from './vec.mjs'

/** The bands of sheets 20 and 24: [sheet, from, to, metres tall as cut]. */
export const BAND = { creeper: [20, 0.005, 0.255, 0.166], leaves: [20, 0.275, 0.465, 0.128], dwarfs: [20, 0.485, 0.715, 0.154], iris: [20, 0.735, 0.855, 0.083], sprigs: [20, 0.875, 0.995, 0.083], rail: [24, 0.01, 0.48, 0.216], railing: [24, 0.52, 0.99, 0.216], petals: [7, 0, 0.21, 0.168], scroll: [7, 0.34, 0.74, 0.32], moulding: [7, 0, 1, 0.8], /* two bands by turns: from and to of the second at the end */ arabesque: [37, 0.003, 0.497, 0.164, 0.503, 0.997], foliage: [38, 0.003, 0.497, 0.164], irises: [38, 0.503, 0.997, 0.164], /* coloured stones (inlay.py), for mat: inlay */ flowers: [32, 0, 0.4707, 0.1695], posies: [32, 0.4707, 0.796, 0.117], chain: [32, 0.796, 1, 0.0735] }

/** A line of [across, proud] points, its corners worn round by r: [across, proud, and the way the stone faces]. A line that goes from low `across` to high faces outward. */
export const worn = (pts, r = 0.02) => {
  const out = []
  for (let k = 0; k < pts.length; k++) {
    const p = pts[k], a = pts[k - 1], b = pts[k + 1], R = p[2] ?? r, way = (q, w) => { const x = w[0] - q[0], y = w[1] - q[1], l = Math.hypot(x, y) || 1; return [x / l, y / l, l] }, D = a && way(a, p), E = b && way(p, b), n1 = D && [-D[1], D[0]], n2 = E && [-E[1], E[0]]
    if (!D) { out.push([p[0], p[1], ...n2]); continue } if (!E) { out.push([p[0], p[1], ...n1]); continue }
    const turn = Math.atan2(D[0] * E[1] - D[1] * E[0], D[0] * E[0] + D[1] * E[1]); if (Math.abs(turn) < 0.12) { const n = [n1[0] + n2[0], n1[1] + n2[1]], l = Math.hypot(...n); out.push([p[0], p[1], n[0] / l, n[1] / l]); continue }
    const h = Math.tan(Math.abs(turn) / 2), q = Math.min(R * h, D[2] * 0.45, E[2] * 0.45), rr = q / h, s = Math.sign(turn), c = [p[0] - D[0] * q + n1[0] * rr * s, p[1] - D[1] * q + n1[1] * rr * s], m = R > 0.013 && Math.abs(turn) > 0.7 ? 2 : 1
    for (let t = 0; t <= m; t++) { const f = t / m; let n = [n1[0] * (1 - f) + n2[0] * f, n1[1] * (1 - f) + n2[1] * f]; const l = Math.hypot(...n); n = [n[0] / l, n[1] / l]; out.push([c[0] - n[0] * rr * s, c[1] - n[1] * rr * s, ...n]) }
  }
  return out
}
/** The line of a cusped arch from its left foot over the top to its right foot, seen from the front. */
export function foiled({ x = 0, w, y0 = 0, spring, rise, foils = 7, deep = 0.09, point = 0.1, fine = 5 }) {
  const n = foils * fine, hw = w / 2, out = [[x - hw, y0]]; if (spring > y0 + 0.01) out.push([x - hw, spring])
  for (let k = 1; k < n; k++) { const t = k / n, a = Math.PI * (1 - t), f = 1 - deep * Math.abs(Math.cos(t * Math.PI * foils)) ** 3 * (Math.min(t, 1 - t) < 0.5 / foils ? Math.min(1, Math.min(t, 1 - t) * foils * 2) : 1), up = 1 + point * Math.max(0, 1 - Math.abs(t - 0.5) * 7); out.push([x + Math.cos(a) * hw * f, spring + (Math.sin(a) * rise * f * up) / (1 + point)]) }
  if (spring > y0 + 0.01) out.push([x + hw, spring]); out.push([x + hw, y0]); return out
}
export const box = (a0, b0, a1, b1) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]]
/** A round or part of one: middle, half-widths, from, to (radians, from the right over the top), points. */
export const round = (a, b, ra, rb, t0 = 0, t1 = Math.PI * 2, n = 32) => Array.from({ length: n + (Math.abs(t1 - t0) > 6.28 ? 0 : 1) }, (_, k) => { const t = t0 + ((t1 - t0) * k) / n; return [a + ra * Math.cos(t), b + rb * Math.sin(t)] })

export class Face {
  /** marks: whose tools the bare stone shows, 0 the flat chisel’s, 1 the pick’s (pillar.mjs, MARKS). */
  /**
   * coursed: what stands bare between the carving is laid in courses and picked (sheet 14, as kit/face.mjs dresses its walls): { mat, foot, head: the heights between which the sheet lies once; shift: metres along, so that two walls differ }.
   */
  constructor(c, S, { mat = sandstone, step = 0.8, marks = null, coursed = null } = {}) { this.bare = marks === null ? null : () => [0, marks, MARKS, 1]; this.c = c; this.S = S; this.mat = mat; this.step = step; this.coursed = coursed }
  /** Where a bare place of the wall lies on the sheet of courses. */
  course(a, b) { const { foot = 0, head = 8, shift = 0 } = this.coursed, [A, B] = this.ways(a, b, 0), N = this.faces([a, b, 0], [0, 0, 1]), U = cross(N, A); return [(a + shift) / 6.4, Math.min(0.998, Math.max(0.002, (b - foot) / (head - foot))), 14, U[0] * B[0] + U[1] * B[1] + U[2] * B[2] < 0 ? -1 : 1] }
  /** The three ways at a place of the surface, and from them the way a stone faces that faces (na, nb, nd) in the surface’s own measure. */
  ways(a, b, d) { const e = 2e-3, S = this.S, w = (p, q) => [(p[0] - q[0]) / (2 * e), (p[1] - q[1]) / (2 * e), (p[2] - q[2]) / (2 * e)]; return [w(S(a + e, b, d), S(a - e, b, d)), w(S(a, b + e, d), S(a, b - e, d)), w(S(a, b, d + e), S(a, b, d - e))] }
  faces(p, n) { const [A, B, D] = this.ways(...p), x = cross(B, D), y = cross(D, A), z = cross(A, B), s = A[0] * x[0] + A[1] * x[1] + A[2] * x[2] < 0 ? -1 : 1; return norm([0, 1, 2].map((k) => s * (n[0] * x[k] + n[1] * y[k] + n[2] * z[k]))) }
  /**
   * Draws a profile along a line on the surface. path: [a, b][]; line: worn([across, proud][]), `across` to the left of the path’s way: up from a line to the right, outward from an arch. cut: { band | sheet,
   * v0, v1, from, to, by }: carved where `across` (by 0) or `proud` (by 1) lies between from and to; `tall`: metres the band measures there, `shift` along it.
   */
  sweep(path, line, { closed = false, mat = this.mat, step = this.step, cut = null, sharp = 0.5, d = 0, caps = false } = {}) {
    let P = path.filter((p, k) => k === 0 || Math.hypot(p[0] - path[k - 1][0], p[1] - path[k - 1][1]) > 1e-5); if (closed && Math.hypot(P[0][0] - P.at(-1)[0], P[0][1] - P.at(-1)[1]) < 1e-5) P = P.slice(0, -1)
    const n = P.length, seg = closed ? n : n - 1, way = [], long = []; for (let k = 0; k < seg; k++) { const a = P[k], b = P[(k + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); way.push([(b[0] - a[0]) / l, (b[1] - a[1]) / l]); long.push(l) }
    const left = (t) => [-t[1], t[0]] /* the left hand */, cols = []; let s = 0
    const corner = (k, first, last) => { const i = first ? null : way[(k - 1 + seg) % seg], o = last ? null : way[k % seg], t1 = i ?? o, t2 = o ?? i, r1 = left(t1), r2 = left(t2), q = Math.max(0.3, 1 + r1[0] * r2[0] + r1[1] * r2[1]), m = [(r1[0] + r2[0]) / q, (r1[1] + r2[1]) / q], bend = Math.acos(Math.min(1, Math.max(-1, t1[0] * t2[0] + t1[1] * t2[1]))); return { m, t1, t2, hard: bend > sharp, mid: norm([t1[0] + t2[0], t1[1] + t2[1], 0]) } }
    for (let k = 0; k <= seg; k++) {
      const p = P[k % n], C = corner(k, !closed && k === 0, !closed && k === seg)
      if (C.hard && !(closed && k === 0) && k > 0) cols.push({ p, m: C.m, t: C.t1, s }); if (C.hard && k === seg) break
      cols.push({ p, m: C.m, t: C.hard ? C.t2 : C.mid, s, jump: C.hard && k > 0 }); if (k === seg) break
      const q = P[(k + 1) % n], parts = Math.max(1, Math.round(long[k] / step)), D = corner(k + 1, false, !closed && k + 1 === seg)
      for (let j = 1; j < parts; j++) { const f = j / parts; cols.push({ p: [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f], m: [C.m[0] * (1 - f) + D.m[0] * f, C.m[1] * (1 - f) + D.m[1] * f], t: way[k], s: s + long[k] * f, slide: true }) } s += long[k]
    }
    const at = (o, q) => [o.p[0] + o.m[0] * q[0], o.p[1] + o.m[1] * q[0], q[1] + d], by = cut?.by ?? 0, B = cut?.band ? BAND[cut.band] : null, sheet = B ? B[0] : cut?.sheet, v0 = B ? B[1] : (cut?.v0 ?? 0), v1 = B ? B[2] : (cut?.v1 ?? 1), tall = cut ? (cut.tall ?? Math.abs(cut.to - cut.from)) : 1, scale = cut ? tall / ((v1 - v0) * TILE[sheet][1]) : 1
    if (B?.[4]) { // a creeper in two bands: where the first ends the second goes on, so the line is parted there
      const one = TILE[sheet][0] * scale, shift = cut.shift ?? 0, u = (o) => (o.s + shift) / one
      for (let k = 1; k < cols.length; k++) { const a = cols[k - 1], b = cols[k]; if (b.jump || b.s - a.s < 1e-6) continue; const new_ = []; for (let e = Math.floor(u(a) + 1e-6) + 1; e < u(b) - 1e-6; e++) { const f = (e * one - shift - a.s) / (b.s - a.s), mix = (p, q) => p.map((v, i) => v + (q[i] - v) * f), o = { p: mix(a.p, b.p), m: mix(a.m, b.m), t: norm([...mix(a.t, b.t), 0]), s: e * one - shift }; new_.push(o, { ...o, jump: true }) } cols.splice(k, 0, ...new_); k += new_.length }
      for (let k = 0; k < cols.length; k++) { const a = cols[k], b = cols[k + 1]; a.turn = Math.floor(u(b && !b.jump ? { s: (a.s + b.s) / 2 } : { s: (a.s + cols[k - 1].s) / 2 })) & 1 }
    }
    const pieces = []; if (!cut) pieces.push([line, false]); else { const lo = Math.min(cut.from, cut.to) - 1e-4, hi = Math.max(cut.from, cut.to) + 1e-4, on = line.map((q) => q[by] >= lo && q[by] <= hi && (!cut.face || q[by === 0 ? 3 : 2] * cut.face > 0.3)); let k = 0; while (k < line.length - 1) { const w = on[k] && on[k + 1]; let j = k + 1; while (j < line.length - 1 && (on[j] && on[j + 1]) === w) j++; pieces.push([line.slice(k, j + 1), w]); k = j } }
    if (caps && !closed) for (const [o, k] of [[cols[0], -1], [cols.at(-1), 1]]) { const low = Math.min(...line.map((q) => q[1])) - 0.02, k0 = Math.max(0, line.findIndex((q, i) => i + 1 < line.length && Math.abs(line[i + 1][0] - q[0]) > 1e-6)) /* an upright beginning has no breadth to tell the front from the back by */, L = line.slice(k0); this.c.patch((_, v, i) => this.S(...at(o, [L[i][0], low + (L[i][1] - low) * v])), L.length - 1, 2, mat, { normal: () => this.faces(at(o, [line[0][0], low]), [k * o.t[0], k * o.t[1], 0]) }) } // a line that ends in the open shows its section
    for (const [L, carved] of pieces) {
      if (L.length < 2) continue; const whole = cols
      this.c.patch((_, __, i, j) => this.S(...at(whole[i], L[j])), whole.length - 1, L.length - 1, mat, {
        skip: (i) => !!whole[i + 1].jump, normal: (i, j) => { const o = whole[i], q = L[j], r = left(o.t); return this.faces(at(o, q), [r[0] * q[2], r[1] * q[2], q[3]]) },
        orn: carved ? (i, j) => { const o = whole[i], f = (L[j][by] - cut.from) / (cut.to - cut.from), r = left(o.t), [Aa, Bb, Dd] = this.ways(...at(o, L[j])), T = [0, 1, 2].map((k) => Aa[k] * o.t[0] + Bb[k] * o.t[1]), N = this.faces(at(o, L[j]), [r[0] * L[j][2], r[1] * L[j][2], L[j][3]]), U = cross(N, T), up = by === 0 ? [0, 1, 2].map((k) => (Aa[k] * r[0] + Bb[k] * r[1]) * Math.sign(cut.to - cut.from)) : Dd.map((v) => v * Math.sign(cut.to - cut.from)); return [(o.s + (cut.shift ?? 0)) / (TILE[sheet][0] * scale), o.turn ? B[4] + (B[5] - B[4]) * f : v0 + (v1 - v0) * f, sheet, U[0] * up[0] + U[1] * up[1] + U[2] * up[2] < 0 ? -1 : 1] } : this.bare,
      })
    }
  }
  /** Four-sided field of the surface at a depth, cut on `holes`; carved with a window of a sheet when there is one: { sheet, u0, v0, u1, v1, deep } or { band, tall, shift }. `lift(a, b)`: metres it stands proud besides. */
  field(a0, b0, a1, b1, { d = 0, cut = null, mat = !cut && this.coursed ? this.coursed.mat : this.mat, step = this.step, lift = null, skip = null, bent = true, n = null } = {}) {
    const B = cut?.band ? BAND[cut.band] : null, k = B ? B[0] : cut?.sheet, w = a1 - a0, h = b1 - b0, v0 = B ? B[1] : (cut?.v0 ?? 0), v1 = B ? B[2] : (cut?.v1 ?? 1), scale = cut ? h / ((v1 - v0) * TILE[k][1]) : 1, u0 = cut?.u0 ?? (cut?.shift ?? 0), u1 = cut?.u1 ?? u0 + w / (TILE[k ?? 0][0] * scale), deep = cut?.deep ?? 0, low = k >= 8 && k <= 13 ? 0.114 : 0 // the ground of the sheets of scans.py lies that much lower
    const nu = n?.[0] ?? Math.max(1, Math.round(w / step)), nv = n?.[1] ?? Math.max(1, Math.round(h / step)), up = (u, v) => (lift ? lift(a0 + w * u, b0 + h * v) : 0) + (deep ? (low + proud(k, u0 + (u1 - u0) * u, v0 + (v1 - v0) * v, step * 0.8)) * scale * deep * Math.min(1, u / 0.03, (1 - u) / 0.03, v / 0.03, (1 - v) / 0.03) : 0)
    const at = (i, j) => { const u = i / nu, v = j / nv; return [a0 + w * u, b0 + h * v, d + up(u, v)] }, e = 1e-3
    this.c.patch((_, __, i, j) => this.S(...at(i, j)), nu, nv, mat, { skip, normal: (i, j) => { const [a, b, D] = at(i, j); if (!lift || !bent) return this.faces([a, b, D], [0, 0, 1]); return this.faces([a, b, D], [-(lift(a + e, b) - lift(a - e, b)) / (2 * e), -(lift(a, b + e) - lift(a, b - e)) / (2 * e), 1]) }, orn: cut ? (i, j) => { const [A, Bb] = this.ways(...at(i, j)), N = this.faces(at(i, j), [0, 0, 1]), U = cross(N, A); return [u0 + ((u1 - u0) * i) / nu, v0 + ((v1 - v0) * j) / nv, k, U[0] * Bb[0] + U[1] * Bb[1] + U[2] * Bb[2] < 0 ? -1 : 1] } : this.coursed && mat === this.coursed.mat ? (i, j) => this.course(...at(i, j)) : this.bare })
  }
  /** A field with openings: cut along the lines of its holes ([a0, b0, a1, b1]), so that every edge meets the next. */
  wall(a0, b0, a1, b1, holes = [], o = {}) {
    const cut = (lo, hi, l) => [...new Set([lo, hi, ...l.filter((v) => v > lo + 1e-6 && v < hi - 1e-6)])].sort((x, y) => x - y), A = cut(a0, a1, holes.flatMap((h) => [h[0], h[2]])), B = cut(b0, b1, holes.flatMap((h) => [h[1], h[3]]))
    for (let i = 1; i < A.length; i++) for (let j = 1; j < B.length; j++) { const x = (A[i] + A[i - 1]) / 2, y = (B[j] + B[j - 1]) / 2; if (!holes.some((h) => x > h[0] && x < h[2] && y > h[1] && y < h[3])) this.field(A[i - 1], B[j - 1], A[i], B[j], o) }
  }
  /** Slabs laid one by one, 1.5 mm apart: the veins stop where a slab ends, and each has its own colour. `bond`: every second row begins half a slab further on. */
  slabs(a0, b0, a1, b1, { w = 1.15, h = 0.74, d = 0, seed = 0, mat = this.mat, holes = [], bond = false } = {}) {
    const cut = (lo, hi, l) => [...new Set([lo, hi, ...l.filter((v) => v > lo + 1e-6 && v < hi - 1e-6)])].sort((x, y) => x - y), A = cut(a0, a1, holes.flatMap((q) => [q[0], q[2]])), B = cut(b0, b1, holes.flatMap((q) => [q[1], q[3]]))
    for (let i = 1; i < A.length; i++) for (let j = 1; j < B.length; j++) {
      const x = (A[i] + A[i - 1]) / 2, y = (B[j] + B[j - 1]) / 2; if (holes.some((q) => x > q[0] && x < q[2] && y > q[1] && y < q[3])) continue
      const nx = Math.max(1, Math.round((A[i] - A[i - 1]) / w)), ny = Math.max(1, Math.round((B[j] - B[j - 1]) / h)), pa = (A[i] - A[i - 1]) / nx, pb = (B[j] - B[j - 1]) / ny
      for (let q = 0; q < ny; q++) { const half = bond && q % 2 && nx > 1, at = half ? [0, ...Array.from({ length: nx }, (_, p) => p + 0.5), nx] : Array.from({ length: nx + 1 }, (_, p) => p)
        for (let p = 1; p < at.length; p++) { const u = A[i - 1] + at[p - 1] * pa, W = (at[p] - at[p - 1]) * pa, v = B[j - 1] + q * pb, n = Math.floor(31 * hash(seed + i * 3.1 + j * 7.7 + p * 1.7 + q * 5.3)); this.c.patch((s, t) => this.S(u + W * s, v + pb * t, d), bond && at[p] - at[p - 1] === 1 ? 2 : 1 /* a point where the joints of the rows beside it end, or daylight comes through there */, 1, mat, { normal: (s, t) => this.faces([u + W * s, v + pb * t, d], [0, 0, 1]), orn: (s, t) => [n + 0.05 + 0.9 * s, t, SLAB, 1] }) } }
    }
  }
  /** The stone between a line (an arch, from its left foot to its right) and the four sides round it: a0, a1, top. */
  spandrel(path, a0, a1, top, { d = 0, mat = this.coursed?.mat ?? this.mat, foot = null, rows = 2, spray = null } = {}) {
    const y0 = foot ?? path[0][1], c = [(path[0][0] + path.at(-1)[0]) / 2, Math.min(top - 0.05, Math.max(...path.map((p) => p[1])) * 0.35 + y0 * 0.65)], corners = [[a0, top], [a1, top]]
    const out = path.map(([a, b]) => { const x = a - c[0], y = b - c[1]; if (y <= 0) return [x < 0 ? a0 : a1, b]; const t = Math.min(Math.abs(x) > 1e-6 ? (x < 0 ? a0 - c[0] : a1 - c[0]) / x : 1e9, (top - c[1]) / y); return [c[0] + x * t, c[1] + y * t] })
    for (const q of corners) { let b = 0, m = 1e9; out.forEach((p, i) => { const l = Math.hypot(p[0] - q[0], p[1] - q[1]); if (l < m) { m = l; b = i } }); out[b] = q }
    while (path.length > 2 && [0, 1].every((i) => Math.hypot(out[i][0] - path[i][0], out[i][1] - path[i][1]) < 1e-4)) { path = path.slice(1); out.shift() } if (Math.hypot(out[0][0] - path[0][0], out[0][1] - path[0][1]) < 1e-4) out[0] = [out[0][0], out[0][1] + 2e-4] // nothing to fill beside an upright that is the side itself; a hair of it, so that the way it faces can be told
    if (spray) { // coloured stones in both corners, one the other's reflection: the sheet runs from the corner to the middle, w wide and h down from the top
      const mid = path.reduce((m, p, i) => (p[1] > path[m][1] ? i : m), 0), [w, h] = spray; out[mid] = [path[mid][0], top]
      for (const [lo, hi, a, s] of [[0, mid, a0, 1], [mid, path.length - 1, a1, -1]]) this.c.patch((_, v, i) => { const p = path[lo + i], o = out[lo + i]; return this.S(p[0] + (o[0] - p[0]) * v, p[1] + (o[1] - p[1]) * v, d) }, hi - lo, rows, inlay, { normal: (i, j) => { const v = j / rows, p = path[lo + i], o = out[lo + i]; return this.faces([p[0] + (o[0] - p[0]) * v, p[1] + (o[1] - p[1]) * v, d], [0, 0, 1]) }, orn: (i, j) => { const v = j / rows, p = path[lo + i], o = out[lo + i]; return [Math.max(0, (s * (p[0] + (o[0] - p[0]) * v - a)) / w), Math.max(-0.9, 1 - (top - p[1] - (o[1] - p[1]) * v) / h), 33, s] } })
      return
    }
    this.c.patch((_, v, i) => this.S(path[i][0] + (out[i][0] - path[i][0]) * v, path[i][1] + (out[i][1] - path[i][1]) * v, d), path.length - 1, rows, mat, { normal: (i, j) => { const v = j / rows; return this.faces([path[i][0] + (out[i][0] - path[i][0]) * v, path[i][1] + (out[i][1] - path[i][1]) * v, d], [0, 0, 1]) }, orn: this.coursed && mat === this.coursed.mat ? (i, j) => { const v = j / rows; return this.course(path[i][0] + (out[i][0] - path[i][0]) * v, path[i][1] + (out[i][1] - path[i][1]) * v) } : null })
  }
  /** Pierced stone in an opening: eight-pointed stars between crossing bars, or squares set on their corners. It has a front and all its edges; `points` 8 for screens high up. */
  jali(a0, b0, a1, b1, { d = -0.12, thick = 0.07, pitch = 0.22, bar = 0.045, mat = this.mat, inside = null, points = 16 } = {}) {
    const w = a1 - a0, h = b1 - b0, nx = Math.max(1, Math.round(w / pitch)), ny = Math.max(1, Math.round(h / pitch)), px = w / nx, py = h / ny
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
      const x = a0 + (i + 0.5) * px, y = b0 + (j + 0.5) * py; if (inside && !inside(x, y)) { this.quad([a0 + i * px, b0 + j * py], [a0 + (i + 1) * px, b0 + (j + 1) * py], d, mat); continue }
      const hole = Array.from({ length: points + 1 }, (_, k) => { const t = (k / points) * Math.PI * 2 + Math.PI / 4, r = (k % 2 ? 0.76 : 1) * (Math.min(px, py) / 2 - bar / 2) * 1.12; return [x + r * Math.cos(t), y + r * Math.sin(t)] }), rim = hole.map((_, k) => { const t = (k / points) * Math.PI * 2 + Math.PI / 4, c = Math.cos(t), s = Math.sin(t), l = Math.min(px / 2 / Math.max(1e-6, Math.abs(c)), py / 2 / Math.max(1e-6, Math.abs(s))); return [x + c * l, y + s * l] })
      this.c.patch((_, v, q) => this.S(hole[q][0] + (rim[q][0] - hole[q][0]) * v, hole[q][1] + (rim[q][1] - hole[q][1]) * v, d), points, 1, mat, { normal: () => this.faces([x, y, d], [0, 0, 1]) })
      this.c.patch((_, v, q) => this.S(hole[q][0], hole[q][1], d - thick * v), points, 1, mat, { normal: (q) => this.faces([hole[q][0], hole[q][1], d], [x - hole[q][0], y - hole[q][1], 0]) })
    }
  }
  /**
   * Pierced stone as the masons of Agra cut it: six-pointed stars with hexagons between them, or eight-pointed stars (`khatam`) and the crosses they leave. The bars' front edges are taken off (`bevel`), and
   * whole numbers of stars fit the opening, those on its edges halved. pitch: from star to star; inside(a, b): where it is needed at all.
   */
  lattice(a0, b0, a1, b1, { d = -0.12, thick = 0.07, pitch = 0.34, bar = 0.05, bevel = 0.012, khatam = false, mat = this.mat, inside = null } = {}) {
    const up = khatam ? 1 : Math.sqrt(3) / 2, nx = Math.max(1, Math.round((a1 - a0) / pitch)), ny = Math.max(1, Math.round((b1 - b0) / pitch / up)), px = (a1 - a0) / nx, py = (b1 - b0) / ny / up, ring = (x, y, l) => l.map(([r, t]) => [x + r * px * Math.cos((t * Math.PI) / 180), y + r * py * Math.sin((t * Math.PI) / 180)]), cells = [], notch = 0.5 * (khatam ? Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8) : 1 / Math.sqrt(3)), many = khatam ? 8 : 6, star = Array.from({ length: 2 * many }, (_, k) => [k % 2 ? notch : 0.5, (k * 180) / many])
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const x = a0 + (i + (!khatam && j % 2 ? 0.5 : 0)) * px, y = b0 + j * up * py; if (x <= a1 + 1e-6) cells.push([x, y, ring(x, y, star)])
      if (khatam) { if (i < nx && j < ny) cells.push([x + px / 2, y + py / 2, [[0, 0, 0], [1, 0, 90], [1, 1, 180], [0, 1, 270]].flatMap(([e, g, t]) => ring(x + e * px, y + g * py, [[notch, t + 22.5], [0.5, t + 45], [notch, t + 67.5], [0.5, t + 90]].reverse()))]) }
      else for (const q of [-1, 1]) cells.push([x + px / 2, y + (q * py) / (2 * Math.sqrt(3)), ring(x + px / 2, y + (q * py) / (2 * Math.sqrt(3)), Array.from({ length: 6 }, (_, k) => [0.5 / Math.sqrt(3), 30 + 60 * k]))])
      if (!khatam && j % 2 && i === 0) for (const q of [-1, 1]) cells.push([a0, y + (q * py) / (2 * Math.sqrt(3)), ring(a0, y + (q * py) / (2 * Math.sqrt(3)), Array.from({ length: 6 }, (_, k) => [0.5 / Math.sqrt(3), 30 + 60 * k]))])
    }
    const cut = (P, k, at, s) => P.flatMap((p, i) => { const q = P[(i + 1) % P.length], a = s * (p[k] - at) >= -1e-7, b = s * (q[k] - at) >= -1e-7, t = (at - p[k]) / (q[k] - p[k]), m = [0, 1].map((e) => p[e] + (q[e] - p[e]) * t); return a ? (b ? [p] : [p, m]) : b ? [m] : [] })
    for (const [x, y, whole] of cells) {
      if (inside && !inside(x, y)) continue
      let P = cut(cut(cut(cut(whole, 0, a0, 1), 0, a1, -1), 1, b0, 1), 1, b1, -1); P = P.filter((p, i) => { const q = P[(i + 1) % P.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4 }); const n = P.length; if (n < 3) continue
      let area = 0; P.forEach((p, i) => { const q = P[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1] }); if (area < 0) P.reverse(); if (Math.abs(area) < 2e-3) continue
      const way = P.map((p, i) => { const q = P[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l] }) /* into the hole */, off = (e) => P.map((p, i) => { const a = way[(i + n - 1) % n], b = way[i], k = Math.max(0.3, 1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + ((a[0] + b[0]) * e) / k, p[1] + ((a[1] + b[1]) * e) / k] })
      const wide = off(bar / 2 - (bevel || 0)), hole = off(bar / 2), rows = [[P, d, wide, d, () => [0, 0, 1]], ...(bevel ? [[wide, d, hole, d - bevel, (w) => [w[0], w[1], 1]]] : []), [hole, d - bevel, hole, d - thick, (w) => [w[0], w[1], 0]]]
      for (const [A, da, B, db, face] of rows) this.c.patch((_, v, i, j) => { const k = (Math.floor(i / 2) + (i % 2)) % n, p = j ? B[k] : A[k]; return this.S(p[0], p[1], j ? db : da) }, 2 * n - 1, 1, mat, { skip: (i) => i % 2 === 1, normal: (i) => { const k = Math.floor(i / 2), p = B[k]; return this.faces([p[0], p[1], db], face(way[k])) } })
    }
  }
  quad(p, q, d, mat = this.mat) { this.field(p[0], p[1], q[0], q[1], { d, mat, step: 99 }) }
}
/** Stone carved in its own axes and then set where it belongs: moves all a chunk holds into another, by a turn about the upright. put(x, z) -> [X, Z]. */
export function settle(from, into, put) {
  const o = put(0, 0), ux = put(1, 0).map((v, k) => v - o[k]), uz = put(0, 1).map((v, k) => v - o[k]); if (ux[0] * uz[1] - ux[1] * uz[0] < 0) throw new Error('this would turn the stone inside out')
  into.pad?.(); from.pad(); const base = into.verts, turn = (l, a) => { for (let k = 0; k < l.length; k += 3) a.push(ux[0] * l[k] + uz[0] * l[k + 2], l[k + 1], ux[1] * l[k] + uz[1] * l[k + 2]) }
  for (let k = 0; k < from.p.length; k += 3) { const [x, z] = put(from.p[k], from.p[k + 2]); into.p.push(x, from.p[k + 1], z) } turn(from.n, into.n); for (const m of from.m) into.m.push(m)
  if (into.map) { const a = into.map, b = from.map, first = a.charts.length; for (const q of b.of) a.of.push(q < 0 ? -1 : q + first); for (const q of b.charts) a.charts.push(q); for (const k of ['uv', 'orn']) for (const q of b[k]) a[k].push(q); turn(b.tan, a.tan) }
  if (from.from) (into.from ??= []).push(...from.from.map(([i, w]) => [i + into.i.length, w])); for (const i of from.i) into.i.push(i + base)
}
export { len }
