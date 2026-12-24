/** The Cleft: the crack in the mountain one comes in by, water-worn, and at its end two dressed walls with guardians and the door. */
import * as P from '../../../src/stone/world/plan.ts'
import { cusp } from '../kit/arches.mjs'
import { eave, Face, finer, pilaster, shrineNiche } from '../kit/face.mjs'
import { round, run, Way, worn } from '../kit/lines.mjs'
import { flag, floor } from '../kit/floors.mjs'
import { meets } from '../kit/ringed.mjs'
import { figure, heightOf, STANDING_ONES, vine } from '../kit/scans.mjs'
import { skinAt } from '../kit/skin.mjs'
import { cliff, land, limestone, paving, sandstone } from '../kit/stone.mjs'
import { hash, noise, smooth, strata } from '../kit/vec.mjs'

const H = P.mountainY, { z0, end } = P.CLEFT, DRESSED = 54.5, HIGH = 9.4, ground = (x, z) => P.MEANT.groundY(x, z)
/**
 * How far the water has eaten into the rock at a place, in metres: broad flutes slanting down with the stream, sharp crests left between them, beds of sand of which each is a little harder
 * or softer than the next, and small scoops as a fingertip leaves in clay. Smooth everywhere, for water leaves no corner.
 */
function hollow(z, y, s) {
  const k = s > 0 ? 31 : 0, slow = 0.5 + 0.8 * Math.sin(y * 0.36 + z * 0.13 + s) + 0.4 * Math.sin(y * 0.95 - z * 0.21 + k), tilt = 0.12 * Math.sin(z * 0.07 + y * 0.2 + k), L = y + z * tilt * 0.5 + 0.7 * noise(z * 0.11 + k, y * 0.1, 31)
  const crest = (a, b, q) => { const r = Math.abs(2 * noise(a, b, q) - 1); return Math.sqrt(r * r + 0.004) }, wide = crest(z * 0.3 + y * 0.22 + k, y * 0.13 - z * 0.03, 32), small = crest(z * 1.25 + y * 0.8 + k, y * 0.55, 33) * smooth(0.4, 0.65, noise(z * 0.2 + k, y * 0.25, 34))
  const beds = 0.34 * noise(L * 1.15, k, 35) + 0.13 * noise(L * 3.1, k + z * 0.05, 36) + 0.05 * noise(L * 7.5, k + z * 0.08, 37) * smooth(0.35, 0.6, noise(z * 0.17, y * 0.3 + k, 38))
  return slow + 0.55 * wide + 0.12 * small + beds - 0.45 + 0.02 * noise(z * 4, y * 4 + k, 39)
}
export function carve(Z) {
  const c = Z.cleft.mapped(), edge = (z, s) => P.cleftX(z) + s * P.cleftHalf(z)
  // ---- the rock: points a hand apart where one passes, wider apart above
  const tall = 38, V = (() => { const o = [0]; let st = 0.11; while (o.at(-1) + st < tall) { o.push(o.at(-1) + st); if (o.at(-1) > 4.6) st = Math.min(1.1, st * 1.14) } return o.map((y) => y / o.at(-1)) })()
  /** The wall ends where the mountain's skin, laid over corners a metre apart, begins: higher than that it would stand over the edge as a blade. */
  const crown = (x, z) => skinAt(x, z) - 0.02
  /** The rows shared out among as many heights of sheet 17, rock that water wore, as the wall is high. */
  const parts = (h) => { const n = Math.max(1, Math.round(h / 7)), at = [...Array(n + 1)].map((_, k) => V.findIndex((v) => v >= k / n - 1e-9)); return at.slice(1).map((b, k) => [at[k], b]) }
  for (const s of [-1, 1]) for (const [za, zb, near] of [[end, DRESSED, true], [DRESSED, 88, false], [88, z0, false]]) for (const [j0, j1] of parts(H(edge((za + zb) / 2, s), (za + zb) / 2) - (near ? HIGH : ground(edge((za + zb) / 2, s), (za + zb) / 2)))) {
    const n = Math.max(8, Math.round((zb - za) / (near ? 0.4 : 0.17))), rows = j1 - j0, pts = [], at = (i, j) => pts[j * (n + 1) + i]
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) {
      const z = za + ((zb - za) * i) / n, e = edge(z, s), top = crown(e, z), foot = near ? HIGH - 0.1 : ground(e, z) - 0.1, y = foot + (top - foot) * V[j0 + j], full = Math.min(1, (z - end) / 3) * smooth(0, 5, top - y) * smooth(0, 3, Math.abs(z - DRESSED) + (y > HIGH ? (y - HIGH) * 0.8 : 0)), low = smooth(3, 6, y - foot)
      pts.push([e + s * full * Math.max(-0.05 - 0.3 * low, Math.min(2.2, hollow(z, y, s) * (0.62 + 0.38 * low))), y, z])
    }
    // the sheet lies along the surface as it runs, not along its height or the way, so that nothing on it is drawn out: counted from the seam the two long pieces share
    const w = [0]; for (let i = 1; i <= n; i++) { let l = 0; for (let j = 0; j <= rows; j++) l += Math.hypot(...at(i, j).map((v, q) => v - at(i - 1, j)[q])) / (rows + 1); w.push(w[i - 1] + l) }
    const along = za === 88 ? (i) => 88 + w[i] : (i) => zb - (w[n] - w[i])
    const t = [0]; for (let j = 1; j <= rows; j++) { let l = 0; for (let i = 0; i <= n; i++) l += Math.hypot(...at(i, j).map((v, q) => v - at(i, j - 1)[q])) / (n + 1); t.push(t[j - 1] + l) }
    c.patch((_, __, i, j) => at(i, j), n, rows, cliff, { flip: s < 0, thin: near ? 0.02 : 0.009, orn: (i, j) => [along(i) / 6.4 + (s > 0 ? 0.43 : 0) + j0 * 0.137, 0.003 + 0.994 * (t[j] / t[rows]), 17, s] })
  }
  // ---- where the mountain climbs over the way in its edge is no clean cut: bed over bed, blocks stand out into the gap, lean, or have fallen, and none over anybody's head by less than twice their height
  for (const s of [-1, 1]) {
    const Za = 89, Zb = 118, n = 210, m = 40, ps = [], lay = (i, j) => ps[j * (n + 1) + i]
    for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
      const z = Za + ((Zb - Za) * i) / n, e = edge(z, s), top = crown(e, z), torn = 1.5 * noise(z * 0.55 + s * 5, 3, 88) + 0.9 * hash(Math.floor(z / 1.35 + 0.5 * noise(z * 0.7, s, 90)) * 3.3 + s) /* its lower edge has broken off here more, there less */, low = Math.min(top - 0.5, Math.max(ground(e, z) + 3.4 + 0.45 * torn, top - 5.6 + torn)), end_ = smooth(Za, Za + 2.5, z) * smooth(Zb, Zb - 3, z)
      if (j > m - 4) { const q = m - j, back = [1.7, 1.2, 0.6, 0.12][q], X = e + s * back; ps.push([X, skinAt(X, z) + (q ? 0.12 + end_ * (0.7 * hash(Math.floor(z / 1.7 + 0.4 * q) * 5.3 + q + s * 3) ** 2 + 0.3 * noise(z * 1.3 + s * 9, back * 2, 83)) : -0.35) - 0.75 * (1 - end_), z]); continue } // over the edge and down into the rock behind it
      const f = j / (m - 4), y = low + (top + 0.12 - low) * f, L = y + 0.05 * z + 0.5 * noise(z * 0.16, s * 7, 84), bed = Math.floor(L / 1.15 + 0.35 * Math.sin(L * 0.8)), at = z / (1.5 + 1.3 * hash(bed * 3.7 + s)) + 5 * hash(bed * 1.9 + s * 2), cell = Math.floor(at), w = at - cell
      // a third of the blocks has gone; the others stand out as far as an arm is long, and the whole edge leans a little here and gives way there
      const stands = (k) => { const h = hash(k * 7.3 + bed * 3.1 + s * 11); return h < 0.34 ? -0.5 : 0.12 + (0.62 * (h - 0.34)) / 0.66 }, side = w < 0.5 ? -1 : 1, near_ = Math.min(w, 1 - w), t_ = 0.5 * smooth(0.17, 0, near_), block = stands(cell) * (1 - t_) + stands(cell + side) * t_ /* no corner is square: one block goes over into the next within a hand or two */, worn_ = 0.1 * smooth(0.1, 0, near_), lean = 0.55 * (noise(z * 0.21 + s * 4, y * 0.12, 85) - 0.42) * smooth(0, 0.6, f)
      const under = smooth(0, 0.24, f + 0.05 * (noise(z * 2.3, s * 5, 89) - 0.5)) /* its underside goes back to where the water has eaten the wall away */, out = -2.7 * (1 - under) - 0.45 * under + under * end_ * (0.45 + block - worn_ + lean + 0.16 * (noise(z * 1.7, y * 1.9 + s * 3, 86) - 0.5) + 0.07 * (noise(z * 4.3, y * 4.7 + s, 87) - 0.5))
      ps.push([e - s * Math.min(0.85, out), y - 0.75 * (1 - end_) * f, z]) // its two ends go down into the rock
    }
    Z.terrain.patch((_, __, i, j) => lay(i, j), n, m, land, { flip: s < 0, thin: 0.012 })
  }
  // ---- the ground: sand the wind carried in, banked against the walls, and in it the old flagstones, trodden: a path of slabs close to one another, half under the sand
  /** The ground as feet have worn it: a hollow three fingers deep along the middle, wandering a little. */
  const trodden = (x, z) => ground(0, z) - 0.045 * Math.exp(-(((x - P.cleftX(z) - 0.35 * Math.sin(z * 0.31)) / 0.75) ** 2)) * smooth(end + 0.4, end + 3, z)
  const slabs = []
  for (let z = end + 0.5, row = 0; z < z0 - 1; row++) {
    const d = 0.55 + 0.55 * hash(row * 3.3 + 1), m = z + d / 2, half = Math.min(P.cleftHalf(m) - 0.22, 1.35 + 0.8 * (noise(m * 0.3, 2, 61) - 0.3)); for (let x = P.cleftX(m) - half + 0.16 * hash(row * 5.1), k = 0; x < P.cleftX(m) + half; k++) {
      const n = row * 23 + k, left = P.cleftX(m) + half - x, one = 0.55 + 0.75 * hash(n * 1.7 + 3), w = left - one < 0.42 ? Math.min(left, 1.45) : one, p = x + w / 2; x += w; if (w < 0.4) continue
      if (hash(n * 5.9) < 0.03 + 0.3 * smooth(half - 0.7, half, Math.abs(p - P.cleftX(m)))) continue // the path frays at its sides
      // they lie as deep as the sand that has come over them: hardly proud, some tipped by a root or a flood, some broken in two under a cart, their halves a finger apart
      const sunk = 0.004 + 0.016 * hash(n * 9.1), turn = 0.09 * (hash(n * 3.9) - 0.5), tipped = hash(n * 4.3) < 0.2, broken = w > 0.75 && hash(n * 6.7) < 0.24, mat = hash(n * 13.7) < 0.82 ? sandstone : limestone
      const lay = (q, wide, id, low) => { slabs.push([q, m, wide / 2 - 0.018, d / 2 - 0.018, Math.cos(turn), Math.sin(turn), sunk - low, n]); flag(c, [q, m], wide, d, id, (a, b) => trodden(a, Math.min(b, z0)), mat, { sunk: sunk - low, turn, lean: tipped || low ? 0.055 : 0.02, deep: 0.13, laid: true }) }
      if (broken) { const t = w * (0.34 + 0.32 * hash(n * 8.3)); lay(p - w / 2 + t / 2 - 0.006, t - 0.012, n + 900, 0.008); lay(p + t / 2 + 0.006, w - t - 0.012, n + 5900, 0) } else lay(p, w, n + 900, 0)
    }
    z += d
  }
  /** Sand against the slabs: banked up to their rims nearly everywhere and over many an edge and corner, scoured low only here and there on the side away from the wind. */
  const drift = (x, z) => {
    let up = 0; for (const [p, m, a, b, C, S, sunk, n] of slabs) {
      const X = x - p, Z = z - m; if (Math.abs(Z) > b + 0.6 || Math.abs(X) > a + 0.6) continue
      const u = X * C + Z * S, v = Z * C - X * S, out = Math.max(Math.abs(u) - a, Math.abs(v) - b), lee = smooth(-0.35, 0.5, (0.8 * u) / a + (0.6 * v) / b + 1.1 * (noise(x * 1.7 + n, z * 1.7, 71) - 0.5)), over = smooth(0.42, 0.66, noise(x * 1.1 + n * 3, z * 1.1, 72)) * (0.35 + 0.65 * lee)
      up = Math.max(up, out > 0 ? (Math.max(0, sunk) + 0.024) * (0.55 + 0.45 * lee) * smooth(0.42, 0, out) : over * (Math.max(0, sunk) + 0.034) * smooth(-0.2 - 0.3 * over, 0, out))
    } return up
  }
  const far = z0 + 14, bed = (x, z) => { const q = Math.min(z, z0), g = trodden(x, q), d = P.cleftHalf(q) - Math.abs(x - P.cleftX(q)), calm = smooth(end + 0.4, end + 3, z) * smooth(z0 + 4, z0 - 4, z); return g + calm * (0.15 * smooth(0.42, -0.1, d) * (0.4 + noise(z * 0.5, Math.sign(x - P.cleftX(q)) * 3, 51)) + 0.02 * (noise(x * 0.9, z * 0.7, 53) - 1.1) /* in the joints */ + 0.042 * smooth(0.6, 0.84, noise(x * 0.42, z * 0.3, 63)) /* a drift that hides half a slab */ + 0.006 * Math.sin(z * 34 + x * 9 + 7 * noise(x * 0.8, z * 0.8, 55)) * smooth(0.45, 0.65, noise(x * 0.35, z * 0.35, 57)) + drift(x, z)) }
  for (const [a, b, step] of [[far, z0, 1.4], [z0, DRESSED, 0.09], [DRESSED, end, 0.12]]) c.patch((u, v) => { const z = a - (a - b) * v, q = Math.min(z, z0), x = P.cleftX(q) + (u * 2 - 1) * (P.cleftHalf(q) + 1.5 + (z > z0 ? 8 * ((z - z0) / 14) : 0)); return [x, bed(x, z) - 0.02 * smooth(z0 + 0.5, z0 + 3, z) /* outside it goes under the mountain's own ground */, z] }, step > 1 ? 8 : 92, Math.round((a - b) / step), sandstone, { thin: 0.004 })
  // ---- the two walls the masons made of it before the door
  for (const s of [-1, 1]) {
    const A = [edge(DRESSED, s), DRESSED], B = [edge(end, s), end], f = s < 0 ? new Face(A, B) : new Face(B, A), at = (q) => (s < 0 ? f.l - q : q), way = new Way([f.xz(f.l), f.xz(0)]), y0 = ground(0, DRESSED) - 0.3
    // beside the door the great jamb of Aihole, then a guardian twice a man's height in a deep niche
    const jw = 1.5, jh = (heightOf('jamb').h * jw) / heightOf('jamb').w; f.hole(...[at(0.16), at(0.16 + jw)].sort((a, b) => a - b).flatMap((q, i) => [q, i ? 0.9 + jh : 0.9])); figure(c, 'jamb', f.at(at(0.16 + jw / 2), 0.9, -0.1), f.R, f.F, jw, sandstone, { fine: 0.03, error: 0.006 })
    { const y = 0.9, y1 = 0.9 + jh, [p, q] = [at(0.16), at(0.16 + jw)].sort((m, n) => m - n); c.quad(f.at(p, y, 0), f.at(p, y, -0.1), f.at(p, y1, -0.1), f.at(p, y1, 0), sandstone); c.quad(f.at(q, y, -0.1), f.at(q, y, 0), f.at(q, y1, 0), f.at(q, y1, -0.1), sandstone); c.quad(f.at(p, y, 0), f.at(q, y, 0), f.at(q, y, -0.1), f.at(p, y, -0.1), sandstone); c.quad(f.at(p, y1, -0.1), f.at(q, y1, -0.1), f.at(q, y1, 0), f.at(p, y1, 0), sandstone) }
    shrineNiche(c, f, at(4.35), 1.35, 1.75, s < 0 ? 'shiva' : 'harihara', { deep: 0.75, seed: s + 5, head: 'cusp', fine: 0.03, error: 0.007 })
    for (const [i, q] of [2.15, f.l - 0.5].entries()) pilaster(c, f, at(q), y0, 7.2, 0.62, 0.26, { kind: i + (s > 0 ? 1 : 0), seed: i * 3 + s })
    for (const q of [2.75, 5.95]) figure(c, STANDING_ONES[(q > 4 ? 2 : 6) + (s > 0 ? 1 : 0)], f.at(at(q), 5.45, 0.004), f.R, f.F, 0.62, sandstone, { fine: 0.045, error: 0.012 })
    run(c, way, finer(worn([[0, y0], [0.2, y0], [0.2, 0.34], [0.14, 0.38], ...round(0.06, 0.5, 0.11, -80, 80, 4), [0.03, 0.64], [0.03, 0.86], [0, 0.88]], 0.016, 1), 0.65, 0.85, 0.07), { step: 0.2, rough: 0.012, ends: false, thin: 0.006, band: { name: 'blocks', y0: 0.645, y1: 0.855 } })
    run(c, way, finer(worn([[0, 7.1], [0.14, 7.13], [0.14, 7.5], [0.26, 7.54], [0.7, 7.38, 0.012], [0.74, 7.46, 0.012], [0.6, 7.82], [0.32, 8.06], [0.2, 8.12], [0.2, 8.2], [0.1, 8.24], [0.1, 8.7], [0.24, 8.76], [0.24, 8.95], [0.05, 9.05], [0.05, HIGH], [-0.4, HIGH + 0.02]], 0.018, 1), 7.15, 7.48, 0.07), { step: 0.2, rough: 0.012, ends: false, thin: 0.008, band: [{ name: 'ganas', y0: 7.14, y1: 7.49 }, { name: 'cornice', y0: 7.56, y1: 8.08, raise: 0 }, { name: 'scroll-a', y0: 8.25, y1: 8.69, raise: 0 }] })
    f.wall(c, y0, HIGH, sandstone, { step: 1.4 })
  }
  // ---- the door and what is over it, to the height of four men; above it rock as it was
  const g = new Face([edge(end, -1), end], [edge(end, 1), end]), m = g.l / 2, h = P.RING.h, d = P.LAYOUT.doors.find((d) => d.a === 'cleft' && d.b === 'ring'), t = (end - d.p[1]) / (d.q[1] - d.p[1]), cx = d.p[0] + (d.q[0] - d.p[0]) * t, wide = d.w / 2 / Math.cos(Math.atan2(d.q[0] - d.p[0], d.p[1] - d.q[1])), q0 = Math.max(0, cx - wide - g.left[0]), q1 = Math.min(g.l, cx + wide - g.left[0]); g.hole(q0 - (q0 < 0.01 ? 1 : 0), -1, q1 + (q1 > g.l - 0.01 ? 1 : 0), h)
  cusp(c, g.at((q0 + q1) / 2, 0, 0.03), g.R, g.F, q1 - q0, h, (q1 - q0) * 0.9, h - 2.0, 0.5, sandstone, { foils: 9, rim: sandstone, both: true, y0: 3.4 })
  eave(c, g, 0.05, g.l - 0.05, h + 0.75, 0.75, { near: true, seed: 3, tall: 0.6 }); shrineNiche(c, g, m, 8.35, 1.7, 'dancer-g', { deep: 0.8, seed: 9, fine: 0.04, error: 0.01 }); for (const s of [-1, 1]) figure(c, s < 0 ? 'mother' : 'dancer-b', g.at(m + s * 1.72, 8.35, 0.004), g.R, g.F, 0.7, sandstone, { fine: 0.05, error: 0.012 })
  const over = new Way([g.xz(g.l), g.xz(0)]); for (const [y, k] of [[14.4, 0], [18.4, 1]]) run(c, over, worn([[0, y], [0.14, y + 0.03], [0.14, y + 0.42], [0.3, y + 0.46], [0.8 - k * 0.2, y + 0.3, 0.012], [0.84 - k * 0.2, y + 0.4, 0.012], [0.6 - k * 0.2, y + 0.8], [0.3, y + 1.0], [0.16, y + 1.05], [0.16, y + 1.4], [0, y + 1.46]], 0.018, 1), { step: 1.2, rough: 0.012, ends: false, band: [{ name: 'ganas', y0: y + 0.04, y1: y + 0.41 }, { name: 'scroll-b', y0: y + 1.06, y1: y + 1.39, raise: 0 }].map((b) => ({ ...b, raise: 0 })) })
  for (const s of [-1, 1]) shrineNiche(c, g, m + s * 1.05, 16.3, 0.95, s < 0 ? 'uma' : 'ganesha-j', { deep: 0.4, near: false, gable: false, head: 'flat', seed: s })
  const TOP = 20.4; g.wall(c, 0, TOP, sandstone, { step: 1.4 }); c.patch((u, v, i, j) => { const q = u * g.l, [x, , z] = g.at(q, 0), y = TOP - 0.1 + (H(x, z) - TOP + 0.1) * v, k = i === 0 || i === 8 || j === 14 ? 0 : 1; return g.at(q, y, j === 0 ? 0.06 : -k * Math.sin(Math.PI * v) * (0.3 + 0.5 * strata(y * 1.35 + q * 0.2) + 0.35 * hash(Math.floor(y / 1.1) * 7 + Math.floor(q / 1.2)))) }, 8, 14, cliff)
  // through the rock to the Ambulatory's wall
  { const L = Math.hypot(d.q[0] - d.p[0], d.q[1] - d.p[1]), u = [(d.q[0] - d.p[0]) / L, (d.q[1] - d.p[1]) / L], n = [-u[1] * (d.w / 2), u[0] * (d.w / 2)], side = (s) => { const p = [d.p[0] + s * n[0], d.p[1] + s * n[1]], k = (end - p[1]) / u[1], a = [Math.max(edge(end, -1), Math.min(edge(end, 1), p[0] + u[0] * k)), end]; return [a, meets(p, [p[0] + u[0] * L, p[1] + u[1] * L], P.RING.r1)] }, [r, l] = [side(1), side(-1)].sort((a, b) => b[0][0] - a[0][0])
    c.quad([l[0][0], ground(...l[0]), end], [r[0][0], ground(...r[0]), end], [r[1][0], 0, r[1][1]], [l[1][0], 0, l[1][1]], paving); floor(c, [l[0], r[0], r[1], l[1]], [], h, sandstone, -1)
    for (const [i, f] of [new Face(l[0], l[1]), new Face(r[1], r[0])].entries()) { f.wall(c, -0.02, h, sandstone, { step: 1.2 }); vine(c, f, f.l / 2, 0.7, h - 0.8, Math.min(0.5, f.l * 0.5), 0, i ? 'vine-c' : 'vine-a', sandstone, 0.3 * i); run(c, new Way([f.xz(f.l), f.xz(0)]), worn([[0, -0.05], [0.08, -0.05], [0.08, 0.34], [0.03, 0.42], [0, 0.5]], 0.015, 1), { step: 0.6, rough: 0.01, ends: false }) } }
}
