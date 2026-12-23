/** Level stone over any outline, in a few large pieces: with light kept point by point a floor needs no more corners than its edge has. */
import { ShapeUtils, Vector2 } from 'three'
import { fine } from '../pillar.mjs'

/** outer, holes: corners [x, z]; up: 1 a floor, -1 a ceiling. */
export function floor(c, outer, holes, y, mat, up = 1) {
  const V = (r, ccw) => { const q = r.map(([x, z]) => new Vector2(x, z)); return ShapeUtils.isClockWise(q) === ccw ? q.reverse() : q }, o = V(outer, true), h = holes.map((r) => V(r, false)), pts = [...o, ...h.flat()], base = c.verts, M = c.map
  c.trace(); c.pad(); const x0 = Math.min(...pts.map((p) => p.x)), z1 = Math.max(...pts.map((p) => p.y)), k = fine(y - c.floor); let id = -1
  if (M) { M.charts.push([(Math.max(...pts.map((p) => p.x)) - x0) * k, (z1 - Math.min(...pts.map((p) => p.y))) * k]); id = M.charts.length - 1 }
  for (const p of pts) { c.p.push(p.x, y, p.y); c.n.push(0, up, 0); c.m.push(mat); if (M) { M.of.push(id); M.uv.push((p.x - x0) * k, (z1 - p.y) * k); M.tan.push(1, 0, 0); M.orn.push(0, 0, -1, 1) } }
  for (const [a, b, d] of ShapeUtils.triangulateShape(o, h)) { const p = pts[a], q = pts[b], r = pts[d], s = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x); if (Math.abs(s) < 1e-9) continue; (s < 0) === (up > 0) ? c.i.push(base + a, base + b, base + d) : c.i.push(base + a, base + d, base + b) }
}
