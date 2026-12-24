import assert from 'node:assert/strict'
import test from 'node:test'
import { BLOCK, turnedAway } from '../../src/stone/world/backs'
import { SLOTS } from '../../src/stone/world/plan'

test('of two works back to back the one whose face is towards the eye is named', () => {
  const pairs = SLOTS.flatMap((a, i) => SLOTS.slice(i + 1).filter((b) => a.zone === b.zone && Math.abs(a.y - b.y) < 1.5 && Math.hypot(a.x - b.x, a.z - b.z) < BLOCK && Math.cos(((a.yaw - b.yaw) * Math.PI) / 180) < -0.8).map((b) => [a, b] as const))
  assert.ok(pairs.some(([a, b]) => [a.id, b.id].sort().join() === 'frieze-c4,frieze-c5'), pairs.map(([a, b]) => `${a.id} ${b.id}`).join(' | '))
  for (const [a, b] of pairs) for (const s of [a, b]) for (const side of [-40, 0, 40]) {
    const t = ((s.yaw + side) * Math.PI) / 180, x = s.x + 2.2 * Math.sin(t), z = s.z - 2.2 * Math.cos(t), named = [a, b].filter((q) => !turnedAway(q, SLOTS, x, z)); assert.deepEqual(named.map((q) => q.id), [s.id], `before ${s.id}, ${side} degrees aside`)
  }
})
test('a work that stands alone is named from behind too', () => {
  const s = { x: 0, z: 0, y: 1, yaw: 0 }; for (const [x, z] of [[0, 2], [0, -2], [2, 0]] as const) assert.equal(turnedAway(s, [s, { x: 3, z: 0, y: 1, yaw: 180 }], x, z), false)
})
