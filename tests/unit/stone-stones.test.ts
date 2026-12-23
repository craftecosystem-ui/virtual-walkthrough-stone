import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as P from '../../src/stone/world/plan'
// @ts-expect-error a script without types
import { PLACES, plainOnes, shapeOf } from '../../scripts/world/stones.mjs'

test('every room of the plan has its place in the bake', () => {
  for (const r of P.LAYOUT.rooms) assert.ok(PLACES.includes(r.zone) || r.zone === 'rim', `${r.id} in ${r.zone}`)
  assert.ok([...plainOnes()].every((z: string) => PLACES.includes(z)))
})
test('a carving goes with its room when that is moved, and is given up when its outline changes', () => {
  const L = P.LAYOUT, hall = L.rooms.find((r) => r.zone === 'hall')!, was = shapeOf('hall')
  const shift = <T extends object>(o: T): T => JSON.parse(JSON.stringify(o), (k, v) => v)
  const move = (s: typeof hall.shape) => { const q = shift(s) as unknown as Record<string, number>; for (const k of ['z0', 'z1']) if (k in q) q[k] -= 10; return q as unknown as typeof hall.shape }
  const moved = { ...L, rooms: L.rooms.map((r) => (r === hall ? { ...r, shape: move(r.shape) } : r)), doors: L.doors.map((d) => ({ ...d, p: d.a === hall.id ? ([d.p[0], d.p[1] - 10] as typeof d.p) : d.p, q: d.b === hall.id ? ([d.q[0], d.q[1] - 10] as typeof d.q) : d.q })) }
  assert.equal(shapeOf('hall', moved), was)
  assert.notEqual(shapeOf('hall', { ...L, rooms: L.rooms.map((r) => (r === hall ? { ...r, h: 12 } : r)) }), was)
})
