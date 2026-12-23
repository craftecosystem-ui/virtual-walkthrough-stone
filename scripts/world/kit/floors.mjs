/** Level stone over any outline, in a few large pieces: with light kept point by point a floor needs no more corners than its edge has. */
import { ShapeUtils, Vector2 } from 'three'
import { fine } from '../pillar.mjs'

/** outer, holes: corners [x, z]; up: 1 a floor, -1 a ceiling. */
/** `slabs`: true for a floor of slabs, or the number of another sheet of 6.4 m, such as 15 for rock as it broke. */
export function floor(c, outer, holes, y, mat, up = 1, slabs = false) {
  if (slabs && c.map) return slabbed(c, outer, holes, y, mat, slabs === true ? SLABS : slabs)
  const V = (r, ccw) => { const q = r.map(([x, z]) => new Vector2(x, z)); return ShapeUtils.isClockWise(q) === ccw ? q.reverse() : q }, o = V(outer, true), h = holes.map((r) => V(r, false)), pts = [...o, ...h.flat()], base = c.verts, M = c.map
  c.trace(); c.pad(); const x0 = Math.min(...pts.map((p) => p.x)), z1 = Math.max(...pts.map((p) => p.y)), k = fine(y - c.floor); let id = -1
  if (M) { M.charts.push([(Math.max(...pts.map((p) => p.x)) - x0) * k, (z1 - Math.min(...pts.map((p) => p.y))) * k]); id = M.charts.length - 1 }
  for (const p of pts) { c.p.push(p.x, y, p.y); c.n.push(0, up, 0); c.m.push(mat); if (M) { M.of.push(id); M.uv.push((p.x - x0) * k, (z1 - p.y) * k); M.tan.push(1, 0, 0); M.orn.push(0, 0, -1, 1) } }
  for (const [a, b, d] of ShapeUtils.triangulateShape(o, h)) { const p = pts[a], q = pts[b], r = pts[d], s = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); if (Math.abs(s) < 1e-9) continue; (s < 0) === (up > 0) ? c.i.push(base + a, base + b, base + d) : c.i.push(base + a, base + d, base + b) }
}
/** Sheet 16: slabs laid in rows from west to east, worn by feet. The sheet does not repeat upwards, so the floor is cut where one sheet's rows end and the next begin. */
const SLABS = 16, WIDE = 6.4
function slabbed(c, outer, holes, y, mat, sheet) {
  const V = (r, ccw) => { const q = r.map(([x, z]) => new Vector2(x, z)); return ShapeUtils.isClockWise(q) === ccw ? q.reverse() : q }, o = V(outer, true), h = holes.map((r) => V(r, false)), pts = [...o, ...h.flat()], M = c.map, rows = new Map()
  const cut = (q, z, s) => { const r = []; for (let k = 0; k < q.length; k++) { const a = q[k], b = q[(k + 1) % q.length], da = (a[1] - z) * s, db = (b[1] - z) * s; if (da >= 0) r.push(a); if (da * db < 0) { const t = da / (da - db); r.push([a[0] + (b[0] - a[0]) * t, z]) } } return r }
  for (const t of ShapeUtils.triangulateShape(o, h)) { const q = t.map((i) => [pts[i].x, pts[i].y]), z = q.map((p) => p[1]); for (let k = Math.floor(Math.min(...z) / WIDE); k * WIDE < Math.max(...z); k++) { const p = cut(cut(q, k * WIDE, 1), (k + 1) * WIDE, -1); if (p.length > 2) { if (!rows.has(k)) rows.set(k, []); rows.get(k).push(p) } } }
  c.trace(); c.pad(); const f = fine(y - c.floor)
  for (const [k, list] of rows) {
    const all = list.flat(), x0 = Math.min(...all.map((p) => p[0])), x1 = Math.max(...all.map((p) => p[0])), at = new Map(), shift = ((k * 0.37) % 1 + 1) % 1, id = M.charts.length; M.charts.push([(x1 - x0) * f, WIDE * f])
    const vert = ([x, z]) => { const key = `${Math.round(x * 2000)},${Math.round(z * 2000)}`; let v = at.get(key); if (v === undefined) { at.set(key, (v = c.verts)); c.p.push(x, y, z); c.n.push(0, 1, 0); c.m.push(mat); M.of.push(id); M.uv.push((x - x0) * f, ((k + 1) * WIDE - z) * f); M.tan.push(1, 0, 0); M.orn.push(x / WIDE + shift, Math.min(0.9995, Math.max(0.0005, 1 - (z - k * WIDE) / WIDE)), sheet, 1) } return v }
    for (const p of list) for (let j = 1; j < p.length - 1; j++) { const a = p[0], b = p[j], d = p[j + 1], s = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]); if (Math.abs(s) < 1e-7) continue; c.i.push(...(s < 0 ? [a, b, d] : [a, d, b]).map(vert)) }
  }
}
