/** Carves the museum out of the plan: every surface as a tessellated patch, so light can be baked per vertex. */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { ShapeUtils, Vector2 } from 'three'
import { MAP, onWall, PARTNERS, PLACES, project } from '../../src/stone/world/atlas.ts'
import { indiaRings } from '../../src/stone/world/indiaGeometry.ts'
import * as P from '../../src/stone/world/plan.ts'
import { fine, pillar as tallPillar, proud, STANDING, TILE, turned } from './pillar.mjs'
export const MAT = { cliff: 0, sandstone: 1, basalt: 2, marble: 3, paving: 4, granite: 5, limestone: 6, jali: 7, inlay: 8, gold: 9, land: 10, ashlar: 12 }
/** Linear colour each stone returns, measured from the scans (what bounced light is tinted by). */
const L = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../../src/stone/world/layers.json'))), mean = (n, k = 1) => L[n].mean.map((v) => Math.min(0.85, v * k))
export const ALBEDO = [mean('cliff_side', 1.25), mean('red_sand', 1.35), mean('quarry_wall_02', 1.3), mean('Marble012', 1.6), mean('red_sandstone_pavement', 1.5), mean('Marble016'), mean('worn_rock_natural_01'), mean('red_sand', 1.35), mean('Marble012', 1.45), [0.8, 0.52, 0.2], mean('rocky_trail'), mean('rocky_trail'), mean('red_sand', 1.3)]
const { cliff, sandstone, basalt, marble, paving, granite, limestone, jali, inlay, gold, land, ashlar } = MAT
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s]
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const len = (a) => Math.hypot(...a)
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }

export class Chunk {
  constructor(name) { this.name = name; this.p = []; this.n = []; this.m = []; this.i = []; /** its own place on a light map, for rooms lit point by point: see chart() */ this.map = null }
  get verts() { return this.p.length / 3 }
  /** Grid patch from a function (u, v in 0..1) -> point. Normal = dU x dV. `flip` turns it round. */
  /** From now on every patch keeps where it lies on a light map (s to the right, t up, in metres of the finest light) and which way that runs, and may carry carving. */
  mapped() { this.map = { of: [], uv: [], tan: [], orn: [], charts: [] }; return this }
  /** Measures a grid along its own surface: lengths across and up, shorter where light may be coarse. */
  chart(at, nu, nv) {
    const s = [0], t = [0], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
    for (let i = 1; i <= nu; i++) { let m = 0, y = 1e9; for (let j = 0; j <= nv; j++) { m = Math.max(m, d(at(i, j), at(i - 1, j))); y = Math.min(y, at(i, j)[1], at(i - 1, j)[1]) } s.push(s[i - 1] + m * fine(y)) }
    for (let j = 1; j <= nv; j++) { let m = 0, y = 1e9; for (let i = 0; i <= nu; i++) { m = Math.max(m, d(at(i, j), at(i, j - 1))); y = Math.min(y, at(i, j)[1], at(i, j - 1)[1]) } t.push(t[j - 1] + m * fine(y)) }
    this.map.charts.push([s[nu], t[nv]]); return { id: this.map.charts.length - 1, s, t }
  }
  keep(ch, i, j, tan, orn) { const M = this.map; M.of.push(ch.id); M.uv.push(ch.s[i], ch.t[j]); M.tan.push(...tan); M.orn.push(...(orn ? [orn[0], orn[1], orn[2], orn[3] ?? 1] : [0, 0, -1, 1])) }
  /** For check.mjs: which lines of this file made the triangles that follow. */
  trace() { if (globalThis.TRACE_STONE) (this.from ??= []).push([this.i.length, [...new Error().stack.matchAll(/geometry\.mjs:(\d+)/g)].map((m) => +m[1]).filter((l) => l > 110)]) }
  patch(f, nu, nv, mat, { flip = false, skip = null, flat = false, normal = null, orn = null } = {}) {
    const g = []; this.trace()
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) g.push(f(i / nu, j / nv, i, j))
    const at = (i, j) => g[j * (nu + 1) + i], ch = this.map ? this.chart(at, nu, nv) : null, dir = (i, j) => { const d = add(at(Math.min(nu, i + 1), j), at(Math.max(0, i - 1), j), -1); return len(d) > 1e-6 ? norm(d) : norm(add(at(nu, j), at(0, j), -1)) }
    if (normal) { const a = at(0, 0), n = normal(0, 0); let w = 0; for (let j = 0; j < nv && !w; j++) { const c = cross(add(at(1, j), at(0, j), -1), add(at(0, j + 1), at(0, j), -1)), m = normal(0, j); w = c[0] * m[0] + c[1] * m[1] + c[2] * m[2] } void a; void n; flip = w < 0 }
    if (flat) {
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
        if (skip?.(i, j)) continue
        const was = this.verts; this.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), mat, flip); if (ch && this.verts > was) for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]) this.keep(ch, a, b, dir(a, b), null)
      }
      return
    }
    const base = this.verts, used = new Int32Array(g.length).fill(-1)
    const vert = (i, j) => {
      const k = j * (nu + 1) + i
      if (used[k] >= 0) return used[k]
      const a = at(Math.max(0, i - 1), j), b = at(Math.min(nu, i + 1), j), c = at(i, Math.max(0, j - 1)), d = at(i, Math.min(nv, j + 1))
      let n = norm(cross(add(b, a, -1), add(d, c, -1)))
      if (flip) n = n.map((v) => -v)
      if (normal) n = normal(i, j)
      if (ch) this.keep(ch, i, j, dir(i, j), orn?.(i, j, g[k]))
      this.p.push(...g[k]); this.n.push(...n); this.m.push(mat)
      return (used[k] = this.verts - 1)
    }
    void base
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      if (skip?.(i, j)) continue
      const a = vert(i, j), b = vert(i + 1, j), c = vert(i + 1, j + 1), d = vert(i, j + 1)
      flip ? this.i.push(a, c, b, a, d, c) : this.i.push(a, b, c, a, c, d)
    }
  }
  quad(a, b, c, d, mat, flip = false) {
    this.trace()
    let n = cross(add(b, a, -1), add(c, a, -1)); if (len(n) < 1e-9) n = cross(add(c, a, -1), add(d, a, -1)); if (len(n) < 1e-9) return
    n = norm(n); if (flip) n = n.map((v) => -v)
    const k = this.verts
    for (const q of [a, b, c, d]) { this.p.push(...q); this.n.push(...n); this.m.push(mat) }
    flip ? this.i.push(k, k + 2, k + 1, k, k + 3, k + 2) : this.i.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  /** Flat rectangle o + u*U + v*V, cut on exact lines; `holes` are [u0, v0, u1, v1] in metres; `disp(u, v)` pushes along -normal. */
  plane(o, U, V, mat, step = 1, { holes = [], disp = null, top = null } = {}) {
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
    }, us.length - 1, vs.length - 1, mat, { skip: (i, j) => { const u = (us[i] + us[i + 1]) / 2, v = (vs[j] + vs[j + 1]) / 2; return holes.some((h) => u > h[0] && u < h[2] && v > h[1] && v < h[3]) } })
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
    }, seg, profile.length - 1, mat, { flat, flip })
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

const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s) }
const strata = (y) => { const k = Math.floor(y / 1.7), f = y / 1.7 - k, a = hash(k), b = hash(k + 1); return a + (b - a) * Math.min(1, Math.max(0, (f - 0.72) / 0.28)) }
/** Quarry face: horizontal lifts left by the masons, plus slow waviness. */
const quarry = (amp) => (u, v) => Math.max(0, amp * (0.75 * strata(v) + 0.35 * (0.5 + 0.5 * Math.sin(u * 0.45 + v * 0.23) * Math.sin(v * 0.31 - u * 0.11))))
/** Broken natural rock: buttresses, ledges and clefts. */
const crag = (amp) => (u, v) => { const r = (x) => 1 - Math.abs(Math.sin(x)); return amp * Math.min(1, v / 14) * (0.42 * r(u * 0.21 + 0.9 * Math.sin(v * 0.11)) + 0.26 * r(u * 0.53 + v * 0.17 + 2) + 0.2 * strata(v * 0.8 + 1.4 * Math.sin(u * 0.16)) + 0.12 * r(v * 0.62 + u * 0.9)) }
/** Plan of a North Indian tower: a square with stepped offsets (rathas), counter-clockwise from above in x/z. */
export function ratha(h) {
  const s = [[1, 0.36], [0.9, 0.36], [0.9, 0.66], [0.78, 0.66], [0.78, 0.78]], q = []
  const half = [...s.map(([a, b]) => [a, b]), ...s.slice(0, -1).reverse().map(([a, b]) => [b, a])]
  for (let k = 0; k < 4; k++) { const c = Math.round(Math.cos((k * Math.PI) / 2)), t = Math.round(Math.sin((k * Math.PI) / 2)); for (const [a, b] of half) { const x = a, z = -b; q.push([(x * c + z * t) * h, (-x * t + z * c) * h]) } }
  // edges must run so that (edge x up) points outwards
  let area = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; area += a[0] * b[1] - b[0] * a[1] }
  return area > 0 ? q.reverse() : q
}

/** The great panels' heights (reliefs.py), read between the points: panel, 0..1 across, 0..1 up -> metres proud of the ground. */
const RELIEF = (() => { const W = 192, H = 236, d = new Uint16Array(zlib.gunzipSync(fs.readFileSync(path.join(import.meta.dirname, 'data/reliefs.u16.gz'))).buffer.slice(0)); return (k, u, v) => { const x = Math.min(W - 1.001, Math.max(0, u * W - 0.5)), y = Math.min(H - 1.001, Math.max(0, (1 - v) * H - 0.5)), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, g = (p, q) => d[(k * H + j + q) * W + i + p]; return (((g(0, 0) * (1 - a) + g(1, 0) * a) * (1 - b) + (g(0, 1) * (1 - a) + g(1, 1) * a) * b) / 65535) * 0.46 } })()
/** The seated figure (colossus.mjs), one unit high, facing +z, with smooth normals. */
const COLOSSUS_MESH = (() => { const b = zlib.gunzipSync(fs.readFileSync(path.join(import.meta.dirname, 'data/colossus.bin.gz'))), ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.length), [nv, ni] = new Uint32Array(ab, 0, 2), p = new Float32Array(ab, 8, nv * 3), i = new Uint32Array(ab, 8 + nv * 12, ni), n = new Float32Array(nv * 3)
  for (let t = 0; t < ni; t += 3) { const [a, q, c] = [i[t] * 3, i[t + 1] * 3, i[t + 2] * 3], N = cross([0, 1, 2].map((k) => p[q + k] - p[a + k]), [0, 1, 2].map((k) => p[c + k] - p[a + k])); for (const v of [a, q, c]) for (let k = 0; k < 3; k++) n[v + k] += N[k] }
  for (let v = 0; v < nv * 3; v += 3) { const N = norm([n[v], n[v + 1], n[v + 2]]); n[v] = N[0]; n[v + 1] = N[1]; n[v + 2] = N[2] } return { p, n, i } })()

const plainPillar = await tallPillar({ col: 0.3, row: 0.5, error: 0.012, carve: false })

/** Every room's stone. `plain`: rooms whose carving no longer fits the plan, left out here (stones.mjs builds those from the plan itself). */
export function build(plain = new Set()) {
  const Z = Object.fromEntries(['terrain', 'land', ...P.ZONES.flatMap((z) => (z.id === 'rim' ? [] : z.id === 'hall' ? ['hall', 'pillars'] : [z.id]))].map((n) => [n, new Chunk(n)]))
  const H = P.mountainY
  /* ---------------------------------------------------------------- the cleft */
  if (!plain.has('cleft')) {
    const c = Z.cleft, { z0, z1 } = P.CLEFT, L = z0 - z1, nz = 84, ny = 26
    for (const s of [-1, 1]) c.patch((u, v) => {
      const z = z1 + L * u, edge = P.cleftX(z) + s * P.cleftHalf(z), top = H(P.cleftX(z) + s * P.cleftHalf(z), z), y0 = P.MEANT.groundY(edge, z) - 0.1, y = y0 + (top - y0) * v
      const env = Math.sin(Math.PI * Math.min(1, v * 1.02)) * Math.min(1, u * 14)
      const bulge = env * (0.9 * Math.sin(y * 0.36 + z * 0.13 + s) + 0.45 * Math.sin(y * 0.95 - z * 0.21) + 0.5 * strata(y + z * 0.06))
      return [edge + s * Math.max(-0.35, bulge + env * 0.5), y, z]
    }, nz, ny, cliff, { flip: s < 0 })
    c.patch((u, v) => { const z = z0 + 14 - (L + 14) * v, zz = Math.min(z, z0), x = P.cleftX(zz) + (u * 2 - 1) * (P.cleftHalf(zz) + 1.5 + (z > z0 ? 8 : 0)); return [x, P.MEANT.groundY(0, Math.min(z, z0)), z] }, 8, 100, cliff)
  }
  /* ---------------------------------------------------------------- the court and its tower */
  if (!plain.has('court')) {
    const c = Z.court, C = P.COURT, M = P.MONO, W = C.wall, ch = P.cleftHalf(C.z), N = P.NAVE, G = P.MARBLE, D = P.SIDE
    const wall = (o, U, holes) => c.plane(o, U, [0, W, 0], ashlar, 1.5, { holes, disp: quarry(0.3), top: (p) => H(p[0], p[2]) })
    wall([C.x, 0, C.z], [-2 * C.x, 0, 0], [[C.x - ch, 0, C.x + ch, W]]) // south, faces north
    wall([-C.x, 0, -C.z], [2 * C.x, 0, 0], [[C.x - 5, 0, C.x + 5, 8]]) // north, faces south
    const w = 4.6
    wall([C.x, 0, -C.z], [0, 0, 2 * C.z], [[C.z + N.zc - 2, 0, C.z + N.zc + 2, 5], [C.z + N.zc - w, N.windowY - w, C.z + N.zc + w, N.windowY + w], [C.z + D.zc - D.door, 0, C.z + D.zc + D.door, D.doorH]]) // east
    wall([-C.x, 0, C.z], [0, 0, -2 * C.z], [[C.z - G.zc - 3, 0, C.z - G.zc + 3, 7], [C.z - D.zc - D.door, 0, C.z - D.zc + D.door, D.doorH]]) // west
    // the horseshoe window: a ring from the square cut in to the circle, proud of the wall
    const ring = (x, r0, r1sq, face) => c.patch((u, v) => { const a = u * Math.PI * 2, s = Math.sin(a), k = Math.cos(a), sq = r1sq / Math.max(Math.abs(s), Math.abs(k)), r = r0 + (sq - r0) * v; return [x - face * 0.5 * Math.sin(Math.PI * v), N.windowY + k * r, N.zc + s * r] }, 64, 6, sandstone, { flip: face < 0 })
    ring(C.x, N.windowR, w, 1)
    c.patch((u, v) => { const a = u * Math.PI * 2; return [C.x + (N.x0 - C.x) * v, N.windowY + Math.cos(a) * N.windowR, N.zc + Math.sin(a) * N.windowR] }, 48, 5, sandstone, { flip: true })
    // floor, moat, bridge
    const mo = M.moatOut, mi = M.moatIn
    c.plane([-C.x, 0, C.z], [2 * C.x, 0, 0], [0, 0, -2 * C.z], paving, 1, { holes: [[C.x - mo, C.z - M.z - mo, C.x + mo, C.z - M.z + mo]] })
    c.plane([-mi, -0.012, M.z + mi], [2 * mi, 0, 0], [0, 0, -2 * mi], inlay, 0.7)
    c.box(-M.bridge, M.bed, M.z + mi, M.bridge, 0, M.z + mo, paving, 0.8, 'x-x+y+')
    for (const s of [-1, 1]) { // moat walls
      c.plane([s * mo, M.bed, M.z - s * mo], [0, 0, s * 2 * mo], [0, -M.bed, 0], sandstone, 1.2)
      c.plane([s * mo, M.bed, M.z + s * mo], [-s * 2 * mo, 0, 0], [0, -M.bed, 0], sandstone, 1.2)
      c.plane([s * mi, M.bed, M.z + s * mi], [0, 0, -s * 2 * mi], [0, -M.bed, 0], sandstone, 1.2)
      c.plane([-s * mi, M.bed, M.z + s * mi], [s * 2 * mi, 0, 0], [0, -M.bed, 0], sandstone, 1.2)
    }
    c.plane([-mo, M.bed, M.z + mo], [2 * mo, 0, 0], [0, 0, -2 * mo], basalt, 2)
    // cloister along both sides
    for (const s of [-1, 1]) for (const [a, b] of [[-C.z, N.zc - 5.2], [N.zc + 5.2, C.z]]) {
      const x0 = s > 0 ? C.x - 6 : -C.x - 1.2, x1 = s > 0 ? C.x + 1.2 : -C.x + 6
      c.box(x0, 6.2, a, x1, 7.4, b, sandstone, 1.2, (s > 0 ? 'x-' : 'x+') + 'y+y-z-z+')
      const e = s > 0 ? x0 : x1; c.box(e - 0.35, 7.4, a, e + 0.35, 8.1, b, sandstone, 1.4, 'x-x+y+y-z-z+')
    }
    for (const [x, z] of P.CLOISTER) pillar(c, x, z, 6.2, 0.62, sandstone, 0.7)
    // ledges and pilasters give the walls their scale
    for (const [y, d] of [[13, 0.7], [21, 0.55], [29, 0.45]]) for (const s of [-1, 1]) {
      const x = s * C.x
      for (const [a, b] of y === 13 ? [[-C.z, N.zc - w - 0.4], [N.zc + w + 0.4, C.z]] : [[-C.z, C.z]]) c.box(s > 0 ? x - d : x - 1, y, a, s > 0 ? x + 1 : x + d, y + 0.7, b, sandstone, 1.8, (s > 0 ? 'x-' : 'x+') + 'y+y-z-z+')
      for (const [a, b] of s > 0 ? [[-C.x, -ch - 1.5], [ch + 1.5, C.x]] : [[-C.x, C.x]]) c.box(a, y, s > 0 ? C.z - d : -C.z - 1, b, y + 0.7, s > 0 ? C.z + 1 : -C.z + d, sandstone, 1.8, (s > 0 ? 'z-' : 'z+') + 'y+y-x-x+')
    }
    for (const s of [-1, 1]) for (let z = -36; z <= 36; z += 8) if (Math.abs(z - N.zc) > 5.6) c.box(s > 0 ? C.x - 0.5 : -C.x - 1, 8, z - 0.55, s > 0 ? C.x + 1 : -C.x + 0.5, 13, z + 0.55, sandstone, 1.6, (s > 0 ? 'x-' : 'x+') + 'z-z+')
    for (let x = -30; x <= 30; x += 7.5) if (Math.abs(x) > 6) c.box(x - 0.55, 0, -C.z - 1, x + 0.55, 13, -C.z + 0.6, sandstone, 1.6, 'z+x-x+')
    // THE PALACE. Ground floor: cusped arcades closing the cloister bays; above them two storeys of balconies; chhatris on the skyline
    for (const s of [-1, 1]) {
      const xs = s * (C.x - 5.45), col = P.CLOISTER.filter(([x]) => Math.sign(x) === s).map(([, z]) => z).sort((a, b) => a - b)
      for (let k = 0; k < col.length - 1; k++) { const g = col[k + 1] - col[k]; if (g > 7) continue; cusp(c, [xs, 0, (col[k] + col[k + 1]) / 2], [0, s > 0 ? 1 : -1].map((v) => v), [-s, 0], g - 0.9, 6.2, g - 1.9, 3.1, 0.5, sandstone, { y0: 3.0 }) }
      for (let z = -32; z <= 32; z += 8) if (Math.abs(z - N.zc) > 7) { cusp(c, [s * (C.x - 0.45), 8.1, z], [0, s], [-s, 0], 6.9, 4.9, 4.6, 1.9, 1.6, sandstone, { foils: 9 }) }
      for (let z = -32; z <= 32; z += 8) if (Math.abs(z - N.zc) > 7) jharokha(c, [s * (C.x - 0.1), 15.6, z], [0, s], [-s, 0], 1.5, sandstone)
      for (let z = -36; z <= 36; z += 8) jharokha(c, [s * (C.x - 0.1), 23.4, z], [0, s], [-s, 0], 1.15, sandstone)
      for (let z = -36; z <= 36; z += 12) chhatri(c, s * (C.x + 2.6), H(s * (C.x + 2.6), z) - 0.4, z, 1.7, sandstone)
      for (const z of [-C.z - 2.8, C.z + 2.8]) chhatri(c, s * (C.x + 2.8), H(s * (C.x + 2.8), z) - 0.5, z, 3.1, sandstone, marble, 8)
    }
    for (let x = -26.25; x <= 26.25; x += 7.5) if (Math.abs(x) > 7.6) { cusp(c, [x, 0, -C.z + 0.55], [1, 0], [0, 1], 6.3, 7.4, 4.4, 3.6, 1.6, sandstone, { foils: 9 }); jharokha(c, [x, 15.6, -C.z + 0.1], [1, 0], [0, 1], 1.5, sandstone); jharokha(c, [x, 23.4, -C.z + 0.1], [1, 0], [0, 1], 1.15, sandstone) }
    for (let x = -28; x <= 28; x += 8) if (Math.abs(x) > 5) { if (x !== -12 && x !== -20) cusp(c, [x, 0, C.z - 0.45], [-1, 0], [0, -1], 7, 7.4, 4.6, 3.6, 1.6, sandstone, { foils: 9 }); jharokha(c, [x, 15.6, C.z - 0.1], [-1, 0], [0, -1], 1.5, sandstone); jharokha(c, [x, 23.4, C.z - 0.1], [-1, 0], [0, -1], 1.15, sandstone) }
    for (let x = -24; x <= 24; x += 12) { chhatri(c, x, H(x, -C.z - 2.6) - 0.4, -C.z - 2.6, 1.7, sandstone); if (x < -6) chhatri(c, x, H(x, C.z + 2.6) - 0.4, C.z + 2.6, 1.7, sandstone) }
    // the map wall: two slabs of white marble under one eave, and India raised in red stone on the greater
    { const z = C.z, slab = (p) => { const l = p.x - p.w / 2, r = p.x + p.w / 2, b = p.bottom, t = b + p.h; c.box(l - 0.03, b - 0.03, p.z + 0.02, r + 0.03, t + 0.03, z + 0.3, marble, 0.8, 'x-x+z-y+y-')
        for (const [x0, y0, x1, y1] of [[l - 0.16, b - 0.16, r + 0.16, b], [l - 0.16, t, r + 0.16, t + 0.16], [l - 0.16, b, l, t], [r, b, r + 0.16, t]]) c.box(x0, y0, p.z - 0.09, x1, y1, z + 0.3, sandstone, 0.5, 'x-x+y-y+z-'); for (const [x0, y0, x1, y1] of [[l, b, r, b + 0.03], [l, t - 0.03, r, t], [l, b, l + 0.03, t], [r - 0.03, b, r, t]]) c.box(x0, y0, p.z - 0.03, x1, y1, p.z + 0.03, gold, 0.8, 'x-x+y-y+z-') }
      slab(MAP); slab(PARTNERS)
      for (const x of [-23.4, -12.5, -8.6]) { c.box(x - 0.42, 0, z - 0.6, x + 0.42, 7, z + 0.3, sandstone, 0.6, 'x-x+z-'); corbel(c, [x, 7, z - 0.55], [-1, 0], [0, -1], 0.36, 0.95, 0.8, sandstone) }
      c.box(-24.1, 7, z - 1.45, -7.9, 7.28, z + 0.3, sandstone, 0.7, 'x-x+y-y+z-'); for (let x = -23.7; x < -8; x += 0.78) if (![-23.4, -12.5, -8.6].some((q) => Math.abs(q - x) < 0.5)) corbel(c, [x, 7, z - 0.05], [-1, 0], [0, -1], 0.13, 0.6, 0.9, sandstone); c.box(-23.9, 0, z - 0.5, -8.1, 0.4, z + 0.3, granite, 0.6, 'x-x+y+z-')
      const side = (ring, hole) => { for (let i = 0; i < ring.length - 1; i++) { const a = project(...ring[i]), b = project(...ring[i + 1]); c.quad(onWall(...a, -0.01), onWall(...b, -0.01), onWall(...b, MAP.relief), onWall(...a, MAP.relief), sandstone, hole) } }
      for (const [outer, ...inner] of indiaRings()) { const flat = (r) => r.slice(0, -1).map((p) => new Vector2(...project(...p))), turn = (r, ccw) => (ShapeUtils.isClockWise(flat(r)) === ccw ? [...r].reverse() : r), o = turn(outer, true), h = inner.map((r) => turn(r, false)), pts = [...flat(o), ...h.flatMap(flat)], base = c.verts
        for (const p of pts) { c.p.push(...onWall(p.x, p.y, MAP.relief)); c.n.push(0, 0, -1); c.m.push(sandstone) } c.trace(); for (const t of ShapeUtils.triangulateShape(flat(o), h.map(flat))) c.i.push(...t.map((i) => base + i)); side(o, false); for (const r of h) side(r, false) }
      for (const p of PLACES) { const [x, y] = project(...p.at), tip = onWall(x, y, MAP.relief + 0.055), n = 12, at = (k) => { const a = (k / n) * Math.PI * 2; return onWall(x + Math.cos(a) * 0.042, y + Math.sin(a) * 0.042, MAP.relief - 0.002) }; for (let k = 0; k < n; k++) c.quad(at(k), at(k + 1), tip, tip, gold) } }
    // two bowls that take the thin falls
    for (const f of P.COURT_FALLS) { c.lathe(f.x, f.z, [[f.r + 0.3, 0], [f.r + 0.3, 0.12], [f.r + 0.1, 0.2], [f.r - 0.1, 0.5], [f.r + 0.12, 0.62], [f.r + 0.12, 0.74], [f.r - 0.08, 0.76], [f.r - 0.16, 0.6], [f.r - 0.3, 0.25], [0, 0.2]], 40, granite, { rad: (a) => 1 + 0.02 * Math.cos(a * 16) }); c.box(f.x - 0.8, C.wall - 1.1, -C.z + 0.1, f.x + 0.8, C.wall - 0.7, -C.z + 1.0, sandstone, 0.5, 'x-x+y+z+y-') }
    // bracket courses under every ledge, blind niches between the balconies, a battlement of pointed merlons
    for (const [o, T, F, half, gap] of [[[C.x, 0], [0, 1], [-1, 0], C.z, (q, y) => y < 20 && Math.abs(q - N.zc) < w + 1.2], [[-C.x, 0], [0, -1], [1, 0], C.z, () => false], [[0, -C.z], [1, 0], [0, 1], C.x, (q, y) => y < 21 && Math.abs(q) < 6], [[0, C.z], [-1, 0], [0, -1], C.x, (q) => Math.abs(q) < ch + 1.6]]) {
      const at = (q, y, d) => [o[0] + T[0] * q + F[0] * d, y, o[1] + T[1] * q + F[1] * d], n = Math.floor((2 * half) / 1.35)
      for (let k = 0; k <= n; k++) { const q = -half + 0.4 + (k * (2 * half - 0.8)) / n, zq = T[0] ? q * T[0] : q * T[1]; for (const [y, d] of [[13, 0.62], [21, 0.5], [29, 0.42]]) if (!gap(zq, y)) corbel(c, at(q, y, -0.05), T, F, 0.2, 0.95, d, sandstone) }
      const m = Math.floor((2 * half) / 1.5); for (let k = 0; k <= m; k++) { const q = -half + 0.7 + (k * (2 * half - 1.4)) / m, p = at(q, 0, -0.35), zq = T[0] ? q * T[0] : q * T[1]; if (gap(zq, 40) || (o[1] > 0 && !o[0] && at(q, 0, 0)[0] > P.RIM.x0 - 1 && at(q, 0, 0)[0] < P.RIM.x1 + 1)) continue; merlon(c, [p[0], H(at(q, 0, -0.6)[0], at(q, 0, -0.6)[2]) - 0.35, p[2]], T, F, 1.12, 2.0, 0.55, sandstone) }
      for (let q = -half + 4; q <= half - 4 + 0.01; q += 4) { const zq = T[0] ? q * T[0] : q * T[1]; if (gap(zq, 14) || gap(zq, 21.5)) continue; if (T[1] ? Math.abs((((zq % 8) + 8) % 8) - 4) < 0.5 : false) { cusp(c, at(q, 13.9, 0.22), T, F, 2.2, 5.8, 1.5, 3.7, 0.5, sandstone, { foils: 7 }); } if (T[1] && Math.abs(((zq % 8) + 8) % 8) < 0.5) cusp(c, at(q, 22, 0.2), T, F, 2.6, 6.2, 1.8, 4, 0.5, sandstone, { foils: 7 }) }
    }
    cusp(c, [0, 10.8, -C.z + 1.0], [1, 0], [0, 1], 9.5, 8.6, 6.6, 3.4, 2.2, sandstone, { foils: 11 }); jharokha(c, [0, 20.6, -C.z + 0.1], [1, 0], [0, 1], 2.2, sandstone)
    P.lampsIn('court').forEach((l) => lamp(c, l))
    // inlaid border round the water, and a carpet of it from the cleft to the bridge
    // the great north portal: two giant pillars and a stepped lintel
    for (const s of [-1, 1]) pillar(c, s * 3.1, -C.z + 1.2, 8, 0.75, sandstone, 0.9)
    for (const [k, y] of [8, 9, 10].entries()) c.box(-6.6 + k * 0.9, y, -C.z - 1, 6.6 - k * 0.9, y + 0.8, -C.z + 1.9 - k * 0.45, sandstone, 1, 'z+x-x+y+y-')
    tunnel(c, -5, 5, 0, 8, P.HALL.z0, -C.z, 'z', sandstone)
    tunnel(c, N.zc - 2, N.zc + 2, 0, 5, C.x, N.x0, 'x', sandstone)
    tunnel(c, G.zc - 3, G.zc + 3, 0, 7, G.x0, -C.x, 'x', marble)
    tunnel(c, D.zc - D.door, D.zc + D.door, 0, D.doorH, C.x, D.x0, 'x', sandstone); tunnel(c, D.zc - D.door, D.zc + D.door, 0, D.doorH, -D.x0, -C.x, 'x', sandstone)
    for (const s of [-1, 1]) for (const [x, f] of [[C.x + 0.3, -s], [D.x0 - 0.3, s]]) cusp(c, [s * x, 0, D.zc], [0, -f], [f, 0], 2 * D.door, D.doorH, 3.1, 2.4, 0.5, sandstone, { foils: 9, both: true })

    // the older doors to the White Gallery and the Nave wear the same arch, stone to the court and the room's own stone within
    for (const [x, f, m] of [[-C.x - 0.3, 1, sandstone], [G.x0 + 0.3, -1, marble]]) cusp(c, [x, 0, G.zc], [0, -f], [f, 0], 6, 7, 5.0, 3.9, 0.5, m, { foils: 11, both: true })
    for (const [x, f] of [[C.x + 0.3, -1], [N.x0 - 0.3, 1]]) cusp(c, [x, 0, N.zc], [0, -f], [f, 0], 4, 5, 3.2, 2.6, 0.5, sandstone, { foils: 9, both: true })

    // THE MONOLITH
    const pl = ratha(M.half), front = pl.findIndex((a, i) => { const b = pl[(i + 1) % pl.length]; return a[1] > M.half * 0.99 && b[1] > M.half * 0.99 })
    const body = [[1, 0], [1, 0.9], [0.965, 1.15], [0.965, 1.5], [0.94, 1.75], [0.94, 5.9], [1.0, 6.4], [1.03, 6.9], [1.0, 7.3]]
    c.poly(0, M.z, pl, body, sandstone, 0.9, { skipEdge: (e) => e === front })
    const fx = M.half * 0.36
    c.plane([-fx, 0, M.z + M.half], [2 * fx, 0, 0], [0, 7.3, 0], sandstone, 0.6, { holes: [[fx - M.doorW, 0, fx + M.doorW, M.doorH]] })
    // the porch stands proud of the mouldings beside it, so it has cheeks; and a ledge closes the base under the first tier
    { const zf = M.z + M.half, zb = M.z + M.half * 0.8; c.plane([fx, 0, zf], [0, 0, zb - zf], [0, 7.3, 0], sandstone, 0.6); c.plane([-fx, 0, zb], [0, 0, zf - zb], [0, 7.3, 0], sandstone, 0.6) }
    c.poly(0, M.z, pl, [[1.0, 7.3], [0.9, 7.3]], sandstone, 0.9)
    for (const [k, d] of [0.28, 0.16].entries()) { const o = M.doorW + 0.35 + k * 0.45; for (const s of [-1, 1]) c.box(s * o - 0.2, 0, M.z + M.half, s * o + 0.2, M.doorH + 0.35 + k * 0.5, M.z + M.half + d, sandstone, 0.6, 'x-x+z+y+'); c.box(-o - 0.2, M.doorH + 0.1 + k * 0.5, M.z + M.half, o + 0.2, M.doorH + 0.5 + k * 0.5, M.z + M.half + d + 0.05, sandstone, 0.6, 'x-x+z+y+y-') }
    let y = 7.3, n = 12
    for (let k = 0; k < n; k++) {
      const t = k / (n - 1), s = 0.97 * Math.pow(1 - t * 0.86, 0.72), hh = 2.35 - 1.15 * t, s1 = 0.97 * Math.pow(1 - ((k + 1) / (n - 1)) * 0.86, 0.72)
      const nx = k === n - 1 ? 0.16 : s1
      c.poly(0, M.z, pl, [[s, y], [s, y + hh * 0.42], [s * 1.035, y + hh * 0.5], [s * 1.045, y + hh * 0.62], [s * 0.95, y + hh * 0.72], [s * 0.93, y + hh], [Math.min(nx, s * 0.93), y + hh]], sandstone, 1.0)
      if (k < 9) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) shrine(c, a * s * M.half * 0.72, y + hh * 0.72, M.z + b * s * M.half * 0.72, s * 0.95, hh * 0.95)
      if (k < 10) for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) arch(c, a, b, s * M.half * 1.0, y + hh * 0.05, M.z, s * 1.6, hh)
      y += hh
    }
    const am = (a) => 1 + 0.06 * Math.cos(a * 32)
    c.lathe(0, M.z, [[1.0, y], [1.0, y + 0.5], [1.9, y + 0.75], [2.25, y + 1.2], [1.9, y + 1.65], [0.9, y + 1.85], [0.9, y + 2.0]], 128, sandstone, { rad: am })
    c.lathe(0, M.z, [[0.5, y + 2.0], [0.95, y + 2.4], [0.8, y + 2.9], [0.3, y + 3.1], [0.45, y + 3.35], [0.02, y + 4.3]], 24, gold)
    Z.towerTop = y + 4.3

    const s = Z.sanctum, a = M.cella
    s.plane([-a, 0, M.z + a], [2 * a, 0, 0], [0, 0, -2 * a], granite, 0.35)
    s.plane([-a, M.cellaH, M.z - a], [2 * a, 0, 0], [0, 0, 2 * a], basalt, 0.5)
    s.plane([a, 0, M.z + a], [-2 * a, 0, 0], [0, M.cellaH, 0], basalt, 0.4, { holes: [[a - M.doorW, 0, a + M.doorW, M.doorH]] })
    s.plane([-a, 0, M.z - a], [2 * a, 0, 0], [0, M.cellaH, 0], basalt, 0.35)
    s.plane([a, 0, M.z - a], [0, 0, 2 * a], [0, M.cellaH, 0], basalt, 0.4)
    s.plane([-a, 0, M.z + a], [0, 0, -2 * a], [0, M.cellaH, 0], basalt, 0.4)
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pillar(s, x * (a - 0.45), M.z + z * (a - 0.45), M.cellaH, 0.3, basalt, 0.5)
    lotus(s, 0, M.cellaH, M.z, 2.2, basalt); lamp(s, P.LAMPS[0]); for (const k of []) s.box(-a + 0.0 + k * 0.5, M.cellaH - 0.35 - 0.0, M.z - a, -a + 0.35 + k * 0.5, M.cellaH, M.z + a, basalt, 0.8, 'x+y-')
    tunnel(s, -M.doorW, M.doorW, 0, M.doorH, M.z + a, M.z + M.half, 'z', basalt, 0.4)
  }
  /* ---------------------------------------------------------------- hall of pillars */
  if (!plain.has('hall')) {
    const c = Z.hall.mapped(), h = P.HALL, L = h.z0 - h.z1, soft = 0.025
    /** Half the width and the height of the way out at one end, as the plan has it. */
    const way = (z) => { const e = P.LAYOUT.doors.flatMap((d) => [[d.a, d.p, d], [d.b, d.q, d]]).filter(([id]) => id === 'hall').sort((a, b) => Math.abs(a[1][1] - z) - Math.abs(b[1][1] - z))[0][2]; return [e.w / 2, e.h] }, [nw, nh] = way(h.z0), [sw, sh] = way(h.z1)
    /** A line of [out, up] points with its corners worn round: [out, up, and the way the stone faces]. The stone lies to the left of the line's way. */
    const worn = (pts, r = soft) => { const out = []; for (let k = 0; k < pts.length; k++) { const p = pts[k], a = pts[k - 1], b = pts[k + 1], d = (q, w) => { const x = w[0] - q[0], y = w[1] - q[1], l = Math.hypot(x, y); return [x / l, y / l, l] }, D = a && d(a, p), E = b && d(p, b), n1 = D && [D[1], -D[0]], n2 = E && [E[1], -E[0]]; if (!D) { out.push([...p, ...n2]); continue } if (!E) { out.push([...p, ...n1]); continue }
      const turn = Math.atan2(D[0] * E[1] - D[1] * E[0], D[0] * E[0] + D[1] * E[1]), q = Math.min(r * Math.tan(Math.abs(turn) / 2), D[2] * 0.45, E[2] * 0.45), rr = q / Math.tan(Math.abs(turn) / 2); for (const t of [0, 0.33, 0.67, 1]) { let n = [n1[0] * (1 - t) + n2[0] * t, n1[1] * (1 - t) + n2[1] * t]; const l = Math.hypot(...n); n = [n[0] / l, n[1] / l]; const s = Math.sign(turn), cx = p[0] - D[0] * q - n1[0] * rr * s, cy = p[1] - D[1] * q - n1[1] * rr * s; out.push([cx + n[0] * rr * s, cy + n[1] * rr * s, ...n]) } } return out }
    /** Draws such a line along the hall. o: start; T: which way it runs; A, B: what `out` and `up` mean here. `cut` = [from up, to up, sheet]: carved between. */
    const run = (o, T, A, B, long, line, step = 1.2, mat = sandstone, cut = null) => { const n = Math.max(1, Math.round(long / step)), at = (u, q) => [0, 1, 2].map((k) => o[k] + T[k] * long * u + A[k] * q[0] + B[k] * q[1]); c.patch((u, _, __, j) => at(u, line[j]), n, line.length - 1, mat, { normal: (_, j) => norm([0, 1, 2].map((k) => A[k] * line[j][2] + B[k] * line[j][3])), orn: cut ? (i, j) => { const y = line[j][1], tall = cut[1] - cut[0], N = [0, 1, 2].map((k) => A[k] * line[j][2] + B[k] * line[j][3]), U = [N[1] * T[2] - N[2] * T[1], N[2] * T[0] - N[0] * T[2], N[0] * T[1] - N[1] * T[0]]; return [((i / n) * long) / (TILE[cut[2]][0] * (tall / TILE[cut[2]][1])), Math.max(-0.9, Math.min(1.9, (y - cut[0]) / tall)), cut[2], U[0] * B[0] + U[1] * B[1] + U[2] * B[2] < 0 ? -1 : 1] } : null }) }
    const X = [1, 0, 0], Y = [0, 1, 0], Zz = [0, 0, 1], minus = (v) => v.map((x) => -x)
    for (const [a, b, m] of [[-h.x, -2.1, paving], [-2.1, 2.1, inlay], [2.1, h.x, paving]]) c.plane([a, 0, h.z0], [b - a, 0, 0], [0, 0, -L], m, 1.5)
    c.plane([-h.x, h.h, h.z1], [2 * h.x, 0, 0], [0, 0, L], sandstone, 1.5, { holes: h.wells.map(([x, z]) => [x + h.x - h.wellHalf, z - h.z1 - h.wellHalf, x + h.x + h.wellHalf, z - h.z1 + h.wellHalf]) })
    for (const [x, z] of h.wells) { funnel(c, x, z, h.wellHalf, h.wellHalf, 3.2, 3.2, h.h, H, sandstone); for (const [T, A] of [[X, Zz], [minus(X), minus(Zz)], [Zz, minus(X)], [minus(Zz), X]]) run([x - T[0] * 1.75 + A[0] * h.wellHalf, h.h, z - T[2] * 1.75 + A[2] * h.wellHalf], T, A, Y, 3.5, worn([[0, 0.12], [0, -0.14], [0.25, -0.14], [0.25, 0.02]], 0.03)) }
    c.plane([h.x, 0, h.z0], [-2 * h.x, 0, 0], [0, h.h, 0], sandstone, 1.2, { holes: [[h.x - nw, 0, h.x + nw, nh]], disp: quarry(0.16) })
    c.plane([-h.x, 0, h.z1], [2 * h.x, 0, 0], [0, h.h, 0], sandstone, 1.2, { holes: [[h.x - sw, 0, h.x + sw, sh]], disp: quarry(0.16) })
    // a foot, a carved band at the height of a raised hand and a cornice run round the walls and stop at the doors and screens
    const FOOT = worn([[0, 0], [0.13, 0], [0.13, 0.30], [0.09, 0.36], [0.09, 0.42], [0.05, 0.47], [-0.02, 0.47]], 0.02).slice(1), BAND = worn([[-0.02, 3.28], [0.055, 3.30], [0.055, 4.02], [-0.02, 4.05]], 0.02), CROWN = worn([[-0.02, 9.42], [0.06, 9.46], [0.06, 9.58], [0.13, 9.66], [0.13, 10.16], [0.2, 10.2], [0.2, 10.32], [-0.02, 10.34]], 0.02)
    const round_ = (from, T, F, gaps, long) => { for (const [line, y0, y1, cut] of [[FOOT, 0, 0.47, null], [BAND, 3.28, 4.05, [3.32, 4.0, 7]], [CROWN, 9.4, 10.4, [9.68, 10.14, 7]]]) { let a = 0; for (const [g0, g1, b0, b1] of [...gaps, [long, long, 0, 99]]) { if (y1 < b0 || y0 > b1) continue; if (g0 - a > 0.05) run([from[0] + T[0] * a, 0, from[2] + T[2] * a], T, F, Y, g0 - a, line, 1.5, sandstone, cut); a = g1 } } }
    round_([h.x, 0, h.z0], minus(X), minus(Zz), [[h.x - nw - 0.75, h.x + nw + 0.75, 0, nh + 0.8]], 2 * h.x); round_([-h.x, 0, h.z1], X, Zz, [[h.x - sw - 0.75, h.x + sw + 0.75, 0, sh + 0.8]], 2 * h.x)
    // the doors' own frames: jambs and a carved lintel, a hand's breadth proud
    for (const [w, y, z, F] of [[nw, nh, h.z0, minus(Zz)], [sw, sh, h.z1, Zz]]) { const J = worn([[-0.05, 0.0], [0.17, 0.0], [0.17, 0.52], [0.12, 0.56], [0.12, 0.74], [-0.02, 0.76]], 0.022); for (const s of [-1, 1]) run([s * w, 0, z], Y, F, [s, 0, 0], y + 0.76, J, 1.2); run([-w, y, z], X, F, Y, 2 * w, J, 1.2, sandstone, [0.03, 0.5, 7]) }
    const J = P.JALI
    for (const s of [-1, 1]) {
      const hol = J.z.map((z) => (s > 0 ? [z - J.half - h.z1, J.y0, z + J.half - h.z1, J.y1] : [h.z0 - z - J.half, J.y0, h.z0 - z + J.half, J.y1]))
      c.plane([s * h.x, 0, s > 0 ? h.z1 : h.z0], [0, 0, s * L], [0, h.h, 0], sandstone, 1.0, { holes: hol, disp: quarry(0.16) })
      { const T = s > 0 ? Zz : minus(Zz), e = J.half + 0.42, g = J.z.map((z) => (s > 0 ? z - h.z1 : h.z0 - z)).sort((a, b) => a - b).map((m) => [m - e, m + e, J.y0 - 0.42, J.y1 + 0.42]); round_([s * h.x, 0, s > 0 ? h.z1 : h.z0], T, [-s, 0, 0], g, L) }
      for (const z of J.z) {
        const x0 = s > 0 ? h.x : -h.x - 0.8, x1 = s > 0 ? h.x + 0.8 : -h.x
        c.plane([x0, J.y0, z + J.half], [0.8, 0, 0], [0, 0, -2 * J.half], sandstone, 0.6); c.plane([x0, J.y1, z - J.half], [0.8, 0, 0], [0, 0, 2 * J.half], sandstone, 0.6)
        c.plane([x0, J.y0, z - J.half], [0.8, 0, 0], [0, J.y1 - J.y0, 0], sandstone, 0.7); c.plane([x1, J.y0, z + J.half], [-0.8, 0, 0], [0, J.y1 - J.y0, 0], sandstone, 0.7)
        lattice(c, s * (h.x + 0.35), z, J, s)
        // a frame of three steps, its edges rubbed
        const F = [-s, 0, 0], K = worn([[-0.1, 0], [0.2, 0], [0.2, 0.2], [0.15, 0.24], [0.15, 0.33], [0.09, 0.4], [-0.02, 0.42]], 0.02), T = J.y1 - J.y0
        for (const q of [-1, 1]) run([s * h.x, J.y0 - 0.42, z + q * J.half], Y, F, [0, 0, q], T + 0.84, K, 1.0)
        run([s * h.x, J.y1, z - J.half], Zz, F, Y, 2 * J.half, K, 1.0); run([s * h.x, J.y0, z - J.half], Zz, F, minus(Y), 2 * J.half, K, 1.0)
      }
    }
    // beams: a stepped belly, the carved band along both sides
    const BEAM = worn([[0.55, 1], [0.55, 0.26], [0.5, 0.21], [0.5, 0.08], [0.44, 0.02], [-0.44, 0.02], [-0.5, 0.08], [-0.5, 0.21], [-0.55, 0.26], [-0.55, 1]].map(([a, b]) => [a, b - 0.0]).reverse(), 0.022)
    for (let j = 0; j < 8; j++) run([-h.x, h.h - 0.82, h.z0 - 6 - j * h.pitch], X, Zz, Y, 2 * h.x, BEAM, 2, sandstone, [0.28, 0.8, 7])
    // the ceiling between them: a lotus in every bay that no light well opens
    for (let i = -4; i <= 4; i++) for (let j = 0; j < 9; j++) { const x = i * h.pitch, z = h.z0 - 3 - j * h.pitch; if (h.wells.some(([a, b]) => Math.hypot(a - x, b - z) < 3.6) || z < h.z1 + 1) continue; const n = 26, w = Math.min(4.4, i === 0 ? 4.4 : 4.4, Math.abs(i) === 4 ? 4.4 : 9), d = 4.6; c.patch((u, v, a, b) => { const e = a === 0 || b === 0 || a === n || b === n; return [x + (u - 0.5) * w, e ? h.h + 0.01 : h.h - 0.07 - proud(6, u, v, 0.16) * 1.25, z + (v - 0.5) * d] }, n, n, sandstone, { normal: () => [0, -1, 0], orn: (a, b) => (a === 0 || b === 0 || a === n || b === n ? [a / n, b / n, 6] : [a / n, b / n, 6]) }) }
    for (const s of [-1, 1]) for (let j = 0; j < 7; j++) { const z0 = h.z0 - 6 - j * h.pitch; cusp(c, [s * 3, 0, z0 - h.pitch / 2], [0, s], [-s, 0], h.pitch - 1.9, h.h - 0.8, h.pitch - 2.3, 6.4, 0.45, sandstone, { foils: 9, y0: 6.3, rim: sandstone }); cusp(c, [s * 3 + s * 0.45, 0, z0 - h.pitch / 2], [0, -s], [s, 0], h.pitch - 1.9, h.h - 0.8, h.pitch - 2.3, 6.4, 0.45, sandstone, { foils: 9, y0: 6.3, rim: sandstone }) }
    P.lampsIn('hall').forEach((l) => lamp(c, l))
    tunnel(c, -sw, sw, 0, sh, P.WELL.zc + P.WELL.half, h.z1, 'z', limestone)
    // the pillars, plain: what walking, shadows and the photograph need of them (the ones that are seen are drawn from pillar.mjs)
    const q = Z.pillars.mapped(), one = plainPillar; for (const [x, z, t] of STANDING) { const b = q.verts, id = q.map.charts.push(null) - 1; for (let v = 0; v < one.p.length; v += 3) { const [a, d] = turned(one.p[v], one.p[v + 2], t), [e, f] = turned(one.n[v], one.n[v + 2], t), [g, k] = turned(one.tan[v], one.tan[v + 2], t); q.p.push(a + x, one.p[v + 1], d + z); q.n.push(e, one.n[v + 1], f); q.m.push(sandstone); q.map.of.push(id); q.map.uv.push(one.uv[(v / 3) * 2], one.uv[(v / 3) * 2 + 1]); q.map.tan.push(g, 0, k); q.map.orn.push(0, 0, -1, 1) } for (const i of one.i) q.i.push(i + b) }
  }
  /* ---------------------------------------------------------------- the nave */
  if (!plain.has('nave')) {
    const c = Z.nave, n = P.NAVE, L = n.x1 - n.x0, ax = n.x1 - n.col, ya = 7.2
    c.plane([n.x0, 0, n.zc + n.half], [L, 0, 0], [0, 0, -2 * n.half], granite, 0.6)
    for (const s of [-1, 1]) {
      c.plane([s > 0 ? n.x1 : n.x0, 0, n.zc + s * n.half], [-s * L, 0, 0], [0, ya, 0], basalt, 0.9, { disp: quarry(0.25) })
      const z0 = s > 0 ? n.zc + n.col : n.zc - n.half
      c.plane([n.x0, ya, z0], [L, 0, 0], [0, 0, n.half - n.col], basalt, 1.1)
      c.plane([s > 0 ? ax : n.x0, ya, n.zc + s * n.col], [-s * (ax - n.x0), 0, 0], [0, n.spring - ya, 0], basalt, 0.7)
      c.box(n.x0, n.spring - 0.25, s > 0 ? n.zc + n.col - 0.25 : n.zc - n.col, ax, n.spring, s > 0 ? n.zc + n.col : n.zc - n.col + 0.25, basalt, 1.2, (s > 0 ? 'z-' : 'z+') + 'y-y+')
    }
    const vault = (r, x, u) => [x, n.spring + Math.sin(u * Math.PI) * r, n.zc - Math.cos(u * Math.PI) * r]
    c.patch((u, v) => vault(n.col, n.x0 + (ax - n.x0) * v, u), 26, 70, basalt, { flip: true })
    for (let x = n.x0 + 0.9; x < ax; x += 1.85) { const r1 = n.col - 0.32, w = 0.13
      c.patch((u, v) => vault(r1, x - w + 2 * w * v, u), 22, 1, basalt, { flip: true }); c.patch((u, v) => vault(r1 + 0.4 * v, x - w, u), 22, 1, basalt); c.patch((u, v) => vault(r1 + 0.4 * v, x + w, u), 22, 1, basalt, { flip: true }) }
    P.lampsIn('nave').forEach((l) => lamp(c, l))
    for (const s of [-1, 1]) c.box(n.x0, n.spring - 0.02, s > 0 ? n.zc + n.col - 0.3 : n.zc - n.col, ax, n.spring + 0.05, s > 0 ? n.zc + n.col : n.zc - n.col + 0.3, gold, 1.2, (s > 0 ? 'z-' : 'z+') + 'y-y+')
    // apse: half dome on a half drum
    const ap = (u, yy, r) => [ax + Math.sin(u * Math.PI) * r, yy, n.zc - Math.cos(u * Math.PI) * r]
    c.patch((u, v) => { const e = (v * Math.PI) / 2, p = ap(u, 0, n.col * Math.cos(e)); return [p[0], n.spring + Math.sin(e) * n.col, p[2]] }, 26, 12, basalt)
    c.patch((u, v) => ap(u, ya + (n.spring - ya) * v, n.col), 26, 2, basalt)
    c.patch((u, v) => { const p = ap(u, ya, n.col), q = [Math.min(n.x1, ax + Math.sin(u * Math.PI) * 9), ya, Math.max(n.zc - n.half, Math.min(n.zc + n.half, n.zc - Math.cos(u * Math.PI) * 9))]; return [p[0] + (q[0] - p[0]) * v, ya, p[2] + (q[2] - p[2]) * v] }, 26, 2, basalt, { flip: true })
    c.plane([n.x1, 0, n.zc - n.half], [0, 0, 2 * n.half], [0, ya, 0], basalt, 0.8, { disp: quarry(0.25) })
    // west wall: door and window
    const w = 4.6
    c.plane([n.x0, 0, n.zc + n.half], [0, 0, -2 * n.half], [0, n.windowY + w + 0.4, 0], basalt, 0.8, { holes: [[n.half - 2, 0, n.half + 2, 5], [n.half - w, n.windowY - w, n.half + w, n.windowY + w]] })
    c.patch((u, v) => { const a = u * Math.PI * 2, s = Math.sin(a), k = Math.cos(a), sq = w / Math.max(Math.abs(s), Math.abs(k)), r = n.windowR + (sq - n.windowR) * v; return [n.x0, n.windowY + k * r, n.zc + s * r] }, 64, 5, basalt, { flip: true })
    for (const [x, z] of P.NAVE_COLS) if (Math.hypot(x - P.STUPA.x, z - P.STUPA.z) > 3) {
      c.box(x - 0.6, 0, z - 0.6, x + 0.6, 0.3, z + 0.6, basalt, 0.6)
      c.lathe(x, z, [[0.5, 0.3], [0.62, 0.55], [0.6, 0.85], [0.42, 1.1], [0.4, 1.2]], 16, basalt)
      c.lathe(x, z, [[0.4, 1.2], [0.385, 3], [0.36, 5.1]], 8, basalt, { flat: true, step: 0.5 })
      c.lathe(x, z, [[0.36, 5.1], [0.46, 5.25], [0.62, 5.55], [0.5, 5.85], [0.36, 5.95], [0.36, 6.1]], 16, basalt)
      c.box(x - 0.55, 6.1, z - 0.55, x + 0.55, 6.4, z + 0.55, basalt, 0.15, 'x-x+z-z+y-'); c.box(x - 0.95, 6.4, z - 0.5, x + 0.95, ya, z + 0.5, basalt, 0.27, 'x-x+z-z+y-')
    }
    const S = P.STUPA, r = S.r, dome = [...Array(13)].map((_, k) => { const a = (k / 12) * Math.PI * 0.48; return [Math.cos(a) * r * 0.86, 2.5 + Math.sin(a) * r * 0.95] })
    c.lathe(S.x, S.z, [[r, 0], [r, 0.4], [r * 0.95, 0.5], [r * 0.95, 1.1], [r, 1.2], [r, 1.4], [r * 0.9, 1.5], [r * 0.9, 2.2], [r * 0.95, 2.3], [r * 0.95, 2.5], ...dome], 48, limestone)
    c.box(S.x - 0.5, 4.8, S.z - 0.5, S.x + 0.5, 5.5, S.z + 0.5, limestone, 0.5); c.box(S.x - 0.7, 5.5, S.z - 0.7, S.x + 0.7, 5.7, S.z + 0.7, limestone, 0.5, 'x-x+z-z+y+y-')
    for (const [k, q] of [0.75, 0.55, 0.36].entries()) c.lathe(S.x, S.z, [[0.06, 5.7 + k * 0.5], [q, 6.1 + k * 0.5], [q, 6.16 + k * 0.5], [0.05, 6.25 + k * 0.5]], 24, limestone)
  }
  /* ---------------------------------------------------------------- the white gallery */
  if (!plain.has('marble')) {
    const c = Z.marble, g = P.MARBLE, R = g.domeR, xe = g.domeX + Math.sqrt(R * R - g.half * g.half), L = g.x0 - xe, zN = g.zc - g.half, zS = g.zc + g.half
    c.plane([xe, 0, zS], [L, 0, 0], [0, 0, -2 * g.half], inlay, 0.7)
    c.plane([g.x0, 0, zS], [-L, 0, 0], [0, g.h, 0], marble, 0.5); c.plane([xe, 0, zN], [L, 0, 0], [0, g.h, 0], marble, 0.5)
    c.plane([g.x0, 0, zN], [0, 0, 2 * g.half], [0, g.h, 0], marble, 0.8, { holes: [[g.half - 3, 0, g.half + 3, 7]] })
    c.plane([xe, g.h, zN], [L, 0, 0], [0, 0, 2 * g.half], marble, 1, { holes: [[2.5, g.half - g.slot, L - 3, g.half + g.slot]] })
    funnel(c, (xe + 2.5 + g.x0 - 3) / 2, g.zc, (L - 5.5) / 2, g.slot, (L - 5.5) / 2, 3.4, g.h, H, marble)
    for (let i = 0; i <= 7; i++) { const x = g.x0 - 1 - i * 8; if (x - 0.4 < xe) continue; for (const s of [-1, 1]) { const z = s > 0 ? zS : zN
      c.box(x - 0.42, 0, s > 0 ? z - 0.4 : z, x + 0.42, g.h - 1, s > 0 ? z : z + 0.4, marble, 0.9, (s > 0 ? 'z-' : 'z+') + 'x-x+'); c.box(x - 0.6, g.h - 1.5, s > 0 ? z - 0.55 : z, x + 0.6, g.h - 1, s > 0 ? z : z + 0.55, marble, 0.6, (s > 0 ? 'z-' : 'z+') + 'x-x+y-') } }
    for (const s of [-1, 1]) { const z = s > 0 ? zS : zN; c.box(xe, g.h - 1, s > 0 ? z - 0.65 : z, g.x0, g.h - 0.3, s > 0 ? z : z + 0.65, marble, 1, (s > 0 ? 'z-' : 'z+') + 'y-y+'); c.box(xe, 0, s > 0 ? z - 0.12 : z, g.x0, 0.45, s > 0 ? z : z + 0.12, marble, 1, (s > 0 ? 'z-' : 'z+') + 'y+') }
    // a cusped niche with a gilt edge behind every piece
    for (let i = 0; i < 7; i++) { const x = g.x0 - 5 - i * 8; for (const s of [-1, 1]) cusp(c, [x, 0.45, s > 0 ? zS - 0.32 : zN + 0.32], [-s, 0], [0, -s], 7.1, g.h - 1.5, 4.3, 3.7, 0.32, marble, { foils: 9 }) }
    for (const s of [-1, 1]) c.box(xe, g.h - 0.3, s > 0 ? zS - 0.7 : zN, g.x0, g.h - 0.22, s > 0 ? zS : zN + 0.7, gold, 1, (s > 0 ? 'z-' : 'z+') + 'y-')
    P.lampsIn('marble').forEach((l) => lamp(c, l))
    // the rotunda
    const gap = Math.asin(g.half / R), D = g.domeX
    for (let k = 0; k < 7; k++) { const a = Math.PI / 2 + gap + ((k + 0.5) / 7) * (2 * Math.PI - 2 * gap), F = [-Math.sin(a), -Math.cos(a)], T = [-F[1], F[0]].map((v) => -v), q = R * Math.cos(Math.PI / 7 * 0.76) - 0.12; cusp(c, [D + Math.sin(a) * q, 0, g.zc + Math.cos(a) * q], T, F, 4.9, 8.6, 3.5, 4.2, 0.5, marble, { foils: 9 }) }
    c.lathe(D, g.zc, [[R, g.h - 0.25], [R - 0.35, g.h - 0.2], [R - 0.35, g.h], [R, g.h + 0.02]], 72, gold, { flip: true })
    c.lathe(D, g.zc, [...[...Array(17)].map((_, k) => [R, (g.h * k) / 16])], 120, marble, { a0: Math.PI / 2 + gap, a1: Math.PI * 2.5 - gap, flip: true })
    c.patch((u, v) => { const a = u * Math.PI * 2, k = R * v; return [D + Math.sin(a) * k, 0, g.zc + Math.cos(a) * k] }, 72, 14, inlay, { flip: true })
    const cof = 28
    c.patch((u, v, i, j) => { const a = u * Math.PI * 2, e = v * 1.32, inC = i % 4 > 0 && j % 4 > 0 && j < 19 ? 0.28 : 0, k = (R + inC) * Math.cos(e); return [D + Math.sin(a) * k, g.h + (Math.sin(e) * 6.6) + inC * 0.5, g.zc + Math.cos(a) * k] }, cof * 4, 20, marble, { flip: true })
    const r0 = R * Math.cos(1.32), y0 = g.h + Math.sin(1.32) * 6.6
    c.patch((u, v) => { const a = u * Math.PI * 2, x = D + Math.sin(a) * (r0 + v * 0.8), z = g.zc + Math.cos(a) * (r0 + v * 0.8); return [x, y0 + (H(x, z) + 0.2 - y0) * v, z] }, 48, 3, marble)
    c.patch((u, v) => { const t = (u * 2 - 1) * gap, y = v, zz = Math.sin(t) * R, top = g.h; void y; return [D + Math.cos(t) * R, top + 0.0 + v * 0.0, g.zc + zz] }, 2, 1, marble)
  }
  /* ---------------------------------------------------------------- the two later rooms: the Workshop left as the quarrymen left it, the Bazaar dressed */
  for (const s of [1, -1]) { if (plain.has(s > 0 ? 'workshop' : 'bazaar')) continue
    const g = P.SIDE, work = s > 0, c = work ? Z.workshop : Z.bazaar, X0 = work ? g.x0 : -g.x1, X1 = work ? g.x1 : -g.x0, L = X1 - X0, zN = g.zc - g.half, zS = g.zc + g.half, m = work ? cliff : sandstone
    const rough = work ? ((q, b) => (u, v) => q(u, v) + 0.6 * b(u, v))(quarry(0.34), crag(0.5)) : null, door = [[g.half - g.door, 0, g.half + g.door, g.doorH]]
    if (work) c.plane([X0, 0, zS], [L, 0, 0], [0, 0, -2 * g.half], paving, 0.6)
    else for (const [a, b, q] of [[g.half, 2.4, paving], [2.4, -2.4, inlay], [-2.4, -g.half, paving]]) c.plane([X0, 0, g.zc + a], [L, 0, 0], [0, 0, b - a], q, 0.6)
    c.plane([X0, g.h, zN], [L, 0, 0], [0, 0, 2 * g.half], m, 0.9, { holes: [[s * g.sky[0] - X0 - g.sky[1], g.half - g.sky[2], s * g.sky[0] - X0 + g.sky[1], g.half + g.sky[2]]] })
    funnel(c, s * g.sky[0], g.zc, g.sky[1], g.sky[2], g.sky[1] + 0.5, g.sky[3], g.h, H, m)
    c.plane([X1, 0, zS], [-L, 0, 0], [0, g.h, 0], m, 0.42, { disp: rough }); c.plane([X0, 0, zN], [L, 0, 0], [0, g.h, 0], m, 0.42, { disp: rough })
    c.plane([X0, 0, zS], [0, 0, -2 * g.half], [0, g.h, 0], m, 0.42, { disp: rough, holes: work ? door : [] }); c.plane([X1, 0, zN], [0, 0, 2 * g.half], [0, g.h, 0], m, 0.42, { disp: rough, holes: work ? [] : door })
    if (work) {
      // ribs of standing rock on corbels, and a dado dressed smooth by the masons
      for (const x of [44.5, 53.5, 62.5, 71.5]) { c.box(x - 0.45, g.h - 0.7, zN, x + 0.45, g.h + 0.02, zS, sandstone, 0.8, 'x-x+y-'); for (const [z, f] of [[zN, 1], [zS, -1]]) { c.box(x - 0.45, 0, f > 0 ? z - 0.1 : z - 0.55, x + 0.45, g.h - 0.7, f > 0 ? z + 0.55 : z + 0.1, sandstone, 0.8, (f > 0 ? 'z+' : 'z-') + 'x-x+'); corbel(c, [x, g.h - 0.7, z + f * 0.5], [f, 0], [0, f], 0.4, 1.3, 1.1, sandstone) } }
      for (const [x, z, hx, hz, h, a] of P.BLOCKS) { const k = Math.cos(a), q = Math.sin(a), at = (u, v) => [x + u * hx * k + v * hz * q, z - u * hx * q + v * hz * k], R = [[-1, 1], [1, 1], [1, -1], [-1, -1]], mt = [marble, sandstone, granite, cliff, sandstone][P.BLOCKS.findIndex((b) => b[0] === x)]
        for (let e = 0; e < 4; e++) { const a = at(...R[e]), b = at(...R[(e + 1) % 4]); c.patch((u, v) => { const n = 0.03 * Math.sin(u * 9 + v * 7 + e) * Math.sin(Math.PI * u) * Math.sin(Math.PI * v); return [a[0] + (b[0] - a[0]) * u + n, h * v, a[1] + (b[1] - a[1]) * u + n] }, 8, 8, mt) }
        c.patch((u, v) => { const p = at(u * 2 - 1, 1 - v * 2); return [p[0], h, p[1]] }, 6, 6, mt) }
    } else {
      for (const x of [-47.5, -53.5, -59.5, -65.5, -71]) for (const [z, f] of [[zN, 1], [zS, -1]]) { c.box(x - 0.42, 0, f > 0 ? z - 0.1 : z - 0.42, x + 0.42, g.h - 0.9, f > 0 ? z + 0.42 : z + 0.1, marble, 0.8, (f > 0 ? 'z+' : 'z-') + 'x-x+'); corbel(c, [x, g.h - 0.9, z + f * 0.4], [f, 0], [0, f], 0.36, 1.0, 0.8, marble) }
      for (const [x, W] of [[-44.5, 5.0], [-50.5, 5.0], [-56.5, 5.0], [-62.5, 5.0], [-68.25, 4.5], [-73.6, 4.2]]) for (const [z, f] of [[zN + 0.34, 1], [zS - 0.34, -1]]) cusp(c, [x, 0.4, z], [f, 0], [0, f], W, g.h - 1.4, W - 1.3, 3.0, 0.34, marble, { foils: 9 })
      for (const [z, f] of [[zN, 1], [zS, -1]]) { c.box(X0, g.h - 0.95, f > 0 ? z - 0.1 : z - 0.6, X1, g.h - 0.3, f > 0 ? z + 0.6 : z + 0.1, marble, 0.9, (f > 0 ? 'z+' : 'z-') + 'y-y+'); c.box(X0, g.h - 0.3, f > 0 ? z - 0.1 : z - 0.64, X1, g.h - 0.22, f > 0 ? z + 0.64 : z + 0.1, gold, 0.9, (f > 0 ? 'z+' : 'z-') + 'y-y+'); c.box(X0, 0, f > 0 ? z - 0.1 : z - 0.4, X1, 0.42, f > 0 ? z + 0.4 : z + 0.1, marble, 0.9, (f > 0 ? 'z+' : 'z-') + 'y+') }
      for (const x of [-49, -53.5, -58, -62.5, -67]) { c.box(x - 0.35, g.h - 0.62, g.zc - 2.1, x + 0.35, g.h + 0.02, g.zc + 2.1, marble, 0.5, 'x-x+y-z-z+'); c.box(x - 0.35, g.h, g.zc - 2.1, x + 0.35, g.h + 0.25, g.zc + 2.1, marble, 0.5, 'y+') }
      for (const f of [-1, 1]) { c.box(-g.sky[0] - g.sky[1] - 0.6, g.h - 0.3, g.zc + f * 1.85 - 0.35, -g.sky[0] + g.sky[1] + 0.6, g.h + 0.02, g.zc + f * 1.85 + 0.35, marble, 0.8, 'x-x+y-z-z+'); for (const x of [-44.3, -72.4]) if (f > 0) lotus(c, x, g.h, g.zc, 1.4, marble) }
      for (const x of [-49, -53.5, -58, -62.5, -67]) for (const f of [-1, 1]) lotus(c, x, g.h, g.zc + f * 4.3, 1.25, sandstone)
      cusp(c, [X0 + 0.3, 0, g.zc], [0, -1], [1, 0], 8, g.h - 1, 5.4, 3.4, 0.3, marble, { foils: 11 })
    }
    P.lampsIn(work ? 'workshop' : 'bazaar').forEach((l) => lamp(c, l))
  }
  /* ---------------------------------------------------------------- the third cutting: the gallery of reliefs, the colossus, the star chamber */
  if (!plain.has('frieze')) {
    const c = Z.frieze, g = P.FRIEZE, w = P.WELL, L = g.x1 - g.x0, zN = g.zc - g.half, zS = g.zc + g.half, [pw, p0, p1] = g.panel, sink = 0.34, R = RELIEF
    tunnel(c, g.zc - g.door, g.zc + g.door, 0, g.doorH, w.half, g.x0, 'x', sandstone); tunnel(c, g.zc - g.gate, g.zc + g.gate, 0, g.gateH, g.x1, P.COLOSSUS.x0, 'x', sandstone)
    for (const [a, b, q] of [[g.half, 2.6, paving], [2.6, -2.6, inlay], [-2.6, -g.half, paving]]) c.plane([g.x0, 0, g.zc + a], [L, 0, 0], [0, 0, b - a], q, 0.6)
    c.plane([g.x0, g.h, zN], [L, 0, 0], [0, 0, 2 * g.half], sandstone, 0.8, { holes: [[g.sky[0] - g.x0 - g.sky[1], g.half - g.sky[2], g.sky[0] - g.x0 + g.sky[1], g.half + g.sky[2]]] }); funnel(c, g.sky[0], g.zc, g.sky[1], g.sky[2], g.sky[1] + 0.6, g.sky[3], g.h, H, sandstone)
    c.plane([g.x0, 0, zS], [0, 0, -2 * g.half], [0, g.h, 0], sandstone, 0.6, { holes: [[g.half - g.door, 0, g.half + g.door, g.doorH]] }); c.plane([g.x1, 0, zN], [0, 0, 2 * g.half], [0, g.h, 0], sandstone, 0.6, { holes: [[g.half - g.gate, 0, g.half + g.gate, g.gateH]] })
    for (const s of [-1, 1]) { const z = s > 0 ? zS : zN, right = -s, x0 = s > 0 ? g.x1 : g.x0, bays = [...Array(g.bays)].map((_, i) => g.x0 + (i + 0.5) * g.bay)
      const holes = bays.map((x) => { const a = (x - x0) * right; return [a - pw, p0, a + pw, p1] }); c.plane([x0, 0, z], [L * right, 0, 0], [0, g.h, 0], sandstone, 0.6, { holes })
      for (const [i, x] of bays.entries()) { const k = i + (s > 0 ? g.bays : 0), nu = 68, nv = 84, zb = z + s * sink, l = x - right * pw, r = x + right * pw
        c.patch((u, v) => [l + (r - l) * u, p0 + (p1 - p0) * v, zb - s * R(k, u, v)], nu, nv, sandstone)
        c.plane([l, p0, z], [0, 0, s * sink], [0, p1 - p0, 0], sandstone, 0.5); c.plane([r, p0, zb], [0, 0, -s * sink], [0, p1 - p0, 0], sandstone, 0.5); c.plane([l, p0, z], [r - l, 0, 0], [0, 0, s * sink], sandstone, 0.5); c.plane([l, p1, zb], [r - l, 0, 0], [0, 0, -s * sink], sandstone, 0.5)
        // a worn gilt fillet round each panel
        for (const [a, b, y0, y1] of [[x - pw - 0.09, x - pw, p0 - 0.09, p1 + 0.09], [x + pw, x + pw + 0.09, p0 - 0.09, p1 + 0.09], [x - pw, x + pw, p0 - 0.09, p0], [x - pw, x + pw, p1, p1 + 0.09]]) c.box(a, y0, s > 0 ? z - 0.05 : z - 0.02, b, y1, s > 0 ? z + 0.02 : z + 0.05, gold, 0.8, (s > 0 ? 'z-' : 'z+') + 'x-x+y-y+') }
      for (let i = 0; i <= g.bays; i++) { const x = g.x0 + i * g.bay, a = Math.max(g.x0, x - 0.55), b = Math.min(g.x1, x + 0.55); if (b - a < 0.2) continue
        c.box(a, 0, s > 0 ? z - 0.42 : z - 0.1, b, 7.3, s > 0 ? z + 0.1 : z + 0.42, sandstone, 0.5, (s > 0 ? 'z-' : 'z+') + 'x-x+'); if (i > 0 && i < g.bays) corbel(c, [x, 7.3, z - s * 0.4], [right, 0], [0, -s], 0.42, 1.0, 1.1, sandstone) }
      c.box(g.x0, 0, s > 0 ? z - 0.3 : z - 0.1, g.x1, 0.42, s > 0 ? z + 0.1 : z + 0.3, granite, 0.6, (s > 0 ? 'z-' : 'z+') + 'y+'); c.box(g.x0, 7.3, s > 0 ? z - 0.62 : z - 0.1, g.x1, 7.7, s > 0 ? z + 0.1 : z + 0.62, sandstone, 0.6, (s > 0 ? 'z-' : 'z+') + 'y-y+') }
    for (let i = 1; i < g.bays; i++) { const x = g.x0 + i * g.bay; for (const s of [-1, 1]) c.box(x - 0.4, g.h - 0.75, s > 0 ? g.zc + g.sky[2] : zN, x + 0.4, g.h + 0.02, s > 0 ? zS : g.zc - g.sky[2], sandstone, 0.6, 'x-x+y-z-z+') }
    for (let i = 0; i < g.bays; i++) for (const s of [-1, 1]) lotus(c, g.x0 + (i + 0.5) * g.bay, g.h, g.zc + s * 4.1, 1.5, sandstone)
    P.lampsIn('frieze').forEach((l) => lamp(c, l))
  }
  if (!plain.has('colossus')) {
    const c = Z.colossus, g = P.COLOSSUS, f = P.FRIEZE, zN = g.zc - g.half, zS = g.zc + g.half, L = g.x1 - g.x0, top = 40, up = (p) => H(p[0], p[2]), deep = g.back - g.x1
    c.plane([g.x0, 0, zS], [g.back - g.x0, 0, 0], [0, 0, -2 * g.half], paving, 0.9)
    const wall = (o, U, holes = []) => c.plane(o, U, [0, top, 0], ashlar, 1.2, { holes, disp: holes.length ? null : quarry(0.3), top: up })
    wall([g.x1, 0, zS], [-L, 0, 0]); wall([g.x0, 0, zN], [L, 0, 0])
    // the two walls with openings are cut in strips, so that an opening keeps its height however the mountain runs above
    const strip = (x, za, zb, y0) => c.patch((u, v) => { const z = za + (zb - za) * u; return [x, y0 + (H(x, z) - y0) * v, z] }, Math.max(1, Math.round(Math.abs(zb - za) / 1.1)), 14, ashlar)
    strip(g.x0, zS, g.zc + f.gate, 0); strip(g.x0, g.zc + f.gate, g.zc - f.gate, f.gateH); strip(g.x0, g.zc - f.gate, zN, 0)
    strip(g.x1, zN, g.zc - g.niche, 0); strip(g.x1, g.zc - g.niche, g.zc + g.niche, g.nicheH); strip(g.x1, g.zc + g.niche, zS, 0)
    // the niche: a half drum under a half dome, faced with a great cusped arch
    const at = (a, r) => [g.x1 + Math.sin(a) * deep * r, g.zc - Math.cos(a) * g.niche * r], ys = g.nicheH - g.niche
    c.patch((u, v) => { const [x, z] = at(u * Math.PI, 1); return [x, ys * v, z] }, 40, 16, ashlar); c.patch((u, v) => { const e = (v * Math.PI) / 2, [x, z] = at(u * Math.PI, Math.cos(e)); return [x, ys + Math.sin(e) * g.niche, z] }, 40, 16, ashlar)
    c.patch((u, v) => { const a = u * Math.PI, rim = ys + Math.sin(a) * g.niche; return [g.x1, rim + (g.nicheH + 0.02 - rim) * v, g.zc - Math.cos(a) * g.niche] }, 40, 3, ashlar) // between the half dome's round rim and the straight wall above it
    cusp(c, [g.x1 - 0.5, 0, g.zc], [0, 1], [-1, 0], g.niche * 2 + 3.4, g.nicheH + 1.2, g.niche * 2, ys, 0.6, sandstone, { foils: 11 })
    c.box(g.x1 - 0.85, g.nicheH + 0.75, g.zc - g.niche - 2.1, g.x1 + 1, g.nicheH + 1.32, g.zc + g.niche + 2.1, sandstone, 0.8, 'x-y+y-z-z+'); for (let k = -7; k <= 7; k++) corbel(c, [g.x1 - 0.5, g.nicheH + 0.75, g.zc + k * 1.3], [0, 1], [-1, 0], 0.18, 0.8, 0.34, sandstone)
    for (let k = -6; k <= 6; k++) merlon(c, [g.x1 - 0.55, g.nicheH + 1.2, g.zc + k * 1.5], [0, 1], [-1, 0], 1.15, 1.5, 0.4, sandstone)
    // the base, a lotus rim, and the figure
    const [bx, bh, bw] = [g.base, g.baseH, g.baseHalf]; c.box(bx, 0, g.zc - bw, g.x1 + 3.4, bh, g.zc + bw, sandstone, 0.5, 'x-z-z+y+'); c.box(bx - 0.22, 0, g.zc - bw - 0.22, g.x1 + 3, 0.3, g.zc + bw + 0.22, granite, 0.6, 'x-z-z+y+'); c.box(bx - 0.18, bh - 0.26, g.zc - bw - 0.18, g.x1 + 3, bh + 0.02, g.zc + bw + 0.18, sandstone, 0.6, 'x-z-z+y+y-')
    { const F = COLOSSUS_MESH, x = g.back - 1.0, b = c.verts, n = F.n; for (let i = 0; i < F.p.length; i += 3) { c.p.push(x - F.p[i + 2] * g.tall, bh + F.p[i + 1] * g.tall - 0.05, g.zc + F.p[i] * g.tall); c.n.push(-n[i + 2], n[i + 1], n[i]); c.m.push(sandstone) } c.trace(); for (const i of F.i) c.i.push(b + i) }
    // ledges and brackets, small kiosks on the skyline
    for (const y of [8.6]) for (const s of [-1, 1]) { const z = s > 0 ? zS : zN; c.box(g.x0, y, s > 0 ? z - 0.55 : z - 0.6, g.x1, y + 0.6, s > 0 ? z + 0.6 : z + 0.55, sandstone, 1.2, (s > 0 ? 'z-' : 'z+') + 'y+y-'); for (let x = g.x0 + 0.9; x < g.x1; x += 1.3) corbel(c, [x, y, z - s * -0.05], [-s, 0], [0, -s], 0.2, 0.95, 0.5, sandstone)
      for (let k = 0; k < 4; k++) cusp(c, [g.x0 + 3 + k * 5.6, 0, z - s * 0.42], [-s, 0], [0, -s], 5, 7.6, 3.5, 3.7, 0.7, sandstone, { foils: 9 }); for (let k = 0; k < 4; k++) chhatri(c, g.x0 + 3 + k * 5.6, H(g.x0 + 3 + k * 5.6, z + s * 2.4) - 0.4, z + s * 2.4, 1.5, sandstone) }
    for (const s of [-1, 1]) { const z = s > 0 ? zS : zN; for (let k = 0; k < 3; k++) jharokha(c, [g.x0 + 5.8 + k * 5.6, 9.9, z - s * 0.12], [-s, 0], [0, -s], 0.92, sandstone) }
    { const x = g.x0; c.box(x - 0.6, 8.6, zN, x + 0.55, 9.2, zS, sandstone, 1.2, 'x+y+y-'); for (let z = zN + 0.7; z < zS; z += 1.3) corbel(c, [x + 0.05, 8.6, z], [0, -1], [1, 0], 0.2, 0.95, 0.5, sandstone); for (const s of [-1, 1]) { cusp(c, [x + 0.42, 0, g.zc + s * 8], [0, -1], [1, 0], 6.4, 7.6, 4.4, 3.7, 0.7, sandstone, { foils: 9 }); jharokha(c, [x + 0.12, 9.9, g.zc + s * 8], [0, -1], [1, 0], 0.92, sandstone) } cusp(c, [x + 0.3, 0, g.zc], [0, -1], [1, 0], f.gate * 2 + 1.6, f.gateH + 1.2, f.gate * 2, f.gateH - 2.6, 0.4, sandstone, { foils: 9 }) }
    P.lampsIn('colossus').forEach((l) => lamp(c, l))
  }
  if (!plain.has('star')) {
    const c = Z.star, g = P.STAR, w = P.WELL, gap = Math.asin(g.door / g.r), X = g.x, zc = g.zc, eye = g.eye
    tunnel(c, zc - g.door, zc + g.door, 0, g.doorH, X + Math.sqrt(g.r ** 2 - g.door ** 2), -w.half, 'x', sandstone)
    c.lathe(X, zc, [...Array(13)].map((_, k) => [g.r, (g.h * k) / 12]), 132, sandstone, { a0: Math.PI / 2 + gap, a1: Math.PI * 2.5 - gap, flip: true }); c.lathe(X, zc, [[g.r, g.doorH], [g.r, g.h]], 8, sandstone, { a0: Math.PI / 2 - gap, a1: Math.PI / 2 + gap, flip: true })
    c.patch((u, v) => { const a = u * Math.PI * 2, k = g.r * v; return [X + Math.sin(a) * k, 0, zc + Math.cos(a) * k] }, 84, 16, inlay, { flip: true })
    // the niches stand behind the pieces
    for (let k = 1; k < 15; k++) { const a0 = 90 + k * 24, a = (a0 * Math.PI) / 180, q = g.r * Math.cos(0.18) - 0.1, F = [-Math.sin(a), Math.cos(a)], T = [F[1], -F[0]]; cusp(c, [X + Math.sin(a) * q, 0.9, zc - Math.cos(a) * q], T, F, 4.2, 3.8, 3.1, 2.1, 0.35, sandstone, { foils: 9 }) }
    for (let k = 0; k < 15; k++) { const a = ((90 + (k + 0.5) * 24) * Math.PI) / 180, px = X + Math.sin(a) * (g.r - 0.12), pz = zc - Math.cos(a) * (g.r - 0.12); pillar(c, px, pz, 5.0, 0.3, sandstone, 0.55) }
    c.lathe(X, zc, [[g.r, 4.98], [g.r - 0.5, 5.0], [g.r - 0.56, 5.12], [g.r - 0.42, 5.3], [g.r - 0.3, 5.62], [g.r - 0.36, g.h - 0.28], [g.r, g.h - 0.27]], 120, sandstone, { flip: true })
    c.lathe(X, zc, [[g.r - 0.02, g.h - 0.28], [g.r - 0.36, g.h - 0.2], [g.r - 0.36, g.h - 0.02], [g.r, g.h]], 96, gold, { flip: true })
    // the dome: rings of petals, each standing in from the one below, studded with stars, closing on an eye open to the sky
    const rings = 11, rad = (k) => eye + (g.r - eye) * Math.cos((k / rings) * Math.PI * 0.5), yy = (k) => g.h + g.rise * Math.sin((k / rings) * Math.PI * 0.5)
    for (let k = 0; k < rings; k++) { const r0 = rad(k), r1 = rad(k + 1), y0 = yy(k), y1 = yy(k + 1), n = Math.max(10, Math.round((r0 * 2 * Math.PI) / 1.5)), seg = n * 8, dip = Math.max(0, Math.min(0.13 * (r0 - r1) + 0.05, r0 - r1 - 0.07))
      const petal = (a) => Math.abs(Math.cos((a * n) / 2)) ** 0.7
      c.patch((u, v) => { const a = u * Math.PI * 2, r = r0 - (0.05 + dip * petal(a)) * Math.sin(v * Math.PI * 0.5); return [X + Math.sin(a) * r, y0 + (y1 - y0) * v, zc + Math.cos(a) * r] }, seg, 4, basalt, { flip: true })
      c.patch((u, v) => { const a = u * Math.PI * 2, e = r0 - 0.05 - dip * petal(a), r = e + (r1 - e) * v; return [X + Math.sin(a) * r, y1 - 0.1 * Math.sin(v * Math.PI) * petal(a), zc + Math.cos(a) * r] }, seg, 3, basalt, { flip: true })
      if (k && k % 3 === 0) c.lathe(X, zc, [[r0 + 0.02, y0 - 0.02], [r0 - 0.24, y0], [r0 - 0.24, y0 + 0.06], [r0 - 0.02, y0 + 0.1]], 96, gold, { flip: true })
      if (r0 - r1 > 0.35) for (let q = 0; q < n; q++) { const a = ((q + 0.5) / n) * Math.PI * 2, r = (r0 + r1) / 2 - 0.05, s = Math.min(0.2, (r0 - r1) * 0.24), px = X + Math.sin(a) * r, pz = zc + Math.cos(a) * r; for (let t = 0; t < 16; t++) { const pt = (i) => { const b = (i / 16) * Math.PI * 2, z = i % 2 ? s * 0.45 : s; return [px + Math.sin(b) * z, y1 - 0.02, pz + Math.cos(b) * z] }, m = [px, y1 - 0.09, pz], A = pt(t), B = pt(t + 1); c.quad(m, B, A, m, gold) } } }
    { const y = yy(rings), hw = eye; c.lathe(X, zc, [[hw + 0.02, y - 0.05], [hw - 0.14, y + 0.02], [hw - 0.14, y + 0.2], [hw, y + 0.26]], 64, gold, { flip: true }); c.patch((u, v) => { const a = u * Math.PI * 2, [W, E, N, S] = g.sky, sq = Math.min((Math.sin(a) < 0 ? W : E) / Math.abs(Math.sin(a) || 1e-6), (Math.cos(a) < 0 ? N : S) / Math.abs(Math.cos(a) || 1e-6)), r = hw + (sq - hw) * v, x = X + Math.sin(a) * r, z = zc + Math.cos(a) * r; return [x, y + 0.2 + (H(x, z) + 0.15 - y - 0.2) * v, z] }, 48, 6, sandstone, { flip: true }) }
    P.lampsIn('star').forEach((l) => lamp(c, l))
  }
  /* ---------------------------------------------------------------- where things are done: platforms, games' tables, the counter */
  for (const s of P.STATIONS) {
    const c = Z[s.zone], { x, z } = s, first = c.p.length
    if (s.kind === 'making') { c.lathe(x, z, [[1.7, 0], [1.7, 0.08], [1.66, 0.11], [1.6, 0.13], [1.6, 0.24]], 72, granite); c.lathe(x, z, [[1.6, 0.24], [1.64, 0.26], [1.64, 0.29]], 72, gold); c.lathe(x, z, [[1.64, 0.29], [1.68, 0.31], [1.68, 0.34], [1.66, 0.35], [1.2, 0.35], [0.8, 0.35], [0.4, 0.35], [0.05, 0.35]], 72, granite); c.quad([x - 0.05, 0.3495, z + 0.05], [x + 0.05, 0.3495, z + 0.05], [x + 0.05, 0.3495, z - 0.05], [x - 0.05, 0.3495, z - 0.05], granite) }
    else if (s.kind === 'game') {
      c.lathe(x, z, [[0.5, 0], [0.5, 0.08], [0.42, 0.14], [0.3, 0.2], [0.24, 0.3], [0.24, 0.7], [0.3, 0.8], [0.44, 0.9]], 8, s.zone === 'marble' ? marble : granite, { flat: true, step: 0.12 }); c.lathe(x, z, [[0.44, 0.9], [0.52, 0.92], [0.52, 0.95]], 48, gold); c.lathe(x, z, [[0.52, 0.95], [0.56, 0.955], [0.56, 0.99], [0.54, 1.0], [0.4, 1.0], [0.2, 1.0], [0.05, 1.0]], 48, marble); c.quad([x - 0.05, 0.9995, z + 0.05], [x + 0.05, 0.9995, z + 0.05], [x + 0.05, 0.9995, z - 0.05], [x - 0.05, 0.9995, z - 0.05], marble)
    } else {
      c.box(x - 0.45, 0, z - 1.15, x + 0.45, 0.96, z + 1.15, marble, 0.3, 'x-x+z-z+'); c.box(x - 0.47, 0.9, z - 1.17, x + 0.47, 0.96, z + 1.17, gold, 0.4, 'x-x+z-z+y-'); c.box(x - 0.56, 0.96, z - 1.26, x + 0.56, 1.06, z + 1.26, granite, 0.3, 'x-x+y+z-z+y-')
      for (const q of [-0.75, 0, 0.75]) cusp(c, [x + 0.49, 0.08, z + q], [0, -1], [1, 0], 0.7, 0.8, 0.52, 0.38, 0.04, marble, { foils: 7 })
    }
    if (s.y) for (let k = first + 1; k < c.p.length; k += 3) c.p[k] += s.y // carved from nought up, then set on its own floor
  }
  /* ---------------------------------------------------------------- the rim terrace, and the gate at the canyon's mouth */
  if (!plain.has('terrain')) {
    const c = Z.court, T = P.RIM, y = T.y
    c.plane([T.x0, y, T.z1], [T.x1 - T.x0, 0, 0], [0, 0, T.z0 - T.z1], paving, 0.9)
    // a pierced balustrade on three sides, merlons over the court on the fourth
    const rail = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), t = [(x1 - x0) / L, (z1 - z0) / L], F = [-t[1], t[0]], n = Math.round(L / 1.6), at = (q) => [x0 + t[0] * q, z0 + t[1] * q], ax = Math.abs(t[0]) > 0.5
      const bar = (a, b, y0, y1, d) => { const p = at(a), q = at(b); c.box(Math.min(p[0], q[0]) - (ax ? 0 : d), y + y0, Math.min(p[1], q[1]) - (ax ? d : 0), Math.max(p[0], q[0]) + (ax ? 0 : d), y + y1, Math.max(p[1], q[1]) + (ax ? d : 0), sandstone, 1.1) }
      bar(0, L, 0, 0.16, 0.16); bar(0, L, 0.92, 1.08, 0.17)
      for (let k = 0; k <= n; k++) { const p = at((k * L) / n); c.lathe(p[0], p[1], [[0.17, y], [0.17, y + 1.15], [0.2, y + 1.2], [0.12, y + 1.3], [0.15, y + 1.42], [0.02, y + 1.58]], 8, sandstone); if (k < n) cusp(c, [at(((k + 0.5) * L) / n)[0], y + 0.16, at(((k + 0.5) * L) / n)[1]], t, F, L / n - 0.3, 0.76, L / n - 0.6, 0.36, 0.12, sandstone, { foils: 5, rim: -1, both: true }) } }
    rail(T.x0, T.z0, T.x1, T.z0); rail(T.x1, T.z0, T.x1, T.z1); rail(T.x1, T.z1, T.x0, T.z1); rail(T.x0, T.z1, T.x0, T.z0)
    chhatri(c, (T.x0 + T.x1) / 2, y - 0.28, T.z1 - 5, 2.6, sandstone, marble, 8)
  }
  if (!plain.has('terrain')) {
    const c = Z.cleft, z = P.CLEFT.z0 + 0.5, x = P.cleftX(P.CLEFT.z0), y = P.CLEFT.y0
    cusp(c, [x, y, z], [1, 0], [0, 1], 13, 13.5, 6.4, 6.2, 2.6, sandstone, { foils: 11 }); cusp(c, [x, y, z - 2.6], [-1, 0], [0, -1], 13, 13.5, 6.4, 6.2, 0.1, sandstone, { foils: 11, rim: -1 })
    c.box(x - 6.9, y + 13.5, z - 2.9, x + 6.9, y + 14.2, z + 0.5, sandstone, 1, 'x-x+z-z+y+y-'); for (let k = 0; k < 9; k++) { corbel(c, [x - 5.9 + k * 1.475, y + 13.5, z], [1, 0], [0, 1], 0.17, 0.8, 0.5, sandstone); merlon(c, [x - 5.9 + k * 1.475, y + 14.2, z + 0.3], [1, 0], [0, 1], 1.1, 1.6, 0.45, sandstone) }
    for (const s of [-1, 1]) { const X = x + s * 8.6; c.lathe(X, z - 1.2, [[2.7, y - 2.5], [2.7, y + 0.8], [2.45, y + 1.1], [2.3, y + 6.4], [2.6, y + 6.7], [2.6, y + 7.1], [2.25, y + 7.4], [2.15, y + 13.2], [2.7, y + 13.8], [2.8, y + 14.2], [0, y + 14.2]], 8, sandstone, { flat: true }); chhatri(c, X, y + 14, z - 1.2, 1.9, sandstone, marble, 8); jharokha(c, [X, y + 8.6, z + 0.95], [1, 0], [0, 1], 0.95, sandstone) }
  }
  /* ---------------------------------------------------------------- the descent */
  if (!plain.has('stepwell')) {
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
  if (!plain.has('terrain')) terrain(Z.terrain, H, false); terrain(Z.land, H, true)
  // seen from the air every light opening has a kerb of rough blocks that keeps the rain out, laid along the slope
  if (!plain.has('terrain')) { const g = P.MARBLE, xe = g.domeX + Math.sqrt(g.domeR ** 2 - g.half ** 2), F = P.FRIEZE, S = P.SIDE.sky, T = P.STAR, c = Z.terrain, line = [[0, -0.6], [0, 0.34], [0.05, 0.44], [0.16, 0.5], [0.72, 0.47], [0.86, 0.4], [0.94, 0.24], [1.05, -0.7]], cs = [[-1, 1], [1, 1], [1, -1], [-1, -1]]
    for (const [x, z, Hx, Hz] of [...P.HALL.wells.map(([x, z]) => [x, z, 3.2, 3.2]), [(xe + 2.5 + g.x0 - 3) / 2, g.zc, (g.x0 - 3 - xe - 2.5) / 2, 3.4], ...[-1, 1].map((s) => [s * S[0], P.SIDE.zc, S[1] + 0.5, S[3]]), [F.sky[0], F.zc, F.sky[1] + 0.6, F.sky[3]], [g.domeX, g.zc, 3.3, 3.3], [T.x + (T.sky[1] - T.sky[0]) / 2, T.zc + (T.sky[3] - T.sky[2]) / 2, (T.sky[0] + T.sky[1]) / 2, (T.sky[2] + T.sky[3]) / 2]]) for (let k = 0; k < 4; k++) {
      const a = cs[k], b = cs[(k + 1) % 4], n = Math.max(6, Math.round(Math.hypot((b[0] - a[0]) * Hx, (b[1] - a[1]) * Hz) / 0.55))
      c.patch((u, _, i, j) => { const [o, up] = line[j], s = a[0] + (b[0] - a[0]) * u, t = a[1] + (b[1] - a[1]) * u, X = x + s * (Hx + o), Q = z + t * (Hz + o), end = i === 0 || i === n, w = end ? 0 : 0.07 * Math.sin(X * 3.1 + Q * 2.3 + j) + 0.05 * Math.sin((X - Q) * 7.7); return [X, H(X, Q) + up + (j > 0 && j < 7 ? w : 0), Q] }, n, line.length - 1, cliff, { flip: true })
    } }
  /* a plinth, unit square and one metre high: lotus foot, panelled die, moulded cap. Scaled to each piece at run time. */
  { const c = (Z.plinth = new Chunk('plinth')), sq = (a) => Math.min(1.04, 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)))); void sq
    const pts = [[1, 1], [1, -1], [-1, -1], [-1, 1]], m = granite
    c.poly(0, 0, pts, [[1.16, 0], [1.16, 0.09], [1.13, 0.1], [1.10, 0.17], [1.0, 0.21]], m, 0.5)
    c.poly(0, 0, pts, [[1.0, 0.21], [0.93, 0.23]], gold, 0.6); c.poly(0, 0, pts, [[0.93, 0.23], [0.93, 0.80]], m, 0.4)
    c.poly(0, 0, pts, [[0.93, 0.80], [1.0, 0.82]], gold, 0.6); c.poly(0, 0, pts, [[1.0, 0.82], [1.06, 0.88], [1.09, 0.90], [1.09, 0.985], [1.075, 1.0]], m, 0.5)
    c.plane([-1.075, 1, 1.075], [2.15, 0, 0], [0, 0, -2.15], m, 0.18) }
  return Z

  /**
   * A cusped (multifoil) arch cut in a panel. o = bottom centre, T = unit tangent (left to right seen from the front), F = unit way it faces.
   * W x H is the panel, w the opening, sp the springing height; the foils rise w * 0.62 above it. back: depth of the reveal.
   */
  function cusp(c, o, T, F, W, H, w, sp, back, mat, { foils = 7, rim = gold, y0 = 0, both = false } = {}) {
    const n = foils * 6, inner = [], hw = w / 2, rise = Math.min(w * 0.62, H - sp - 0.12)
    for (let k = 0; k <= 3; k++) inner.push([-hw, y0 + (sp - y0) * (k / 3)])
    for (let k = 1; k < n; k++) { const t = k / n, a = Math.PI * (1 - t), f = 1 - 0.115 * Math.abs(Math.cos(t * Math.PI * foils)) ** 2.2, peak = 1 + 0.13 * Math.max(0, 1 - Math.abs(t - 0.5) * 9); inner.push([Math.cos(a) * hw * f, sp + Math.sin(a) * rise * f * peak / 1.13]) }
    for (let k = 3; k >= 0; k--) inner.push([hw, y0 + (sp - y0) * (k / 3)])
    const m = inner.length, outer = inner.map(([x, y], i) => { if (i <= 3) return [-W / 2, y]; if (i >= m - 4) return [W / 2, y]; const a = Math.atan2(y - sp, x), k = Math.cos(a), q = Math.sin(a), t = Math.min(Math.abs(k) > 1e-6 ? W / 2 / Math.abs(k) : 1e9, q > 1e-6 ? (H - sp) / q : 1e9); return [k * t, sp + q * t] })
    // the panel's two top corners must be hit exactly
    for (const sg of [-1, 1]) { let b = 0, bd = 1e9; outer.forEach(([x, y], i) => { const d = Math.hypot(x - (sg * W) / 2, y - H); if (d < bd) { bd = d; b = i } }); outer[b] = [(sg * W) / 2, H] }
    const at = ([x, y], d) => [o[0] + T[0] * x + F[0] * d, o[1] + y, o[2] + T[1] * x + F[1] * d], L = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    const u = (i) => Math.min(m - 1, i)
    c.patch((_, v, i) => at(L(inner[u(i)], outer[u(i)], v), 0), m - 1, 3, mat)
    if (both) c.patch((_, v, i) => at(L(inner[u(i)], outer[u(i)], v), -back), m - 1, 1, mat, { flip: true })
    c.patch((_, v, i) => at(inner[u(i)], -back * v), m - 1, 2, mat, { flip: true }) // reveal
    if (rim >= 0) { const cx = [0, sp + rise * 0.3], off = (p, d) => { const x = p[0] - cx[0], y = Math.max(0, p[1] - cx[1]) * (p[1] > sp ? 1 : 0), l = Math.hypot(x, y) || 1; return [p[0] + (x / l) * d, p[1] + (y / l) * d] }
      c.patch((_, v, i) => { const e = [[0.02, 0.0], [0.03, 0.05], [0.10, 0.05], [0.11, 0.0]][Math.round(v * 3)]; return at(off(inner[u(i)], e[0]), e[1]) }, m - 1, 3, rim) }
  }
  /** The rock the great fall breaks on: a ledge, its two piers, boulders in the basin and down the terraces. */
  function fallBed(c) {
    const F = P.FALL, z0 = F.z, n = (x, y, z) => Math.sin(x * 0.9 + z * 1.3) * 0.5 + Math.sin(x * 2.3 - y * 1.9 + z) * 0.28 + Math.sin(y * 3.1 + x * 4.3) * 0.12
    const loop = (x) => [[z0 - 0.4, F.ledgeY - 2.1], [z0 + 2, F.ledgeY - 1.9], [z0 + F.ledge + 0.6, F.ledgeY - 1.5], [z0 + F.ledge + 1.4, F.ledgeY - 0.7], [z0 + F.ledge + 1.1, F.ledgeY - 0.1], [z0 + F.ledge - 0.4, F.ledgeY + 0.1], [z0 + 1, F.ledgeY + 0.35], [z0 - 0.4, F.ledgeY + 0.8]].map(([z, y]) => [z + 0.55 * n(x, y, z), y + 0.3 * n(z, x, y)])
    const L = 14, M = 46; c.patch((u, v, i, j) => { const x = -11 + 22 * u, q = loop(x), t = v * (q.length - 1), k = Math.min(q.length - 2, Math.floor(t)), f = t - k; void i; void j; return [x, q[k][1] + (q[k + 1][1] - q[k][1]) * f, q[k][0] + (q[k + 1][0] - q[k][0]) * f] }, M, L * 2, cliff)
    const rock = (x, y, z, r, h, seed) => c.patch((u, v) => { const a = u * Math.PI * 2, b = (v - 0.5) * Math.PI, d = 1 + 0.22 * Math.sin(a * 2 + seed) * Math.cos(b * 2 + seed * 2) + 0.13 * Math.sin(a * 5 + seed * 3) * Math.cos(b * 3); return [x + Math.sin(a) * Math.cos(b) * r * d, y + Math.sin(b) * h * d, z + Math.cos(a) * Math.cos(b) * r * d * 0.8] }, 20, 12, cliff)
    for (const s of [-1, 1]) c.patch((u, v) => { const a = u * Math.PI * 2, y = -0.3 + (F.ledgeY - 1) * v, r = 1.1 + 0.4 * Math.sin(v * 5 + s) + 0.25 * n(a * 2, y, s * 3); return [s * 9.6 + Math.sin(a) * r, y, z0 + 4.6 + Math.cos(a) * r * 0.9] }, 20, 14, cliff)
    ;[[-4.6, 0, 5.2, 1.0], [3.4, 0, 5.6, 0.8], [5.4, 0, 6.6, 1.1], [-1.2, 0, 7.0, 0.55], [-5.6, -3, 9.3, 0.9], [4.9, -3, 10, 0.7], [-3.6, -6, 12.7, 0.8], [5.3, -6, 13.2, 1.0], [-5.1, -9, 16, 0.9], [2.9, -9, 16.4, 0.6], [-4.4, -12, 19.4, 1.1], [4.2, -12, 19.6, 0.9], [-7.4, 0, 6.5, 0.7], [7.3, 0, 7.2, 0.6]].forEach(([x, y, dz, r], k) => rock(x, y + r * 0.2, z0 + dz, r, r * 0.75, k * 1.9 + 0.4))
  }
  /** Bulbous dome with a lotus foot and a gilt finial. */
  function onion(c, x, y, z, r, mat, seg = 24) {
    c.lathe(x, z, [[1.0, 0], [1.06, 0.1], [1.04, 0.35], [0.95, 0.62], [0.76, 0.9], [0.5, 1.12], [0.24, 1.28], [0.1, 1.38]].map(([a, b]) => [a * r, y + b * r]), seg, mat, { rad: (a) => 1 + 0.018 * Math.cos(a * 12) })
    c.lathe(x, z, [[0.1, 1.36], [0.2, 1.44], [0.09, 1.52], [0.14, 1.62], [0.05, 1.72], [0.008, 2.05]].map(([a, b]) => [a * r, y + b * r]), 10, gold)
  }
  /** Domed kiosk on slender pillars. */
  function chhatri(c, x, y, z, r, mat, dome = marble, sides = 4) {
    c.lathe(x, z, [[r * 1.32, y], [r * 1.32, y + 0.25], [r * 1.22, y + 0.3], [0, y + 0.3]], sides === 4 ? 4 : sides, mat, { flat: true, a0: Math.PI / sides, a1: Math.PI * 2 + Math.PI / sides, rad: () => (sides === 4 ? 1.35 : 1.05) })
    const h = r * 2.1
    for (let k = 0; k < sides; k++) { const a = (k / sides) * Math.PI * 2 + Math.PI / sides, R = r * (sides === 4 ? 1.34 : 1); c.lathe(x + Math.sin(a) * R, z + Math.cos(a) * R, [[0.14, 0.3], [0.14, 0.5], [0.09, 0.56], [0.08, h * 0.8], [0.13, h * 0.86], [0.16, h]].map(([q, b]) => [q * r * 0.75, y + b]), 8, mat) }
    for (let k = 0; k < sides; k++) { const a = ((k + 0.5) / sides) * Math.PI * 2 + Math.PI / sides, R = r * (sides === 4 ? 1.34 : 1), half = R * Math.sin(Math.PI / sides), ap = R * Math.cos(Math.PI / sides) + 0.05 * r, F = [Math.sin(a), Math.cos(a)], T = [F[1], -F[0]]; cusp(c, [x + F[0] * ap, y, z + F[1] * ap], T, F, half * 2, h, half * 2 - r * 0.3, h * 0.6, r * 0.1, mat, { foils: 5, rim: -1, y0: h * 0.52, both: true }) }
    c.patch((u, v) => { const a = u * Math.PI * 2, q = r * (sides === 4 ? 1.9 : 1.46) * v; return [x + Math.sin(a) * q, y + h - r * 0.1 * v, z + Math.cos(a) * q] }, sides === 4 ? 8 : 16, 3, mat) // ceiling
    c.lathe(x, z, [[r * 0.98, y + h + r * 0.4], [r * 1.05, y + h + r * 0.46], [r * 0.98, y + h + r * 0.52]], 24, gold)
    c.lathe(x, z, [[r * 0.9, y + h], [r * 1.45, y + h - r * 0.12], [r * 1.5, y + h - r * 0.04], [r * 1.05, y + h + r * 0.2], [r * 1.0, y + h + r * 0.45]], sides === 4 ? 4 : sides * 2, mat, { flat: true, a0: Math.PI / 4, a1: Math.PI * 2.25, rad: () => (sides === 4 ? 1.3 : 1) })
    onion(c, x, y + h + r * 0.42, z, r * 0.98, dome)
  }
  /** S-curved bracket: o = wall point at its top. */
  function corbel(c, o, T, F, hw, h, d, mat) {
    const pr = [[0.02, -1], [0.16, -0.94], [0.24, -0.74], [0.3, -0.5], [0.55, -0.4], [0.68, -0.22], [0.98, -0.12], [1, 0]], at = (x, q, k) => [o[0] + T[0] * x + F[0] * q[0] * d * k, o[1] + q[1] * h, o[2] + T[1] * x + F[1] * q[0] * d * k], n = pr.length - 1
    c.patch((u, v, i, j) => at((u * 2 - 1) * hw, pr[j], 1), 1, n, mat, { flip: T[0] * F[1] - T[1] * F[0] < 0 })
    for (const s of [-1, 1]) c.patch((u, v, i, j) => at(s * hw, pr[j], s > 0 ? 1 - u : u), 1, n, mat, { flip: T[0] * F[1] - T[1] * F[0] < 0 })
  }
  /** Pointed merlon of a palace parapet. */
  function merlon(c, o, T, F, w, h, t, mat) {
    const pr = [[1, 0], [1, 0.42], [0.86, 0.6], [0.5, 0.8], [0.2, 0.9], [0.04, 1]], fl = T[0] * F[1] - T[1] * F[0] < 0, at = (x, y, d) => [o[0] + T[0] * x + F[0] * d, o[1] + y, o[2] + T[1] * x + F[1] * d]
    c.patch((u, v, i, j) => at((u - 0.5) * w * pr[j][0], pr[j][1] * h, 0), 2, 5, mat, { flip: fl }); c.patch((u, v, i, j) => at((0.5 - u) * w * pr[j][0], pr[j][1] * h, -t), 2, 5, mat, { flip: fl })
    for (const s of [-1, 1]) c.patch((u, v, i, j) => at(s * 0.5 * w * pr[j][0], pr[j][1] * h, s > 0 ? -t * u : -t * (1 - u)), 1, 5, mat, { flip: fl })
  }
  /** Jharokha: a carved balcony window hung on a wall. */
  function jharokha(c, o, T, F, s, mat) {
    const B = (x0, x1, y0, y1, d0, d1, m) => { const P = (x, y, d) => [o[0] + T[0] * x + F[0] * d, o[1] + y, o[2] + T[1] * x + F[1] * d]
      c.quad(P(x0, y0, d1), P(x0, y1, d1), P(x1, y1, d1), P(x1, y0, d1), m, true); c.quad(P(x0, y1, d0), P(x1, y1, d0), P(x1, y1, d1), P(x0, y1, d1), m, true); c.quad(P(x0, y0, d0), P(x0, y0, d1), P(x1, y0, d1), P(x1, y0, d0), m, true); c.quad(P(x0, y0, d0), P(x0, y1, d0), P(x0, y1, d1), P(x0, y0, d1), m, true); c.quad(P(x1, y0, d1), P(x1, y1, d1), P(x1, y1, d0), P(x1, y0, d0), m, true) }
    for (const [k, w] of [0.5, 0.8, 1.15, 1.5].entries()) B(-w * s, w * s, (-1.0 + k * 0.25) * s, (-0.75 + k * 0.25) * s, -0.4, (0.25 + k * 0.28) * s, mat)
    B(-1.6 * s, 1.6 * s, 0, 0.12 * s, -0.4, 1.2 * s, mat); B(-1.5 * s, 1.5 * s, 0.12 * s, 0.75 * s, 0.98 * s, 1.1 * s, mat)
    for (const x of [-1.42, -0.5, 0.5, 1.42]) c.lathe(o[0] + T[0] * x * s + F[0] * 1.04 * s, o[2] + T[1] * x * s + F[1] * 1.04 * s, [[0.09, 0.7], [0.07, 0.85], [0.06, 1.9], [0.1, 2.0], [0.12, 2.15]].map(([q, y]) => [q * s, o[1] + y * s]), 8, mat)
    for (const x of [-0.96, 0, 0.96]) cusp(c, [o[0] + T[0] * x * s + F[0] * 1.06 * s, o[1] + 1.35 * s, o[2] + T[1] * x * s + F[1] * 1.06 * s], T, F, 0.92 * s, 0.86 * s, 0.76 * s, 0.32 * s, 0.1, mat, { foils: 5, rim: -1, y0: 0.1 * s })
    // brackets under the floor and the eave, a pierced screen in the parapet
    for (const x of [-1.2, -0.4, 0.4, 1.2]) corbel(c, [o[0] + T[0] * x * s, o[1], o[2] + T[1] * x * s], T, F, 0.16 * s, 1.1 * s, 0.9 * s, mat)
    for (const x of [-1.42, -0.5, 0.5, 1.42]) corbel(c, [o[0] + T[0] * x * s + F[0] * 1.02 * s, o[1] + 2.16 * s, o[2] + T[1] * x * s + F[1] * 1.02 * s], T, F, 0.09 * s, 0.42 * s, 0.4 * s, mat)
    for (let k = 0; k < 9; k++) { const x = -1.32 + k * 0.33; B((x - 0.11) * s, (x + 0.11) * s, 0.24 * s, 0.62 * s, 1.09 * s, 1.14 * s, mat) }
    // the drooping Bengal roof, ribbed
    const at = (x, y, d) => [o[0] + T[0] * x * s + F[0] * d * s, o[1] + y * s, o[2] + T[1] * x * s + F[1] * d * s], arch = (x) => 0.62 * (1 - Math.abs(x / 1.9) ** 2.1)
    c.patch((u, v) => { const x = -1.9 + 3.8 * u, d = 1.62 - 1.62 * v; return at(x, 2.16 + arch(x) + 0.62 * Math.sin(v * Math.PI * 0.5) + 0.018 * Math.cos(u * 60), d) }, 40, 6, mat)
    c.patch((u, v) => { const x = -1.9 + 3.8 * u; return at(x, 2.02 + arch(x) * (0.3 + 0.7 * v) + 0.14 * v, 1.62) }, 24, 2, mat)
    c.patch((u, v) => { const x = -1.9 + 3.8 * u; return at(x, 2.02 + arch(x) * 0.3, 1.62 * v) }, 16, 1, mat)
    for (const sg of [-1, 1]) c.patch((u, v) => at(sg * 1.9, 2.02 + 0.14 * v + 0.62 * v * Math.sin(u * Math.PI * 0.5), sg > 0 ? 1.62 * (1 - u) : 1.62 * u), 6, 1, mat)
    for (const x of [-0.8, 0, 0.8]) { const q = at(x, 2.78 + arch(x), 0.35); c.lathe(q[0], q[2], [[0.10, 0], [0.13, 0.06], [0.05, 0.12], [0.08, 0.2], [0.03, 0.27], [0.004, 0.42]].map(([a, b]) => [a * s, q[1] + b * s]), 10, gold) }
  }
  /** Carved lotus set in a ceiling (looking up) or hung as a boss. */
  function lotus(c, x, y, z, r, mat) {
    for (const [R, d, n, m] of [[1, 0.0, 16, mat], [0.7, 0.10, 12, mat], [0.4, 0.20, 8, gold]]) c.patch((u, v) => { const a = u * Math.PI * 2, pet = 0.80 + 0.20 * Math.pow(Math.abs(Math.cos((a * n) / 2)), 0.6), q = r * R * v * (v > 0.55 ? pet : 1); return [x + Math.sin(a) * q, y - (d + 0.10 * Math.sin(v * Math.PI * 0.9) + 0.02) * r, z + Math.cos(a) * q] }, n * 5, 5, m, { flip: false })
  }
  function lamp(c, l) {
    const [x, Y, z] = l.p
    if (!l.hang) return c.lathe(x, z, [[0.2, 0], [0.16, 0.35], [0.05, 0.5], [0.05, Y - 0.82], [0.09, Y - 0.74], [0.045, Y - 0.67], [0.05, Y - 0.28], [0.12, Y - 0.22], [0.19, Y - 0.1], [0.17, Y - 0.07], [0.02, Y - 0.14]], 14, gold)
    c.lathe(x, z, [[0.012, l.hang], [0.012, Y + 0.9], [0.09, Y + 0.8], [0.03, Y + 0.65], [0.16, Y + 0.35], [0.22, Y + 0.1], [0.12, Y - 0.12], [0.05, Y - 0.35], [0.005, Y - 0.6]], 16, gold, { flip: true })
    const R = P.CHANDELIER_R; for (const dy of [-0.16]) c.patch((u, v) => { const a = u * Math.PI * 2, b = v * Math.PI * 2; return [x + Math.sin(a) * (R + 0.035 * Math.cos(b)), Y + dy + 0.035 * Math.sin(b), z + Math.cos(a) * (R + 0.035 * Math.cos(b))] }, 48, 6, gold)
    for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6, px = x + Math.sin(a) * R, pz = z + Math.cos(a) * R; c.lathe(px, pz, [[0.01, Y - 0.24], [0.05, Y - 0.14], [0.075, Y - 0.06], [0.06, Y - 0.06], [0.01, Y - 0.1]], 8, gold); if (k % 3 === 0) c.patch((u, v) => { const r = 0.2 + (R - 0.2) * u, b = v * Math.PI * 2, y = Y + 0.12 - 0.28 * Math.sin(u * Math.PI * 0.5) + 0.1 * Math.sin(u * Math.PI); return [x + Math.sin(a) * r + Math.cos(a) * 0.018 * Math.cos(b), y + 0.018 * Math.sin(b), z + Math.cos(a) * r - Math.sin(a) * 0.018 * Math.cos(b)] }, 10, 5, gold) }
  }
  /** Square to octagon to round and back: the classic mixed-order pillar. */
  function pillar(c, x, z, top, r, mat, k, gilt = true, y0 = 0) {
    const h = top - y0
    const sq = (a) => 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), oc = (a) => { const q = ((a % (Math.PI / 4)) + Math.PI / 4) % (Math.PI / 4) - Math.PI / 8; return Math.cos(Math.PI / 8) / Math.cos(q) }
    const prof = [[1.28, 0, 0], [1.28, 0.5 * k, 0], [1.12, 0.62 * k, 0], [1.12, 0.3 * h, 0], [1.06, 0.315 * h, 1], [1.02, 0.52 * h, 1], [1.12, 0.53 * h, 2], [1.12, 0.56 * h, 2], [0.98, 0.57 * h, 2], [0.94, 0.78 * h, 2], [1.2, 0.81 * h, 2], [1.36, 0.85 * h, 2], [1.1, 0.885 * h, 2], [1.5, 0.9 * h, 0], [1.5, 0.94 * h, 0], [1.9, 0.955 * h, 0], [1.9, h, 0]]
    c.lathe(x, z, prof.map(([a, y]) => [a * r, y0 + y]), 16, mat, { flat: true, step: h > 5 ? 0.8 : 0, rad: (a, j) => [sq, oc, () => 1][prof[j][2]](a) })
    if (gilt) for (const [y, q] of [[0.545, 1.135], [0.83, 1.31]]) c.lathe(x, z, [[q * r, y0 + y * h - 0.05], [q * r + 0.03, y0 + y * h - 0.02], [q * r + 0.03, y0 + y * h + 0.03], [q * r, y0 + y * h + 0.06]], 20, gold)
  }
  function tunnel(c, a0, a1, y0, y1, b0, b1, ax, mat, step = 0.9) {
    const L = b1 - b0, W = a1 - a0, h = y1 - y0
    if (ax === 'z') { c.plane([a0, y0, b1], [W, 0, 0], [0, 0, -L], mat === marble ? marble : paving, step); c.plane([a0, y1, b0], [W, 0, 0], [0, 0, L], mat, step); c.plane([a0, y0, b1], [0, 0, -L], [0, h, 0], mat, step); c.plane([a1, y0, b0], [0, 0, L], [0, h, 0], mat, step) }
    else { c.plane([b0, y0, a1], [L, 0, 0], [0, 0, -W], mat === marble ? marble : paving, step); c.plane([b0, y1, a0], [L, 0, 0], [0, 0, W], mat, step); c.plane([b0, y0, a0], [L, 0, 0], [0, h, 0], mat, step); c.plane([b1, y0, a1], [-L, 0, 0], [0, h, 0], mat, step) }
  }
  /** Light shaft: a rectangle at the ceiling widening to the mountain's skin. */
  function funnel(c, x, z, hx, hz, Hx, Hz, y0, H, mat) {
    const cs = [[-1, 1], [1, 1], [1, -1], [-1, -1]]
    for (let k = 0; k < 4; k++) { const a = cs[k], b = cs[(k + 1) % 4], L = Math.hypot((b[0] - a[0]) * hx, (b[1] - a[1]) * hz)
      // dressed as far as the masons cared; the last reach under the sky is the mountain's own rock, for from above that is all one should see
      const side = (v0, v1, n, m) => c.patch((u, w) => { const v = v0 + (v1 - v0) * w, s = a[0] + (b[0] - a[0]) * u, t = a[1] + (b[1] - a[1]) * u, X = x + s * (hx + (Hx - hx) * v), Q = z + t * (hz + (Hz - hz) * v); return [X, y0 + (H(x + s * Hx, z + t * Hz) - y0) * v, Q] }, Math.max(4, Math.round(L / 1.2)), n, m, { flip: true })
      const cut = Math.max(0.4, 1 - 3.5 / Math.max(3.6, H(x, z) - y0)); side(0, cut, 4, mat); side(cut, 1, 3, cliff) }
  }
  function lattice(c, x, z0, J, s) {
    const bar = (ya, za, yb, zb) => { const L = Math.hypot(yb - ya, zb - za); if (L < 0.05) return; const dy = (yb - ya) / L, dz = (zb - za) / L, w = J.bar / 2, d = 0.09, p = (k, side, dep) => [x + dep, ya + dy * L * k + dz * w * side, z0 + za + dz * L * k - dy * w * side]
      const n = Math.max(1, Math.round(L / 1.1)); for (const [sd, dp, sd2, dp2] of [[-1, -d, 1, -d], [1, -d, 1, d], [1, d, -1, d], [-1, d, -1, -d]]) c.patch((u, v) => p(u, sd + (sd2 - sd) * v, dp + (dp2 - dp) * v), n, 1, jali) }
    void s
    const h = J.y1 - J.y0
    for (const dir of [-1, 1]) for (let k = -12; k < 24; k++) { // diagonals clipped to the opening
      const c0 = k * J.pitch * Math.SQRT2 - J.half; let u0 = Math.max(-J.half, Math.min(J.half, c0)), y0 = u0 - c0, u1 = J.half, y1 = u1 - c0
      if (y0 < 0) continue; if (y0 > h) continue; if (y1 > h) { y1 = h; u1 = c0 + h } if (u1 <= u0) continue
      bar(J.y0 + y0, dir * u0, J.y0 + y1, dir * u1)
    }
  }
  function shrine(c, x, y, z, s, h) { const q = 0.95 * s; c.poly(x, z, [[q, q], [q, -q], [-q, -q], [-q, q]], [[1, y], [1, y + h * 0.35], [1.12, y + h * 0.42], [0.8, y + h * 0.55], [0.75, y + h * 0.75], [0.35, y + h * 0.95], [0.05, y + h * 1.05]], sandstone, 1.6) }
  /** Horseshoe dormer (kudu) on each face of each tier. */
  function arch(c, ax, az, d, y, zc, r, h) {
    const n = 12, R0 = Math.min(r * 0.8, h * 0.62), th = R0 * 0.32, out = 0.22, T = [-az, ax] // tangent
    const pt = (a, rr, o) => { const t = Math.sin(a) * rr, yy = y + h * 0.42 + Math.cos(a) * rr; return [ax * (d + o) - T[0] * t, yy, zc + az * (d + o) - T[1] * t] }
    const A = (u) => -2.35 + 4.7 * u
    c.patch((u, v) => pt(A(u), R0 - th + th * v, out), n, 1, sandstone); c.patch((u, v) => pt(A(u), R0, out - 0.6 * v), n, 1, sandstone); c.patch((u, v) => pt(A(u), R0 - th, -0.3 + (out + 0.3) * v), n, 1, sandstone)
  }
}

const SURVEY = new Int16Array(zlib.gunzipSync(fs.readFileSync(path.join(import.meta.dirname, 'data/land.i16'))).buffer.slice(0)), SN = 1121, SP = 15.2
function survey(x, z) { const u = Math.min(SN - 2, Math.max(0, x / SP + 560)), v = Math.min(SN - 2, Math.max(0, (z + 60) / SP + 560)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, g = (p, q) => SURVEY[(j + q) * SN + i + p] / 20; return (g(0, 0) * (1 - a) + g(1, 0) * a) * (1 - b) + (g(0, 1) * (1 - a) + g(1, 1) * a) * b }
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** The mountain near the palace, the surveyed canyon country beyond it. */
export function landY(x, z) { const out = Math.max(Math.abs(x) - 130, z - 135, -z - 205, 0), k = smooth(0, 150, out); return k === 0 ? P.mountainY(x, z) : P.mountainY(x, z) * (1 - k) + (survey(x, z) + 14 + 0.6 * Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2) * Math.cos(z * 0.13)) * k }
function terrain(c, H, far) {
  const C = P.COURT, h = P.HALL, g = P.MARBLE, w = P.WELL, ch = P.cleftHalf(C.z), xe = g.domeX + Math.sqrt(g.domeR ** 2 - g.half ** 2)
  const holes = [[-C.x, -C.z, C.x, C.z], [-ch, C.z, ch, P.CLEFT.z0], [-w.half, w.zc - w.half, w.half, w.zc + w.half], ...h.wells.map(([x, z]) => [x - 3.2, z - 3.2, x + 3.2, z + 3.2]), [xe + 2.5, g.zc - 3.4, g.x0 - 3, g.zc + 3.4], [g.domeX - 3.3, g.zc - 3.3, g.domeX + 3.3, g.zc + 3.3], ...[-1, 1].map((s) => { const [x, l, , w] = P.SIDE.sky; return [s * x - l - 0.5, P.SIDE.zc - w, s * x + l + 0.5, P.SIDE.zc + w] }), [P.FRIEZE.sky[0] - P.FRIEZE.sky[1] - 0.6, P.FRIEZE.zc - P.FRIEZE.sky[3], P.FRIEZE.sky[0] + P.FRIEZE.sky[1] + 0.6, P.FRIEZE.zc + P.FRIEZE.sky[3]], [P.COLOSSUS.x0, P.COLOSSUS.zc - P.COLOSSUS.half, P.COLOSSUS.x1, P.COLOSSUS.zc + P.COLOSSUS.half], [P.STAR.x - P.STAR.sky[0], P.STAR.zc - P.STAR.sky[2], P.STAR.x + P.STAR.sky[1], P.STAR.zc + P.STAR.sky[3]]]
  const lines = (a, b, cuts) => { const s = [...new Set([a, b, ...cuts])].sort((x, y) => x - y), out = [s[0]]; for (let k = 1; k < s.length; k++) { const mid = Math.abs((s[k] + s[k - 1]) / 2), st = mid > 130 ? 12 : 4.2, n = Math.max(1, Math.round((s[k] - s[k - 1]) / st)); for (let q = 1; q <= n; q++) out.push(s[k - 1] + ((s[k] - s[k - 1]) * q) / n) } return out }
  const core = (a, b, cuts) => lines(a, b, cuts), grow = (v, end) => { const o = [], s = Math.sign(end - v); let st = 4.5; while ((end - v) * s > 0) { v += s * st; st = Math.max(st, Math.min(st * 1.07, 160)); o.push(v) } return o }
  const x0 = core(-150, 150, [-130, 130, ...[...Array(59)].map((_, k) => -w.half + (2 * w.half * k) / 58), ...holes.flatMap((q) => [q[0], q[2]])]), z0 = core(-225, 160, [-190, -171.2, -172.6, -174, -176, -178, 150, ...holes.flatMap((q) => [q[1], q[3]])]), xs = [...grow(-150, -8200).reverse(), ...x0, ...grow(150, 8200)], zs = [...grow(-225, -8200).reverse(), ...z0, ...grow(160, 8000)]
  const near = (i, j) => xs[i] > -151 && xs[i + 1] < 151 && zs[zs.length - 2 - j] > -226 && zs[zs.length - 1 - j] < 161
  c.patch((_, __, i, j) => {
    const s = xs[i], z = zs[zs.length - 1 - j]; let x = s
    if (z > C.z && z <= P.CLEFT.z0 + 1e-6 && Math.abs(s) >= ch - 1e-6) { const sg = Math.sign(s), edge = P.cleftX(z) + sg * P.cleftHalf(z), f = Math.max(0, 1 - (Math.abs(s) - ch) / 30); x = s + (edge - sg * ch) * f * f * (3 - 2 * f) }
    return [x, landY(x, z), z]
  }, xs.length - 1, zs.length - 1, land, { skip: (i, j) => { if (near(i, j) === far) return true; const x = (xs[i] + xs[i + 1]) / 2, z = (zs[zs.length - 1 - j] + zs[zs.length - 2 - j]) / 2; return holes.some((q) => x > q[0] && x < q[2] && z > q[1] && z < q[3]) } })
}
