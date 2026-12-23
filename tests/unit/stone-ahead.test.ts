import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ahead, stands } from '../../src/stone/engine/ahead'
import { SEES, ZONES } from '../../src/stone/world/plan'

const rank = (id: string, m = 50) => ahead(id, 'cleft', SEES, () => m)
test('every room is to stand before the fine points of any are fetched, and the visitor’s own is never let go of', () => {
  const first = ZONES.map((z) => rank(stands(z.id), 9999)), then = ZONES.map((z) => rank(z.id, 0))
  assert.ok(Math.max(...first) < Math.min(...then)); assert.equal(rank('cleft'), 0); assert.ok(then.every((k, i) => k > 0 || ZONES[i].id === 'cleft'))
})
test('what is seen from here comes first, then what will be seen from there, then the nearer', () => {
  assert.ok(rank('ring', 9000) < rank('stepwell', 1)); assert.ok(rank('stepwell', 9000) < rank('frieze', 1)); assert.ok(rank('nave', 10) < rank('marble', 20))
})
