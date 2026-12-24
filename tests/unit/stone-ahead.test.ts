import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ahead, rings, shown, stands } from '../../src/stone/engine/ahead'
import { SEES, ZONES } from '../../src/stone/world/plan'

const rank = (id: string, m = 50) => ahead(id, rings(undefined, 0, 0, 'cleft', SEES), () => m)
test('every room is to stand before the fine points of any are fetched, and the visitor’s own is never let go of', () => {
  const first = ZONES.map((z) => rank(stands(z.id), 9999)), then = ZONES.map((z) => rank(z.id, 0))
  assert.ok(Math.max(...first) < Math.min(...then)); assert.equal(rank('cleft'), 0); assert.ok(then.every((k, i) => k > 0 || ZONES[i].id === 'cleft'))
})
test('what is seen from here comes first, then what will be seen from there, then the nearer', () => {
  assert.ok(rank('ring', 9000) < rank('stepwell', 1)); assert.ok(rank('stepwell', 9000) < rank('frieze', 1)); assert.ok(rank('nave', 10) < rank('marble', 20))
})
test('with a table of what is seen from where, the rooms follow it and not the plan’s list', () => {
  const table = { around: (_x: number, _z: number, m: number) => new Set(m < 10 ? ['cleft', 'moon'] : ['cleft', 'moon', 'star']) } as never, ring = rings(table, 0, 0, 'cleft', SEES)
  assert.deepEqual(['cleft', 'moon', 'star', 'court'].map((z) => ring(z as never)), [0, 1, 2, 3]); assert.deepEqual(shown(table, ZONES.find((z) => z.id === 'cleft')!, 5, SEES).sort(), ['cleft', 'moon'])
})
