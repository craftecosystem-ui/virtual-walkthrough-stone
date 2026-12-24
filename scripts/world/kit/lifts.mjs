/**
 * The face of a quarry that was worked in order: from the roof down, one long even lift under the other, each left standing out a little further than the one
 * above, with the halves of the wedge holes along its edge. Where the pick finished the face it shows long slanting strokes, where a block was broken off it is
 * rough, where it was sawn it is smooth; here and there a crack that was in the rock before anybody came.
 */
import { proud, TILE } from '../pillar.mjs'
import { wedged } from './quarry.mjs'
import { sandstone } from './stone.mjs'
import { hash } from './vec.mjs'

const PICK = 28, BROKEN = [32, 33], SAWN = 14, E = 0.014, BAND = 0.2
const soft = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** Rock that broke: broad shells and flats, each tilted its own way. 0 to about 1. */
const broken = (a, b, k, size) => { const i = Math.floor(a / size), j = Math.floor(b / size); let near = 9, v = 0; for (let x = i - 1; x <= i + 1; x++) for (let y = j - 1; y <= j + 1; y++) { const h = hash(x * 7.13 + y * 3.71 + k), g = hash(h * 91.7 + 1), p = a / size - x - h, q = b / size - y - g, l = p * p + q * q * 1.5; if (l < near) { near = l; v = 0.5 + 0.7 * (hash(h * 13 + 2) - 0.5) + (h - 0.5) * p * 1.2 + (g - 0.5) * q * 1.2 } } return Math.min(1.1, Math.max(0, v)) }
/** Lines across a stretch: every one that must be met, and between them none further apart than `gap`. */
const lines = (from, to, fixed, gap) => { const on = [from, to, ...fixed].filter((v) => v >= from - 1e-9 && v <= to + 1e-9).sort((x, y) => x - y).filter((v, k, l) => !k || v - l[k - 1] > 1e-4), out = [on[0]]; for (let k = 1; k < on.length; k++) { const n = Math.max(1, Math.round((on[k] - on[k - 1]) / gap)); for (let q = 1; q <= n; q++) out.push(on[k - 1] + ((on[k] - on[k - 1]) * q) / n) } return out }
const handed = (S, a, b) => { const o = S(a, b, 0), u = S(a + 0.1, b, 0).map((v, k) => v - o[k]), v = S(a, b + 0.1, 0).map((x, k) => x - o[k]), w = S(a, b, 0.1).map((x, k) => x - o[k]); return (u[1] * v[2] - u[2] * v[1]) * w[0] + (u[2] * v[0] - u[0] * v[2]) * w[1] + (u[0] * v[1] - u[1] * v[0]) * w[2] < 0 }

/**
 * f: the surface (surface.mjs). at: the heights where one lift ends and the next begins, from b0 to b1; back: how far each lift lies behind the surface.
 * long: about how long one man's stretch is, after which the finish changes; finish(r, k): 'pick' | 'broken' | 'sawn'. pockets: wedge holes along the lifts' upper
 * edges. free: blocks half freed [a0, b0, a1, b1, wide]: a trench cut round them on both sides and above; the block itself keeps its place. One that begins at the floor is a pillar: its foot is still in the rock. cracks: [a, lean] through the whole
 * face. holes: [a0, b0, a1, b1] left open. still: ends that keep their place. most: as deep as anything may go. Nothing stands proud of the surface.
 */
export function lifts(f, a0, b0, a1, b1, { at = [b0, b1], back = [0], long = 7, finish = null, pockets = true, free = [], cracks = [], holes = [], still = [false, false], border = false, step = 0.17, coarse = 0.34, high = 5, most = 0.46, rough = 0.15, seed = 1, mat = sandstone } = {}) {
  const n = at.length - 1, flip = handed(f.S, a0, b0), cut = Array.from({ length: n }, (_, r) => { const out = [a0]; let v = a0, i = 0; while (a1 - v > long * 1.4) { v += long * (0.75 + 0.5 * hash(seed * 3.1 + r * 17 + i++ * 5)); out.push(v) } out.push(a1); return out })
  const kind = (r, k) => finish?.(r, k) ?? ((h) => (h < 0.56 ? 'pick' : h < 0.86 ? 'broken' : 'sawn'))(hash(seed * 1.7 + r * 5.9 + k * 3.3)), base = (r) => -Math.min(most, back[Math.min(r, back.length - 1)])
  const from = holes.flatMap((h) => [h[0], h[2]]), trench = free.flatMap(([p, , q, , w]) => [p - w - E, p - w + E, p - E, p + E, q - E, q + E, q + w - E, q + w + E]), rift = cracks.flatMap(([a]) => [a - 0.03, a, a + 0.03])
  const lift = (b) => { let r = 0; while (r < n - 1 && b > at[r + 1] + 1e-9) r++; return r }
  // a crack leans, and the lines of the net lean with it, dying out a stride to either side
  const lean = (a, b) => { let x = a; for (const [c, s] of cracks) x += Math.max(0, 1 - Math.abs(a - c) / 1.5) * (s * (b - (b0 + b1) / 2) + 0.05 * Math.sin(b * 2.3 + c) + 0.03 * Math.sin(b * 5.9 + c * 2)); return Math.min(a1, Math.max(a0, x)) }
  // where one finish meets the next the edge is as ragged as the break; round a block that is being freed nothing is straight
  const jag = (a, b, r) => { let x = 0; for (const c of cut[r].slice(1, -1)) if (Math.abs(a - c) < 0.6) x += (1 - Math.abs(a - c) / 0.6) * 0.34 * (hash(Math.round(b * 5.9) * 3.1 + c) - 0.5) * soft(0.05, 0.3, b - at[r]) * soft(0.05, 0.3, at[r + 1] - BAND - b); return x * soft(0, 0.35, away(a, b)) }
  const uneven = (a, b, r) => { let x = a, y = b; for (const [p, q, u, v, w] of free) { const m = Math.min(1, Math.max(0, Math.min(a - p + w + 0.5, u + w + 0.5 - a) / 0.5)) * soft(0, 0.3, b - at[r]) * soft(0, 0.3, at[r + 1] - BAND - b) * soft(0, 0.35, away(a, b)); x += 0.045 * m * (Math.sin(b * 5.3 + p) + 0.7 * Math.sin(b * 11.7 + a * 2)); y += 0.035 * m * (Math.sin(a * 6.1 + q) + 0.6 * Math.sin(a * 13.3 + v)) } return [x, y] }
  const away = (a, b) => { let m = Math.min(still[0] || border ? a - a0 : 9, still[1] || border ? a1 - a : 9, border ? Math.min(b - b0, b1 - b) : 9); for (const h of holes) m = Math.min(m, Math.hypot(Math.max(h[0] - a, a - h[2], 0), Math.max(h[1] - b, b - h[3], 0))); return Math.max(0, m) }
  // what lies on stretch k of lift r: its sheet, and where on it the stretch begins. Broken rock is the measured rock of sheets 32 and 33, and the net follows it
  const skin = (r, k) => { const way = kind(r, k), t = hash(seed * 2.3 + r * 7.9 + k), sheet = way === 'pick' ? PICK : way === 'broken' ? BROKEN[Math.floor(hash(seed * 4.1 + r * 3.7 + k * 1.9) * 2)] : SAWN, [w, h] = TILE[sheet], mirror = way === 'pick' && hash(seed + r * 1.9) > 0.5 ? -1 : 1, v0 = t * Math.max(0, 1 - (at[r + 1] - at[r]) / h); return { way, sheet, on: (a, b) => [(mirror * a) / w + t * 3, Math.min(0.998, Math.max(0.002, v0 + (b - at[r]) / h))], turn: mirror } }
  const holed = (r) => pockets && r < n - 1 && base(r + 1) < base(r) - 0.05
  const D = (a, b, r) => {
    const c = cut[r]; let k = 0; while (k < c.length - 2 && a > c[k + 1]) k++
    const way = kind(r, k), other = Math.min(1, k > 0 ? (a - c[k]) / 0.2 : 1, k < c.length - 2 ? (c[k + 1] - a) / 0.2 : 1), edge = holed(r) ? soft(0, 0.3, at[r + 1] - BAND - b) : soft(0, 0.12, at[r + 1] - b), foot = soft(-0.05, 0.25, b - at[r])
    let d = base(r) - soft(0, 1, other) * edge * (way === 'broken' ? Math.min(rough, Math.max(0, -proud(skin(r, k).sheet, ...skin(r, k).on(a, b), 0.07)) * (0.4 + 0.6 * foot)) : way === 'pick' ? 0.022 * (1 + Math.sin(a * 0.9 + r * 2 + seed) * Math.sin(b * 1.4 + k)) : 0.004)
    for (const [p, q, u, v, w] of free) { const inside = q >= 0.1 && a > p && a < u && b < v, near = a > p - w && a < u + w && b < v + w && b > q - 1e-6; if (inside && b > q - 1e-6) d = Math.max(d, -0.02 - 0.05 * broken(a, b, seed + 50, 0.7)); else if (near) d = -(q < 0.1 ? 0.12 + (most - 0.12) * soft(b0 + 0.25, b0 + 1.05, b) : most) + 0.07 * broken(a, b, seed + 9, 0.3) } // round a pillar the trench is not down to its foot yet
    for (const [c0] of cracks) if (Math.abs(a - c0) < 0.01) d -= 0.08 * edge; else if (a > c0 && a < c0 + 1.2) d -= 0.028 * edge * (1 - (a - c0) / 1.2)
    const m = away(a, b); return Math.max(-most, -0.7 * m, d) * Math.min(1, m / 0.05) // near an edge never deeper than it is far from it, or two faces would cut through one another
  }
  const open = (a, b) => holes.some((h) => a > h[0] && a < h[2] && b > h[1] && b < h[3])
  for (let r = 0; r < n; r++) {
    const lo = at[r], hi = at[r + 1], band = holed(r), top = band ? hi - BAND : hi, tall = free.flatMap(([, q, , v, w]) => [q, v - E, v + E, v + w - E, v + w + E]).filter((v) => v > lo && v < top), gap = lo - b0 > high ? coarse : step
    const us = lines(a0, a1, [...from, ...trench, ...rift, ...cut[r]], gap), vs = lines(lo, top, [...holes.flatMap((h) => [h[1], h[3]]).filter((v) => v > lo && v < top), ...tall], gap)
    // each stretch shows a part of its sheet of its own
    for (let k = 0; k + 1 < cut[r].length; k++) {
      const i0 = us.findIndex((v) => v >= cut[r][k] - 1e-5), i1 = us.findIndex((v) => v >= cut[r][k + 1] - 1e-5), { sheet, on, turn } = skin(r, k)
      const p = (i, j) => { const u = us[i0 + i], v = vs[j]; const [a, b] = uneven(lean(u, v) + jag(u, v, r), v, r); return [a, b, D(u, v, r)] }
      f.c.patch((_, __, i, j) => f.S(...p(i, j)), i1 - i0, vs.length - 1, mat, { flip, skip: (i, j) => open((us[i0 + i] + us[i0 + i + 1]) / 2, (vs[j] + vs[j + 1]) / 2), orn: (i, j) => { return [...on(us[i0 + i], vs[j]), sheet, (flip ? -1 : 1) * turn] } })
    }
    // the step between this lift and the next: its edge with what is left of the wedge holes, or worn; and behind it up to where the next one begins
    if (r === n - 1) continue
    if (!band) { f.c.patch((_, v, i) => { const u = us[i], a = lean(u, hi), d0 = D(u, hi, r), d1 = D(u, hi, r + 1); return f.S(a, hi, d0 + (d1 - d0) * v) }, us.length - 1, 1, mat, { flip, skip: (i) => open((us[i] + us[i + 1]) / 2, hi) || Math.abs(D(us[i], hi, r) - D(us[i], hi, r + 1)) + Math.abs(D(us[i + 1], hi, r) - D(us[i + 1], hi, r + 1)) < 1e-6 }); continue }
    const stop = [a0, a1, ...holes.filter((h) => h[1] < hi && h[3] > hi - BAND).flatMap((h) => [h[0], h[2]]), ...free.filter((q) => q[1] < hi && q[3] + q[4] > hi - BAND).flatMap(([p, , q, , w]) => [p - w - E, q + w + E])].sort((x, y) => x - y)
    for (let i = 1; i < stop.length; i++) { const [p, q] = [stop[i - 1], stop[i]], m = (p + q) / 2; if (q - p < 0.02) continue; const inside = free.some(([x, y, X, Y, w]) => m > x - w && m < X + w && hi > y && hi - BAND < Y + w)
      if (open(m, hi - 0.05)) continue; if (inside) { const at_ = us.filter((u) => u >= p - 1e-6 && u <= q + 1e-6); f.c.patch((_, v, i_) => f.S(at_[i_], hi - BAND + BAND * v, D(at_[i_], hi - BAND + BAND * v, r)), at_.length - 1, 1, mat, { flip }); f.c.patch((_, v, i_) => { const d0 = D(at_[i_], hi, r), d1 = D(at_[i_], hi, r + 1); return f.S(at_[i_], hi, d0 + (d1 - d0) * v) }, at_.length - 1, 1, mat, { flip }); continue }
      f.c.patch((u, v) => { const x = p + (q - p) * u, y = hi - BAND - 0.03 + 0.06 * v; return f.S(x, y, Math.max(-0.7 * away(x, hi - BAND), base(r)) - 0.006) }, Math.max(2, Math.round((q - p) / step)), 1, mat, { flip }) // a strip behind the joint: the points of the one do not lie on those of the other
      // and behind the whole edge a plate, for near a corner or an opening the points of the edge do not lie on those of the net
      { const m = Math.max(2, Math.round((q - p) / 0.25)); f.c.patch((u, v) => { const x = p + (q - p) * u, y = hi - BAND - 0.12 + (BAND + 0.11) * v; return f.S(x, y, Math.max(-0.7 * away(x, y), base(r)) - Math.min(0.075, 0.02 + 0.2 * away(x, y))) }, m, 3, mat, { flip }) }
      { const m = Math.max(2, Math.round((q - p) / 0.17)); f.c.patch((u, v) => { const x = p + (q - p) * u, y = hi - 0.05 + 0.1 * v; return f.S(x, y, Math.min(D(x, hi, r + 1), D(x, y, y > hi ? r + 1 : r)) - 0.014) }, m, 2, mat, { flip }) } // and one behind the foot of the lift above
      // its shelf goes no further in at a corner than the lift above, or it comes out round it
      const step_ = (a) => Math.max(-0.7 * away(a, hi), base(r)) - Math.max(-0.7 * away(a, hi), base(r + 1))
      wedged(f.c, (a, b, d) => f.S(a, b, d + Math.max(-0.7 * away(a, b), base(r))), p, q, hi, { mat, seed: seed + r, band: BAND, ledge: (a) => Math.min(1, Math.max(0, (step_(a) - 0.01) / 0.07)), back: (a) => { const s = (b) => Math.max(-0.7 * away(a, hi), b); return Math.max(0.02, s(base(r)) - s(base(r + 1) - rough) + Math.min(0.12, 0.03 + 0.3 * Math.max(0, away(a, hi) - 0.3))) } }) }
  }
}

/** A pillar on the way out of the rock: a trench has been cut round it down to its foot; its head is finished, its shaft fluted as far as the masons came, below that it is squared, and at the bottom still the raw block. a: middle, b0 to b1, r: half its thickness, sunk: how far its middle lies in. */
export function emerging(f, a, b0, b1, r, sunk, mat = sandstone) {
  const T = b1 - b0, head = [[0.74, 0.86], [0.755, 0.93], [0.775, 0.93], [0.79, 0.8], [0.82, 0.8], [0.85, 0.96], [0.885, 1.06], [0.915, 0.98], [0.93, 0.84], [0.935, 1.1], [1, 1.12]], rows = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.29, 0.3, 0.34, 0.39, 0.44, 0.47, 0.48, 0.52, 0.56, 0.6, 0.64, 0.68, 0.72], ys = [...rows, ...head.map((q) => q[0])], n = 64, flip = handed(f.S, a, b0)
  const sq = (t) => 1 / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))), oct = (t) => { const q = ((t % (Math.PI / 4)) + Math.PI / 4) % (Math.PI / 4) - Math.PI / 8; return 0.96 / Math.cos(q) }
  const R = (t, y) => { if (y < 0.295) return Math.min(1.25, sq(t)) * (1.02 + 0.09 * broken(t * 1.6, y * T, 5, 0.42) - 0.06); if (y < 0.475) return oct(t) * (0.95 + 0.02 * broken(t * 2, y * T, 8, 0.3)); if (y <= 0.73) { const deep = 0.055 * soft(0.475, 0.62, y); return 0.88 - deep * Math.abs(Math.cos(t * 8)) ** 0.7 } const k = head.findIndex((q) => Math.abs(q[0] - y) < 1e-6), v = head[k][1]; return k > 8 ? v * Math.min(1.22, sq(t)) : k > 4 && k < 8 ? v * (1 - 0.05 * Math.abs(Math.sin(t * 8))) : v }
  f.c.patch((u, _, i, j) => { const t = (i / n) * 2 * Math.PI, q = r * R(t, ys[j]); return f.S(a - q * Math.sin(t), b0 + ys[j] * T, -sunk - q * Math.cos(t)) }, n, ys.length - 1, mat, { flip, orn: (i, j) => [(i / n) * 0.7, Math.min(0.99, (ys[j] * T) / 3.3), ys[j] < 0.29 ? PICK : SAWN, 1] })
}
