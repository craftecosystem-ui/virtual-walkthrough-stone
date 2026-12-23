/**
 * The Court of the Moon: the same crescent of water on the evening side, and its opposite. Pale stone, one long eave, and round the whole drum of the hall a wall of pierced screens, four of
 * them open and the others cut against shadow, so that the hall behind it glows through at dusk. The outer wall says little: broad smooth fields, a lotus here, one standing figure there.
 */
import * as P from '../../../src/stone/world/plan.ts'
import { finer, pilaster, shrineNiche, shut } from '../kit/face.mjs'
import { round, run, worn } from '../kit/lines.mjs'
import { court, frames, rock } from '../kit/open.mjs'
import { vine } from '../kit/scans.mjs'
import { frame, reveal, screen } from '../kit/screens.mjs'
import { limestone, marble, paving } from '../kit/stone.mjs'
import { hash } from '../kit/vec.mjs'

const [cx, cz] = P.CH, J = P.JALI, mat = limestone, TOP = 7.9, HIGH = 9.4, ROW = { y0: J.y0, y1: J.y1, eave: 6.75 }
export function carve(Z) {
  const c = Z.moon.mapped(), on = (r, a) => [cx + r * Math.sin((a * Math.PI) / 180), cz - r * Math.cos((a * Math.PI) / 180)], R = P.HALL.r + 3
  const { W } = court(c, 'moon', { y1: HIGH, piece: 3.35, stone: marble, line: paving, bench: mat, marks: P.JALIS.filter((j) => j.az < 0).map((j) => ({ at: on(R, j.az), w: 2 * J.half + 0.5, jali: j })) })
  const drum = (f) => Math.hypot(f.mid[0] - cx, f.mid[1] - cz) < R + 1.5, outer = (f) => !drum(f), n = W.pieces.length
  /* the drum: a smooth foot, screens from post to post, a beam and one long eave over all of them */
  W.around(c, worn([[0, -0.03], [0.26, -0.03], [0.26, 0.36], [0.2, 0.42], [0.2, 0.98], [0.26, 1.04], [0.26, 1.16], [0.12, 1.26], [0, 1.28]], 0.022, 1), { only: drum, mat, step: 1, rough: 0.012, band: { name: 'creeper', y0: 0.5, y1: 0.9, raise: 0 } })
  W.around(c, finer(worn([[0, 6.0], [0.2, 6.04], [0.2, 6.16], [0.14, 6.2], [0.14, 6.62], [0.3, 6.7], [1.15, 6.5], [1.85, 6.05, 0.014], [1.9, 6.15, 0.014], [1.7, 6.38], [1.1, 6.92], [0.5, 7.22], [0.5, 7.36], [0.24, 7.42], [0.24, 7.72], [0, 7.8]], 0.02, 1), 6.21, 6.61, 0.12), { only: drum, mat, step: 0.5, rough: 0.012, thin: 0.012, band: [{ name: 'scroll-a', y0: 6.205, y1: 6.615, raise: 0.6 }, { name: 'cornice', y0: 6.4, y1: 7.2, raise: 0 }] })
  W.around(c, worn([[0, 9.05], [0.12, 9.1], [0.18, 9.22], [0.12, 9.34], [0, 9.4]], 0.018, 1), { only: drum, mat, step: 1.4, rough: 0.02 })
  /* the outer wall: a broad foot, one string of creepers, a low cornice */
  W.around(c, worn([[0, -0.03], [0.22, -0.03], [0.22, 0.3], ...round(0.1, 0.48, 0.12, -80, 80, 4), [0.06, 0.64], [0, 0.7]], 0.02, 1), { only: outer, mat, step: 1, rough: 0.012 })
  W.around(c, finer(worn([[0, 6.3], [0.1, 6.33], [0.1, 6.42], [0.05, 6.46], [0.05, 7.0], [0.16, 7.06], [0.5, 7.04], [0.86, 6.86, 0.014], [0.9, 6.96, 0.014], [0.72, 7.2], [0.34, 7.44], [0.34, 7.62], [0.14, 7.68], [0.14, TOP - 0.05], [0, TOP]], 0.018, 1), 6.47, 6.99, 0.12), { only: outer, mat, step: 0.5, rough: 0.012, thin: 0.012, band: { name: 'scroll-c', y0: 6.465, y1: 6.995, raise: 0.6 } })
  for (const f of W.pieces) {
    const k = f.i, { l } = f, m = l / 2, next = W.pieces[(k + 1) % n], q = l - 0.02
    if (drum(f)) {
      if (!f.gap && !next.gap && !(f.last && f.corner1)) pilaster(c, f, q, 1.26, 6.04, 0.3, 0.2, { kind: k % 3, seed: k, mat })
      if (f.gap || l < 1.4) continue
      if (f.jali) { const a = m - J.half, b = m + J.half; f.hole(a, J.y0, b, J.y1); frame(c, f, a, b, J.y0, J.y1, { seed: k, mat, w: 0.3 }); reveal(c, f, a, b, J.y0, J.y1, 2.96, mat); continue }
      const h = Math.min(J.half, m - 0.42), a = m - h, b = m + h, deep = 0.42; f.hole(a, ROW.y0, b, ROW.y1); shut(c, f, a, ROW.y0, b, ROW.y1, deep); reveal(c, f, a, b, ROW.y0, ROW.y1, deep, mat); c.quad(f.at(a, ROW.y0, -deep), f.at(b, ROW.y0, -deep), f.at(b, ROW.y1, -deep), f.at(a, ROW.y1, -deep), mat)
      // three screens in one frame at every second place, one great one at the others
      if (k % 2) screen(c, f, a, b, ROW.y0, ROW.y1, -0.2, { pitch: 0.62, bar: 0.15, deep: 0.13, mat }); else { const y = ROW.y0 + 1.5; f.block(c, a, y, b, y + 0.2, -0.04, mat, { r: 0.012, step: 0.8 }); screen(c, f, a, b, ROW.y0, y, -0.2, { pitch: 0.42, bar: 0.11, deep: 0.13, mat }); screen(c, f, a, b, y + 0.2, ROW.y1, -0.2, { pitch: 0.7, bar: 0.17, deep: 0.13, mat }) }
      frame(c, f, a, b, ROW.y0, ROW.y1, { seed: k, mat, w: 0.24, band: k % 2 ? 'creeper' : 'scroll-b' }); continue
    }
    if (f.gap) continue
    if (!next.gap && !(f.last && f.corner1)) { pilaster(c, f, q, 0.68, 6.34, 0.46, 0.14, { kind: 2, seed: k, mat }) }
    if (l < 2.4) continue
    if (k % 5 === 2) { shrineNiche(c, f, m, 1.35, 1.25, ['half', 'mother', 'dancer-g', 'harihara', 'vishnu'][(k * 3) % 5], { deep: 0.7, seed: k, mat, frame: 3, head: 'flat' }); continue }
    // a smooth field sunk by a hand between two creepers, and in its middle a lotus as wide as one's arms
    const a = 0.62, b = l - 0.62, y0 = 1.3, y1 = 5.7; for (const [i, [w, d]] of [[0, 0.09], [0.16, 0.05]].entries()) { const o = { r: 0.012, step: 1, seed: k + i }; f.block(c, a + w, y0 + w, a + w + 0.16, y1 - w, d, mat, o); f.block(c, b - w - 0.16, y0 + w, b - w, y1 - w, d, mat, o); f.block(c, a + w, y1 - w - 0.16, b - w, y1 - w, d + 0.004, mat, o); f.block(c, a + w, y0 + w, b - w, y0 + w + 0.16, d + 0.004, mat, o) }
    if (k % 5 === 0 || k % 5 === 4) medal(c, f, m, 3.7, k % 5 ? 0.72 : 0.92, k); else for (const s of [-1, 1]) vine(c, f, m + s * 0.42, 1.8, 5.2, 0.26, 0, s > 0 ? 'vine-a' : 'vine-b', mat, hash(k + s))
  }
  frames(c, W, (d) => { const o = d.a === 'moon' ? d.b : d.a; return { mat, near: true, ...{ hall: { k: 7, big: 1.3, crown: 9, lord: 'uma' }, ring: { k: 0, crown: 9, lord: 'yogini' }, dome: { k: 4, crown: 0, lord: 'teacher' }, star: { k: 1, crown: 1, lord: 'earth' } }[o] } })
  W.walls(c, mat)
  rock(c, W, { from: HIGH - 0.02, seed: 23, wild: () => 0.7 })
  c.sector = (x, y, z) => Math.floor((Math.atan2(cx - x, -(z - cz)) * 180) / Math.PI / 24) + (Math.hypot(x - cx, z - cz) < 38 ? 10 : 0)
}
/** An open lotus on the wall: three rounds of petals, each lying over the next. */
export function medal(c, f, q, y, r, seed = 1, stone = mat) {
  c.patch((u, v) => { const a = Math.PI * 2 * u; return f.at(q + Math.sin(a) * r * [1.18, 1.14, 1.06, 1.03][Math.round(v * 3)], y + Math.cos(a) * r * [1.18, 1.14, 1.06, 1.03][Math.round(v * 3)], [-0.01, 0.07, 0.07, 0.01][Math.round(v * 3)]) }, 48, 3, stone, { flip: true })
  for (const [i, [a0, a1, d, n]] of [[0.62, 1, 0.02, 12], [0.34, 0.7, 0.055, 12], [0.12, 0.42, 0.09, 8]].entries()) for (let k = 0; k < n; k++) { const mid = ((k + (i % 2) / 2 + (seed % 3) / 3) / n) * 2 * Math.PI, half = Math.PI / n; c.patch((u, v) => { const t = v, s = (u - 0.5) * 2, w = Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.78)) ** 0.6 * 0.96, a = mid + s * half * w, R = r * (a0 + (a1 - a0) * t); return f.at(q + Math.sin(a) * R, y + Math.cos(a) * R, d + 0.075 * r * (1 - s * s) * (0.5 + t * 0.5) - (t === 1 ? 0.03 : 0)) }, 4, 5, stone, { flip: false }) }
  c.patch((u, v) => { const a = Math.PI * 2 * u, t = 1 - v; return f.at(q + Math.sin(a) * r * 0.17 * t, y + Math.cos(a) * r * 0.17 * t, 0.1 + 0.07 * r * Math.sqrt(Math.max(0, 1 - t * t))) }, 20, 4, stone, { flip: true })
  c.patch((u, v) => { const a = Math.PI * 2 * u; return f.at(q + Math.sin(a) * r * 1.05 * v, y + Math.cos(a) * r * 1.05 * v, 0.006) }, 40, 1, stone, { flip: false })
}
