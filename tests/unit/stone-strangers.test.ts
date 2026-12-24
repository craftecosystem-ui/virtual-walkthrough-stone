import assert from 'node:assert/strict'
import { test } from 'node:test'
// @ts-expect-error a script without types
import { strangers } from '../../scripts/world/strangers.mjs'

type Stranger = { zone: string; of: string; n: number; low: number; high: number; at: string[] }
const sheet = (y: number) => ({ p: [0, y, 0, 0, y, 2, 2, y, 0, 2, y, 2], i: [0, 1, 2, 2, 1, 3] }), rooms = new Set(['here', 'there'])

test('a sheet of the next room at the height of the knee is found; its own, one overhead and one under the floor are not', () => {
  const spots = [[1, 0, 0.7, 'here']]
  assert.deepEqual((strangers({ there: sheet(0.8) }, spots, rooms) as Stranger[]).map((e) => [e.zone, e.of, e.n]), [['here', 'there', 1]])
  for (const own of [{ here: sheet(0.8) }, { there: sheet(2.6) }, { there: sheet(-0.1) }, { water: sheet(0.8) }]) assert.deepEqual(strangers(own, spots, rooms), [])
})
test('no room has stone over another room’s floor as far up as a head reaches', async () => {
  Object.assign(globalThis, { TRACE_STONE: true, BARE_STONE: true })
  // @ts-expect-error a script without types
  const { stones } = await import('../../scripts/world/stones.mjs')
  assert.deepEqual((strangers(await stones({ skin: false })) as Stranger[]).map((f) => `${f.zone}: ${f.n} times ${f.of}, ${f.low.toFixed(2)} to ${f.high.toFixed(2)} m up, e.g. ${f.at.join(' | ')}`), [])
})
