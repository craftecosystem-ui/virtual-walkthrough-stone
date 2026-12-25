/**
 * The wall round the court: thirty-two faces between the star's points, thirty-six metres high. Below, a foot and one storey of niches; over it the openings of the Upper Walk
 * between two great eaves; then a storey of tall shrines, a quieter one of small niches, and at last the bare rock as it was found. No two faces have the same figures in the same places.
 */
import { FACES } from '../../../src/stone/world/atlas.ts'
import { outline } from '../../../src/stone/world/outline.ts'
import * as P from '../../../src/stone/world/plan.ts'

import { Face, bracket, finer, pilaster, shrineNiche, shut, sunk, trellis } from '../kit/face.mjs'
import { chhatri } from '../kit/balconies.mjs'
import { cusp } from '../kit/arches.mjs'
import { boulder } from './rim.mjs'
import { floor } from '../kit/floors.mjs'
import { lotus, pillar } from '../kit/pillars.mjs'
import { round, run, Way, worn } from '../kit/lines.mjs'
import { SEATED, STANDING_ONES, STORIES, figure, heightOf } from '../kit/scans.mjs'
import { ashlar, paving, sandstone } from '../kit/stone.mjs'
import { hash } from '../kit/vec.mjs'

const C1 = P.C1, UP = P.RING.up, R2 = Math.SQRT2
/** Heights of the storeys: over the foot, the first eave, the great eave, the tall shrines, the small niches, the last string of stone, where the rock begins. */
/** How fine the creepers are carved on this wall, which has some hundred of them: up to a hand over anybody's head. What is finer is on their sheet. */
const CLIMBING = { step: 0.024, error: 0.006, high: 3.1 }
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
  /* ---- foot: a plinth; elephants; over them horses led by grooms, bulls and lions between; a narrow row of geese; a lip. On either side of the court they walk towards the tower's bridge */
  const plain = (pts) => worn(pts, 0.008, 2), rows = [[[0, -0.03], [0.17, -0.03], [0.17, 0.115], [0.12, 0.135], [0.12, 0.15], [0.05, 0.155]], [[0.05, 0.495], [0.105, 0.5], [0.105, 0.522], [0.045, 0.53]], [[0.045, 0.79], [0.09, 0.795], [0.09, 0.808], [0.064, 0.82]], [[0.064, 0.945], [0.082, 0.95], [0.082, 0.985], [0, 1.02]]], BACK = -0.05
  const TUSKERS = [...Array(12).keys()].map((k) => `tusker-${k}`), OLD = [0, 1, 2, 3].map((k) => `angkor-${k}`), RIDERS = [...Array(12).keys()].map((k) => `rider-${k}`), WILD = [0, 1, 2, 3].flatMap((k) => [`bull-${k}`, `lion-${k}`]), wide = (n, tall) => { const { w, h } = heightOf(n); return (w * tall) / h }
  /** Who walks along `long` metres: of many orders drawn by lot the one that leaves the least bare stone. Nobody comes again before `rest` others have passed; every third or fourth is one of `odd`. */
  const train = (long, tall, most, odd, rest, seed, last) => {
    let best = null; for (let go = 0; go < 60 && !(best && best.left < 0.012); go++) {
      const who = [], seen = [...last]; let left = long, k = Math.floor(hash(seed * 3.1 + go) * 4), n = 0
      while (n++ < 60) { const from = (k++ % (hash(seed + go * 7 + n) < 0.5 ? 4 : 3) === 2 ? odd : most).filter((q) => !seen.slice(-rest).includes(q) && wide(q, tall) <= left); if (!from.length) break; const q = from[Math.floor(hash(seed * 1.7 + go * 13.3 + n * 5.9) * from.length)]; who.push(q); seen.push(q); left -= wide(q, tall) }
      if (!best || left < best.left) best = { who, left }
    }
    return best
  }
  const EL = [0.155, 0.495], HO = [0.53, 0.79], GE = [0.82, 0.945], level = (d, [y0, y1], n) => Array.from({ length: n + 1 }, (_, j) => [d, y0 + ((y1 - y0) * j) / n, 1, 0]), seen = { a: [], b: [] }
  for (const [A, B] of stretches(0, 1)) for (const [n, g] of ring.legs.entries()) {
    const a = Math.max(A, g.s), b = Math.min(B, g.s + g.l); if (b - a < 0.002) continue; const ends = [a === A, b === B], mirror = g.s > ring.legs[14].s && g.s < ring.legs[31].s - 1
    for (const [j, l] of rows.entries()) run(c, ring, plain(l), { from: a, to: b, step: 1.2, rough: j ? 0.004 : 0.01, seed: 1 + j, ends, back: BACK })
    for (const [y, d, most, odd, rest, last, thin] of [[EL, 0.05, TUSKERS, OLD, 6, 'a', 0.007], [HO, 0.045, RIDERS, WILD, 7, 'b', 0.006]]) {
      const { who, left } = train(b - a, y[1] - y[0], most, odd, rest, n * 7.7 + a, seen[last]), line = [[d, y[0] - 0.012, 1, 0], ...level(d, y, Math.round((y[1] - y[0]) / 0.028))], bare = level(d, y, 1); let s = a + left / 2; seen[last].push(...who)
      if (!who.length) { run(c, ring, bare, { from: a, to: b, ends, back: BACK }); continue }
      if (left > 0.004) { run(c, ring, bare, { from: a, to: s, ends: [ends[0], false], back: BACK }); run(c, ring, bare, { from: b - left / 2, to: b, ends: [false, ends[1]], back: BACK }) }
      for (const [i, name] of who.entries()) { const e = i === who.length - 1 && left <= 0.004 ? b : s + wide(name, y[1] - y[0]), first = i === 0 && left <= 0.004 ? a : s; run(c, ring, line, { from: first, to: e, step: 0.035, thin, ends: [i === 0 && left <= 0.004 && ends[0], i === who.length - 1 && left <= 0.004 && ends[1]], back: BACK, band: { name, y0: y[0] - 1e-6, y1: y[1] + 1e-6, at: -s, mirror, sink: 0.012 } }); s = e }
    }
    // a goose every sixteen centimetres, whole birds from corner to corner
    const bird = wide('geese-a', GE[1] - GE[0]) / 10, many = Math.max(1, Math.round((b - a) / bird)), step = (b - a) / many; for (let k = 0; k < many;) { const from = k ? 0 : Math.floor(hash(n * 2.9 + a) * 7), m = Math.min(many - k, 10 - from), s = a + k * step; run(c, ring, level(0.064, GE, 1), { from: s, to: k + m === many ? b : s + m * step, ends: [k === 0 && ends[0], k + m === many && ends[1]], back: BACK, band: { name: hash(n * 5.3 + k) < 0.5 ? 'geese-a' : 'geese-b', y0: GE[0] - 1e-6, y1: GE[1] + 1e-6, at: from * step - s, mirror, raise: 0, long: 10 * step } }); k += m }
  }
  around(4.86, 5.5, worn([[0, 4.86], [0.07, 4.9], [0.07, 4.95], [0.03, 4.97], [0.03, 5.33], [0.09, 5.36], [0.09, 5.43], [0, 5.48]], 0.014, 1), { step: 1.6, rough: 0.008, band: { name: 'scroll-c', y0: 4.975, y1: 5.325, raise: 0 } })
  /* ---- the first eave: a row of sitting figures, a rolled eave with its windows, a creeper under the walk's floor */
  around(S.first, S.open, finer(finer(worn([[0, S.first], [0.1, S.first + 0.02], [0.1, S.first + 0.36], [0.16, S.first + 0.38], [0.3, S.first + 0.36], [0.62, S.first + 0.3, 0.012], [0.64, S.first + 0.36, 0.012], [0.56, S.first + 0.62], [0.36, S.first + 0.84], [0.2, S.first + 0.9], [0.2, S.first + 0.96], [0.12, S.first + 0.98], [0.12, S.first + 1.24], [0.2, S.first + 1.27], [0.2, S.open], [0, S.open + 0.02]], 0.018, 1), S.first + 0.04, S.first + 0.34, 0.075), S.first + 0.4, S.first + 0.86, 0.12), { step: 0.22, rough: 0.01, band: [{ name: 'ganas', y0: S.first + 0.04, y1: S.first + 0.34 }, { name: 'cornice', y0: S.first + 0.38, y1: S.first + 0.88 }, { name: 'scroll-a', y0: S.first + 0.99, y1: S.first + 1.23, raise: 0 }], thin: 0.01 })
  /* ---- the great eave over the openings: it carries the shadow */
  around(S.great, S.tall, finer(finer(worn([[0, S.great], [0.14, S.great + 0.03], [0.14, S.great + 0.44], [0.24, S.great + 0.48], [0.5, S.great + 0.44], [1.02, S.great + 0.28, 0.015], [1.05, S.great + 0.36, 0.015], [0.92, S.great + 0.74], [0.6, S.great + 1.02], [0.34, S.great + 1.12], [0.34, S.great + 1.22], [0.2, S.great + 1.26], [0.2, S.great + 1.6], [0.32, S.great + 1.63], [0.32, S.tall - 0.03], [0, S.tall]], 0.022, 1), S.great + 0.05, S.great + 0.42, 0.12), S.great + 0.5, S.great + 1.05, 0.18), { step: 0.36, rough: 0.014, band: [{ name: 'ganas', y0: S.great + 0.05, y1: S.great + 0.42 }, { name: 'cornice', y0: S.great + 0.48, y1: S.great + 1.08 }, { name: 'scroll-b', y0: S.great + 1.27, y1: S.great + 1.59, raise: 0 }], thin: 0.02 })
  /* ---- two lighter lines above, and the last one before the rock */
  around(S.third - 0.7, S.third + 0.3, worn([[0, S.third - 0.7], [0.12, S.third - 0.66], [0.12, S.third - 0.3], [0.5, S.third - 0.42], [0.52, S.third - 0.32], [0.36, S.third - 0.04], [0.18, S.third + 0.04], [0.18, S.third + 0.2], [0, S.third + 0.24]], 0.02, 1), { step: 1.6, rough: 0.02, band: [{ name: 'scroll-c', y0: S.third - 0.64, y1: S.third - 0.32 }, { name: 'cornice', y0: S.third - 0.34, y1: S.third + 0.04, raise: 0 }] })
  around(S.last, S.rock, worn([[0, S.last], [0.1, S.last + 0.05], [0.34, S.last + 0.02], [0.36, S.last + 0.14], [0.2, S.last + 0.4], [0.24, S.last + 0.5], [0.24, S.last + 0.72], [0, S.rock]], 0.02, 1), { step: 0.9, rough: 0.035 })

  for (const f of faces) {
    const k = f.k, r = (n) => hash(k * 17.3 + n * 5.1), pick = (list, n) => list[Math.floor(hash((k * 7 + n * 13) % 211 + 3) * list.length)]
    for (const h of [f.lower, f.upper, f.bay, f.window]) if (h) f.hole(h[0] - (h[0] < 0.01 ? 1 : 0), h[2] - (h[2] < 0.01 ? 1 : 0), h[1] + (h[1] > f.l - 0.01 ? 1 : 0), h[3])
    /* ---- slits that let the day in on the turning stairs behind, each in a plain frame */
    for (const s of P.SLITS) { const x = s.at[0] - f.left[0], z = s.at[1] - f.left[1], q = x * f.R[0] + z * f.R[1]; if (Math.abs(x * f.F[0] + z * f.F[1]) > 0.02 || q < 0 || q > f.l) continue; f.hole(q - P.SLIT / 2, s.out[0], q + P.SLIT / 2, s.out[1]); sunk(c, f, q - P.SLIT / 2 - 0.03, s.out[0] - 0.03, q + P.SLIT / 2 + 0.03, s.out[1] + 0.03, 0, sandstone, { w: 0.06, out: 0.045 }) }
    /* ---- the storey one stands before: one shrine with a figure, or a story, between two pilasters */
    if (!f.map) {
      const free = [f.t(0.35), f.e(f.notch + 0.25)].sort((a, b) => a - b), mid = (free[0] + free[1]) / 2, half = (free[1] - free[0]) / 2, near = true
      const big = k % 8 === 3 && half > 2.9, sort = k % 4 === 3 ? 3 : [0, 1, 0, 0, 2, 0, 1, 0, 2, 0, 1][(k * 7) % 11]
      if (sort === 3 && half > 2.2) { // a story in a frame, as wide as somebody's two arms
        const w = big ? 2.55 : 1.9, y = big ? 1.62 : 1.75, d = 0.3, a = mid - w / 2, b = mid + w / 2; f.hole(a, y, b, y + w); shut(c, f, a, y, b, y + w, d); figure(c, STORIES[Math.floor(k / 4) % 4], f.at(mid, y, -d), f.R, f.F, w, sandstone, { fine: 0.024, error: 0.005 })
        c.quad(f.at(a, y, 0), f.at(a, y, -d), f.at(a, y + w, -d), f.at(a, y + w, 0), sandstone); c.quad(f.at(b, y, -d), f.at(b, y, 0), f.at(b, y + w, 0), f.at(b, y + w, -d), sandstone); c.quad(f.at(a, y, 0), f.at(b, y, 0), f.at(b, y, -d), f.at(a, y, -d), sandstone); c.quad(f.at(a, y + w, -d), f.at(b, y + w, -d), f.at(b, y + w, 0), f.at(a, y + w, 0), sandstone)
        for (const s of [-1, 1]) pilaster(c, f, mid + s * (w / 2 + 0.17), y - 0.1, y + w + 0.12, 0.26, 0.12, { kind: 1, seed: k + s, deep: true, points: CLIMBING })
        for (const [y0, y1, d1] of [[y - 0.42, y - 0.08, 0.2], [y + w + 0.1, y + w + 0.5, 0.26]]) run(c, f.round(mid - w / 2 - 0.42, mid + w / 2 + 0.42, 0), finer(worn([[0, y0], [d1 * 0.6, y0 + 0.02], [d1 * 0.6, y1 - 0.12], [d1, y1 - 0.09], [d1, y1], [0, y1]], 0.015, 2), y0 + 0.04, y1 - 0.13, 0.07), { step: 0.16, rough: 0.006, seed: k, ends: false, band: { name: y0 < y ? 'creeper' : 'scroll-a', y0: y0 + 0.03, y1: y1 - 0.12 }, thin: 0.008 })
      } else if (sort === 1) shrineNiche(c, f, mid, 1.62, 1.5, SEATED[(k * 5 + 1) % 8], { deep: 0.5, seed: k + 1, head: 'cusp', frame: 3, drawn: CLIMBING }) // somebody sitting, broad, in a border of creepers
      else if (sort === 2) for (const s of [-1, 1]) shrineNiche(c, f, mid + s * 0.86, 1.56 + 0.1 * r(s + 6), 0.8 + 0.08 * r(s + 8), STANDING_ONES[(k * 5 + 3 + s) % 8], { deep: 0.4, seed: k + s, head: s > 0 ? 'cusp' : 'flat', frame: s > 0 ? 2 : 0 }) // two side by side
      else shrineNiche(c, f, mid, 1.42, 0.96 + 0.16 * r(9), STANDING_ONES[(k * 5 + 2) % 8], { deep: 0.46, seed: k + 1, head: k % 3 ? 'cusp' : 'flat', frame: k % 8 < 4 ? 0 : 1 })
      // either side of it, smaller and flatter, an attendant in a frame of creepers; under the eave a belt of leaves
      const room = half - 0.75, side = big ? 2.3 : sort === 3 ? 1.9 : sort ? 1.95 : 1.55; if (room > side + 0.3) for (const s of [-1, 1]) { const q = mid + s * ((side - 0.35 + room) / 2 + 0.12), w = 0.72; figure(c, STANDING_ONES[(k * 3 + (s > 0 ? 5 : 1)) % 8], f.at(q, 1.75, 0.004), f.R, f.F, w, sandstone, { fine: 0.05, error: 0.012, deep: 0.8 }); for (const e of [-1, 1]) trellis(c, f, q + e * (w / 2 + 0.1), 1.7, 3.47, 0.13, sandstone, { seed: k * 3 + s + e / 2, edge: 0.018, points: CLIMBING }); run(c, f.round(q - w / 2 - 0.2, q + w / 2 + 0.2, 0), worn([[0, 3.46], [0.07, 3.5], [0.07, 3.6], [0.16, 3.68], [0.05, 3.86], [0, 3.88]], 0.014, 1), { step: 9, rough: 0.006, ends: false }); run(c, f.round(q - w / 2 - 0.2, q + w / 2 + 0.2, 0), worn([[0, 1.5], [0.1, 1.56], [0.1, 1.68], [0, 1.72]], 0.014, 1), { step: 9, rough: 0.006, ends: false }) }
      for (const s of [-1, 1]) { const w = 0.56 + 0.08 * r(s + 3), q = mid + s * (half - w / 2 - 0.05); pilaster(c, f, q, S.foot - 0.02, S.first + 0.04, w, 0.24, { kind: (k + (s > 0 ? 1 : 0)) % 3, seed: k * 3 + s, deep: true, points: CLIMBING, plant: 'tiers' }) }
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
    for (const [y0, y1] of [[0, 6.95], [6.95, 14.4], [14.4, 22.4], [22.4, S.rock]]) f.wall(c, y0, y1, ashlar, { step: 1.6, foot: y0, head: Math.max(y1, y0 + 6.4), disp: (q, h) => 0.035 * Math.max(0, Math.sin(q * 1.9 + h * 0.7 + k) * Math.sin(h * 1.7 + q * 0.6)) })
  }
  crown(c, H)
  for (const az of P.OPEN_POINTS) portal(c, az)
  prows(c, H)
}
/**
 * The crown: the brow of the mountain as the masons found it. Beds of the same sandstone run level round the whole court, each weathered back by itself and broken along its joints; the uppermost
 * stands out over the others, never twice as far, so that from below the sky meets no straight line. Loose blocks lie on the brow where the rock goes under the sand.
 */
function crown(c, H) {
  const S = RISE, N = faces.length, L = faces[0].l, per = N * L, NQ = 24, wrap = (x, n) => ((x % n) + n) % n
  const soft = (s, n, k) => { const x = (s / per) * n, a = Math.floor(x), t = x - a, u = t * t * (3 - 2 * t); return hash(wrap(a, n) * 7.3 + k) * (1 - u) + hash(wrap(a + 1, n) * 7.3 + k) * u }, step = (s, n, k) => { const x = (s / per) * n + 0.35 * soft(s, n, k + 9); return hash(wrap(Math.floor(x), n) * 5.9 + k) }
  const beds = [0.5, 1.15, 0.6, 1.5, 0.45, 0.95, 0.7], all = beds.reduce((a, b) => a + b), rows = []; let y = 0
  for (const [b, t] of beds.entries()) { rows.push([y + 0.03, b, 0.24], [y + t * 0.3, b, 0.05], [y + t * 0.72, b, 0], [y + t * 0.95, b, 0.07]); y += t }
  const back = (s, b, lip) => 0.05 + b * 0.075 + 0.42 * soft(s, 64, b * 31) + 0.34 * step(s, 150, b * 17 + 3) + 0.16 * step(s, 330, b * 23 + 5) + lip
  const inner = (f, i, d) => { const o = faces[wrap(f.k + (i ? 1 : -1), N)], p = f.xz(i ? f.l : 0), det = f.F[0] * o.F[1] - f.F[1] * o.F[0]; return [p[0] + (d * (o.F[1] - f.F[1])) / det, p[1] + (d * (f.F[0] - o.F[0])) / det] } // on the edge between two faces both stand back alike
  for (const f of faces) {
    const m = rows.length + 2, lies = (i, j) => {
      const s = (f.k + i / NQ) * L, q = (i / NQ) * f.l, end = i === 0 || i === NQ, foot = f.at(q, 0, 0), top = H(foot[0], foot[2]), y0 = S.rock - 0.12
      if (j === m) return [foot[0], top, foot[2]]
      const brow = j >= rows.length, [h, b, lip] = brow ? [all, beds.length, 0] : rows[j], cap = 0.12 + 0.55 * soft(s, 90, 71) + 0.3 * step(s, 210, 73), d = brow ? cap - (j === m - 1 ? 0.1 : 0) : j === 0 ? 0.08 : -back(s, b, lip)
      const y = brow ? top - (j === m - 1 ? 0.06 + 0.1 * soft(s, 170, 77) : 0.42 + 0.5 * soft(s, 120, 79)) : y0 + (h / all) * (top - 0.95 - y0) + (j ? 0.3 * (soft(s, 48, b * 13 + 1) - 0.5) * Math.sin((h / all) * Math.PI) : 0)
      const [x, z] = end ? inner(f, i, d) : f.xz(q, d); return [x, y, z]
    }
    // no bed dips under the edge of the one below it, or the rock would fold over there and show its back
    const cols = [...Array(NQ + 1)].map((_, i) => { const col = [...Array(m + 1)].map((_, j) => lies(i, j)); for (let j = 1; j < m; j++) col[j][1] = Math.min(col[m][1] - 0.012 * (m - j), Math.max(col[j][1], col[j - 1][1] + 0.012)); return col }), at = (i, j) => cols[i][j]
    c.patch((_, __, i, j) => at(i, j), NQ, m, ashlar, { orn: (i, j) => [((f.k + i / NQ) * L) / 6.4, 0.003 + 0.994 * Math.min(1, Math.max(0, (at(i, j)[1] - S.rock + 0.12) / Math.max(6.4, at(i, 0)[1] * 0 + H(...f.xz((i / NQ) * f.l)) - S.rock + 0.2))), 15, 1] })
    for (let i = 0; i < 4; i++) { const q = f.l * (0.08 + 0.84 * hash(f.k * 9 + i * 3)), e = -0.15 - 1.5 * hash(f.k * 5 + i * 7) ** 2, [x, z] = f.xz(q, e), t = 0.22 + 0.55 * hash(f.k * 3 + i * 11) ** 2; boulder(c, x, H(x, z) + t * 0.1, z, [t * 1.5, t * 0.7, t], f.k * 7 + i, ashlar, i, 9) }
  }
}
/** A door out of the court, through the rock at a point of the star: two dressed cheeks with somebody sitting in each, a cusped head hung in front, a carved beam round the corner above. */
function portal(c, az) {
  const { w, h } = P.portal(az), a = (az * Math.PI) / 180, D = [Math.sin(a), -Math.cos(a)], T = [Math.cos(a), Math.sin(a)], r0 = P.COURT.r - w / 2, r1 = Math.sqrt(P.RING.r0 ** 2 - (w / 2) ** 2), at = (r, q) => [C1[0] + D[0] * r + T[0] * q, C1[1] + D[1] * r + T[1] * q], big = w > 4, tip = at(P.COURT.r, 0), n = Math.round(az / 22.5)
  floor(c, [at(r0, -w / 2), tip, at(r0, w / 2), at(r1, w / 2), at(r1, -w / 2)], [], 0, paving); floor(c, [at(r0, -w / 2), ...(big ? [tip] : []), at(r0, w / 2), at(r1, w / 2), ...(h < P.RING.h - 0.01 ? [at(P.RING.r0 - 0.02, w / 4), at(P.RING.r0, 0), at(P.RING.r0 - 0.02, -w / 4)] : []), at(r1, -w / 2)], [], h, sandstone, -1) // under a lower head as far as the Ambulatory's round wall comes, or a slit would stay open over the middle; where both ceilings are one height, the other begins on the line across. Over the narrower doors it comes out as far as the arch: along the star's point it left a triangle of sky over the arch
  const m = at(r0 + 0.02, 0), wide = big ? 0.86 : 0.88; cusp(c, [m[0], 0, m[1]], T, [-D[0], -D[1]], w, h, w * wide, h - (big ? 2.05 : 1.45), 0.34, sandstone, { foils: big ? 9 : 7, rim: sandstone, both: true, y0: 2.4 })
  for (const s of [-1, 1]) {
    const f = s < 0 ? new Face(at(r0, -w / 2), at(r1, -w / 2)) : new Face(at(r1, w / 2), at(r0, w / 2)), long = f.l, mid = long / 2 + (s < 0 ? 0.1 : -0.1)
    shrineNiche(c, f, mid, 1.3, big ? 1.15 : 0.95, SEATED[(n * 2 + (s > 0 ? 1 : 0)) % 8], { deep: 0.34, gable: false, head: 'flat', seed: n * 2 + s, near: true, fine: 0.03 }); for (const e of [0.24, long - 0.24]) pilaster(c, f, e, 0, h, 0.4, 0.1, { kind: n % 3, seed: n + s, deep: true, points: CLIMBING, plant: 'tiers' })
    run(c, new Way([f.xz(long), f.xz(0)]), worn([[0, 0], [0.09, 0], [0.09, 0.3], [0.05, 0.36], [0.05, 0.62], [0.08, 0.66], [0, 0.74]], 0.015, 1), { step: 1.2, rough: 0.01, seed: n, ends: false, band: { name: 'creeper', y0: 0.36, y1: 0.62, raise: 0 } })
    run(c, new Way([f.xz(long), f.xz(0)]), worn([[0, h - 0.95], [0.07, h - 0.92], [0.07, h - 0.5], [0.14, h - 0.44], [0.14, h - 0.1], [0.04, h]], 0.015, 1), { step: 1.2, rough: 0.008, seed: n, ends: false, band: { name: 'scroll-b', y0: h - 0.91, y1: h - 0.51, raise: 0 } })
    f.wall(c, 0, h, sandstone, { step: 2 })
  }
  // the beam above, bent round the corner with the wall
  for (const g of ring.legs) { const f = g.face; if (f.point !== az) continue; const e = f.notch + 0.42, [q0, q1] = f.right ? [f.l - e, f.l] : [0, e], y = h + 0.02, t = Math.min(0.85, RISE.first - h - 0.04); if (t > 0.3) run(c, ring, finer(worn([[0, y], [0.2, y + 0.02], [0.2, y + t * 0.62], [0.3, y + t * 0.7], [0.3, y + t * 0.9], [0, y + t]], 0.016, 1), y + 0.05, y + t * 0.6, 0.07), { from: g.s + g.l - q1, to: g.s + g.l - q0, step: 0.16, rough: 0.008, thin: 0.008, band: { name: n % 2 ? 'ganas' : 'scroll-a', y0: y + 0.04, y1: y + t * 0.61 } }) }
}
/** On each prow a kiosk on the great eave, half in the wall, and one on the brow of the rock where nobody stands. */
function prows(c, H) {
  for (let az = 11.25, i = 0; az < 360; az += 22.5, i++) { const a = (az * Math.PI) / 180, D = [Math.sin(a), -Math.cos(a)], at = (r) => [C1[0] + D[0] * r, C1[1] + D[1] * r], [x, z] = at(38.2), y = H(x, z); if (i % 2 === 0) chhatri(c, x, y - 0.35, z, 1.15, sandstone, sandstone) }
  for (const [x, z] of P.PORTAL) { pillar(c, x, z, 8.2, 0.56, sandstone, 1); c.lathe(x, z, [[1.064, 8.2], [0.5, 8.21], [0.002, 8.21]], 16, sandstone, { flat: true, step: 0, rad: (q) => 1 / Math.max(Math.abs(Math.cos(q)), Math.abs(Math.sin(q))) }) /* closed above: from the Upper Walk one looks down on it */; lotus(c, x, 8.2, z, 0.8, sandstone) }
}

