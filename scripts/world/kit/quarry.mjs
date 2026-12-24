/** Rock as quarrymen leave it: faces in lifts and lengths, each block gone a little deeper than the next, rows of wedge holes along the edges, chips on the floor. */
import { TILE } from '../pillar.mjs'
import { basalt } from './stone.mjs'
import { hash } from './vec.mjs'

/** A split face is never flat: hollows and flats where flakes have sprung off, each tilted its own way, over slow swellings. 0 to about 1. */
const split = (a, b, k, size = 0.55) => {
  const i = Math.floor(a / size), j = Math.floor(b / size); let near = 9, v = 0
  for (let x = i - 1; x <= i + 1; x++) for (let y = j - 1; y <= j + 1; y++) { const h = hash(x * 7.13 + y * 3.71 + k), g = hash(h * 91.7 + 1), p = a / size - x - h, q = b / size - y - g, l = p * p + q * q * 1.6; if (l < near) { near = l; v = 0.45 + 0.9 * (hash(h * 13 + 2) - 0.5) + (h - 0.5) * p * 1.3 + (g - 0.5) * q * 1.3 } }
  return Math.min(1.2, Math.max(0, 0.8 * v + 0.2 * (0.5 + 0.5 * Math.sin(a * 1.3 + k) * Math.sin(b * 1.7 + k * 2.3))))
}
/** Lines across a stretch: every edge that must be met, a pair of them where the rock steps, and between them not further apart than `gap(at)`. */
const lines = (from, to, fixed, steps, gap) => { const e = 0.014, on = [...new Set([from, to, ...fixed, ...steps.flatMap((v) => [v - e, v + e])].filter((v) => v >= from && v <= to))].sort((x, y) => x - y).filter((v, k, l) => !k || v - l[k - 1] > 1e-6), out = [on[0]]; for (let k = 1; k < on.length; k++) { const w = on[k] - on[k - 1], n = Math.max(1, Math.round(w / gap((on[k] + on[k - 1]) / 2))); for (let q = 1; q <= n; q++) out.push(on[k - 1] + (w * q) / n) } return out }
/**
 * A face of a surface (surface.mjs) as blocks came off it, one skin without a joint: b0 to b1 in lifts of about `lift`, lengths of about `long`, some gone
 * deeper into the rock than their neighbours by up to `deep`, some not at all; half a cutter's trench left standing beside a step. Nothing stands proud of the
 * surface, so no room is lost. holes: [a0, b0, a1, b1] left open. still: ends where the rock must keep its place [at a0, at a1]; border: all round; most: as deep as it may ever go.
 */
export function quarried(f, a0, b0, a1, b1, { lift = 1.5, long = 3.4, deep = 0.2, holes = [], seed = 1, mat = basalt, still = [false, false], border = false, step = 0.14, far = 0.28, high = 4.5, rough = 0.09, most = 0.29 } = {}) {
  const run = (from, to, w, k) => { const out = [from]; let v = from, i = 0; while (to - v > w * 1.35) { v += w * (0.65 + 0.7 * hash(seed * 3.1 + k * 17 + i++ * 5)); if (to - v > w * 0.4) out.push(v) } out.push(to); return out }
  const bs = run(b0, b1, lift, 1), cells = bs.slice(1).map((_, r) => { const as = run(a0, a1, long, r + 2); return { as, d: as.slice(1).map((_, k) => { const t = hash(seed * 1.3 + r * 3.7 + k * 11.9); return t < 0.38 ? 0 : -deep * (t < 0.7 ? 0.45 : 1) }), raw: as.slice(1).map((_, k) => 0.25 + 0.75 * hash(seed + r * 5.3 + k * 2.9)) } })
  const us = lines(a0, a1, holes.flatMap((h) => [h[0], h[2]]), cells.flatMap((c) => c.as.slice(1, -1).filter((_, k) => c.d[k] !== c.d[k + 1])), () => step), vs = lines(b0, b1, holes.flatMap((h) => [h[1], h[3]]), bs.slice(1, -1), (y) => (y - b0 < high ? step : far)), row = (b) => { let r = 0; while (r < bs.length - 2 && b > bs[r + 1]) r++; return r }
  const away = (a, b) => { let m = Math.min(still[0] || border ? a - a0 : 9, still[1] || border ? a1 - a : 9, border ? Math.min(b - b0, b1 - b) : 9); for (const h of holes) { const p = Math.max(h[0] - a, a - h[2], 0), q = Math.max(h[1] - b, b - h[3], 0); m = Math.min(m, Math.hypot(p, q)) } return Math.max(0, m) }
  const D = (a, b) => {
    const r = row(b), c = cells[r]; let k = 0; while (k < c.d.length - 1 && a > c.as[k + 1]) k++
    let d = c.d[k]; for (const q of [k, k + 1]) if (q > 0 && q < c.d.length && c.d[q - 1] !== c.d[q]) { const l = Math.abs(a - c.as[q]); if (c.d[k] === Math.min(c.d[q - 1], c.d[q]) && l < 0.12) d -= 0.07 }
    const m = away(a, b); return Math.max(-most, -0.7 * m, d - rough * c.raw[k] * split(a, b, seed + r * 3 + k)) * Math.min(1, m / 0.05) // near an edge never deeper than it is far, or two faces would cut through one another
  }
  // lift by lift: some split off, broken as rock breaks, some hewn with the pick; each shows another part of the sheet
  const flip = turned(f.S, a0, b0), open = (i, j) => { const u = (us[i] + us[i + 1]) / 2, v = (vs[j] + vs[j + 1]) / 2; return holes.some((h) => u > h[0] && u < h[2] && v > h[1] && v < h[3]) }
  for (let r = 0; r < bs.length - 1; r++) {
    const j0 = vs.findIndex((v) => v >= bs[r] - 1e-6), j1 = vs.findIndex((v) => v >= bs[r + 1] - 1e-6), t = hash(seed * 2.3 + r * 7.9), broken = hash(seed * 5.7 + r * 3.3) < 0.62, tall = bs[r + 1] - bs[r], v0 = t * Math.max(0, 1 - tall / TILE[15][1])
    f.c.patch((_, __, i, j) => f.S(us[i], vs[j0 + j], D(us[i], vs[j0 + j])), us.length - 1, j1 - j0, mat, { flip, orn: (i, j) => [us[i] / TILE[15][0] + t * 3, Math.min(0.998, Math.max(0.002, v0 + (vs[j0 + j] - bs[r]) / TILE[15][1])), broken ? 15 : 14, flip ? -1 : 1], skip: (i, j) => open(i, j0 + j) })
  }
}
/** The edge of a bench with the halves of the wedge holes along it. path along the edge on the surface of its face (front: d proud, b up), top at b; the bench goes `back` metres in (a number, or what it is at each place). mitre: it meets another one at either end. ledge(a): 0 to 1, less where the bench hardly stands out and no wedge had room. */
export function wedged(c, S, a0, a1, b, { mat = basalt, every = 0.21, tall = 0.17, bite = 0.05, wide = 0.085, seed = 0, band = 0.2, back = 0.2, mitre = false, ledge = null } = {}) {
  const cols = [[a0, 0]]; let a = a0 + 0.12, k = 0; while (a + wide < a1 - 0.05) { if (hash(seed + Math.floor(k / 7) * 3.1) > 0.3) cols.push([a, 0], [a + wide * 0.2, 1], [a + wide * 0.8, 1], [a + wide, 0]); else if (typeof back === 'function') cols.push([a, 0]); a += every * (0.92 + 0.16 * hash(k + seed)); k++ } cols.push([a1, 0]); const n = cols.length - 1, r = 0.014, deep = (x) => (typeof back === 'function' ? back(x) : back)
  const face = [[-band, 0], [-tall, 0], [-tall + 0.012, 1], [-r, 1], [0, 1]], at = (i, up, q, inn) => { const [x, o] = cols[i]; return S(x, b + up, (-(o * q * bite) - inn) * (ledge ? ledge(x) : 1)) }
  c.patch((_, __, i, j) => at(i, face[j][0], face[j][1], j === 4 ? r : 0), n, 4, mat, { flat: true, flip: turned(S, a0, b) }); c.patch((_, __, i, j) => (j === 0 ? at(i, 0, 1, r) : S(mitre ? Math.max(a0 + deep(a0), Math.min(a1 - deep(a1), cols[i][0])) : cols[i][0], b, -deep(cols[i][0]))), n, 1, mat, { flip: turned(S, a0, b) })
}
const turned = (S, a, b) => { const o = S(a, b, 0), A = S(a + 0.1, b, 0), B = S(a, b + 0.1, 0), D = S(a, b, 0.1), u = A.map((v, k) => v - o[k]), v = B.map((x, k) => x - o[k]), w = D.map((x, k) => x - o[k]); return (u[1] * v[2] - u[2] * v[1]) * w[0] + (u[2] * v[0] - u[0] * v[2]) * w[1] + (u[0] * v[1] - u[1] * v[0]) * w[2] < 0 }
/** A rough block on the ground: split on some sides, a row of wedge holes along its top. x, z: middle, w, d: half its length and depth, a: its turn. */
export function block(c, x, y, z, w, h, d, a, mat = basalt, seed = 1, { broken = 0, sheet = 0, wild = 0 } = {}) {
  const C = Math.cos(a), N = Math.sin(a), put = (p, q) => [x + p * C + q * N, z - p * N + q * C], sides = [[[-w, d], [w, d]], [[w, d], [w, -d]], [[w, -d], [-w, -d]], [[-w, -d], [-w, d]]], e = 0.03
  // a corner that broke off along a slanting bed, `broken` of the height deep; `sheet`: the broken rock laid over its faces
  const ca = seed * 2.4, cu = [Math.cos(ca) > 0 ? 1 : -1, Math.sin(ca) > 0 ? 1 : -1], low = (X, Y, Z) => { if (!broken) return Y; const q = X - x, r = Z - z, P = (q * C - r * N) / w, Q = (q * N + r * C) / d, t = P * cu[0] * 0.8 + Q * cu[1] - 0.55 + 0.06 * Math.sin(P * 5 + seed); return t > 0 ? Math.min(Y, y + h * (1 - Math.min(broken, t * 1.7))) : Y }
  // `wild`: no edge is ruled. The faces wander, flakes have sprung from the corners and from the upper edge, most where the bed is weak
  const warp = (p, q, b) => {
    if (!wild) return [p, q, b]; const c1 = Math.max(0, w - Math.abs(p)), c2 = Math.max(0, d - Math.abs(q)), c3 = Math.max(0, h - b), near = (u, v, r) => Math.max(0, 1 - (u + v) / r), k = (p > 0 ? 3 : 0) + (q > 0 ? 7 : 0) + seed
    const up = near(c1, c2, 0.26) * 0.3 * Math.max(0, split(b * 1.2, k, seed + k, 0.45) - 0.34), over = near(c3, Math.min(c1, c2), 0.24) * 0.2 * Math.max(0, split(p * 0.9 + k, q * 0.9, seed + 5, 0.5) - 0.42), sway = (s, t) => 0.032 * Math.sin(s * 1.7 + seed) + 0.018 * Math.sin(s * 4.1 + t * 2.3 + seed * 2)
    return [p - wild * (Math.sign(p) * (up + over * 0.6 * (c1 < c2 ? 1 : 0)) + (Math.abs(p) / w) * sway(b + q, p)), q - wild * (Math.sign(q) * (up + over * 0.6 * (c2 <= c1 ? 1 : 0)) + (Math.abs(q) / d) * sway(b - p, q + 2)), b - wild * over]
  }
  const orn = (l, g, nu, nv, k) => (sheet ? (i, j) => [seed * 0.31 + k * 0.23 + (l * i) / nu / 6.4, 0.01 + ((seed * 0.37) % 0.45) + (g * j) / nv / 6.4, sheet, 1] : null)
  sides.forEach(([p, q], k) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], o = [-t[1], t[0]], S = (u, b, m) => { const [lp, lq, lb] = warp(p[0] + t[0] * u + o[0] * m, p[1] + t[1] * u + o[1] * m, b), r = put(lp, lq); return [r[0], low(r[0], y + lb, r[1]), r[1]] }, holes = k === (seed & 3) || hash(seed + k) > 0.6, low0 = h - 0.2, top = holes ? low0 : h - e, nu = Math.max(3, Math.round(l / 0.13)), nv = Math.max(3, Math.round(h / 0.13))
    // two sides share the heights of their points, so that they meet in one line at the corner; under a row of wedge holes the face goes on a finger's breadth behind it
    const rows = [...Array(nv + 1)].map((_, j) => (low0 * j) / nv).concat(holes ? [low0 + 0.028] : [h - 0.17, h - 0.158, h - e]), paint = sheet ? (i, j) => [seed * 0.31 + k * 0.23 + (l * i) / nu / 6.4, 0.01 + ((seed * 0.37) % 0.45) + rows[j] / 6.4, sheet, 1] : null
    c.patch((u, _, i, j) => { const v = rows[j] / top; return v > 1.001 ? S(l * u, rows[j], -0.045 * Math.min(1, i, nu - i)) : S(l * u, rows[j], -(wild ? 0.16 : 0.09) * Math.max(0, Math.min(1, u / 0.12, (1 - u) / 0.12, v / 0.12, (1 - v) / 0.12)) * split(u * l, v * h, seed + k, 0.4)) }, nu, rows.length - 1, mat, { flip: turned(S, 0, 0), orn: paint })
    const inn = (u, m) => m + (l - 2 * m) * u; if (holes) wedged(c, S, 0, l, h, { mat, seed: seed + k, back: 0.12, mitre: true }); else { c.patch((u, v) => S(inn(u, e * v), top + e * v, -e * v), nu, 1, mat, { flip: turned(S, 0, 0) }); c.patch((u, v) => { const m = e + (0.12 - e) * v; return S(inn(u, m), h, -m) }, nu, 1, mat, { flip: turned(S, 0, 0) }) }
  })
  // one that lies on a ledge is seen from below
  if (y > 0.05) c.patch((u, v) => { const [lp, lq] = warp((1 - u * 2) * w, (1 - v * 2) * d, 0), p = put(lp, lq); return [p[0], y, p[1]] }, Math.max(3, Math.round((2 * w) / 0.13)), Math.max(3, Math.round((2 * d) / 0.13)), mat)
  const mu = Math.max(3, Math.round(w / 0.16)), mv = Math.max(3, Math.round(d / 0.16)); c.patch((u, v) => { const [lp, lq, lb] = warp((u * 2 - 1) * (w - 0.1), (1 - v * 2) * (d - 0.1), h), p = put(lp, lq); return [p[0], low(p[0], y + lb - 0.05 * split(u * w * 2, v * d * 2, seed, 0.4) * Math.min(1, u * 6, (1 - u) * 6, v * 6, (1 - v) * 6), p[1]), p[1]] }, mu, mv, mat, { orn: orn(2 * w, 2 * d, mu, mv, 5) })
}
/**
 * A pillar on its way out of the block: square and split at one end, hewn to eight sides further on, then to sixteen, and at the far end round and rubbed, with a first collar. at(t, x, y): the
 * place t metres along its axis and x, y across it. r: half as thick as the finished shaft; done: how much of its length has been brought to the round.
 */
export function pillarRough(c, at, L, r, { mat = basalt, seed = 1, done = 0.3, ends = [true, true] } = {}) {
  const N = 64, rows = Math.round(L / 0.09), side = (n, a) => { const w = (2 * Math.PI) / n, q = ((a % w) + w) % w; return 1 / Math.cos(Math.abs(q - w / 2)) }, ease = (t) => t * t * (3 - 2 * t), clamp = (v) => Math.max(0, Math.min(1, v))
  const R = (a, t) => {
    const s = t / L, e8 = ease(clamp((s - 0.24 - 0.05 * Math.sin(a * 2 + seed)) / 0.04)), e16 = ease(clamp((s - 0.5 - 0.03 * Math.sin(a * 3)) / 0.03)), eR = ease(clamp((s - 1 + done) / 0.05)), sq = 1.1 * side(4, a + Math.PI / 4), sharp = Math.min(sq, 1.46) // the corners of the raw block have been knocked off
    const raw = 0.1 * split(a * r * 1.3, t, seed, 0.42) + 0.03 * Math.sin(t * 3 + a), hewn = 0.022 * split(a * r * 2, t * 1.5, seed + 4, 0.16), fine = 0.004 * Math.sin(t * 40 + Math.sin(a * 5))
    let v = (sharp - raw) * (1 - e8) + (1.07 * side(8, a) ** 1.25 - hewn) * e8; v = v * (1 - e16) + (1.015 * side(16, a) ** 2.2 - hewn * 0.4 - fine) * e16; v = v * (1 - eR) + (0.97 + 0.085 * Math.exp(-((((s - 1) * L + 0.42) / 0.06) ** 4)) + 0.05 * Math.exp(-((((s - 1) * L + 0.28) / 0.028) ** 4)) + 0.1 * ease(clamp(((s - 1) * L + 0.17) / 0.02))) * eR; return r * v
  }
  const o = at(0, 0, 0), ax = at(1, 0, 0), ay = at(0, 1, 0), a2 = at(0, 0, 1), v = [ax, ay, a2].map((p) => p.map((q, k) => q - o[k])), flip = v[0][0] * (v[1][1] * v[2][2] - v[1][2] * v[2][1]) - v[0][1] * (v[1][0] * v[2][2] - v[1][2] * v[2][0]) + v[0][2] * (v[1][0] * v[2][1] - v[1][1] * v[2][0]) > 0
  const cut = rows - 1; for (const [j0, j1, sheet] of [[0, Math.round(cut * 0.27), 15], [Math.round(cut * 0.27), Math.round(cut * (1 - done)), 14], [Math.round(cut * (1 - done)), cut, 0]]) c.patch((_, __, i, j) => { const a = ((i % N) / N) * 2 * Math.PI, t = (L * (j0 + j)) / cut, q = R(a, t); return at(t, Math.sin(a) * q, Math.cos(a) * q) }, N, j1 - j0, mat, { flip, orn: sheet ? (i, j) => [seed * 0.3 + (i / N) * Math.round(Math.max(1, (2 * Math.PI * r) / 6.4) * 4) / 4, 0.01 + Math.min(0.98, (L * (j0 + j)) / cut / 6.4), sheet, 1] : null })
  for (const [k, t] of [0, L].entries()) if (ends[k]) c.patch((_, __, i, j) => { const a = ((i % N) / N) * 2 * Math.PI, q = R(a, t) * [1, 0.6, 0.001][j], d = (k ? -1 : 1) * [0, 0.05, 0.06][j] * (k ? 0.3 : 1) * split(q * Math.sin(a), q * Math.cos(a), seed + 9, 0.4); return at(t + d, Math.sin(a) * q, Math.cos(a) * q) }, N, 2, mat, { flip: k ? flip : !flip })
}
/** Chips and spalls where the hammer has been: flat splinters lying at random within a strip. where(k) -> [x, y, z] or null. */
export function chips(c, count, where, mat = basalt, seed = 0, big = 0.07) {
  for (let k = 0; k < count; k++) { const p = where(hash(seed + k * 1.31), hash(seed + k * 2.77), k); if (!p) continue; const r = big * (0.25 + 0.75 * hash(k * 3.3 + seed) ** 2), h = r * (0.25 + 0.4 * hash(k * 5.1)), t = hash(k * 7.7 + seed) * 6.28, n = 5, ring = Array.from({ length: n }, (_, i) => { const a = t + (i / n) * 6.283, q = r * (0.6 + 0.5 * hash(k * 9 + i)); return [p[0] + q * Math.cos(a), p[1] - 0.004, p[2] + q * Math.sin(a)] }), top = [p[0] + r * 0.2 * Math.cos(t), p[1] + h, p[2] + r * 0.2 * Math.sin(t)]; for (let i = 0; i < n; i++) c.quad(ring[(i + 1) % n], ring[i], top, top, mat) }
}
