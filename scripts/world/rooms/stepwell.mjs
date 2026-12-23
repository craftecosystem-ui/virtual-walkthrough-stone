/** The Descent. */
import * as P from '../../../src/stone/world/plan.ts'
import { cusp } from '../kit/arches.mjs'
import { chhatri } from '../kit/balconies.mjs'
import { lamp, pillar } from '../kit/pillars.mjs'
import { cliff, gold, granite, inlay, limestone, marble, paving, sandstone } from '../kit/stone.mjs'
import { crag, quarry } from '../kit/vec.mjs'

const H = P.mountainY
export function carve(Z) {
  const c = Z.stepwell, w = P.WELL, h = w.half, S = P.WELL_STAIR, zc = w.zc
  c.plane([-h, 0, zc + h], [2 * h, 0, 0], [0, 0, -2 * h], paving, 1, { holes: [[h - w.pit, h - w.pit, h + w.pit, h + w.pit]] })
  const wall = (o, U, holes = []) => c.plane(o, U, [0, w.wall, 0], cliff, 1.5, { holes, disp: quarry(0.9), top: (p) => H(p[0], p[2]) })
  wall([h, 0, zc + h], [-2 * h, 0, 0], [[h - 3, 0, h + 3, 7]]); c.plane([-h, 0, zc - h], [2 * h, 0, 0], [0, w.wall, 0], cliff, 1.1, { disp: crag(5), top: (p) => H(p[0], p[2]) }); { const g = P.FRIEZE, a = g.zc - (zc - h), b = h + zc - P.STAR.zc; wall([h, 0, zc - h], [0, 0, 2 * h], [[a - g.door, 0, a + g.door, g.doorH]]); wall([-h, 0, zc + h], [0, 0, -2 * h], [[b - P.STAR.door, 0, b + P.STAR.door, P.STAR.doorH]]) }
  for (let k = -3; k <= 3; k++) for (const s of [-1, 1]) { const q = k * 9 + (k === 0 ? 0 : 0)
    c.box(s > 0 ? h - 0.6 : -h - 1, 0, zc + q - 0.6, s > 0 ? h + 1 : -h + 0.6, 9, zc + q + 0.6, limestone, 1.4, (s > 0 ? 'x-' : 'x+') + 'z-z+')
    if (Math.abs(q) > 5) c.box(q - 0.6, 0, s > 0 ? zc + h - 0.6 : zc - h - 1, q + 0.6, 9, s > 0 ? zc + h + 1 : zc - h + 0.6, limestone, 1.4, (s > 0 ? 'z-' : 'z+') + 'x-x+') }
  for (const s of [-1, 1]) { c.box(s > 0 ? h - 1 : -h - 1, 9, zc - h, s > 0 ? h + 1 : -h + 1, 10.2, zc + h, limestone, 1.6, (s > 0 ? 'x-' : 'x+') + 'y+y-'); for (const [a, b] of s > 0 ? [[-h, h]] : [[-h, -9], [9, h]]) c.box(a, 9, s > 0 ? zc + h - 1 : zc - h - 1, b, 10.2, s > 0 ? zc + h + 1 : zc - h + 1, limestone, 1.6, (s > 0 ? 'z-' : 'z+') + 'y+y-') }
  fallBed(c)
  const sides = [[0, 1], [0, -1], [1, 0], [-1, 0]]
  for (let k = -3; k < 3; k++) for (const s of [-1, 1]) { const q = (k + 0.5) * 9; cusp(c, [s * (h - 0.35), 0, zc + q], [0, s], [-s, 0], 7.8, 9, 5.4, 4.3, 1.6, limestone, { foils: 9 }); if (Math.abs(q) > 6) cusp(c, [q, 0, zc + s * (h - 0.35)], [-s, 0], [0, -s], 7.8, 9, 5.4, 4.3, 1.6, limestone, { foils: 9 }) }
  for (const a of [-1, 1]) for (const b of [-1, 1]) { chhatri(c, a * (w.pit + 3.4), 0, zc + b * (w.pit + 3.4), 1.9, limestone, marble, 8); chhatri(c, a * (h + 3), H(a * (h + 3), zc + b * (h + 3)) - 0.5, zc + b * (h + 3), 2.4, sandstone, marble, 8) }
  for (let q = -18; q <= 18; q += 12) for (const s of [-1, 1]) { chhatri(c, s * (h + 2.6), H(s * (h + 2.6), zc + q) - 0.4, zc + q, 1.5, sandstone); if (s > 0 || Math.abs(q) > 8) chhatri(c, q, H(q, zc + s * (h + 2.6)) - 0.4, zc + s * (h + 2.6), 1.5, sandstone) }
  P.lampsIn('stepwell').forEach((l) => lamp(c, l))
  for (const d of P.DIYAS) if (d[2] < -100) c.lathe(d[0], d[2], [[0.03, d[1]], [0.05, d[1] + 0.02], [0.09, d[1] + 0.08], [0.02, d[1] + 0.05]], 6, limestone)
  for (let t = 0; t < w.tiers; t++) {
    const r = w.pit - t * w.inset, last = t === w.tiers - 1, y0 = last ? w.bed : -(t + 1) * w.tierH, y1 = -t * w.tierH, r2 = r - w.inset, up = y1 - y0
    c.plane([r, y0, zc + r], [-2 * r, 0, 0], [0, up, 0], limestone, 1.1, { holes: [[r - w.stair, 0, r + w.stair, up]] })
    c.plane([-r, y0, zc - r], [2 * r, 0, 0], [0, up, 0], limestone, 1.1); c.plane([r, y0, zc - r], [0, 0, 2 * r], [0, up, 0], limestone, 1.1); c.plane([-r, y0, zc + r], [0, 0, -2 * r], [0, up, 0], limestone, 1.1)
    if (t < w.tiers - 1) c.plane([-r, y0, zc + r], [2 * r, 0, 0], [0, 0, -2 * r], limestone, 0.9, { holes: [[r - r2, r - r2, r + r2, r + r2], [r - w.stair, 0, r + w.stair, r - r2]] })
    // the diamond of small flights that makes a stepwell a stepwell
    const unit = 7, n = Math.floor((2 * r2 + (t === w.tiers - 1 ? 2 : 0)) / unit), dep = 1.15
    if (t < w.tiers - 1) for (const [dx, dz] of sides) for (let q = 0; q < n; q++) {
      const c0 = (q - (n - 1) / 2) * unit
      if ((dz === 1 && Math.abs(c0) < w.stair + unit / 2) || (dz === -1 && Math.abs(c0) < 8.5)) continue
      for (let k = 0; k < 21; k++) {
        const lv = k <= 10 ? k : 20 - k; if (!lv) continue
        const a = c0 + (k - 10) * 0.32 - 0.16, b = a + 0.32, top = y0 + lv * (w.tierH / 10)
        const lo = k <= 10 ? top - w.tierH / 10 : top, up = dx ? 'x' : 'z', sg = dx || dz, R0 = sg * r, R1 = sg * (r - dep)
        const P3 = (u, y, d) => (up === 'z' ? [u, y, zc + d] : [d, y, zc + u])
        const fl = (up === 'z') === sg > 0
        c.quad(P3(a, y0, R1), P3(b, y0, R1), P3(b, top, R1), P3(a, top, R1), limestone, fl)
        c.quad(P3(a, top, R1), P3(b, top, R1), P3(b, top, R0), P3(a, top, R0), limestone, fl)
        if (k <= 10) c.quad(P3(a, lo, R1), P3(a, top, R1), P3(a, top, R0), P3(a, lo, R0), limestone, fl)
        if (k >= 10) { const nx = k === 20 ? y0 : y0 + (lv - 1) * (w.tierH / 10); c.quad(P3(b, nx, R1), P3(b, nx, R0), P3(b, top, R0), P3(b, top, R1), limestone, fl) }
      }
    }
  }
  const rb = w.pit - (w.tiers - 1) * w.inset
  c.plane([-rb, w.bed, zc + rb], [2 * rb, 0, 0], [0, 0, -2 * rb], limestone, 1.1)
  // what the water keeps: an inlaid floor with a lotus throne at its middle, seen only by those who dive
  { const y = w.bed, zz = zc - 4; c.plane([-4.2, y + 0.03, zz + 4.2], [8.4, 0, 0], [0, 0, -8.4], inlay, 0.6); for (const q of [4.2]) c.lathe(0, zz, [[q * 1.42 + 0.12, y], [q * 1.42 + 0.1, y + 0.1], [q * 1.42 - 0.1, y + 0.1], [q * 1.42 - 0.12, y]], 4, gold, { flat: true, a0: Math.PI / 4, a1: Math.PI * 2.25 })
    c.lathe(0, zz, [[1.7, y], [1.7, y + 0.2], [1.5, y + 0.3], [1.35, y + 0.55], [1.75, y + 0.95], [1.62, y + 1.1], [1.2, y + 1.06], [0.9, y + 1.02], [0.05, y + 1.02]], 64, granite, { rad: (a) => 1 + 0.05 * Math.cos(a * 16) })
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + Math.PI / 8, x = Math.sin(a) * 6.6, z = zz + Math.cos(a) * 6.6; if (Math.abs(x) < 3.4 && z > zc - 2) continue; pillar(c, x, z, y + 3.1, 0.3, limestone, 0.5, true, y) } }
  const st = 48, dz = (S.z0 - S.z1) / st, dy = S.drop / st
  for (let k = 0; k < st; k++) { const z = S.z0 - k * dz, y = -(k + 1) * dy
    c.patch((u, v) => [(-1 + 2 * u) * w.stair, y, z - dz * v], 6, 1, limestone); c.patch((u, v) => [(-1 + 2 * u) * w.stair, y + dy * (1 - v), z], 6, 1, limestone) }
  c.box(-w.stair, w.bed, S.z1 - 2, w.stair, -S.drop, S.z1, limestone, 0.8, 'y+z-x-x+')
  for (const s of [-1, 1]) { // the flight's flanks and low balustrades
    const x = s * w.stair, bot = w.bed
    c.patch((u, v) => { const z = S.z0 - (S.z0 - S.z1) * u, top = -S.drop * u + 0.55; return [x + s * 0.4, bot + (top - bot) * v, z] }, 24, 8, limestone, { flip: s > 0 ? false : true })
    c.patch((u, v) => { const z = S.z0 - (S.z0 - S.z1) * u, top = -S.drop * u + 0.55; return [x + s * 0.4 * v, top, z] }, 24, 1, limestone, { flip: s > 0 })
    c.patch((u, v) => { const z = S.z0 - (S.z0 - S.z1) * u, top = -S.drop * u + 0.55; return [x, top - 0.95 + 0.95 * v, z] }, 24, 1, limestone, { flip: s > 0 ? true : false })
  }
}
/** The rock the great fall breaks on: a ledge, its two piers, boulders in the basin and down the terraces. */
export function fallBed(c) {
  const F = P.FALL, z0 = F.z, n = (x, y, z) => Math.sin(x * 0.9 + z * 1.3) * 0.5 + Math.sin(x * 2.3 - y * 1.9 + z) * 0.28 + Math.sin(y * 3.1 + x * 4.3) * 0.12
  const loop = (x) => [[z0 - 0.4, F.ledgeY - 2.1], [z0 + 2, F.ledgeY - 1.9], [z0 + F.ledge + 0.6, F.ledgeY - 1.5], [z0 + F.ledge + 1.4, F.ledgeY - 0.7], [z0 + F.ledge + 1.1, F.ledgeY - 0.1], [z0 + F.ledge - 0.4, F.ledgeY + 0.1], [z0 + 1, F.ledgeY + 0.35], [z0 - 0.4, F.ledgeY + 0.8]].map(([z, y]) => [z + 0.55 * n(x, y, z), y + 0.3 * n(z, x, y)])
  const L = 14, M = 46; c.patch((u, v, i, j) => { const x = -11 + 22 * u, q = loop(x), t = v * (q.length - 1), k = Math.min(q.length - 2, Math.floor(t)), f = t - k; void i; void j; return [x, q[k][1] + (q[k + 1][1] - q[k][1]) * f, q[k][0] + (q[k + 1][0] - q[k][0]) * f] }, M, L * 2, cliff)
  const rock = (x, y, z, r, h, seed) => c.patch((u, v) => { const a = u * Math.PI * 2, b = (v - 0.5) * Math.PI, d = 1 + 0.22 * Math.sin(a * 2 + seed) * Math.cos(b * 2 + seed * 2) + 0.13 * Math.sin(a * 5 + seed * 3) * Math.cos(b * 3); return [x + Math.sin(a) * Math.cos(b) * r * d, y + Math.sin(b) * h * d, z + Math.cos(a) * Math.cos(b) * r * d * 0.8] }, 20, 12, cliff)
  for (const s of [-1, 1]) c.patch((u, v) => { const a = u * Math.PI * 2, y = -0.3 + (F.ledgeY - 1) * v, r = 1.1 + 0.4 * Math.sin(v * 5 + s) + 0.25 * n(a * 2, y, s * 3); return [s * 9.6 + Math.sin(a) * r, y, z0 + 4.6 + Math.cos(a) * r * 0.9] }, 20, 14, cliff)
  ;[[-4.6, 0, 5.2, 1.0], [3.4, 0, 5.6, 0.8], [5.4, 0, 6.6, 1.1], [-1.2, 0, 7.0, 0.55], [-5.6, -3, 9.3, 0.9], [4.9, -3, 10, 0.7], [-3.6, -6, 12.7, 0.8], [5.3, -6, 13.2, 1.0], [-5.1, -9, 16, 0.9], [2.9, -9, 16.4, 0.6], [-4.4, -12, 19.4, 1.1], [4.2, -12, 19.6, 0.9], [-7.4, 0, 6.5, 0.7], [7.3, 0, 7.2, 0.6]].forEach(([x, y, dz, r], k) => rock(x, y + r * 0.2, z0 + dz, r, r * 0.75, k * 1.9 + 0.4))
}
