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
  const { stones } = await import('../../scripts/world/stones.mjs'), Z = await stones({ skin: false })
  const found = twins(Z, walked()) as Twin[]
  assert.deepEqual(found.filter((f) => f.n > 3).map((f) => `${f.n} times ${f.a} | ${f.b} e.g. ${f.at.join(',')}`), [])
  assert.deepEqual((strangers(Z) as Stranger[]).filter((f) => f.n > 3).map((f) => `${f.zone}: ${f.n} times ${f.of}, ${f.low.toFixed(2)} to ${f.high.toFixed(2)} m up, e.g. ${f.at.join(' | ')}`), [])
})
