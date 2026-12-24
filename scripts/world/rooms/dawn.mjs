/**
 * The Court of the Morning: a moon of water round the eastern side of the hall. Its outer wall, which has the low sun first, is a wall of small shrines in three storeys, no two bays alike,
 * with a great one at every fourth; in its middle a long sill for three friezes. The drum of the hall across the water stays plain, so that its two pierced windows and its door are what one sees.
 */
import * as P from '../../../src/stone/world/plan.ts'
import { kudu } from '../kit/doors.mjs'
import { bracket, eave, finer, house, pilaster, shrineNiche } from '../kit/face.mjs'
import { round, run, worn } from '../kit/lines.mjs'
import { court, frames, medal, pedestal, rock, trough } from '../kit/open.mjs'
import { bowl } from '../kit/pillars.mjs'
import { climb, SEATED, STANDING_ONES, STORIES, vine } from '../kit/scans.mjs'
import { frame } from '../kit/screens.mjs'
import { ashlar, granite, marble, sandstone } from '../kit/stone.mjs'
import { hash } from '../kit/vec.mjs'

const [cx, cz] = P.CH, J = P.JALI, TOP = 10.7, S = P.FRIEZE_SILL, far = { near: false }
export function carve(Z) {
  const c = Z.dawn.mapped(), on = (r, a) => [cx + r * Math.sin((a * Math.PI) / 180), cz - r * Math.cos((a * Math.PI) / 180)], R = P.HALL.r + 3
  // the hall is the sun of this court: from its foot the rays go out over the floor, a straight one and a flickering one in turn, each a dart of red stone in a pale edge, the longest to the water
  const ray = (a, k, m) => { const wavy = k % 2, r0 = 31.05 + m * 1.6, r1 = (wavy ? 35.4 : 36.9) - m * (wavy ? 14 : 7), w = (wavy ? 0.42 : 0.5) - m, n = wavy ? 12 : 1, side = (g) => [...Array(n)].map((_, i) => { const t = i / n, r = r0 + (r1 - r0) * t, d = g * w * (1 - t) ** (wavy ? 0.8 : 1) + (wavy ? 0.13 * Math.sin((r - 31.05) * 2.16) * Math.min(1, (r - 31.05) * 1.15) : 0); return on(r, a + ((d / r) * 180) / Math.PI) }); return [...side(-1), on(r1, a), ...side(1).reverse()] }
  const rays = [...Array(29)].map((_, k) => { const a = 48 + k * 3; return { p: ray(a, k, 0), mat: marble, in: [{ p: ray(a, k, 0.07), mat: k % 2 ? sandstone : granite }] } }), band = (r0, r1, m = 0) => { const n = 60, l = (r) => [...Array(n + 1)].map((_, i) => on(r, 46 + m + ((88 - 2 * m) * i) / n)); return [...l(r1), ...l(r0).reverse()] }
  trough(c, P.WATERS.find((q) => q.id === 'dawn'), 1 /* the stone the plan's steps are of */); const { W } = court(c, 'dawn', { inlays: [...rays, { p: band(30.62, 30.92), mat: marble, in: [{ p: band(30.7, 30.84, 0.15), mat: granite }] }], y1: TOP, piece: 3.05, marks: [{ at: on(50, 90), w: 5.6, sill: true }, ...P.JALIS.filter((j) => j.az > 0).map((j) => ({ at: on(R, j.az), w: 2 * J.half + 1.1, jali: j }))] })
  const drum = (f) => Math.hypot(f.mid[0] - cx, f.mid[1] - cz) < R + 1.5, outer = (f) => !drum(f), n = W.pieces.length
  let k = 0; for (const f of W.pieces) { f.k = k++; f.great = outer(f) && !f.gap && !f.sill && f.l > 2.7 && f.k % 4 === 1 }
  /* the drum: a high foot, a field of dressed stone, one frieze and an eave */
  W.around(c, finer(worn([[0, -0.03], [0.24, -0.03], [0.24, 0.3], ...round(0.12, 0.5, 0.13, -80, 80, 4), [0.1, 0.68], [0.14, 0.7], [0.14, 1.16], [0.23, 1.19], [0.23, 1.3], [0, 1.36]], 0.02, 1), 0.71, 1.15, 0.1), { only: drum, step: 0.45, rough: 0.014, thin: 0.012, band: { name: 'ganas', y0: 0.705, y1: 1.155, raise: 0.8 } })
  W.around(c, worn([[0, 7.1], [0.14, 7.14], [0.14, 7.24], [0.08, 7.28], [0.08, 8.0], [0.22, 8.08], [0.95, 7.92], [1.5, 7.55, 0.014], [1.54, 7.65, 0.014], [1.36, 7.86], [0.9, 8.3], [0.4, 8.54], [0.4, 8.68], [0.2, 8.74], [0.2, 9.2], [0.3, 9.24], [0.3, 9.36], [0, 9.42]], 0.02, 1), { only: drum, step: 0.8, rough: 0.012, band: [{ name: 'scroll-a', y0: 7.29, y1: 7.98, raise: 0.6 }, { name: 'cornice', y0: 7.88, y1: 8.52, raise: 0 }, { name: 'creeper', y0: 8.75, y1: 9.19, raise: 0 }] })
  /* the wall of shrines: a foot, two strings, a cornice; a great shrine breaks through the lower string */
  W.around(c, finer(worn([[0, -0.03], [0.2, -0.03], [0.2, 0.24], ...round(0.09, 0.4, 0.11, -80, 80, 3), [0.08, 0.54], [0.1, 0.56], [0.1, 0.84], [0.15, 0.87], [0.15, 0.95], [0, 1.0]], 0.018, 1), 0.57, 0.83, 0.09), { only: outer, step: 0.5, rough: 0.014, thin: 0.012, band: { name: 'blocks', y0: 0.565, y1: 0.835, raise: 0.6 } })
  W.around(c, worn([[0, 4.62], [0.12, 4.65], [0.12, 4.95], [0.22, 5.0], [0.34, 5.02], [0.34, 5.14], [0.12, 5.22], [0, 5.24]], 0.016, 1), { only: (f) => outer(f) && !f.great, step: 1, rough: 0.01, band: { name: 'creeper', y0: 4.66, y1: 4.94, raise: 0 } })
  W.around(c, worn([[0, 7.55], [0.12, 7.58], [0.12, 7.84], [0.2, 7.88], [0.3, 7.9], [0.3, 8.0], [0.1, 8.06], [0, 8.08]], 0.016, 1), { only: outer, step: 1, rough: 0.01, band: { name: 'scroll-c', y0: 7.59, y1: 7.83, raise: 0 } })
  W.around(c, finer(worn([[0, 9.7], [0.14, 9.73], [0.14, 10.08], [0.32, 10.14], [0.62, 10.08], [0.66, 10.2], [0.5, 10.36], [0.3, 10.46], [0.3, TOP - 0.06], [0, TOP]], 0.018, 1), 9.74, 10.07, 0.11), { only: outer, step: 0.55, rough: 0.012, thin: 0.012, band: { name: 'ganas', y0: 9.735, y1: 10.075, raise: 0.8 } })
  for (const f of W.pieces) {
    const { k, l } = f, m = l / 2, next = W.pieces[(f.i + 1) % n], q = l - 0.02
    if (drum(f)) {
      if (!f.gap && !next.gap && !f.last && !next.jali) { pedestal(c, f, q, 1.36, 0.5 + 0.24, 0.37, { seed: k }); pilaster(c, f, q, 1.34, 7.12, 0.5, 0.17, { kind: 2, seed: k, soft: true, deep: true }) }
      if (f.jali) { const a = m - J.half, b = m + J.half; f.hole(a, J.y0, b, J.y1); frame(c, f, a, b, J.y0, J.y1, { seed: k, band: 'scroll-a' }); eave(c, f, a - 0.5, b + 0.5, J.y1 + 0.75, 0.7, { seed: k }); kudu(c, f, m, J.y1 + 0.86, 0.42, { seed: k, name: SEATED[k % 8] }) }
      // the broad stones of the drum: suns that rise from one bay to the next, and between them tall creepers
      if (!f.gap && !f.jali && l > 2) { if (k % 2) { medal(c, f, m, 4.4, 0.82, k, sandstone); for (const s of [-1, 1]) climb(c, f, m + s * 1.12, 1.7, 6.8, 0.26, 0, sandstone, { seed: k * 3 + s }) } else { climb(c, f, m, 1.7, 6.8, 0.46, 0, sandstone, { seed: k / 4, plant: 'crossed' }); for (const s of [-1, 1]) climb(c, f, m + s * Math.min(0.85, m - 0.6), 1.7, 6.8, 0.3, 0, sandstone, { seed: k * 3 + s }) } }
      if (!f.gap && l > 1.4) for (const [i, s] of [0.55, l - 0.55].entries()) if (!f.jali) bracket(c, f, s, 7.95, 0.08, 0.8, 0.5, { near: i === 0 })
      continue
    }
    if (!f.gap && !next.gap && !f.sill && !next.sill) for (const [y0, y1] of [[0.98, 4.66], [5.22, 7.58], [8.06, 9.74]]) { if (y1 < 5 && (f.great || next.great)) continue; pilaster(c, f, q, y0, y1, y0 < 2 ? 0.4 : 0.32, y0 < 2 ? 0.2 : 0.15, { kind: (k + (y0 > 6 ? 1 : 0)) % 3, seed: k, near: y0 < 5 }) }
    if (f.gap) { if (f.top < 5) for (const s of [-1, 0, 1]) kudu(c, f, m + s * 1.02, 8.06, s ? 0.42 : 0.62, { ...far, seed: k + s, name: s ? null : SEATED[k % 8] }); continue }
    if (f.sill) { sill(c, f, m); continue }
    if (l < 1.5) continue
    if (f.great) great(c, f, m, k); else if (l > 2.1) { shrineNiche(c, f, m, 1.34, 0.98, STANDING_ONES[(k * 3 + 1) % 8], { deep: 0.46, seed: k, frame: k % 3 ? 2 : 1, head: k % 2 ? 'cusp' : 'flat' }); for (const s of [-1, 1]) vine(c, f, m + s * 0.98, 1.3, 4.3, 0.2, 0, s > 0 ? 'vine-a' : 'vine-b', sandstone, hash(k + s)) } else shrineNiche(c, f, m, 1.5, 0.72, SEATED[(k * 5) % 8], { deep: 0.36, seed: k, frame: 1 })
    // second storey: houses for one, for two, for three
    if (!f.great) { const g = Math.min(l > 2.4 ? 1 + ((k * 7) % 3) : 1, 3), w = Math.min([0.95, 0.72, 0.52][g - 1], (l - 0.5) / g / 1.52); for (let i = 0; i < g; i++) shrineNiche(c, f, m + (i - (g - 1) / 2) * (l - 0.5) / g, 5.62 + (i % 2) * 0.012, w, SEATED[(k * 3 + i * 2) % 8], { ...far, fore: (i % 2) * 0.03 /* where two eaves meet, one stands before the other */, deep: 0.34, seed: k + i, gable: false, head: 'flat', fine: 0.036, error: 0.01 }) }
    // third: horseshoe windows, and little houses between them
    const three = k % 2; for (const s of [-1, 0, 1]) { if (Math.abs(s) * 1.0 > m - 0.45) continue; if ((s === 0) === !!three) kudu(c, f, m + s * 0.95, 8.06, s ? 0.4 : 0.56, { ...far, seed: k * 3 + s, name: s ? null : SEATED[(k * 5 + 3) % 8] }); else { const [x, z] = f.xz(m + s * 0.95, 0.03), wide = s ? 0.45 : 0.54; f.block(c, m + s * 0.95 - wide, 7.83, m + s * 0.95 + wide, 8.085, 0.36, sandstone, { r: 0.03, step: 1 }); house(c, x, z, 8.06, 0.74, f.F, s ? 1 : 1.25) } }
  }
  frames(c, W, (d) => { const o = d.a === 'dawn' ? d.b : d.a; return { hall: { k: 6, big: 1.35, crown: 1, lord: 'uma' }, ring: { k: 2, crown: 2, lord: 'ganesha-h' }, ante: { k: 5, crown: 0, lord: 'earth' }, colossus: { k: 3, crown: 1, lord: 'teacher', into: 0.03 } }[o] })
  P.DAWN_BOWLS.forEach((b) => bowl(c, b, sandstone)); W.walls(c, ashlar)
  const high = (s) => { const p = W.place(s); return Math.hypot(p[0] - cx, p[1] - cz) < R + 1.5 ? 9.4 : TOP - 0.02 }; rock(c, W, { from: high, seed: 11, wild: () => 0.8 })
  c.sector = (x, y, z) => Math.floor((Math.atan2(x - cx, -(z - cz)) * 180) / Math.PI / 24) + (Math.hypot(x - cx, z - cz) < 38 ? 10 : 0)
}
/** One shrine over two storeys: a tall niche between posts, an eave, and on it a tower of three roofs that grow smaller. */
function great(c, f, m, k) {
  const top = shrineNiche(c, f, m, 1.3, 1.42, STANDING_ONES[(k * 5 + 3) % 8], { deep: 0.62, seed: k, gable: false, head: 'cusp' })
  for (const s of [-1, 1]) pilaster(c, f, m + s * 1.24, 0.98, top - 0.05, 0.3, 0.26, { kind: 1, seed: k + s })
  eave(c, f, m - 1.45, m + 1.45, top + 0.36, 0.85, { seed: k }); let y = top + 0.5
  for (const [i, u] of [1.16, 0.86, 0.56].entries()) { const t = 0.52 - i * 0.07, d = 0.42 - i * 0.07; run(c, f.round(m - u, m + u, 0), worn([[0, y - 0.03], [d, y], [d, y + t * 0.42], [d + 0.08, y + t * 0.46], [d + 0.1, y + t * 0.6], [d - 0.05, y + t * 0.86], [d - 0.12, y + t], [0, y + t]], 0.012, 1), { step: 0.6, rough: 0.006, ends: false, seed: k + i, band: { name: 'creeper', y0: y + 0.01, y1: y + t * 0.41, raise: 0 } }); if (i === 0) for (const s of [-1, 1]) kudu(c, f, m + s * 0.98, y + t - 0.04, 0.22, { seed: k + s }); y += t }
  if (y < 7.2) kudu(c, f, m, y - 0.03, Math.min(0.34, (7.45 - y) / 2.3), { seed: k })
}
/** The long sill in the middle: three friezes stand on it under one deep eave, and stories are told over them. */
function sill(c, f, m) {
  const h = S.half + 0.12, y = S.y; for (const [o, d, a, b] of [[h, 0.3, y - 0.14, y - 0.002], [h - 0.07, 0.24, y - 0.36, y - 0.14]]) f.block(c, m - o, a, m + o, b, d, sandstone, { r: 0.018, step: 0.5, seed: 4 })
  for (const s of [-1.5, -0.5, 0.5, 1.5]) bracket(c, f, m + s, y - 0.36, 0.09, 0.2, 0.3)
  for (const s of [-1, 1]) { pilaster(c, f, m + s * (h + 0.3), 0.98, 2.62, 0.34, 0.3, { kind: 1, seed: 8 + s }); vine(c, f, m + s * (h + 0.62), 1.3, 4.4, 0.2, 0, s > 0 ? 'vine-a' : 'vine-b', sandstone, 0.3) }
  run(c, f.round(m - h - 0.5, m + h + 0.5, 0), worn([[0, 2.58], [0.34, 2.6], [0.34, 2.86], [0.4, 2.9], [0.4, 2.98], [0, 3.02]], 0.014, 1), { step: 0.8, rough: 0.006, ends: false, band: { name: 'scroll-b', y0: 2.62, y1: 2.85, raise: 0 } }); eave(c, f, m - h - 0.55, m + h + 0.55, 3.38, 0.75, { seed: 6 })
  for (const s of [-1, 0, 1]) kudu(c, f, m + s * 1.42, 3.52, s ? 0.42 : 0.48, { seed: s + 4, name: s ? null : 'teacher' })
  for (const [i, s] of [-1.5, 0, 1.5].entries()) shrineNiche(c, f, m + s, 5.6, 1.2, STORIES[i], { ...far, fore: (i % 2) * 0.03, deep: 0.3, seed: i + 3, gable: false, head: 'flat', fine: 0.04, error: 0.01 })
  for (const s of [-1.9, -0.95, 0, 0.95, 1.9]) kudu(c, f, m + s, 8.06, s ? 0.4 : 0.56, { ...far, seed: s * 2 + 9, name: s ? null : 'yogini' })
}
