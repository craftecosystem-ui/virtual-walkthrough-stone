/** Rock as quarrymen leave it: faces in lifts and lengths, each block gone a little deeper than the next, rows of wedge holes along the edges, chips on the floor. */
import { proud, TILE } from '../pillar.mjs'
import { basalt, limestone } from './stone.mjs'
import { hash } from './vec.mjs'

/** A split face is never flat: hollows and flats where flakes have sprung off, each tilted its own way, over slow swellings. 0 to about 1. */
const split = (a, b, k, size = 0.55) => {
  const i = Math.floor(a / size), j = Math.floor(b / size); let near = 9, v = 0
  for (let x = i - 1; x <= i + 1; x++) for (let y = j - 1; y <= j + 1; y++) { const h = hash(x * 7.13 + y * 3.71 + k), g = hash(h * 91.7 + 1), p = a / size - x - h, q = b / size - y - g, l = p * p + q * q * 1.6; if (l < near) { near = l; v = 0.45 + 0.9 * (hash(h * 13 + 2) - 0.5) + (h - 0.5) * p * 1.3 + (g - 0.5) * q * 1.3 } }
  return Math.min(1.2, Math.max(0, 0.8 * v + 0.2 * (0.5 + 0.5 * Math.sin(a * 1.3 + k) * Math.sin(b * 1.7 + k * 2.3))))
}
/** Rock that broke is measured rock (cuts.py, sheets 35 and 36): how deep it lies at a place of its sheet, in metres. */
const BROKEN = [35, 36], HEWN = 77 /* rows of the pick (hewn.py) */, hollow = (sheet, u, v, r = 0.05) => Math.max(0, -proud(sheet, u, Math.min(0.998, Math.max(0.002, v)), r))
/** Flakes gone from an edge: how deep at t metres along it. Each begins and ends somewhere and is deepest between; one side steeper than the other; from most of the edge none has gone. */
const flake = (t, k, size = 0.55) => { const i = Math.floor(t / size); let m = 0; for (let j = i - 1; j <= i + 1; j++) { const h = hash(j * 7.31 + k * 3.7); if (h < 0.66) continue; const g = hash(h * 91 + 1), c = (j + 0.1 + 0.8 * hash(h * 57 + k)) * size, L = 0.1 + 0.34 * g ** 2.2, x = (t - c) / (L * (t > c ? 1.35 : 0.75)), q = 1 - x * x; if (q > 0) m = Math.max(m, L * (0.22 + 0.3 * hash(h * 31 + 4)) * q ** 0.8) } return Math.min(m, 0.06) }
/** Places along l metres, `step` apart, close together at both ends, where the edges are worn. */
const stops = (l, step = 0.09) => { const e = [0, 0.03, 0.08].filter((v) => v < l / 3), a = e.at(-1), n = Math.max(1, Math.round((l - 2 * a) / step)); return [...e.slice(0, -1), ...[...Array(n + 1)].map((_, k) => a + ((l - 2 * a) * k) / n), ...e.slice(0, -1).reverse().map((v) => l - v)] }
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
  const skin = cells.map((_, r) => { const t = hash(seed * 2.3 + r * 7.9), broken = hash(seed * 5.7 + r * 3.3) < 0.62, sheet = broken ? BROKEN[Math.floor(hash(seed * 4.1 + r * 3.7) * 2)] : 14, [w, h] = TILE[sheet], v0 = t * Math.max(0, 1 - (bs[r + 1] - bs[r]) / h); return { broken, sheet, on: (a, b) => [a / w + t * 3, Math.min(0.998, Math.max(0.002, v0 + (b - bs[r]) / h))] } })
  const away = (a, b) => { let m = Math.min(still[0] || border ? a - a0 : 9, still[1] || border ? a1 - a : 9, border ? Math.min(b - b0, b1 - b) : 9); for (const h of holes) { const p = Math.max(h[0] - a, a - h[2], 0), q = Math.max(h[1] - b, b - h[3], 0); m = Math.min(m, Math.hypot(p, q)) } return Math.max(0, m) }
  const D = (a, b) => {
    const r = row(b), c = cells[r]; let k = 0; while (k < c.d.length - 1 && a > c.as[k + 1]) k++
    let d = c.d[k]; for (const q of [k, k + 1]) if (q > 0 && q < c.d.length && c.d[q - 1] !== c.d[q]) { const l = Math.abs(a - c.as[q]); if (c.d[k] === Math.min(c.d[q - 1], c.d[q]) && l < 0.12) d -= 0.07 }
    const m = away(a, b); return Math.max(-most, -0.7 * m, d - (skin[r].broken ? Math.min(rough * 1.3, hollow(skin[r].sheet, ...skin[r].on(a, b), 0.07)) * (0.55 + 0.45 * c.raw[k]) : 0.025 * split(a, b, seed + r * 3 + k))) * Math.min(1, m / 0.05) // near an edge never deeper than it is far, or two faces would cut through one another
  }
  // lift by lift: some split off, broken as rock breaks, some hewn with the pick; each shows another part of the sheet
  const flip = turned(f.S, a0, b0), open = (i, j) => { const u = (us[i] + us[i + 1]) / 2, v = (vs[j] + vs[j + 1]) / 2; return holes.some((h) => u > h[0] && u < h[2] && v > h[1] && v < h[3]) }
  for (let r = 0; r < bs.length - 1; r++) {
    const j0 = vs.findIndex((v) => v >= bs[r] - 1e-6), j1 = vs.findIndex((v) => v >= bs[r + 1] - 1e-6), { sheet, on } = skin[r]
    f.c.patch((_, __, i, j) => f.S(us[i], vs[j0 + j], D(us[i], vs[j0 + j])), us.length - 1, j1 - j0, mat, { flip, orn: (i, j) => [...on(us[i], vs[j0 + j]), sheet, flip ? -1 : 1], skip: (i, j) => open(i, j0 + j) })
  }
}
/** The edge of a bench with the halves of the wedge holes along it. path along the edge on the surface of its face (front: d proud, b up), top at b; the bench goes `back` metres in (a number, or what it is at each place). ledge(a): 0 to 1, less where the bench hardly stands out and no wedge had room. mitre: it meets another one at either end. */
export function wedged(c, S, a0, a1, b, { mat = basalt, every = 0.21, tall = 0.17, bite = 0.05, wide = 0.085, seed = 0, band = 0.2, back = 0.2, ledge = null, mitre = false } = {}) {
  const cols = [[a0, 0]]; let a = a0 + 0.12, k = 0; while (a + wide < a1 - 0.05) { if (hash(seed + Math.floor(k / 7) * 3.1) > 0.3) cols.push([a, 0], [a + wide * 0.2, 1], [a + wide * 0.8, 1], [a + wide, 0]); else if (typeof back === 'function') cols.push([a, 0]); a += every * (0.92 + 0.16 * hash(k + seed)); k++ } cols.push([a1, 0]); const n = cols.length - 1, r = 0.014
  const face = [[-band, 0], [-tall, 0], [-tall + 0.012, 1], [-r, 1], [0, 1]], at = (i, up, q, inn) => { const [x, o] = cols[i]; return S(x, b + up, (-(o * q * bite) - inn) * (ledge ? ledge(x) : 1)) }
  c.patch((_, __, i, j) => at(i, face[j][0], face[j][1], j === 4 ? r : 0), n, 4, mat, { flat: true, flip: turned(S, a0, b) }); c.patch((_, __, i, j) => (j === 0 ? at(i, 0, 1, r) : S(mitre ? Math.max(a0 + back, Math.min(a1 - back, cols[i][0])) : cols[i][0], b, -(typeof back === 'function' ? back(cols[i][0]) : back))), n, 1, mat, { flip: turned(S, a0, b) })
}
const turned = (S, a, b) => { const o = S(a, b, 0), A = S(a + 0.1, b, 0), B = S(a, b + 0.1, 0), D = S(a, b, 0.1), u = A.map((v, k) => v - o[k]), v = B.map((x, k) => x - o[k]), w = D.map((x, k) => x - o[k]); return (u[1] * v[2] - u[2] * v[1]) * w[0] + (u[2] * v[0] - u[0] * v[2]) * w[1] + (u[0] * v[1] - u[1] * v[0]) * w[2] < 0 }
/** A rough block on the ground: split on some sides, a row of wedge holes along its top. x, z: middle, w, d: half its length and depth, a: its turn. */
export function block(c, x, y, z, w, h, d, a, mat = basalt, seed = 1, { broken = 0, sheet: way = 0, wild = 0, spall = 0 } = {}) {
  const sheet = way === 15 ? BROKEN[Math.floor(hash(seed * 3.3) * 2)] : way, [TW, TH] = TILE[sheet || 14], raw = way === 15, lay = (k) => { const s0 = seed * 0.31 + k * 0.23, t0 = ((seed * 0.37 + k * 0.19) % 1) * Math.max(0, 0.98 - h / TH) + 0.01; return (p, q) => [s0 + p / TW, Math.min(0.998, t0 + q / TH)] }
  const C = Math.cos(a), N = Math.sin(a), put = (p, q) => [x + p * C + q * N, z - p * N + q * C], sides = [[[-w, d], [w, d]], [[w, d], [w, -d]], [[w, -d], [-w, -d]], [[-w, -d], [-w, d]]], e = 0.03
  // a corner that broke off along a slanting bed, `broken` of the height deep; `sheet`: 15 for faces of broken rock, 14 for hewn ones; `spall`: flakes to a metre that lie under its rows of wedge holes
  const ca = seed * 2.4, cu = [Math.cos(ca) > 0 ? 1 : -1, Math.sin(ca) > 0 ? 1 : -1], bed = 0.17 + 0.15 * hash(seed * 7.7)
  // how high the stone still stands at (p, q) from its middle. It breaks along its beds: flat treads, each of its own outline, with steep breaks between
  const left = (p, q) => { if (!broken) return h; const P = p / w, Q = q / d, t = P * cu[0] * 0.8 + Q * cu[1] - 0.55 + 0.12 * Math.sin(p * 2.1 + q * 1.3 + seed) + 0.07 * Math.sin(p * 5.3 - q * 4.1 + seed * 1.7) + 0.04 * Math.sin(p * 11 + q * 9 + seed * 2.9); if (t <= 0) return h; const s = (h * broken * Math.min(1, t * 1.05 + 0.12)) / bed, k = Math.floor(s), f = Math.min(1, Math.max(0, (s - k - 0.5) / 0.4)); return Math.max(h * (1 - broken), h - bed * (k + 0.12 * (s - k) + 0.88 * f * f * (3 - 2 * f))) }
  // A great stone that broke was being worked: on two sides the pick has gone over it in rows, and there stands a line of wedge holes for the next cut, the last of them hardly begun.
  // Where the corner came away the rock is fresh, and pale as no old face is
  const great = broken > 0 && h > 0.9, line = h * (0.42 + 0.2 * hash(seed * 1.9)), worked = (k) => great && (k + seed) % 2 === 0, WEDGE = 0.045, slots = (l) => { const o = []; for (let u = 0.24, k = 0; u < l - 0.3; u += 0.19 + 0.05 * hash(seed + k * 3.1), k++) o.push([u, u + 0.085, 0.075 * Math.max(0.12, Math.min(1, (l - u) / l * 1.7 - 0.25))]); return o }
  // `wild`: no edge is ruled. The faces wander, flakes have sprung from the corners and from the upper edge, most where the bed is weak
  const warp = (p, q, b) => {
    if (!wild) return [p, q, b]; const c1 = Math.max(0, w - Math.abs(p)), c2 = Math.max(0, d - Math.abs(q)), c3 = Math.max(0, h - b), near = (u, v, r) => Math.max(0, 1 - (u + v) / r), k = (p > 0 ? 3 : 0) + (q > 0 ? 7 : 0) + seed
    const up = near(c1, c2, 0.17) * flake(b + k * 3.1, k) + near(c1, c2, 0.04) * 0.012, over = near(c3, Math.min(c1, c2), 0.17) * flake(p + q + 40, seed + 5) + near(c3, Math.min(c1, c2), 0.04) * 0.012, sway = (s, t) => 0.032 * Math.sin(s * 1.7 + seed) + 0.018 * Math.sin(s * 4.1 + t * 2.3 + seed * 2)
    return [p - wild * (Math.sign(p) * (up + over * 0.6 * (c1 < c2 ? 1 : 0)) + (Math.abs(p) / w) * sway(b + q, p)), q - wild * (Math.sign(q) * (up + over * 0.6 * (c2 <= c1 ? 1 : 0)) + (Math.abs(q) / d) * sway(b - p, q + 2)), b - wild * over]
  }
  sides.forEach(([p, q], k) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], o = [-t[1], t[0]], S = (u, b, m) => { const P = p[0] + t[0] * u + o[0] * m, Q = p[1] + t[1] * u + o[1] * m, [lp, lq, lb] = warp(P, Q, Math.min(b, left(P, Q))), r = put(lp, lq); return [r[0], y + lb, r[1]] }, gone = broken > 0 && [...Array(41)].some((_, i) => left(p[0] + (q[0] - p[0]) * i / 40, p[1] + (q[1] - p[1]) * i / 40) < h - 0.01) /* the break took the row of holes with it */, holes = !gone && h > 0.3 && (k === (seed & 3) || hash(seed + k) > 0.6), low0 = Math.max(h * 0.3, h - 0.2), top = holes ? low0 : h - e, cuts = worked(k) ? slots(l) : [], us = [...stops(l), ...cuts.flatMap(([a, b]) => [a, a + 0.008, b - 0.008, b])].sort((a, b) => a - b).filter((v, i, all) => !i || v - all[i - 1] > 0.004), nu = us.length - 1, hewn = cuts.length > 0, on = hewn ? (p, q) => [seed * 0.31 + k * 0.23 + p / TILE[HEWN][0], 0.004 + (0.992 * q) / Math.max(h * 1.01, TILE[HEWN][1])] : lay(k), side = hewn ? HEWN : sheet
    // two sides share the heights of their points, so that they meet in one line at the corner; under a row of wedge holes the face goes on a finger's breadth behind it
    const rows = [...stops(low0), ...(great ? [-WEDGE, -WEDGE + 0.01, WEDGE - 0.01, WEDGE].map((v) => line + v) : [])].sort((a, b) => a - b).filter((v, i, all) => !i || v - all[i - 1] > 0.004).concat(holes ? [low0 + 0.028] : [h - 0.17, h - 0.158, h - e].filter((v) => v > low0 + 0.005)), paint = side ? (i, j) => [...on(us[i], rows[j]), side, 1] : null
    // broken rock lies as deep as it was measured, right up to a hand from the edge; a hewn face is as flat as the pick can make it
    const deep = (u, b) => { const m = Math.max(0, Math.min(1, u / 0.07, (l - u) / 0.07, b / 0.07, (Math.min(top, left(p[0] + t[0] * u, p[1] + t[1] * u)) - b) / 0.07)); const slot = Math.abs(b - line) < WEDGE - 0.004 && cuts.find(([a, e]) => u > a + 0.004 && u < e - 0.004); return m * (raw && !hewn ? Math.min(0.16, hollow(sheet, ...on(u, b))) : 0.018 * split(u, b, seed + k, 0.5)) + (slot && m > 0.9 ? slot[2] : 0) }
    c.patch((_, __, i, j) => (rows[j] > top + 0.001 ? S(us[i], rows[j], -0.045 * Math.min(1, i, nu - i)) : S(us[i], rows[j], -deep(us[i], rows[j]))), nu, rows.length - 1, mat, { flip: turned(S, 0, 0), orn: paint, sound: true })
    const inn = (u, m) => m + (l - 2 * m) * u; if (holes) wedged(c, S, 0, l, h, { mat, seed: seed + k, back: 0.12, mitre: true }); else { c.patch((_, v, i) => S(inn(us[i] / l, e * v), top + e * v, -e * v), nu, 1, mat, { flip: turned(S, 0, 0) }); c.patch((_, v, i) => { const m = e + (0.12 - e) * v; return S(inn(us[i] / l, m), h, -m) }, nu, 1, mat, { flip: turned(S, 0, 0) }) }
    // a lip that runs in under the top, so that no light falls between the two where their points do not lie side by side
    c.patch((_, v, i) => { const m = 0.12 + 0.14 * v; return S(inn(us[i] / l, m), h, -m).map((q, k) => (k === 1 ? q - 0.12 * v : q)) }, nu, 1, mat, { flip: turned(S, 0, 0) })
    if (spall && (holes || gone)) chips(c, Math.round(l * spall), (u, v) => { const m = 0.02 + 0.62 * v ** 2.6, r = S(l * (u * 1.04 - 0.02), 0, m); return [r[0], y, r[2]] }, mat, seed * 5 + k, 0.13)
  })
  // one that lies on a ledge is seen from below
  if (y > 0.05) c.patch((u, v) => { const [lp, lq] = warp((1 - u * 2) * w, (1 - v * 2) * d, 0), p = put(lp, lq); return [p[0], y, p[1]] }, Math.max(3, Math.round((2 * w) / 0.13)), Math.max(3, Math.round((2 * d) / 0.13)), mat)
  const close = broken || wild, cell = close ? 0.045 : 0.16, mu = Math.max(3, Math.round(w / cell)), mv = Math.max(3, Math.round(d / cell)), torn = (i, j) => great && left(((i + 0.5) / mu * 2 - 1) * (w - 0.1), (1 - (j + 0.5) / mv * 2) * (d - 0.1)) < h - 0.01, top = (stone, sheet, skip) => c.patch((u, v) => { const X = (u * 2 - 1) * (w - 0.1), Y = (1 - v * 2) * (d - 0.1), [lp, lq, lb] = warp(X, Y, left(X, Y)), p = put(lp, lq); return [p[0], y + lb - (raw ? Math.min(0.09, 0.6 * hollow(sheet, ...lay(5)(u * w * 2, v * d * 2))) : 0.012 * split(u * w * 2, v * d * 2, seed, 0.5)) * Math.min(1, u * 6, (1 - u) * 6, v * 6, (1 - v) * 6), p[1]] }, mu, mv, stone, { ...(close ? { thin: 0.006 } : {}), skip, orn: sheet ? (i, j) => [...lay(5)((2 * w * i) / mu, (2 * d * j) / mv), sheet, 1] : null })
  if (great) { top(mat, sheet, torn); top(limestone, 35, (i, j) => !torn(i, j)) } else top(mat, sheet, () => false)
}
/**
 * A pillar on its way out of the block: square and split at one end, hewn to eight sides further on, then to sixteen, and at the far end round and rubbed, with a first collar. at(t, x, y): the
 * place t metres along its axis and x, y across it. r: half as thick as the finished shaft; done: how much of its length has been brought to the round.
 */
export function pillarRough(c, at, L, r, { mat = basalt, seed = 1, done = 0.3, ends = [true, true] } = {}) {
  const N = 64, rows = Math.round(L / 0.09), side = (n, a) => { const w = (2 * Math.PI) / n, q = ((a % w) + w) % w; return 1 / Math.cos(Math.abs(q - w / 2)) }, ease = (t) => t * t * (3 - 2 * t), clamp = (v) => Math.max(0, Math.min(1, v))
  const R = (a, t) => {
    const s = t / L, e8 = ease(clamp((s - 0.24 - 0.05 * Math.sin(a * 2 + seed)) / 0.04)), e16 = ease(clamp((s - 0.5 - 0.03 * Math.sin(a * 3)) / 0.03)), eR = ease(clamp((s - 1 + done) / 0.05)), sq = 1.1 * side(4, a + Math.PI / 4), sharp = Math.min(sq, 1.46) // the corners of the raw block have been knocked off
    const raw = Math.min(0.13, hollow(35, a / (2 * Math.PI) + seed * 0.3, 0.01 + t / TILE[35][1], 0.06)) / r + 0.03 * Math.sin(t * 3 + a), hewn = 0.022 * split(a * r * 2, t * 1.5, seed + 4, 0.16), fine = 0.004 * Math.sin(t * 40 + Math.sin(a * 5))
    let v = (sharp - raw) * (1 - e8) + (1.07 * side(8, a) ** 1.25 - hewn) * e8; v = v * (1 - e16) + (1.015 * side(16, a) ** 2.2 - hewn * 0.4 - fine) * e16; v = v * (1 - eR) + (0.97 + 0.085 * Math.exp(-((((s - 1) * L + 0.42) / 0.06) ** 4)) + 0.05 * Math.exp(-((((s - 1) * L + 0.28) / 0.028) ** 4)) + 0.1 * ease(clamp(((s - 1) * L + 0.17) / 0.02))) * eR; return r * v
  }
  const o = at(0, 0, 0), ax = at(1, 0, 0), ay = at(0, 1, 0), a2 = at(0, 0, 1), v = [ax, ay, a2].map((p) => p.map((q, k) => q - o[k])), flip = v[0][0] * (v[1][1] * v[2][2] - v[1][2] * v[2][1]) - v[0][1] * (v[1][0] * v[2][2] - v[1][2] * v[2][0]) + v[0][2] * (v[1][0] * v[2][1] - v[1][1] * v[2][0]) > 0
  const cut = rows - 1; for (const [j0, j1, sheet] of [[0, Math.round(cut * 0.27), 35], [Math.round(cut * 0.27), Math.round(cut * (1 - done)), 14], [Math.round(cut * (1 - done)), cut, 0]]) c.patch((_, __, i, j) => { const a = ((i % N) / N) * 2 * Math.PI, t = (L * (j0 + j)) / cut, q = R(a, t); return at(t, Math.sin(a) * q, Math.cos(a) * q) }, N, j1 - j0, mat, { flip, orn: sheet === 35 ? (i, j) => [seed * 0.3 + i / N, Math.min(0.998, 0.01 + (L * (j0 + j)) / cut / TILE[35][1]), 35, 1] : sheet ? (i, j) => [seed * 0.3 + (i / N) * Math.round(Math.max(1, (2 * Math.PI * r) / 6.4) * 4) / 4, 0.01 + Math.min(0.98, (L * (j0 + j)) / cut / 6.4), sheet, 1] : null })
  for (const [k, t] of [0, L].entries()) if (ends[k]) c.patch((_, __, i, j) => { const a = ((i % N) / N) * 2 * Math.PI, q = R(a, t) * [1, 0.6, 0.001][j], d = (k ? -1 : 1) * [0, 0.05, 0.06][j] * (k ? 0.3 : 1) * split(q * Math.sin(a), q * Math.cos(a), seed + 9, 0.4); return at(t + d, Math.sin(a) * q, Math.cos(a) * q) }, N, 2, mat, { flip: k ? flip : !flip })
}
/** Chips and spalls where the hammer has been: thin flakes with a broken rim, most of them small and a few as large as `big`, each lying a little aslant. where(u, v, k) -> [x, y, z] or null. */
export function chips(c, count, where, mat = basalt, seed = 0, big = 0.1) {
  for (let k = 0; k < count; k++) {
    const p = where(hash(seed + k * 1.31), hash(seed + k * 2.77), k); if (!p) continue
    const s = hash(k * 3.3 + seed), r = big * (0.13 + 0.87 * s ** 3.2), thick = r * (0.1 + 0.16 * hash(k * 5.1 + seed)), t = hash(k * 7.7 + seed) * 6.28, long = 0.5 + 0.45 * hash(k * 4.3 + seed), n = r > big * 0.3 ? 6 : 4, tilt = 0.22 * (hash(k * 6.1 + seed) - 0.3), C = Math.cos(t), N = Math.sin(t)
    const on = (i, m, up) => { const a = ((i % n) / n) * 6.283 + 0.5 * hash(k * 9 + (i % n)), q = r * m * (0.68 + 0.42 * hash(k * 11 + (i % n) * 3)), u = Math.cos(a) * q, v = Math.sin(a) * q * long; return [p[0] + u * C + v * N, p[1] + (up ? Math.max(0.002, thick + u * tilt) : -0.004), p[2] - u * N + v * C] }, inn = (i) => 0.74 + 0.22 * hash(k * 13 + (i % n))
    for (let i = 0; i < n; i++) c.quad(on(i + 1, 1, false), on(i, 1, false), on(i, inn(i), true), on(i + 1, inn(i + 1), true), mat)
    for (let i = 1; i < n - 1; i += 2) c.quad(on(0, inn(0), true), on(i + 2 > n - 1 ? 0 : i + 2, inn(i + 2 > n - 1 ? 0 : i + 2), true), on(i + 1, inn(i + 1), true), on(i, inn(i), true), mat)
  }
}
