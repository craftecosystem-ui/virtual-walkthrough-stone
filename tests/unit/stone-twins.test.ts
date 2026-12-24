import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as P from '../../src/stone/world/plan'
// @ts-expect-error a script without types
import { ORDER, WAYS } from '../../scripts/world/kit/ways.mjs'
// @ts-expect-error a script without types
import { NEAR, twins, walked } from '../../scripts/world/twins.mjs'
// @ts-expect-error a script without types
import { strangers } from '../../scripts/world/strangers.mjs'

type Stranger = { zone: string; of: string; n: number; low: number; high: number; at: string[] }
type Twin = { a: string; b: string; n: number; at: number[] }
const sheet = (y: number, x0 = 0) => ({ p: [x0, y, 0, x0, y, 2, x0 + 2, y, 0, x0 + 2, y, 2], i: [0, 1, 2, 2, 1, 3] })

interface Cut { p: number[]; n: number[]; i: number[]; map?: { of: number[]; tan: number[]; orn: number[] } }
/** Faces whose carving would be lit from the wrong side: across the picture must run along the tangent, up the picture across it, turned by its sign (engine/shaders.ts, gT and gB). For each sheet how many of all; a few lie under an eave, where the picture folds back. */
function askew({ p, n, i, map }: Cut) {
  const all = new Map<number, [number, number]>(); if (!map) return all
  const V = (a: number[], v: number) => [a[v * 3], a[v * 3 + 1], a[v * 3 + 2]], dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], O = map.orn
  for (let t = 0; t < i.length; t += 3) {
    const [a, b, c] = [i[t], i[t + 1], i[t + 2]], k = O[a * 4 + 2]; if (a >= map.of.length || k < 0 || k >= 1000 || (k > 31 && k < 35)) continue // no sheet of heights: whole slabs, coloured stones
    const e = [0, 1, 2].map((q) => p[b * 3 + q] - p[a * 3 + q]), f = [0, 1, 2].map((q) => p[c * 3 + q] - p[a * 3 + q]), u1 = O[b * 4] - O[a * 4], v1 = O[b * 4 + 1] - O[a * 4 + 1], u2 = O[c * 4] - O[a * 4], v2 = O[c * 4 + 1] - O[a * 4 + 1], D = u1 * v2 - u2 * v1; if (Math.abs(D) < 1e-9) continue
    const U = [0, 1, 2].map((q) => (e[q] * v2 - f[q] * v1) / D), W = [0, 1, 2].map((q) => (f[q] * u1 - e[q] * u2) / D), N = V(n, a), T = V(map.tan, a), s = O[a * 4 + 3], B = [N[1] * T[2] - N[2] * T[1], N[2] * T[0] - N[0] * T[2], N[0] * T[1] - N[1] * T[0]].map((x) => x * s)
    const [m, q] = all.get(k) ?? [0, 0]; all.set(k, [m + (dot(U, T) < 0 || dot(W, B) < 0 ? 1 : 0), q + 1])
  }
  return all
}
test('two floors in one plane are found, one a finger lower is not, nor the two halves of one floor', () => {
  const spots = [[1, 0, 0.7], [1.3, 0, 1.4]]
  assert.equal((twins({ one: sheet(0), other: sheet(-NEAR / 2) }, spots, { around: 0 }) as Twin[]).length, 1)
  assert.deepEqual(twins({ one: sheet(0), other: sheet(-0.008) }, spots, { around: 0 }), [])
  assert.deepEqual(twins({ one: sheet(0) }, spots, { around: 0 }), [])
})
test('every way behind the court is carved by exactly one of its two rooms', () => {
  const ids = P.LAYOUT.doors.filter((d) => !d.b.startsWith('cell') && [d.a, d.b].some((z) => ORDER.includes(z)))
  assert.equal(WAYS.length, ids.length)
  for (const w of WAYS as { d: (typeof ids)[number]; zone: string }[]) assert.ok(w.zone === w.d.a || w.zone === w.d.b, `${w.d.a} to ${w.d.b}`)
})
test('a sheet of the next room at the height of the knee is found; its own, one overhead and one under the floor are not', () => {
  const spots = [[1, 0, 0.7, 'here', false]], rooms = new Set(['here', 'there'])
  assert.deepEqual((strangers({ there: sheet(0.8) }, spots, rooms) as Stranger[]).map((e) => [e.zone, e.of, e.n]), [['here', 'there', 1]])
  for (const own of [{ here: sheet(0.8) }, { there: sheet(2.6) }, { there: sheet(-0.1) }, { water: sheet(0.8) }]) assert.deepEqual(strangers(own, spots, rooms), [])
})
test('nowhere on the walk do two surfaces lie in one plane, and no room has stone over the next room’s floor or just behind its walls', async () => {
  Object.assign(globalThis, { TRACE_STONE: true, BARE_STONE: true })
  // @ts-expect-error a script without types
  const { stones } = await import('../../scripts/world/stones.mjs')
  const Z = await stones({ skin: false }), found = twins(Z, walked()) as Twin[]
  assert.deepEqual(found.filter((f) => f.n > 3).map((f) => `${f.n} times ${f.a} | ${f.b} e.g. ${f.at.join(',')}`), [])
  assert.deepEqual(Object.entries(Z as Record<string, Cut>).flatMap(([zone, c]) => [...askew(c)].filter(([, [m, q]]) => m > q / 4).map(([k, [m, q]]) => `${zone}: sheet ${k}, ${m} of ${q} faces`)), [], 'carving lit from the wrong side')
  assert.deepEqual((strangers(Z) as Stranger[]).filter((f) => f.n > 3).map((f) => `${f.zone}: ${f.n} times ${f.of}, ${f.low.toFixed(2)} to ${f.high.toFixed(2)} m up, e.g. ${f.at.join(' | ')}`), [])
})
