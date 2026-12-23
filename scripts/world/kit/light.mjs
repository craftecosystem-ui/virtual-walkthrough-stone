/** Openings for daylight: a shaft cut up to the mountain's skin, and the kerb of rough blocks that keeps the rain out of it. */
import { cliff } from './stone.mjs'

/** Which way round a ring goes, 1 or -1; it may be bent, like the long opening of the White Gallery. */
const area = (ring) => Math.sign(ring.reduce((s, p, k) => { const q = ring[(k + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1] }, 0))
/** ring: [x, z][] round the opening, counter-clockwise from above in x/z as chunk.poly has it; y0(x, z): where the shaft begins; H(x, z): the skin. `far`: how much wider it is there. */
export function shaft(c, ring, y0, H, mat, { far = 0, step = 0.6, top = 3.2 } = {}) {
  const n = ring.length, mx = ring.reduce((s, p) => s + p[0], 0) / n, mz = ring.reduce((s, p) => s + p[1], 0) / n, wide = ring.map(([x, z]) => { const l = Math.hypot(x - mx, z - mz) || 1; return [x + ((x - mx) / l) * far, z + ((z - mz) / l) * far] })
  for (let e = 0; e < n; e++) {
    const a = ring[e], b = ring[(e + 1) % n], A = wide[e], B = wide[(e + 1) % n], long = Math.hypot(b[0] - a[0], b[1] - a[1]), nu = Math.max(1, Math.round(long / step)), N = [-(b[1] - a[1]) / long, 0, (b[0] - a[0]) / long], s = area(ring), face = N.map((v) => v * s)
    const at = (u, v) => { const x0 = a[0] + (b[0] - a[0]) * u, z0 = a[1] + (b[1] - a[1]) * u, x1 = A[0] + (B[0] - A[0]) * u, z1 = A[1] + (B[1] - A[1]) * u, y = y0(x0, z0), t = H(x1, z1) + 0.02; return [x0 + (x1 - x0) * v, y + (t - y) * v, z0 + (z1 - z0) * v] }
    const tall = H(mx, mz) - y0(a[0], a[1]), cut = Math.max(0.35, 1 - top / Math.max(top + 0.1, tall)) // dressed as far as anybody sees from below; above it the mountain’s own rock
    c.patch((u, v) => at(u, v * cut), nu, Math.max(2, Math.round((tall * cut) / 1.2)), mat, { normal: () => face }); c.patch((u, v) => { const p = at(u, cut + (1 - cut) * v), k = v > 0 && v < 1 ? 0.09 * Math.sin(p[0] * 5.1 + p[1] * 3.7 + p[2] * 4.3) : 0; return [p[0] - face[0] * Math.abs(k), p[1], p[2] - face[2] * Math.abs(k)] }, Math.max(2, nu), 4, cliff, { normal: () => face })
  }
}
/** Rough blocks round a mouth, their feet under the skin. ring as above, already as wide as the mouth is. */
export function kerb(c, ring, H, { mat = cliff, wide = 0.85 } = {}) {
  const line = [[0, -0.7], [0, 0.32], [0.05, 0.43], [0.16, 0.49], [0.66, 0.46], [0.8, 0.38], [0.9, 0.2], [1.0, -0.8]].map(([o, y]) => [o * wide, y]), n = ring.length
  const out = (e) => { const p = ring[e % n], q = ring[(e + 1) % n], r = ring[(e + n - 1) % n], w = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); let v = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; if (area(ring) < 0) v = [-v[0], -v[1]]; return v }, u = w(p, q), v = w(r, p), k = Math.max(0.35, 1 + u[0] * v[0] + u[1] * v[1]); return [(u[0] + v[0]) / k, (u[1] + v[1]) / k] }
  for (let e = 0; e < n; e++) {
    const a = ring[e], b = ring[(e + 1) % n], A = out(e), B = out(e + 1), m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.55)), turned = (() => { const x = b[0] - a[0], z = b[1] - a[1], o = [A[0] + B[0], A[1] + B[1]]; return x * o[1] - z * o[0] > 0 })()
    c.patch((u, _, i, j) => { const [o, y] = line[j], X = a[0] + (b[0] - a[0]) * u + (A[0] + (B[0] - A[0]) * u) * o, Z = a[1] + (b[1] - a[1]) * u + (A[1] + (B[1] - A[1]) * u) * o, end = i === 0 || i === m, w = end || j === 0 || j === 7 ? 0 : 0.07 * Math.sin(X * 3.1 + Z * 2.3 + j) + 0.05 * Math.sin((X - Z) * 7.7); return [X, H(X, Z) + y + w, Z] }, m, line.length - 1, mat, { flip: turned })
  }
}
