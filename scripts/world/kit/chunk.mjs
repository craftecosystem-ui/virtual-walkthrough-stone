/** One room’s stone while it is being carved: points, the way they face, what they are cut from, and the patches they are made of. */
import { righted, turnedOnes } from '../folds.mjs'
import { MeshoptSimplifier } from 'meshoptimizer'
import { fine } from '../pillar.mjs'
import { add, cross, len, norm } from './vec.mjs'

await MeshoptSimplifier.ready
export class Chunk {
  constructor(name) { this.name = name; this.p = []; this.n = []; this.m = []; this.i = []; /** its own place on a light map, for rooms lit point by point: see chart() */ this.map = null; /** the height of a room upstairs: light is finest near its floor */ this.floor = 0; this.laying = false }
  get verts() { return this.p.length / 3 }
  /** Grid patch from a function (u, v in 0..1) -> point. Normal = dU x dV. `flip` turns it round. */
  /** From now on every patch keeps where it lies on a light map (s to the right, t up, in metres of the finest light) and which way that runs, and may carry carving. */
  mapped() { this.map = { of: [], uv: [], tan: [], orn: [], charts: [] }; return this }
  /** Measures a grid along its own surface: lengths across and up, shorter where light may be coarse. */
  chart(at, nu, nv) {
    const s = [0], t = [0], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
    for (let i = 1; i <= nu; i++) { let m = 0, y = 1e9; for (let j = 0; j <= nv; j++) { m = Math.max(m, d(at(i, j), at(i - 1, j))); y = Math.min(y, at(i, j)[1], at(i - 1, j)[1]) } s.push(s[i - 1] + m * fine(y - this.floor)) }
    for (let j = 1; j <= nv; j++) { let m = 0, y = 1e9; for (let i = 0; i <= nu; i++) { m = Math.max(m, d(at(i, j), at(i, j - 1))); y = Math.min(y, at(i, j)[1], at(i, j - 1)[1]) } t.push(t[j - 1] + m * fine(y - this.floor)) }
    this.map.charts.push([s[nu], t[nv]]); return { id: this.map.charts.length - 1, s, t }
  }
  keep(ch, i, j, tan, orn) { const M = this.map; M.of.push(ch.id); M.uv.push(ch.s[i], ch.t[j]); M.tan.push(...tan); M.orn.push(...(orn ? [orn[0], orn[1], orn[2], orn[3] ?? 1] : [0, 0, -1, 1])) }
  /** Points that came without a place on the map keep their turn on it: -1, to be unwrapped later (charts.mjs). */
  pad() { const M = this.map; if (M && !this.laying) while (M.of.length < this.verts) { M.of.push(-1); M.uv.push(0, 0); M.tan.push(0, 0, 0); M.orn.push(0, 0, -1, 1) } }
  /** For check.mjs: which lines of which file made the triangles that follow. */
  trace() { if (globalThis.TRACE_STONE) (this.from ??= []).push([this.i.length, [...new Error().stack.matchAll(/((?:kit|rooms)\/\w+)\.mjs:(\d+)/g)].filter((m) => m[1] !== 'kit/chunk').map((m) => `${m[1]}:${m[2]}`)]) }
  patch(f, nu, nv, mat, { flip = false, skip = null, flat = false, normal = null, orn = null, thin = 0, keepEdge = true, ring = false, even = false /* a point faces halfway between the two faces it joins, however unequal they are: in a narrow groove nothing is lit as if it were its back */, sound = false /* where thinning leaves a face that looks away from its own points, they are turned to it (folds.mjs) */ } = {}) { // ring: its last column stands on its first, and the light must not show where
    const g = []; this.trace(); this.pad()
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) g.push(f(i / nu, j / nv, i, j))
    const at = (i, j) => g[j * (nu + 1) + i], ch = this.map ? this.chart(at, nu, nv) : null, dir = (i, j) => { const d = add(at(Math.min(nu, i + 1), j), at(Math.max(0, i - 1), j), -1); return len(d) > 1e-6 ? norm(d) : norm(add(at(nu, j), at(0, j), -1)) }
    if (normal) { const a = at(0, 0), n = normal(0, 0); let w = 0; for (let j = 0; j < nv && !w; j++) { const c = cross(add(at(1, j), at(0, j), -1), add(at(0, j + 1), at(0, j), -1)), m = normal(0, j); w = c[0] * m[0] + c[1] * m[1] + c[2] * m[2] } void a; void n; flip = w < 0 }
    if (flat) {
      const base = this.verts, first = this.i.length; this.laying = true
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        if (skip?.(i, j)) continue
        const was = this.verts; this.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), mat, flip); if (ch && this.verts > was) for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]) this.keep(ch, a, b, dir(a, b), orn?.(a, b, g[b * (nu + 1) + a]))
      }
      this.laying = false; if (orn) this.lit(base, first); return
    }
    const base = this.verts, first = this.i.length, used = new Int32Array(g.length).fill(-1)
    const vert = (i, j) => {
      const k = j * (nu + 1) + i
      if (used[k] >= 0) return used[k]
      const i0 = i ? i - 1 : ring ? nu - 1 : 0, i1 = i < nu ? i + 1 : ring ? 1 : nu, a = at(i0, j), b = at(i1, j), c = at(i, Math.max(0, j - 1)), d = at(i, Math.min(nv, j + 1))
      let across = add(b, a, -1), up = add(d, c, -1)
      if (even) { const o = at(i, j), half = (p, q) => { const x = add(o, p, -1), y = add(q, o, -1), l = len(x), m = len(y), s = l < 1e-6 ? y : m < 1e-6 ? x : add(x.map((v) => v / l), y.map((v) => v / m)); return len(s) > 1e-3 ? s : null }; across = half(a, b) ?? across; up = half(c, d) ?? up }
      if (len(across) < 1e-6) { const q = j ? j - 1 : j + 1; across = add(at(i1, q), at(i0, q), -1) } // where a whole row runs together in one point, it faces as the next row does
      if (len(up) < 1e-6) { const q = i ? i - 1 : i + 1; up = add(at(q, Math.min(nv, j + 1)), at(q, Math.max(0, j - 1)), -1) }
      let n = norm(cross(across, up))
      if (flip) n = n.map((v) => -v)
      if (normal) n = normal(i, j)
      if (ch) this.keep(ch, i, j, dir(i, j), orn?.(i, j, g[k]))
      this.p.push(...g[k]); this.n.push(...n); this.m.push(mat)
      return (used[k] = this.verts - 1)
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      if (skip?.(i, j)) continue
      const a = vert(i, j), b = vert(i + 1, j), c = vert(i + 1, j + 1), d = vert(i, j + 1)
      flip ? this.i.push(a, c, b, a, d, c) : this.i.push(a, b, c, a, c, d)
    }
    if (thin) this.thin(base, first, thin, keepEdge); if (sound) this.sound(base, first)
    if (orn) this.lit(base, first) // last of all: it goes by the way the points face, and `sound` turns some of them round
  }
  /**
   * Carving is lit by the directions on its sheet, and those need to know how the picture lies on the stone (engine/shaders.ts, gT and gB). The stone tells it, whoever laid it and whatever sign was given:
   * the tangent of a patch runs along its picture, and each point knows whether the picture's height goes to the left of that or, mirrored, to the right.
   */
  lit(base, first) {
    const M = this.map; if (!M || this.verts === base) return
    const O = M.orn, p = this.p, n = this.n, sub = (a, b) => [p[a * 3] - p[b * 3], p[a * 3 + 1] - p[b * 3 + 1], p[a * 3 + 2] - p[b * 3 + 2]], dot = (a, l, v) => a[0] * l[v * 3] + a[1] * l[v * 3 + 1] + a[2] * l[v * 3 + 2], up = new Float64Array(this.verts - base); let along = 0
    for (let t = first; t < this.i.length; t += 3) {
      const f = [this.i[t], this.i[t + 1], this.i[t + 2]], [a, b, c] = f, k = O[a * 4 + 2]; if (k < 0 || k >= 1000) continue
      const u1 = O[b * 4] - O[a * 4], v1 = O[b * 4 + 1] - O[a * 4 + 1], u2 = O[c * 4] - O[a * 4], v2 = O[c * 4 + 1] - O[a * 4 + 1], D = u1 * v2 - u2 * v1; if (Math.abs(D) < 1e-10) continue
      const e = sub(b, a), g = sub(c, a), s = Math.sign(D), U = e.map((x, q) => (x * v2 - g[q] * v1) * s), W = g.map((x, q) => (x * u1 - e[q] * u2) * s)
      for (const v of f) { along += dot(U, M.tan, v); up[v - base] += dot(cross([n[v * 3], n[v * 3 + 1], n[v * 3 + 2]], [M.tan[v * 3], M.tan[v * 3 + 1], M.tan[v * 3 + 2]]), W, 0) }
    }
    const turn = along < 0 ? -1 : 1; for (let v = base; v < this.verts; v++) { if (turn < 0) for (let q = 0; q < 3; q++) M.tan[v * 3 + q] *= -1; if (up[v - base]) O[v * 4 + 3] = Math.sign(up[v - base]) * turn }
  }
  /** Leaves out every point of the last patch without which its surface strays no more than `error` metres. */
  thin(base, first, error, keepEdge = true) {
    const n = this.verts - base; if (n < 12) return
    const all = Uint32Array.from(this.i.slice(first), (v) => v - base), P = Float32Array.from(this.p.slice(base * 3)), [J] = MeshoptSimplifier.simplify(all, P, 3, 0, error, keepEdge ? ['ErrorAbsolute', 'LockBorder'] : ['ErrorAbsolute'])
    const to = new Int32Array(n).fill(-1), M = this.map, cut = (a, w) => { const src = a.slice(base * w); a.length = base * w; return src }, put = (a, src, w, v) => { for (let c = 0; c < w; c++) a.push(src[v * w + c]) }
    const parts = [[this.p, 3], [this.n, 3], [this.m, 1], ...(M ? [[M.of, 1], [M.uv, 2], [M.tan, 3], [M.orn, 4]] : [])].map(([a, w]) => [a, cut(a, w), w]); this.i.length = first; let m = 0
    for (const v of J) { if (to[v] < 0) { to[v] = m++; for (const [a, src, w] of parts) put(a, src, w, v) } this.i.push(base + to[v]) }
  }
  /** Points from `base` on that look away from their own faces are turned to them. */
  sound(base, first) {
    const N = this.n.slice(base * 3); righted({ p: this.p.slice(base * 3), n: N, i: this.i.slice(first).map((v) => v - base) }); for (let q = 0; q < N.length; q++) this.n[base * 3 + q] = N[q]; this.apart(first)
  }
  /** A face that still looks away from its points, from the triangle at `first` on, gets three of its own, which face as it does. */
  apart(first) {
    const own = []; turnedOnes({ p: this.p, n: this.n, i: this.i.slice(first) }, (t) => own.push(first + t)); const M = this.map, lists = [[this.p, 3], [this.m, 1], ...(M ? [[M.of, 1], [M.uv, 2], [M.tan, 3], [M.orn, 4]] : [])]
    for (const t of own) { const [a, b, d] = [0, 1, 2].map((e) => this.p.slice(this.i[t + e] * 3, this.i[t + e] * 3 + 3)), n = norm(cross(add(b, a, -1), add(d, a, -1))); for (let e = 0; e < 3; e++) { const v = this.i[t + e]; for (const [l, w] of lists) for (let q = 0; q < w; q++) l.push(l[v * w + q]); this.n.push(...n); this.i[t + e] = this.verts - 1 } }
  }
  quad(a, b, c, d, mat, flip = false) {
    this.trace(); this.pad()
    let n = cross(add(b, a, -1), add(c, a, -1)); if (len(n) < 1e-9) n = cross(add(c, a, -1), add(d, a, -1)); if (len(n) < 1e-9) return
    n = norm(n); if (flip) n = n.map((v) => -v)
    const k = this.verts
    for (const q of [a, b, c, d]) { this.p.push(...q); this.n.push(...n); this.m.push(mat) }
    flip ? this.i.push(k, k + 2, k + 1, k, k + 3, k + 2) : this.i.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  /** Flat rectangle o + u*U + v*V, cut on exact lines; `holes` are [u0, v0, u1, v1] in metres; `disp(u, v)` pushes along -normal. */
  plane(o, U, V, mat, step = 1, { holes = [], disp = null, top = null, orn = null } = {}) {
    const lu = len(U), lv = len(V), eu = norm(U), ev = norm(V), n = norm(cross(U, V))
    const lines = (L, cuts) => {
      const c = [...new Set([0, L, ...cuts.filter((x) => x > 1e-6 && x < L - 1e-6)])].sort((a, b) => a - b), out = [0]
      for (let k = 1; k < c.length; k++) { const s = Math.max(1, Math.round((c[k] - c[k - 1]) / step)); for (let q = 1; q <= s; q++) out.push(c[k - 1] + ((c[k] - c[k - 1]) * q) / s) }
      return out
    }
    const us = lines(lu, holes.flatMap((h) => [h[0], h[2]])), vs = lines(lv, holes.flatMap((h) => [h[1], h[3]]))
    const nearHole = (u, v) => holes.some((h) => u > h[0] - 0.02 && u < h[2] + 0.02 && v > h[1] - 0.02 && v < h[3] + 0.02)
    this.patch((_, __, i, j) => {
      const u = us[i]; let v = vs[j]
      if (top) v = v * (top(add(o, eu, u)) / lv)
      const p = add(add(o, eu, u), ev, v)
      const edge = i === 0 || i === us.length - 1 || j === 0 || j === vs.length - 1 || nearHole(u, vs[j])
      return disp && !edge ? add(p, n, -disp(u, v, p)) : p
    }, us.length - 1, vs.length - 1, mat, { orn: orn ? (i, j) => orn(us[i], vs[j]) : null, skip: (i, j) => { const u = (us[i] + us[i + 1]) / 2, v = (vs[j] + vs[j + 1]) / 2; return holes.some((h) => u > h[0] && u < h[2] && v > h[1] && v < h[3]) } })
  }
  /** Outward box; `faces` picks from 'x-x+y-y+z-z+'. */
  box(x0, y0, z0, x1, y1, z1, mat, step = 1.2, faces = 'x-x+y+z-z+') {
    const X = x1 - x0, Y = y1 - y0, Z = z1 - z0
    if (faces.includes('x+')) this.plane([x1, y0, z1], [0, 0, -Z], [0, Y, 0], mat, step)
    if (faces.includes('x-')) this.plane([x0, y0, z0], [0, 0, Z], [0, Y, 0], mat, step)
    if (faces.includes('z+')) this.plane([x0, y0, z1], [X, 0, 0], [0, Y, 0], mat, step)
    if (faces.includes('z-')) this.plane([x1, y0, z0], [-X, 0, 0], [0, Y, 0], mat, step)
    if (faces.includes('y+')) this.plane([x0, y1, z1], [X, 0, 0], [0, 0, -Z], mat, step)
    if (faces.includes('y-')) this.plane([x0, y0, z0], [X, 0, 0], [0, 0, Z], mat, step)
  }
  /** Turned form about a vertical axis. profile: [r, y][]; rad(theta) shapes the section. */
  lathe(cx, cz, profile, seg, mat, { rad = null, flat = false, a0 = 0, a1 = Math.PI * 2, flip = false, step = 0 } = {}) {
    if (step) { const src = profile, of = []; profile = [src[0]]; of.push(0); for (let j = 1; j < src.length; j++) { const [r0, y0] = src[j - 1], [r1, y1] = src[j], n = Math.max(1, Math.round(Math.hypot(r1 - r0, y1 - y0) / step)); for (let k = 1; k <= n; k++) { profile.push([r0 + ((r1 - r0) * k) / n, y0 + ((y1 - y0) * k) / n]); of.push(k === n ? j : j - 1) } } const f = rad; if (f) rad = (a, j) => f(a, of[j]) }
    this.patch((u, _, __, j) => {
      const a = a0 + (a1 - a0) * u, [r, y] = profile[j], k = r * (rad ? rad(a, j) : 1)
      return [cx + Math.sin(a) * k, y, cz + Math.cos(a) * k]
    }, seg, profile.length - 1, mat, { flat, flip, ring: Math.abs(a1 - a0 - Math.PI * 2) < 1e-6 })
  }
  /** Extruded polygon (counter-clockwise seen from above, x/z) through [scale, y] rings, crisp edges. */
  poly(cx, cz, pts, rings, mat, step = 1.4, { skipEdge = null, cap = true } = {}) {
    for (let e = 0; e < pts.length; e++) {
      if (skipEdge?.(e)) continue
      const a = pts[e], b = pts[(e + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) * rings[0][0]
      const n = Math.max(1, Math.round(L / step))
      for (let r = 0; r < rings.length - 1; r++) {
        const [s0, y0] = rings[r], [s1, y1] = rings[r + 1], nv = Math.max(1, Math.round(Math.hypot(y1 - y0, (s1 - s0) * 5) / step))
        this.patch((u, v) => { const s = s0 + (s1 - s0) * v; return [cx + (a[0] + (b[0] - a[0]) * u) * s, y0 + (y1 - y0) * v, cz + (a[1] + (b[1] - a[1]) * u) * s] }, n, nv, mat)
      }
    }
    void cap
  }
}
