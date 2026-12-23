import assert from 'node:assert/strict'
import { test } from 'node:test'
import { rounds, standOf, type Foot } from '../../src/stone/world/stand'

const slot = { x: 10, z: -4, yaw: 90, r: 0.9 }

test('a stand is square under a compact work, and as long as a long one', () => {
  const small = standOf(slot, 0.5, [0, 0, 0.4, 0.4]); assert.equal(small.along, small.across)
  const foot: Foot = [-0.06, 0.02, 2.29, 0.06], long = standOf(slot, 2.3, foot)
  assert.ok(long.along >= Math.abs(foot[0]) + foot[2], 'its ends are carried'); assert.ok(long.across >= Math.abs(foot[1]) + foot[3], 'and its depth'); assert.ok(long.across < long.along / 2)
  assert.deepEqual(standOf(slot, 0.5, null), small)
})

test('nobody can walk through any part of a stand', () => {
  assert.equal(rounds(slot, standOf(slot, 0.5, null)).length, 1)
  const s = standOf(slot, 2.3, [0, 0, 2.3, 0.06]), all = rounds(slot, s), th = Math.PI - (slot.yaw * Math.PI) / 180
  for (let i = -20; i <= 20; i++) for (const z of [-s.across, 0, s.across]) {
    const x = (i / 20) * (s.along - s.across), wx = slot.x + x * Math.cos(th) + z * Math.sin(th), wz = slot.z - x * Math.sin(th) + z * Math.cos(th)
    assert.ok(all.some((o) => Math.hypot(wx - o.x, wz - o.z) <= o.r + 0.02), `open at ${x.toFixed(2)}, ${z.toFixed(2)}`)
  }
})
