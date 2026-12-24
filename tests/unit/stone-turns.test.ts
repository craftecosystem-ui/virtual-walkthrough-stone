import assert from 'node:assert/strict'
import { test } from 'node:test'
// @ts-expect-error a script without types
import { TURNS, turned } from '../../scripts/world/turns.mjs'

/** A strip of stone with a sheet laid along it from `from` to `to`. */
const strip = (from: number, to: number, n = 200) => { const o = { p: [] as number[], n: [] as number[], m: [] as number[], i: [] as number[], verts: 0, map: { of: [] as number[], uv: [] as number[], tan: [] as number[], orn: [] as number[], charts: [[n, 1]] } }
  for (let k = 0; k <= n; k++) for (const y of [0, 1]) { o.p.push(k, y, 0); o.n.push(0, 0, 1); o.m.push(1); o.map.of.push(0); o.map.uv.push(k, y); o.map.tan.push(1, 0, 0); o.map.orn.push(from + ((to - from) * k) / n, y, 14, 1) }
  for (let k = 0; k < n; k++) { const a = k * 2; o.i.push(a, a + 2, a + 3, a, a + 3, a + 1) } return { ...o, verts: o.m.length } }

test('a sheet of carving keeps its place on every wall, also west and north of the middle and on the longest moulding', () => {
  for (const [from, to] of [[-16.3, -9.1], [-2.4, 3.3], [100.2, 155], [14, 262.2]]) {
    const o = strip(from, to), q = turned(o); assert.equal(q.i.length, o.i.length)
    o.i.forEach((v, k) => {
      const w = q.i[k], u = q.map.orn[w * 4], was = o.map.orn[v * 4]; assert.ok(u >= 0 && u <= TURNS + 0.01, `${u}`); assert.equal(q.p[w * 3], o.p[v * 3]); assert.equal(q.map.uv[w * 2], o.map.uv[v * 2])
      const f = k - (k % 3), first = q.map.orn[q.i[f] * 4] - o.map.orn[o.i[f] * 4]; assert.ok(Math.abs(u - was - first) < 1e-9 && Math.abs(first - Math.round(first)) < 1e-9, 'a face moved by something else than whole turns')
    })
  }
  const fits = strip(0.2, 9); assert.equal(turned(fits), fits)
})
