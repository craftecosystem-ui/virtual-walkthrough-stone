/**
 * Lays a room's stone out flat for its light map. What geometry.mjs made as patches is laid out already (Chunk.chart) and is kept; everything else, raw meshes
 * and single faces, is taken apart here: faces that touch and look much the same way make one piece, seen straight on, cut where light may be coarser.
 */
import { fine } from './pillar.mjs'

const LEAN = Math.cos((38 * Math.PI) / 180), LONG = 40, unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l) }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
/** levels: the heights of the room's floors. Gives the same stone with points of their own for every piece, and where each lies (metres of the finest light). */
export function charted(c, levels = [0]) {
  const nt = c.i.length / 3, given = c.map, has = (v) => given && given.of[v] >= 0 && given.of[v] !== undefined
  if (given && given.of.length === c.verts && given.of.every((x) => x >= 0)) return { p: c.p, n: c.n, m: c.m, i: c.i, verts: c.verts, map: given }
  const above = (y) => { let f = -1e9; for (const l of levels) if (l <= y + 0.3 && l > f) f = l; return f < -1e8 ? y : y - f }, scale = (y) => fine(above(y))
  const o = { p: [], n: [], m: [], i: [], map: { of: [], uv: [], tan: [], orn: [], charts: given ? [...given.charts] : [] } }, seen = new Map()
  const put = (v, id, s, t, tan, orn) => { const key = id * 4194304 + v; let w = seen.get(key); if (w === undefined) { w = o.m.length; seen.set(key, w); o.p.push(c.p[v * 3], c.p[v * 3 + 1], c.p[v * 3 + 2]); o.n.push(c.n[v * 3], c.n[v * 3 + 1], c.n[v * 3 + 2]); o.m.push(c.m[v]); o.map.of.push(id); o.map.uv.push(s, t); o.map.tan.push(...tan); o.map.orn.push(...orn) } o.i.push(w) }
  // welded by place, so that faces made one by one know their neighbours
  const spot = new Map(), at = new Int32Array(c.verts); for (let v = 0; v < c.verts; v++) { const k = `${Math.round(c.p[v * 3] * 500)},${Math.round(c.p[v * 3 + 1] * 500)},${Math.round(c.p[v * 3 + 2] * 500)}`; let w = spot.get(k); if (w === undefined) spot.set(k, (w = spot.size)); at[v] = w }
  const N = new Float32Array(nt * 3), band = new Uint8Array(nt), free = new Uint8Array(nt), edge = new Map(), near = Array.from({ length: nt }, () => [])
  for (let t = 0; t < nt; t++) {
    const v = [c.i[t * 3], c.i[t * 3 + 1], c.i[t * 3 + 2]], P = v.map((x) => [c.p[x * 3], c.p[x * 3 + 1], c.p[x * 3 + 2]])
    if (v.every(has)) { v.forEach((x) => put(x, given.of[x], given.uv[x * 2], given.uv[x * 2 + 1], given.tan.slice(x * 3, x * 3 + 3), given.orn.slice(x * 4, x * 4 + 4))); continue }
    const n = cross(P[1].map((x, k) => x - P[0][k]), P[2].map((x, k) => x - P[0][k])); if (Math.hypot(...n) < 1e-10) continue
    N.set(unit(n), t * 3); free[t] = 1; const s = scale((P[0][1] + P[1][1] + P[2][1]) / 3); band[t] = s === 1 ? 0 : s > 0.5 ? 1 : 2
    for (let e = 0; e < 3; e++) { const a = at[v[e]], b = at[v[(e + 1) % 3]], k = a < b ? a * 8388608 + b : b * 8388608 + a, q = edge.get(k); if (q === undefined) edge.set(k, t); else if (q !== t) { near[t].push(q); near[q].push(t) } }
  }
  const S = [fine(0), fine(4), fine(9)]
  for (let seed = 0; seed < nt; seed++) {
    if (!free[seed]) continue; const n0 = [N[seed * 3], N[seed * 3 + 1], N[seed * 3 + 2]], flat = Math.abs(n0[1]) > 0.8
    let T = flat ? unit([n0[1], -n0[0], 0]) : unit([n0[2], 0, -n0[0]]), U = cross(n0, T); const list = [seed], box = [1e9, 1e9, -1e9, -1e9], b0 = band[seed]; free[seed] = 0
    const grow = (t, test) => { const b = [...box]; for (let e = 0; e < 3; e++) { const x = c.i[t * 3 + e] * 3, s = c.p[x] * T[0] + c.p[x + 1] * T[1] + c.p[x + 2] * T[2], u = c.p[x] * U[0] + c.p[x + 1] * U[1] + c.p[x + 2] * U[2]; b[0] = Math.min(b[0], s); b[1] = Math.min(b[1], u); b[2] = Math.max(b[2], s); b[3] = Math.max(b[3], u) } if (test && (b[2] - b[0] > LONG || b[3] - b[1] > LONG)) return false; b.forEach((x, k) => (box[k] = x)); return true }
    grow(seed, false)
    for (let q = 0; q < list.length; q++) for (const t of near[list[q]]) if (free[t] && band[t] === b0 && N[t * 3] * n0[0] + N[t * 3 + 1] * n0[1] + N[t * 3 + 2] * n0[2] > LEAN && grow(t, true)) { free[t] = 0; list.push(t) }
    // a floor or ceiling is turned until it fills its box best
    const vs = [...new Set(list.flatMap((t) => [c.i[t * 3], c.i[t * 3 + 1], c.i[t * 3 + 2]]))]; let best = null
    for (let a = 0; a < (flat && list.length > 1 ? 90 : 1); a += 5) { const C = Math.cos((a * Math.PI) / 180), D = Math.sin((a * Math.PI) / 180), t = T.map((x, k) => x * C + U[k] * D), u = cross(n0, t), b = [1e9, 1e9, -1e9, -1e9]; for (const v of vs) { const x = v * 3, s = c.p[x] * t[0] + c.p[x + 1] * t[1] + c.p[x + 2] * t[2], w = c.p[x] * u[0] + c.p[x + 1] * u[1] + c.p[x + 2] * u[2]; b[0] = Math.min(b[0], s); b[1] = Math.min(b[1], w); b[2] = Math.max(b[2], s); b[3] = Math.max(b[3], w) } const m = (b[2] - b[0]) * (b[3] - b[1]); if (!best || m < best.m * 0.98) best = { m, t, u, b } }
    const k = S[b0], id = o.map.charts.length; o.map.charts.push([(best.b[2] - best.b[0]) * k, (best.b[3] - best.b[1]) * k])
    for (const t of list) for (let e = 0; e < 3; e++) { const v = c.i[t * 3 + e], x = v * 3; put(v, id, (c.p[x] * best.t[0] + c.p[x + 1] * best.t[1] + c.p[x + 2] * best.t[2] - best.b[0]) * k, (c.p[x] * best.u[0] + c.p[x + 1] * best.u[1] + c.p[x + 2] * best.u[2] - best.b[1]) * k, best.t, [0, 0, -1, 1]) }
  }
  return { ...o, verts: o.m.length }
}
