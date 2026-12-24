/** Level stone over any outline, in a few large pieces: with light kept point by point a floor needs no more corners than its edge has. */
import { ShapeUtils, Vector2 } from 'three'
import { fine } from '../pillar.mjs'
import { hash } from './vec.mjs'

/** outer, holes: corners [x, z]; up: 1 a floor, -1 a ceiling. */
/** `slabs`: true for a floor of slabs, or the number of another sheet of 6.4 m, such as 15 for rock as it broke. Or a function (x, z) of the middle of a piece of 6.4 m, that says which sheet lies there: for sheets whose left and right edges fit one another. */
export function floor(c, outer, holes, y, mat, up = 1, slabs = false) {
  if (slabs && c.map) return slabbed(c, outer, holes, y, mat, slabs === true ? SLABS : slabs)
  const V = (r, ccw) => { const q = r.map(([x, z]) => new Vector2(x, z)); return ShapeUtils.isClockWise(q) === ccw ? q.reverse() : q }, o = V(outer, true), h = holes.map((r) => V(r, false)), pts = [...o, ...h.flat()], base = c.verts, M = c.map
  c.trace(); c.pad(); const x0 = Math.min(...pts.map((p) => p.x)), z1 = Math.max(...pts.map((p) => p.y)), k = fine(y - c.floor); let id = -1
  if (M) { M.charts.push([(Math.max(...pts.map((p) => p.x)) - x0) * k, (z1 - Math.min(...pts.map((p) => p.y))) * k]); id = M.charts.length - 1 }
  for (const p of pts) { c.p.push(p.x, y, p.y); c.n.push(0, up, 0); c.m.push(mat); if (M) { M.of.push(id); M.uv.push((p.x - x0) * k, (z1 - p.y) * k); M.tan.push(1, 0, 0); M.orn.push(0, 0, -1, 1) } }
  for (const [a, b, d] of ShapeUtils.triangulateShape(o, h)) { const p = pts[a], q = pts[b], r = pts[d], s = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); if (Math.abs(s) < 1e-9) continue; (s < 0) === (up > 0) ? c.i.push(base + a, base + b, base + d) : c.i.push(base + a, base + d, base + b) }
}
/** Stones let into one another in one plane: under each piece the floor is left out, so that no two lie in one place. pieces: { p: corners, mat, slabs, in: pieces inside it }. */
export function inlaid(c, outer, y, mat, pieces, slabs = false) { floor(c, outer, pieces.map((q) => q.p), y, mat, 1, slabs); for (const q of pieces) inlaid(c, q.p, y, q.mat, q.in ?? [], q.slabs ?? false) }
/** Sheet 16: slabs laid in rows from west to east, worn by feet. The sheet does not repeat upwards, so the floor is cut where one sheet's rows end and the next begin. */
const SLABS = 16, WIDE = 6.4
function slabbed(c, outer, holes, y, mat, sheet) {
  const V = (r, ccw) => { const q = r.map(([x, z]) => new Vector2(x, z)); return ShapeUtils.isClockWise(q) === ccw ? q.reverse() : q }, o = V(outer, true), h = holes.map((r) => V(r, false)), pts = [...o, ...h.flat()], M = c.map, rows = new Map()
  const cut = (q, z, s) => { const r = []; for (let k = 0; k < q.length; k++) { const a = q[k], b = q[(k + 1) % q.length], da = (a[1] - z) * s, db = (b[1] - z) * s; if (da >= 0) r.push(a); if (da * db < 0) { const t = da / (da - db); r.push([a[0] + (b[0] - a[0]) * t, z]) } } return r }
  for (const t of ShapeUtils.triangulateShape(o, h)) { const q = t.map((i) => [pts[i].x, pts[i].y]), z = q.map((p) => p[1]); for (let k = Math.floor(Math.min(...z) / WIDE); k * WIDE < Math.max(...z); k++) { const p = cut(cut(q, k * WIDE, 1), (k + 1) * WIDE, -1); if (p.length > 2) { if (!rows.has(k)) rows.set(k, []); rows.get(k).push(p) } } }
  c.trace(); c.pad(); const f = fine(y - c.floor)
  for (const [k, list] of rows) {
    const all = list.flat(), x0 = Math.min(...all.map((p) => p[0])), x1 = Math.max(...all.map((p) => p[0])), at = new Map(), shift = ((k * 0.37) % 1 + 1) % 1, id = M.charts.length; M.charts.push([(x1 - x0) * f, WIDE * f])
    const vert = ([x, z], tile = sheet, n = 0) => { const key = `${Math.round(x * 2000)},${Math.round(z * 2000)},${n}`; let v = at.get(key); if (v === undefined) { at.set(key, (v = c.verts)); c.p.push(x, y, z); c.n.push(0, 1, 0); c.m.push(mat); M.of.push(id); M.uv.push((x - x0) * f, ((k + 1) * WIDE - z) * f); M.tan.push(1, 0, 0); M.orn.push(x / WIDE + shift, Math.min(0.9995, Math.max(0.0005, 1 - (z - k * WIDE) / WIDE)), tile, 1) } return v }
    const lay = (p, tile, n) => { for (let j = 1; j < p.length - 1; j++) { const a = p[0], b = p[j], d = p[j + 1], s = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]); if (Math.abs(s) < 1e-7) continue; c.i.push(...(s < 0 ? [a, b, d] : [a, d, b]).map((q) => vert(q, tile, n))) } }
    if (typeof sheet !== 'function') { for (const p of list) lay(p, sheet, 0); continue }
    const flip = (q) => q.map(([x, z]) => [z, x]) // cut across as well, where one sheet ends and the next begins
    for (const p of list) for (let n = Math.floor(Math.min(...p.map((q) => q[0])) / WIDE + shift); (n - shift) * WIDE < Math.max(...p.map((q) => q[0])); n++) { const q = flip(cut(cut(flip(p), (n - shift) * WIDE, 1), (n + 1 - shift) * WIDE, -1)); if (q.length > 2) lay(q, sheet((n + 0.5 - shift) * WIDE, (k + 0.5) * WIDE), n) }
  }
}
/**
 * One flagstone lying by itself: middle m, w by d, five to eight corners of which some have broken off, its edges rubbed round, its top trodden hollow by a finger's breadth or less.
 * laid: it lies as the ground slopes there. up(x, z): how high the ground lies; sunk: how far its top is over that; whole: its corners have mostly held; lean: how much it tips. One piece from the middle outwards, so that it needs one place on a light map.
 */
export function flag(c, m, w, d, seed, up, mat, { sunk = 0.02, lean = 0.016, turn = 0, gap = 0.018, deep = 0.05, whole = false, laid = false } = {}) {
  const C = Math.cos(turn), S = Math.sin(turn), o = [], hw = w / 2 - gap, hd = d / 2 - gap
  for (const [i, [a, b]] of [[-1, -1], [-1, 1], [1, 1], [1, -1]].entries()) { const e = (hash(seed * 3.1 + i) > (whole ? 0.94 : 0.6) ? 0.1 + 0.3 * hash(seed * 7 + i) : whole ? 0.018 : 0.03) * Math.min(1, w, d), f = e * (0.6 + 0.8 * hash(seed + i * 5)), p = [[a * hw, b * (hd - f)], [a * (hw - e), b * hd]]; o.push(...(a * b < 0 ? p : p.reverse())) }
  const pts = []; for (const [i, a] of o.entries()) { const b = o[(i + 1) % o.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 0.34)); for (let k = 0; k < n; k++) { const t = k / n, in_ = k ? 0.022 * hash(seed * 1.3 + i * 11 + k * 5) : 0, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, r = Math.hypot(x, z); pts.push([x * (1 - in_ / r), z * (1 - in_ / r), r]) } }
  const tips = (h) => lean * (h < 0.5 ? -1 : 1) * (0.4 + 0.6 * Math.abs(h * 2 - 1)) /* none lies quite level, or it would flicker with the sand on it */, fall = laid ? [(up(m[0] + 0.3, m[1]) - up(m[0] - 0.3, m[1])) / 0.6, (up(m[0], m[1] + 0.3) - up(m[0], m[1] - 0.3)) / 0.6] : [0, 0], tip = [tips(hash(seed * 2.2)) + fall[0] * C + fall[1] * S, tips(hash(seed * 4.4)) + fall[1] * C - fall[0] * S], y0 = up(m[0], m[1]) + sunk, ring = [[0, -deep], [0.004, -0.012], [0.024, 0], [0.4, -0.003], [1, -0.005 * hash(seed * 6.1)]], n = pts.length
  c.patch((_, __, i, j) => { const [x, z, r] = pts[i % n], [t, h] = ring[j], q = j === 4 ? 0 : j === 3 ? 0.6 : 1 - t / r, X = x * q, Z = z * q; return [m[0] + X * C - Z * S, y0 + h + tip[0] * X + tip[1] * Z, m[1] + X * S + Z * C] }, n, 4, mat, { normal: (i, j) => { // told, for in the middle, where all its points are one, none can be reckoned, and a dark star would stand there
    const [x, z] = pts[i % n], l = Math.hypot(x, z) || 1, side = [0.98, 0.62, 0.2, 0, 0][j], N = [side * (x / l) - tip[0], [0.2, 0.78, 0.98, 1, 1][j], side * (z / l) - tip[1]], L = Math.hypot(...N); return [(N[0] * C - N[2] * S) / L, N[1] / L, (N[0] * S + N[2] * C) / L] } })
}
