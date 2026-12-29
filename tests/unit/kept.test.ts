import assert from 'node:assert/strict'
import test from 'node:test'
import * as P from '../../src/stone/world/plan'
// @ts-expect-error a plain script of the bakers
import { around, keepsBy, split, stale } from '../../scripts/world/kept.mjs'

const rooms = P.ZONES.map((z) => z.id), man = () => ({ made: 'x', albedo: [[1, 1, 1]], stone: Object.fromEntries([...rooms, 'terrain'].map((r) => [r, r + '1'])) as Record<string, string>, light: Object.fromEntries(rooms.map((r) => [r, [0.1, 0.01, 0.02, 0.03, 0.04]])) as Record<string, number[]>, rooms: { nave: {} } as Record<string, object> })
const why = (change: (m: ReturnType<typeof man>) => void, made = 'x') => { const now = man(); change(now); return stale('nave', man(), now, made) as string }
test('a room keeps its light while nothing it depends on has changed, and only then', () => {
  assert.equal(why(() => {}), ''); assert.match(why((m) => { m.stone.nave = 'other' }), /stone of nave/)
  const seen = P.SEES.nave.find((r) => r !== 'nave')!, far = rooms.find((r) => !(around('nave') as Set<string>).has(r))!
  assert.match(why((m) => { m.stone[seen] = 'other' }), new RegExp(`stone of ${seen}`)); assert.equal(why((m) => { m.stone[far] = 'other' }), '')
  assert.match(why((m) => { m.stone.terrain = 'other' }), /skin/); assert.match(why((m) => { delete m.stone.terrain }), /skin/)
  assert.match(why((m) => { m.light[seen][2] *= 1.02 }), /light in/); assert.equal(why((m) => { m.light[seen][2] *= 1.005 }), ''); assert.match(why(() => {}, 'y'), /another way/)
  assert.match(stale('star', man(), man(), 'x'), /no light to keep/)
})

test('the machines are shared out so that none is over its number and every slice is there once', () => {
  const plan = [{ k: 'court', own: 300, fixed: 14 }, { k: 'hall', own: 90, fixed: 12 }, { k: 'star', own: 6, fixed: 10 }], { points, joins, parts } = split(plan, { jobs: 40 }) as { points: { room: string; slice: string }[]; joins: string[]; parts: { k: string; of: number }[] }
  assert.ok(points.length <= 40); assert.deepEqual([...joins].sort(), ['court', 'hall']); for (const { k, of } of parts) assert.equal(new Set(points.filter((p) => p.room === k).map((p) => p.slice)).size, of)
  assert.deepEqual(split([], { jobs: 40 }).points, [])
})

test('beside the rooms lit anew by name a room may keep its light, though never when its own stone, the skin or a room not named has changed', () => {
  const was = { nave: 'a', court: 'b', stepwell: 'c', 'stepwell+': 'd', terrain: 't' }
  assert.deepEqual(keepsBy('nave', was, { ...was, stepwell: 'x' }, ['stepwell']), ['stepwell']); assert.deepEqual(keepsBy('nave', was, was, ['stepwell']), [])
  assert.deepEqual(keepsBy('nave', was, { ...was, nave: 'x', court: 'x', terrain: 'x' }, ['stepwell']), []); assert.deepEqual(keepsBy('stepwell', was, { ...was, stepwell: 'x' }, ['stepwell', 'lotus']), [])
  assert.deepEqual(keepsBy('nave', was, { ...was, stepwell: 'x' }, []), [])
  // stone that stands like this in the committed museum already may stand beside kept light, other stone may not
  assert.deepEqual(keepsBy('nave', was, { ...was, stepwell: 'x', court: 'y' }, ['stepwell'], { court: 'y', nave: 'z' }), ['stepwell', 'court'].sort((a, b) => Object.keys(was).indexOf(a) - Object.keys(was).indexOf(b))); assert.deepEqual(keepsBy('nave', was, { ...was, court: 'y' }, ['stepwell'], { court: 'other' }), [])
})
