import assert from 'node:assert/strict'
import test from 'node:test'
// @ts-expect-error a script without types
import { KINDS, lists, twice, visit } from '../../scripts/world/fetched.mjs'

test('a small machine fetches no finest points, and no machine fetches the same points twice', () => {
  const rooms = { nave: { light: 'n.ktx2', lightSmall: 'n-small.ktx2' } }, good = (f: string) => (f === 'n.ktx2' ? { w: 2048, h: 720, levels: 1 } : { w: 1024, h: 360, levels: 2 }), whole = () => ({ w: 2048, h: 720, levels: 3 }), both = ['/world/n.ktx2', '/world/n-small.ktx2']
  assert.deepEqual(twice('high', both, rooms, good), []); assert.deepEqual(twice('low', both.slice(1), rooms, good), [])
  assert.equal(twice('low', both, rooms, good).length, 1, 'a small machine with a fine file'); assert.equal(twice('high', both, rooms, whole).length, 1, 'a fine file with the coarser copies in it')
  assert.equal(twice('high', ['/world/s0c.1k.webp', '/world/s0c.2k.webp'], {}, good).length, 1, 'one picture in two sizes')
})

test('what is fetched before the doors is part of the visit, and lies on the disk', () => {
  for (const kind of KINDS) { const l = lists(kind), all = new Set(visit(l)); assert.ok(l.before.length > 40, kind); for (const u of l.before) assert.ok(all.has(u), u) }
})
