/**
 * The Court of the Moon: the same crescent of water on the evening side, and its opposite. Pale stone, one long eave, and round the whole drum of the hall a wall of pierced screens, four of
 * them open and the others cut against shadow, so that the hall behind it glows through at dusk. The outer wall is a pond at night: in one field lilies and shut lotuses under
 * a moon that grows from the first sickle to the full, in the next a great lotus over the water's edge with its geese, here and there one standing figure. Calm stone is left between them.
 */
import * as P from '../../../src/stone/world/plan.ts'
import { finer, pilaster, shrineNiche, shut, sunk, turned } from '../kit/face.mjs'
import { round, run, worn } from '../kit/lines.mjs'
import { court, frames, medal, pedestal, rock } from '../kit/open.mjs'
import { vine } from '../kit/scans.mjs'
import { frame, reveal, screen } from '../kit/screens.mjs'
import { granite, limestone, marble, paving } from '../kit/stone.mjs'
import { hash } from '../kit/vec.mjs'
import { proud } from '../pillar.mjs'

const [cx, cz] = P.CH, J = P.JALI, mat = limestone, TOP = 7.9, HIGH = 9.4, ROW = { y0: J.y0, y1: J.y1, eave: 6.75 }
/**
 * One field of the pond at night (pond.py), cut a hand into the wall and its stone really raised. `tall`: one of fifteen upright ones, 0.94 x 3.40 m, in which the moon grows from the first sickle
 * to the full; else one of twelve broad ones, 1.47 x 0.95 m. y0: its foot; w: how wide it is made; `mirror`: turned round, for a broad one that comes a second time.
 */
function pond(c, f, q, y0, w, k, { tall = true, mirror = false, deep = 0.055, fine = 0.022, mat } = {}) {
  const sheet = tall ? 38 + Math.floor(k / 3) : 43 + Math.floor(k / 6), [U0, V0, U1, V1] = tall ? [(k % 3) / 3, 0, (k % 3 + 1) / 3, 1] : [(k % 2) / 2, Math.floor((k % 6) / 2) / 3, (k % 2 + 1) / 2, (Math.floor((k % 6) / 2) + 1) / 3], z = w / (tall ? 0.94 : 1.47), h = z * (tall ? 3.4 : 0.95), a = q - w / 2, b = q + w / 2, y1 = y0 + h
  const nu = Math.round(w / fine), nv = Math.round(h / fine), u = (i) => { const t = 0.004 + (0.992 * i) / nu; return U0 + (U1 - U0) * (mirror ? 1 - t : t) }, v = (j) => V0 + (V1 - V0) * (0.002 + (0.996 * j) / nv), edge = (i, j) => i === 0 || j === 0 || i === nu || j === nv
  f.hole(a, y0, b, y1); c.patch((_, __, i, j) => f.at(a + (w * i) / nu, y0 + (h * j) / nv, -deep + (edge(i, j) ? 0 : proud(sheet, u(i), v(j), fine * 0.45) * z)), nu, nv, mat, { thin: 0.0035, orn: (i, j) => [u(i), v(j), sheet, mirror ? -1 : 1] })
  for (const [p, s] of [[[a, y0], [a, y1]], [[b, y1], [b, y0]], [[b, y0], [a, y0]], [[a, y1], [b, y1]]]) c.quad(f.at(...p, 0), f.at(...p, -deep), f.at(...s, -deep), f.at(...s, 0), mat)
  sunk(c, f, a - 0.02, y0 - 0.02, b + 0.02, y1 + 0.02, 0, mat, { w: 0.036, out: 0.03 }); return h
}
export function carve(Z) {
  const c = Z.moon.mapped(), on = (r, a) => [cx + r * Math.sin((a * Math.PI) / 180), cz - r * Math.cos((a * Math.PI) / 180)], R = P.HALL.r + 3
  // before the screens lies a month: a field for each of fourteen nights, and in it the moon as it stands then, from the first thin sickle to the full one and back
  const arc = (r, a0, a1, n) => [...Array(n + 1)].map((_, i) => on(r, a0 + ((a1 - a0) * i) / n)), field = (r0, r1, a0, a1, n = 5) => [...arc(r0, a0, a1, n), ...arc(r1, a1, a0, n)], NIGHTS = 14, FROM = -47, STEP = -86 / NIGHTS
  const nights = [...Array(NIGHTS)].map((_, k) => {
    const a = FROM + STEP * (k + 0.5), M = 33.95, m = on(M, a), t = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)], u = [t[1], -t[0]], disc = (r, n = 48) => [...Array(n)].map((_, i) => { const q = (i / n) * 2 * Math.PI, x = r * Math.sin(q), z = r * Math.cos(q); return [m[0] + t[0] * x + u[0] * z, m[1] + t[1] * x + u[1] * z] })
    // the lit part: one half of the edge, and back along the line between day and night, an ellipse
    const phase = (k + 0.5) / NIGHTS, grow = phase < 0.5, e = -Math.cos(phase * 2 * Math.PI), r = 1.02, lit = [...Array(49)].map((_, i) => { const q = (i / 24) * Math.PI, z = r * Math.cos(q), x = i <= 24 ? r * Math.sin(q) : -e * r * Math.abs(Math.sin(q)); return [m[0] + (grow ? 1 : -1) * t[0] * x + u[0] * z, m[1] + (grow ? 1 : -1) * t[1] * x + u[1] * z] }).slice(0, 48)
    const g = (0.13 / M) * (180 / Math.PI); return { p: field(31.35, 36.35, a + STEP / 2 + g, a - STEP / 2 - g), mat: marble, slabs: true, in: [{ p: disc(1.36), mat: limestone, in: [{ p: disc(1.2), mat: granite, in: [{ p: lit, mat: marble }] }] }] }
  })
  const { W } = court(c, 'moon', { inlays: [{ p: field(31.1, 36.6, FROM + 0.4, FROM - 86 - 0.4, 60), mat: limestone, slabs: true, in: nights }], y1: HIGH, piece: 3.35, stone: marble, line: paving, bench: mat, marks: P.JALIS.filter((j) => j.az < 0).map((j) => ({ at: on(R, j.az), w: 2 * J.half + 0.5, jali: j })) })
  const drum = (f) => Math.hypot(f.mid[0] - cx, f.mid[1] - cz) < R + 1.5, outer = (f) => !drum(f), n = W.pieces.length
  /* the drum: a smooth foot, screens from post to post, a beam and one long eave over all of them */
  W.around(c, worn([[0, -0.03], [0.26, -0.03], [0.26, 0.36], [0.2, 0.42], [0.2, 0.98], [0.26, 1.04], [0.26, 1.16], [0.12, 1.26], [0, 1.28]], 0.022, 1), { only: drum, mat, step: 1, rough: 0.012, band: { name: 'creeper', y0: 0.5, y1: 0.9, raise: 0 } })
  W.around(c, finer(worn([[0, 6.0], [0.2, 6.04], [0.2, 6.16], [0.14, 6.2], [0.14, 6.62], [0.3, 6.7], [1.15, 6.5], [1.85, 6.05, 0.014], [1.9, 6.15, 0.014], [1.7, 6.38], [1.1, 6.92], [0.5, 7.22], [0.5, 7.36], [0.24, 7.42], [0.24, 7.72], [0, 7.8]], 0.02, 1), 6.21, 6.61, 0.12), { only: drum, mat, step: 0.5, rough: 0.012, thin: 0.012, band: [{ name: 'scroll-a', y0: 6.205, y1: 6.615, raise: 0.6 }, { name: 'cornice', y0: 6.4, y1: 7.2, raise: 0 }] })
  W.around(c, worn([[0, 9.05], [0.12, 9.1], [0.18, 9.22], [0.12, 9.34], [0, 9.4]], 0.018, 1), { only: drum, mat, step: 1.4, rough: 0.02 })
  /* the outer wall: a broad foot, one string of creepers, a low cornice */
  W.around(c, worn([[0, -0.03], [0.22, -0.03], [0.22, 0.3], ...round(0.1, 0.48, 0.12, -80, 80, 4), [0.06, 0.64], [0, 0.7]], 0.02, 1), { only: outer, mat, step: 1, rough: 0.012 })
  W.around(c, finer(worn([[0, 6.3], [0.1, 6.33], [0.1, 6.42], [0.05, 6.46], [0.05, 7.0], [0.16, 7.06], [0.5, 7.04], [0.86, 6.86, 0.014], [0.9, 6.96, 0.014], [0.72, 7.2], [0.34, 7.44], [0.34, 7.62], [0.14, 7.68], [0.14, TOP - 0.05], [0, TOP]], 0.018, 1), 6.47, 6.99, 0.12), { only: outer, mat, step: 0.5, rough: 0.012, thin: 0.012, band: { name: 'scroll-c', y0: 6.465, y1: 6.995, raise: 0.6 } })
  // which nights stand where: the fields between the creepers follow one another along the wall, and the moon grows in them
  const bays = W.pieces.filter((f) => outer(f) && !f.gap && f.l >= 2.4), nightsOn = bays.filter((f) => f.i % 5 === 1 || f.i % 5 === 3), under = bays.filter((f) => f.i % 5 === 0 || f.i % 5 === 4)
  for (const f of W.pieces) {
    const k = f.i, { l } = f, m = l / 2, next = W.pieces[(k + 1) % n], q = l - 0.02
    if (drum(f)) {
      if (!f.gap && !next.gap && !(f.last && f.corner1)) { pedestal(c, f, q, 1.28, 0.3 + 0.24, 0.36, { seed: k, mat }); pilaster(c, f, q, 1.26, 6.04, 0.3, 0.2, { kind: k % 3, seed: k, mat, fine: true }) }
      if (f.gap || l < 1.4) continue
      if (f.jali) { const a = m - J.half, b = m + J.half; f.hole(a, J.y0, b, J.y1); frame(c, f, a, b, J.y0, J.y1, { seed: k, mat, w: 0.3 }); continue /* the hall lines the opening */ }
      const h = Math.min(J.half, m - 0.42), a = m - h, b = m + h, deep = 0.42; f.hole(a, ROW.y0, b, ROW.y1); shut(c, f, a, ROW.y0, b, ROW.y1, deep); reveal(c, f, a, b, ROW.y0, ROW.y1, deep, mat); c.quad(f.at(a, ROW.y0, -deep), f.at(b, ROW.y0, -deep), f.at(b, ROW.y1, -deep), f.at(a, ROW.y1, -deep), mat)
      // three screens in one frame at every second place, one great one at the others
      if (k % 2) screen(c, f, a, b, ROW.y0, ROW.y1, -0.2, { pitch: 0.62, bar: 0.15, thick: 0.13, mat }); else { const y = ROW.y0 + 1.5; f.block(c, a, y, b, y + 0.2, -0.04, mat, { r: 0.012, step: 0.8 }); screen(c, f, a, b, ROW.y0, y, -0.2, { pitch: 0.42, bar: 0.11, thick: 0.13, mat }); screen(c, f, a, b, y + 0.2, ROW.y1, -0.2, { pitch: 0.7, bar: 0.17, thick: 0.13, mat }) }
      frame(c, f, a, b, ROW.y0, ROW.y1, { seed: k, mat, w: 0.24, band: k % 2 ? 'creeper' : 'scroll-b' }); continue
    }
    if (f.gap) continue
    if (!next.gap && !(f.last && f.corner1)) { pilaster(c, f, q, 0.68, 6.34, 0.46, 0.14, { kind: 2, seed: k, mat }) }
    if (l < 2.4) continue
    if (k % 5 === 2) { shrineNiche(c, f, m, 1.35, 1.25, ['half', 'mother', 'dancer-g', 'harihara', 'vishnu'][(k * 3) % 5], { deep: 0.7, seed: k, mat, frame: 3, head: 'flat', posts: turned }); continue }
    // a smooth field sunk by a hand between two creepers, and in its middle a lotus as wide as one's arms
    const a = 0.62, b = l - 0.62, y0 = 1.3, y1 = 5.7; for (const [i, [w, d]] of [[0, 0.09], [0.16, 0.05]].entries()) { const o = { r: 0.012, step: 1, seed: k + i }; f.block(c, a + w, y0 + w, a + w + 0.16, y1 - w, d, mat, o); f.block(c, b - w - 0.16, y0 + w, b - w, y1 - w, d, mat, o); f.block(c, a + w + 0.014, y1 - w - 0.16, b - w - 0.014, y1 - w - 0.014, d + 0.004, mat, o); f.block(c, a + w + 0.014, y0 + w + 0.014, b - w - 0.014, y0 + w + 0.16, d + 0.004, mat, o) }
    // in one field the pond at night between the creepers, the moon over it; in the next the great lotus, and under it the water's edge
    const free = l - 1.88
    if (k % 5 === 0 || k % 5 === 4) { const at = under.indexOf(f), w = Math.min(1.42, free - 0.14); medal(c, f, m, 3.8, k % 5 ? 0.72 : 0.92, k, mat); pond(c, f, m, 1.74, w, at % 12, { tall: false, mirror: at >= 12, mat }) } else { const w = Math.min(0.94, free - 0.60), h = (w / 0.94) * 3.4, x = Math.min(0.63, free / 2 - 0.14); pond(c, f, m, 1.72, w, Math.round((nightsOn.indexOf(f) * 14) / (nightsOn.length - 1)), { mat }); for (const s of [-1, 1]) vine(c, f, m + s * x, 1.8, 5.2, 0.2, 0, s > 0 ? 'vine-a' : 'vine-b', mat, hash(k + s)) }
  }
  frames(c, W, (d) => { const o = d.a === 'moon' ? d.b : d.a; return { mat, near: true, ...{ hall: { k: 7, big: 1.3, crown: 9, lord: 'uma' }, ring: { k: 0, crown: 9, lord: 'yogini' }, dome: { k: 4, crown: 0, lord: 'teacher' }, star: { k: 1, crown: 1, lord: 'earth' } }[o] } })
  W.walls(c, mat)
  rock(c, W, { from: HIGH - 0.02, seed: 23, wild: () => 0.7 })
  c.sector = (x, y, z) => Math.floor((Math.atan2(cx - x, -(z - cz)) * 180) / Math.PI / 24) + (Math.hypot(x - cx, z - cz) < 38 ? 10 : 0)
}
