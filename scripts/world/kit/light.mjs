/** Openings for daylight: a shaft cut up to the mountain's skin, and the collar that keeps the rain out of it. */
import { finer } from './face.mjs'
import { run, Way, worn } from './lines.mjs'
import { cliff, sandstone } from './stone.mjs'

/** Which way round a ring goes, 1 or -1; it may be bent, like the long opening of the White Gallery. */
const area = (ring) => Math.sign(ring.reduce((s, p, k) => { const q = ring[(k + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0))
/** ring: [x, z][] round the opening, counter-clockwise from above in x/z as chunk.poly has it; y0(x, z): where the shaft begins; H(x, z): the skin. `far`: how much wider it is there; or `up`: the ring it has there, corner by corner. `foot`: upright as far as this height, and widening only from there. */
export function shaft(c, ring, y0, H, mat, { far = 0, step = 0.6, top = 3.2, up = null, foot = null } = {}) {
  const n = ring.length, mx = ring.reduce((s, p) => s + p[0], 0) / n, mz = ring.reduce((s, p) => s + p[1], 0) / n, wide = up ?? ring.map(([x, z]) => { const l = Math.hypot(x - mx, z - mz) || 1; return [x + ((x - mx) / l) * far, z + ((z - mz) / l) * far] })
  // which way the rock gives where two sides meet: one way for both, or the sky would show between them
  const way = area(ring), out = ring.map((p, e) => { const o = ring[(e + n - 1) % n], q = ring[(e + 1) % n], u = Math.hypot(p[0] - o[0], p[1] - o[1]) || 1, w = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, m = [(p[1] - o[1]) / u + (q[1] - p[1]) / w, -(p[0] - o[0]) / u - (q[0] - p[0]) / w], l = Math.hypot(...m) || 1; return [(m[0] / l) * way, (m[1] / l) * way] })
  for (let e = 0; e < n; e++) {
    const a = ring[e], b = ring[(e + 1) % n], A = wide[e], B = wide[(e + 1) % n], long = Math.hypot(b[0] - a[0], b[1] - a[1]), nu = Math.max(1, Math.round(long / step)), N = [-(b[1] - a[1]) / long, 0, (b[0] - a[0]) / long], s = area(ring), face = N.map((v) => v * s)
    const at = (u, v) => { const x0 = a[0] + (b[0] - a[0]) * u, z0 = a[1] + (b[1] - a[1]) * u, x1 = A[0] + (B[0] - A[0]) * u, z1 = A[1] + (B[1] - A[1]) * u, y = foot ?? y0(x0, z0), t = H(x1, z1) + 0.02; return [x0 + (x1 - x0) * v, y + (t - y) * v, z0 + (z1 - z0) * v] }
    const tall = H(mx, mz) - (foot ?? y0(a[0], a[1])), cut = Math.max(0.35, 1 - top / Math.max(top + 0.1, tall)) // dressed as far as anybody sees from below; above it the mountain’s own rock
    if (foot !== null) c.patch((u, v) => { const x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u, y = y0(x, z); return [x, y + (foot - y) * v, z] }, nu, Math.max(1, Math.round((foot - y0(a[0], a[1])) / 1.2)), mat, { normal: () => face })
    c.patch((u, v) => at(u, v * cut), nu, Math.max(2, Math.round((tall * cut) / 1.2)), mat, { normal: () => face }); c.patch((u, v) => { const p = at(u, cut + (1 - cut) * v), k = v > 0 && v < 1 ? 0.09 * Math.sin(p[0] * 5.1 + p[1] * 3.7 + p[2] * 4.3) : 0; const [i, j] = [out[e], out[(e + 1) % n]]; return [p[0] + (i[0] + (j[0] - i[0]) * u) * Math.abs(k), p[1], p[2] + (i[1] + (j[1] - i[1]) * u) * Math.abs(k)] }, Math.max(2, nu), 4, cliff, { normal: () => face })
  }
}
/**
 * A carved collar round a mouth, as round the shafts of temples cut into a hill: low walls with a band of leaves and a coping, level each by itself and stepping down with the slope, between
 * square piers with little roofs. A round mouth has one wall all round. ring as above, already as wide as the mouth is.
 */
export function kerb(c, ring, H, { mat = sandstone, wide = 0.6 } = {}) {
  const n = ring.length, D = Math.min(0.5, wide * 0.8), mx = ring.reduce((s, p) => s + p[0] / n, 0), mz = ring.reduce((s, p) => s + p[1] / n, 0), round = n > 6
  const outward = (pts, closed) => { const w = new Way(pts, closed), g = w.legs[0], m = [(g.a[0] + g.b[0]) / 2, (g.a[1] + g.b[1]) / 2]; return g.F[0] * (m[0] - mx) + g.F[1] * (m[1] - mz) > 0 ? w : new Way([...pts].reverse(), closed) }
  const ground = (pts) => { const h = pts.flatMap(([x, z]) => { const l = Math.hypot(x - mx, z - mz) || 1; return [0, D + 0.15].map((d) => H(x + ((x - mx) / l) * d, z + ((z - mz) / l) * d)) }); return [Math.min(...h), Math.max(...h)] }
  const wall = (pts, closed, seed) => { const [lo, hi] = ground(pts), g = lo - 0.55, t = hi + 0.56; run(c, outward(pts, closed), finer(worn([[0, g] /* closed below too: the shaft's mouth is a little wider */, [D, g], [D, hi + 0.06], [D - 0.07, hi + 0.11], [D - 0.07, t - 0.17], [D, t - 0.12], [D + 0.03, t - 0.03], [D - 0.03, t], [0.03, t], [0, t - 0.04], [0, g]], 0.018, 1), hi + 0.12, t - 0.18, 0.08), { mat, step: 0.24, rough: 0.012, seed, thin: 0.008, band: { name: seed % 2 ? 'scroll-c' : 'creeper', y0: hi + 0.115, y1: t - 0.175 } }); return t }
  if (round) return void wall(ring, true, Math.round(mx * 7))
  const tops = ring.map(() => -1e9); ring.forEach((a, e) => { const f = (e + 1) % n, b = ring[f], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / 0.9)), at = (k) => [a[0] + ((b[0] - a[0]) * k) / m, a[1] + ((b[1] - a[1]) * k) / m]; for (let k = 0; k < m; k++) { const t = wall([at(k), at(k + 1)], false, e * 5 + k + Math.round(mx)); if (k === 0) tops[e] = Math.max(tops[e], t); if (k === m - 1) tops[f] = Math.max(tops[f], t) } })
  ring.forEach((p, e) => {
    const a = ring[(e + n - 1) % n], b = ring[(e + 1) % n], u = [p[0] - a[0], p[1] - a[1]], v = [p[0] - b[0], p[1] - b[1]], U = u.map((q) => q / Math.hypot(...u)), V = v.map((q) => q / Math.hypot(...v)), R = D + 0.09, at = (i, j) => [p[0] + U[0] * i + V[0] * j, p[1] + U[1] * i + V[1] * j], sq = [at(-0.05, -0.05), at(R, -0.05), at(R, R), at(-0.05, R)], m = at((R - 0.05) / 2, (R - 0.05) / 2), half = (R + 0.05) / 2, [lo] = ground([p]), t = tops[e]
    let w = new Way(sq, true); const g = w.legs[0]; if (g.F[0] * ((g.a[0] + g.b[0]) / 2 - m[0]) + g.F[1] * ((g.a[1] + g.b[1]) / 2 - m[1]) < 0) w = new Way([...sq].reverse(), true)
    run(c, w, worn([[0, lo - 0.6], [0, t + 0.06], [0.05, t + 0.1], [0.05, t + 0.17], [-half * 0.45, t + 0.27], [-half * 0.45, t + 0.32], [-half + 0.01, t + 0.46]], 0.012, 1), { mat, step: 1, rough: 0.008, seed: e })
  })
}
