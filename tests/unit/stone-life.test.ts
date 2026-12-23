import assert from 'node:assert/strict'
import test from 'node:test'
import { PATCH, PATCHES } from '../../src/stone/engine/life'
import { groundY, SLOTS, STATIONS, walkable } from '../../src/stone/world/plan'

test('pigeons settle on open, level floor, clear of every work', () => {
  for (const [x, z] of PATCHES) for (let a = 0; a < 16; a++) for (const r of [0, PATCH / 2, PATCH]) {
    const p = [x + Math.sin(a * 0.3927) * r, z + Math.cos(a * 0.3927) * r] as const
    assert.ok(walkable(p[0], p[1], 0), `${p} is not open floor`); assert.ok(Math.abs(groundY(...p, 0) - groundY(x, z, 0)) < 0.02, `${p} is not level`)
    for (const s of [...SLOTS, ...STATIONS]) assert.ok(Math.hypot(s.x - p[0], s.z - p[1]) > 1.5, `${p} is at ${s.id}`)
  }
})
