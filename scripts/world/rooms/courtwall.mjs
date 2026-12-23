/**
 * The wall round the court: thirty-two faces between the star's points, thirty-six metres high. Below, a foot and one storey of niches; over it the openings of the Upper Walk
 * between two great eaves; then a storey of tall shrines, a quieter one of small niches, and at last the bare rock as it was found. No two faces have the same figures in the same places.
 */
import { FACES } from '../../../src/stone/world/atlas.ts'
import { outline } from '../../../src/stone/world/outline.ts'
import * as P from '../../../src/stone/world/plan.ts'

import { Face, bracket, finer, pilaster, shrineNiche } from '../kit/face.mjs'
import { round, run, Way, worn } from '../kit/lines.mjs'
import { SEATED, STANDING_ONES, STORIES, figure } from '../kit/scans.mjs'
import { ashlar, sandstone } from '../kit/stone.mjs'
import { crag, hash } from '../kit/vec.mjs'

const C1 = P.C1, UP = P.RING.up, R2 = Math.SQRT2
/** Heights of the storeys: over the foot, the first eave, the great eave, the tall shrines, the small niches, the last string of stone, where the rock begins. */
export const RISE = { foot: 1.02, first: 6.55, open: 7.86, great: 13.45, tall: 15.2, third: 22.6, last: 27.9, rock: 28.7 }
/** The faces, each with what the plan opens in it. `door`: the end at a point of the star, where doors below and balconies above cut the corner off. */
export const faces = (() => {
  const q = outline({ k: 'star', c: C1, r: P.COURT.r, turns: P.COURT.turns }).rings()[0], n = q.length
  return q.map((a, k) => { // k even: a is a point; sunwise, so the air is to the right hand and the reader sees a at the left
    const b = q[(k + 1) % n], f = new Face(a, b); if ((f.F[0] * (C1[0] - a[0]) + f.F[1] * (C1[1] - a[1])) < 0) throw new Error('a face looks into the rock')
    const point = (Math.floor((k + 1) / 2) * 22.5) % 360, fold = (k * 11.25 + 5.625 - (k * 11.25 + 5.625) % 22.5 + 11.25) % 360, side = k % 2 ? 1 : -1 // where the face lies from the fold
    const shut = P.COURT.shut.includes(point), p = P.portal(point), notch = shut ? 0 : p.w / R2, right = k % 2 === 1
    f.point = point; f.fold = fold; f.k = k; f.right = right; /** metres from the point of the star, or from the fold's prow, to a place on the face */ f.e = (e) => (right ? f.l - e : e); f.t = (t) => (right ? t : f.l - t); f.shut = shut; f.notch = notch
    const span = (u, v) => [Math.min(u, v), Math.max(u, v)]
    f.lower = shut ? null : [...span(f.e(0), f.e(notch)), 0, p.h]; f.upper = shut ? null : [...span(f.e(0), f.e(notch)), UP, UP + p.up]
    if (P.FOLDS.includes(fold)) f.bay = [...span(f.t(0), f.t(f.l * (point % 90 === 0 ? 0.42 : 0.62))), UP, UP + 5]
    const w = P.WINDOWS.find((w) => w.id === `window-${fold}-${side < 0 ? 'w' : 'e'}`); if (w) f.window = [...span(f.t(f.l * 0.38), f.t(f.l * 0.66)), UP, UP + 4]
    f.map = FACES.some((g) => { const m = f.at(f.l / 2, 0); return Math.hypot(m[0] - g.x, m[2] - g.z) < 0.5 })
    return f
  })
})()
/** The foot of all the walls as one way about the court, the air to the left hand. */
const ring = new Way([...outline({ k: 'star', c: C1, r: P.COURT.r, turns: P.COURT.turns }).rings()[0]].reverse(), true)
const gap = (list, long) => { const o = []; let s = 0; for (const [a, b] of [...list].sort((p, q) => p[0] - q[0])) { if (a - s > 0.05) o.push([s, a]); s = Math.max(s, b) } if (long - s > 0.05) o.push([s, long]); return o }
/** The free stretches of the ring at a height: on its legs, in metres from the ring's beginning. */
const stretches = (y0, y1) => { const cut = []; for (const g of ring.legs) { const f = faces.find((f) => Math.hypot(f.left[0] - g.b[0], f.left[1] - g.b[1]) < 0.01 && Math.hypot(f.xz(f.l)[0] - g.a[0], f.xz(f.l)[1] - g.a[1]) < 0.01); g.face = f; for (const h of [f.lower, f.upper, f.bay, f.window]) if (h && h[2] < y1 && h[3] > y0) cut.push([g.s + g.l - h[1], g.s + g.l - h[0]]) } return gap(cut, ring.long) }

export function walls(c, H) {
  const around = (y0, y1, line, o = {}) => { for (const [a, b] of stretches(y0, y1)) run(c, ring, line, { from: a, to: b, ...o }) }
  const S = RISE
  /* ---- foot: a plinth, a round, a band of blocks, a lip */
  around(0, 1, finer(worn([[0, 0], [0.15, 0], [0.15, 0.2], [0.11, 0.24], ...round(0.06, 0.34, 0.09, -80, 80, 4), [0.04, 0.45], [0.07, 0.47], [0.07, 0.86], [0.13, 0.89], [0.13, 0.97], [0, 1.02]], 0.02, 2), 0.48, 0.85, 0.06), { step: 0.16, rough: 0.012, band: { name: 'blocks', y0: 0.48, y1: 0.85 }, thin: 0.004 })
  /* ---- the first eave: a row of sitting figures, a rolled eave with its windows, a creeper under the walk's floor */
  around(S.first, S.open, finer(finer(finer(worn([[0, S.first], [0.1, S.first + 0.02], [0.1, S.first + 0.36], [0.16, S.first + 0.38], [0.3, S.first + 0.36], [0.62, S.first + 0.3, 0.012], [0.64, S.first + 0.36, 0.012], [0.56, S.first + 0.62], [0.36, S.first + 0.84], [0.2, S.first + 0.9], [0.2, S.first + 0.96], [0.12, S.first + 0.98], [0.12, S.first + 1.24], [0.2, S.first + 1.27], [0.2, S.open], [0, S.open + 0.02]], 0.018, 2), S.first + 0.04, S.first + 0.34, 0.05), S.first + 0.4, S.first + 0.86, 0.06), S.first + 1.0, S.first + 1.22, 0.05), { step: 0.14, rough: 0.01, band: [{ name: 'ganas', y0: S.first + 0.04, y1: S.first + 0.34 }, { name: 'cornice', y0: S.first + 0.38, y1: S.first + 0.88 }, { name: 'scroll-a', y0: S.first + 0.99, y1: S.first + 1.23 }], thin: 0.006 })
  /* ---- the great eave over the openings: it carries the shadow */
  around(S.great, S.tall, finer(finer(worn([[0, S.great], [0.14, S.great + 0.03], [0.14, S.great + 0.44], [0.24, S.great + 0.48], [0.5, S.great + 0.44], [1.02, S.great + 0.28, 0.015], [1.05, S.great + 0.36, 0.015], [0.92, S.great + 0.74], [0.6, S.great + 1.02], [0.34, S.great + 1.12], [0.34, S.great + 1.22], [0.2, S.great + 1.26], [0.2, S.great + 1.6], [0.32, S.great + 1.63], [0.32, S.tall - 0.03], [0, S.tall]], 0.022, 2), S.great + 0.05, S.great + 0.42, 0.09), S.great + 0.5, S.great + 1.05, 0.12), { step: 0.24, rough: 0.012, band: [{ name: 'ganas', y0: S.great + 0.05, y1: S.great + 0.42 }, { name: 'cornice', y0: S.great + 0.48, y1: S.great + 1.08 }, { name: 'scroll-b', y0: S.great + 1.27, y1: S.great + 1.59 }], thin: 0.012 })
  /* ---- two lighter lines above, and the last one before the rock */
  around(S.third - 0.7, S.third + 0.3, worn([[0, S.third - 0.7], [0.12, S.third - 0.66], [0.12, S.third - 0.3], [0.5, S.third - 0.42], [0.52, S.third - 0.32], [0.36, S.third - 0.04], [0.18, S.third + 0.04], [0.18, S.third + 0.2], [0, S.third + 0.24]], 0.02, 1), { step: 0.9, rough: 0.02, band: [{ name: 'scroll-c', y0: S.third - 0.64, y1: S.third - 0.32 }, { name: 'cornice', y0: S.third - 0.34, y1: S.third + 0.04, raise: 0 }] })
  around(S.last, S.rock, worn([[0, S.last], [0.1, S.last + 0.05], [0.34, S.last + 0.02], [0.36, S.last + 0.14], [0.2, S.last + 0.4], [0.24, S.last + 0.5], [0.24, S.last + 0.72], [0, S.rock]], 0.02, 1), { step: 0.9, rough: 0.035 })

  for (const f of faces) {
    const k = f.k, r = (n) => hash(k * 17.3 + n * 5.1), pick = (list, n) => list[Math.floor(hash((k * 7 + n * 13) % 211 + 3) * list.length)]
    for (const h of [f.lower, f.upper, f.bay, f.window]) if (h) f.hole(h[0] - (h[0] < 0.01 ? 1 : 0), h[2] - (h[2] < 0.01 ? 1 : 0), h[1] + (h[1] > f.l - 0.01 ? 1 : 0), h[3])
    /* ---- the storey one stands before: one shrine with a figure, or a story, between two pilasters */
    if (!f.map) {
      const free = [f.t(0.35), f.e(f.notch + 0.25)].sort((a, b) => a - b), mid = (free[0] + free[1]) / 2, half = (free[1] - free[0]) / 2, near = true
      if (k % 4 === 3 && half > 2.2) { // a story in a frame, as wide as somebody's two arms
        const w = 1.9, y = 1.75, d = 0.3, a = mid - w / 2, b = mid + w / 2; f.hole(a, y, b, y + w); figure(c, STORIES[Math.floor(k / 4) % 4], f.at(mid, y, -d), f.R, f.F, w, sandstone, { fine: 0.024, error: 0.005 })
        c.quad(f.at(a, y, 0), f.at(a, y, -d), f.at(a, y + w, -d), f.at(a, y + w, 0), sandstone); c.quad(f.at(b, y, -d), f.at(b, y, 0), f.at(b, y + w, 0), f.at(b, y + w, -d), sandstone); c.quad(f.at(a, y, 0), f.at(b, y, 0), f.at(b, y, -d), f.at(a, y, -d), sandstone); c.quad(f.at(a, y + w, -d), f.at(b, y + w, -d), f.at(b, y + w, 0), f.at(a, y + w, 0), sandstone)
        for (const s of [-1, 1]) pilaster(c, f, mid + s * (w / 2 + 0.17), y - 0.1, y + w + 0.12, 0.26, 0.12, { kind: 1, seed: k + s })
        for (const [y0, y1, d1] of [[y - 0.42, y - 0.08, 0.2], [y + w + 0.1, y + w + 0.5, 0.26]]) run(c, f.round(mid - w / 2 - 0.42, mid + w / 2 + 0.42, 0), finer(worn([[0, y0], [d1 * 0.6, y0 + 0.02], [d1 * 0.6, y1 - 0.12], [d1, y1 - 0.09], [d1, y1], [0, y1]], 0.015, 2), y0 + 0.04, y1 - 0.13, 0.05), { step: 0.12, rough: 0.006, seed: k, ends: false, band: { name: y0 < y ? 'creeper' : 'scroll-a', y0: y0 + 0.03, y1: y1 - 0.12 }, thin: 0.004 })
      } else shrineNiche(c, f, mid, 1.5, 1.02, STANDING_ONES[(k * 5 + 2) % 8], { deep: 0.46, seed: k + 1, head: k % 3 ? 'cusp' : 'flat' })
      for (const s of [-1, 1]) { const w = 0.56 + 0.08 * r(s + 3), q = mid + s * (half - w / 2 - 0.05); pilaster(c, f, q, S.foot - 0.02, S.first + 0.04, w, 0.24, { kind: (k + (s > 0 ? 1 : 0)) % 3, seed: k * 3 + s }) }
    }
    /* ---- beside the openings of the walk: a post at each free edge, and where the wall is whole a pair of slim figures */
    { const cut = [f.upper, f.bay, f.window].filter(Boolean).map((h) => [h[0], h[1]]); for (const [i, [a, b]] of gap(cut, f.l).entries()) {
      const w = b - a; if (w < 0.5) continue; const post = Math.min(0.42, w * 0.3); for (const s of w > 1.1 ? [-1, 1] : [0]) pilaster(c, f, s ? (s < 0 ? a + post / 2 + 0.08 : b - post / 2 - 0.08) : (a + b) / 2, S.open + 0.02, S.great + 0.04, post, 0.18, { kind: (k + i) % 3, seed: k + i * 5 + s })
      if (w > 2) { const n = Math.max(1, Math.floor((w - 1.1) / 1.9)); for (let j = 0; j < n; j++) shrineNiche(c, f, a + ((j + 0.5) / n) * w, UP + 0.75, 0.86, STANDING_ONES[(k * 3 + j + 5) % 8], { deep: 0.4, seed: k + j, near: false, fine: 0.034, error: 0.009, head: j % 2 ? 'flat' : 'cusp' }) } } }
    /* ---- brackets under the great eave */
    for (let i = 0; i < 10; i++) bracket(c, f, 0.5 + (i * (f.l - 1)) / 9, S.great + 0.42, 0.1, 0.72, 0.6, { near: false })
    /* ---- the tall shrines: three kinds of face in turn, never two alike side by side */
    const kind = [0, 1, 2, 0, 2, 1][(k + Math.floor(k / 6)) % 6], y = S.tall + 0.85, m = f.l / 2, far = { near: false }
    if (kind === 0) { shrineNiche(c, f, m, y, 1.75, pick(STANDING_ONES, 1), { ...far, deep: 0.8, seed: k, fine: 0.055, error: 0.014 }); for (const s of [-1, 1]) shrineNiche(c, f, m + s * 3.15, y + 0.5, 0.95, pick(STANDING_ONES, 3 + s), { ...far, deep: 0.55, seed: k + s, head: 'flat', fine: 0.05 }) }
    else if (kind === 1) for (const s of [-1, 1]) shrineNiche(c, f, m + s * 2.15, y + 0.2, 1.4, pick(STANDING_ONES, 6 + s), { ...far, deep: 0.7, seed: k + s, head: s > 0 ? 'cusp' : 'flat', fine: 0.05, error: 0.014 })
    else { const w = 2.5, d = 0.42, a = m - w / 2, b = m + w / 2, y1 = y + 0.35; f.hole(a, y1, b, y1 + w); figure(c, pick(STORIES, 9), f.at(m, y1, -d), f.R, f.F, w, sandstone, { fine: 0.05, error: 0.012 }); c.quad(f.at(a, y1, 0), f.at(a, y1, -d), f.at(a, y1 + w, -d), f.at(a, y1 + w, 0), sandstone); c.quad(f.at(b, y1, -d), f.at(b, y1, 0), f.at(b, y1 + w, 0), f.at(b, y1 + w, -d), sandstone); c.quad(f.at(a, y1, 0), f.at(b, y1, 0), f.at(b, y1, -d), f.at(a, y1, -d), sandstone); c.quad(f.at(a, y1 + w, -d), f.at(b, y1 + w, -d), f.at(b, y1 + w, 0), f.at(a, y1 + w, 0), sandstone)
      for (const s of [-1, 1]) { pilaster(c, f, m + s * (w / 2 + 0.2), y1 - 0.1, y1 + w + 0.1, 0.3, 0.16, far); shrineNiche(c, f, m + s * 3.35, y + 0.6, 0.85, pick(STANDING_ONES, 12 + s), { ...far, deep: 0.5, seed: k + s, fine: 0.05 }) } run(c, f.round(m - w / 2 - 0.5, m + w / 2 + 0.5, 0), worn([[0, y1 - 0.36], [0.2, y1 - 0.3], [0.2, y1 - 0.08], [0, y1 - 0.06]], 0.015, 1), { step: 9, ends: false }); run(c, f.round(m - w / 2 - 0.6, m + w / 2 + 0.6, 0), worn([[0, y1 + w + 0.1], [0.44, y1 + w], [0.46, y1 + w + 0.1], [0.2, y1 + w + 0.36], [0.2, y1 + w + 0.5], [0, y1 + w + 0.55]], 0.015, 1), { step: 9, ends: false }) }
    for (const s of [-1, 1]) pilaster(c, f, m + s * (m - 0.42), S.tall - 0.02, S.third - 0.66, 0.5, 0.26, { kind: k % 3, near: false }); for (const s of kind === 1 ? [0] : [-1, 1]) pilaster(c, f, m + s * 2.12, S.tall - 0.02, S.third - 0.66, 0.36, 0.2, { kind: (k + 1) % 3, near: false })
    /* ---- the quiet storey: two or three small figures, and room between them */
    const few = 1 + (k % 3); for (let i = 0; i < few; i++) { const q = m + (i - (few - 1) / 2) * (few === 3 ? 2.9 : 3.8); shrineNiche(c, f, q, S.third + 1.05 + 0.25 * r(i), 1.0 + 0.2 * r(i + 4), pick(SEATED, 20 + i), { ...far, deep: 0.45, seed: k + i, gable: k % 2 === 0, head: 'flat', fine: 0.06, error: 0.018 }) }
    /* ---- the wall between, and the rock above it: tool marks first, then as it broke */
    f.wall(c, 0, S.rock, ashlar, { step: 1.6, disp: (q, h) => 0.035 * Math.max(0, Math.sin(q * 1.9 + h * 0.7 + k) * Math.sin(h * 1.7 + q * 0.6)) })
    const wild = crag(1), nq = 9, ny = 8, tops = [...Array(nq + 1)].map((_, i) => { const p = f.at((i / nq) * f.l, 0, -0.05); return H(p[0], p[2]) })
    c.patch((u, v, i, j) => { const q = u * f.l, h = S.rock - 0.1 + v * (Math.max(S.rock + 0.3, tops[i]) - S.rock + 0.1), end = i === 0 || i === nq, e = j === 0 ? 0 : (0.25 + 0.75 * wild(q + k * 9.8, 12 + v * 9)) * Math.min(1, v * 3) * (end ? 0.35 : 1) * (j === ny ? 0.2 : 1); return f.at(q, h, 0.12 - e * 0.9) }, nq, ny, 0)
  }
  return ring
}

