import assert from 'node:assert/strict'
import { test } from 'node:test'
import { groundY, SLOTS, walkable } from '../../src/stone/world/plan'
import { arc, pointedAt, SNAP, standOn, toMuseum, turnBy, type Floor } from '../../src/stone/xr/aim'

const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`)
test('standing somewhere puts the head there, whatever the room at home', () => {
  const head = { x: 0.7, y: 1.6, z: -0.4 }, f = standOn({ x: 0, y: 0, z: 0, turn: 1.1 }, head, 5, 30), [x, y, z] = toMuseum(f, head); near(x, 5); near(z, 30); near(y, groundY(5, 30) + 1.6)
})
test('turning keeps the head where it is; twelve turns are a full circle', () => {
  const head = { x: 0.7, y: 1.6, z: -0.4 }; let f: Floor = standOn({ x: 0, y: 0, z: 0, turn: 0 }, head, 5, 30); const far = toMuseum(f, { x: 3, y: 0, z: 0 })
  for (let i = 0; i < 12; i++) { f = turnBy(f, head, SNAP); const [x, , z] = toMuseum(f, head); near(x, 5); near(z, 30) } const again = toMuseum(f, { x: 3, y: 0, z: 0 }); near(again[0], far[0]); near(again[2], far[2])
})
test('the arc lands on floor one can stand on, and not beyond a wall', () => {
  const d = Math.SQRT1_2, a = arc([0, 1.4, 34], [0, 0, 1], []); assert.ok(a.land && a.land[2] > 35 && walkable(a.land[0], a.land[2])); assert.ok(a.path.length <= 31)
  assert.equal(arc([33, 1.4, 34], [d, d, 0], []).land, null)
  assert.equal(arc([0, 1.4, 34], [0, 0, 1], [{ x: a.land![0], z: a.land![2], r: 1 }]).land, null, 'not into a sculpture')
})
test('pointing picks the nearer work in the same room', () => {
  const s = SLOTS.find((q) => q.zone === 'hall')!, w = [{ id: 'one', slot: s.id, height: 1.5, radius: 0.4 }], y = s.y + 0.75
  assert.equal(pointedAt([s.x, y, s.z + 2.5], [0, 0, -1], w), 'one'); assert.equal(pointedAt([s.x, y, s.z + 2.5], [0, 0, 1], w), null); assert.equal(pointedAt([0, 1.4, 30], [0, 0, -1], w, 1e4), null)
})
