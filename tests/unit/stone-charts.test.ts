import assert from 'node:assert/strict'
import test from 'node:test'
// @ts-expect-error a script without types
import { charted } from '../../scripts/world/charts.mjs'

/** A room of raw faces: a floor of single tiles that share no points, four walls, and a ball standing in it. */
function room() {
  const p: number[] = [], n: number[] = [], m: number[] = [], i: number[] = [], quad = (a: number[], b: number[], c: number[], d: number[]) => { const e = [0, 1, 2].map((k) => b[k] - a[k]), f = [0, 1, 2].map((k) => d[k] - a[k]), q = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...q) || 1, v = m.length; for (const x of [a, b, c, d]) { p.push(...x); n.push(...q.map((y) => y / l)); m.push(1) } i.push(v, v + 1, v + 2, v, v + 2, v + 3) }
  for (let x = 0; x < 10; x++) for (let z = 0; z < 6; z++) quad([x, 0, z], [x, 0, z + 1], [x + 1, 0, z + 1], [x + 1, 0, z])
  for (let y = 0; y < 8; y++) for (let x = 0; x < 10; x++) quad([x, y, 0], [x + 1, y, 0], [x + 1, y + 1, 0], [x, y + 1, 0])
  const at = (a: number, b: number) => { const u = (a / 24) * Math.PI * 2, v = (b / 12) * Math.PI; return [5 + Math.sin(u) * Math.sin(v), 1.5 - Math.cos(v), 3 + Math.cos(u) * Math.sin(v)] }
  for (let a = 0; a < 24; a++) for (let b = 1; b < 11; b++) quad(at(a, b), at(a + 1, b), at(a + 1, b + 1), at(a, b + 1))
  return { p, n, m, i, verts: m.length, map: undefined }
}
test('raw stone is laid out for its light: every face once, inside its piece, hardly stretched', () => {
  const c = room(), o = charted(c, [0]), area = (q: number[][]) => { const e = q[1].map((x, k) => x - q[0][k]), f = q[2].map((x, k) => x - q[0][k]); return Math.hypot((e[1] ?? 0) * (f[2] ?? 0) - (e[2] ?? 0) * (f[1] ?? 0), (e[2] ?? 0) * f[0] - e[0] * (f[2] ?? 0), e[0] * f[1] - e[1] * f[0]) / 2 }
  assert.equal(o.i.length, c.i.length)
  for (let t = 0; t < o.i.length; t += 3) {
    const v = [0, 1, 2].map((k) => o.i[t + k]), id = o.map.of[v[0]], low = Math.min(...v.map((x) => o.p[x * 3 + 1]))
    assert.ok(v.every((x) => o.map.of[x] === id)); for (const x of v) for (const k of [0, 1]) assert.ok(o.map.uv[x * 2 + k] > -1e-6 && o.map.uv[x * 2 + k] < o.map.charts[id][k] + 1e-6)
    if (low < 2) { const r = area(v.map((x) => [o.map.uv[x * 2], o.map.uv[x * 2 + 1]])) / area(v.map((x) => o.p.slice(x * 3, x * 3 + 3))); assert.ok(r > 0.75 && r < 1.0001, String(r)) }
  }
  assert.ok(o.map.charts.length < 30, `${o.map.charts.length} pieces: tiles that touch belong together`)
})
