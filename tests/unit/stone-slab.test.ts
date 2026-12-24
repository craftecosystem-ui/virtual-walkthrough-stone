import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CARD, tongueAt, turns } from '../../src/stone/xr/card'

test('the slab in a headset turns over to the languages, and every name there can be pointed at', () => {
  assert.equal(turns(0.9, 0.05, false), true); assert.equal(turns(0.1, 0.05, false), false); assert.equal(turns(0.1, 0.05, true), true); assert.equal(turns(0.9, 0.5, false), false)
  const seen = new Set<number>(); for (let y = 0; y < CARD.h; y += 10) for (const u of [0.25, 0.75]) { const i = tongueAt(u, 1 - y / CARD.h, 23); if (i !== null) seen.add(i) }
  assert.deepEqual([...seen].sort((a, b) => a - b), [...Array(23).keys()]); assert.equal(tongueAt(0.75, 0.06, 23), null)
})
