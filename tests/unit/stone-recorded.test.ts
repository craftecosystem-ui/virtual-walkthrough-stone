import assert from 'node:assert/strict'
import test from 'node:test'
import { events } from '../../src/stone/sound/recorded'

test('a take of separate footsteps is cut where each begins, and quiet noise between them is not a step', () => {
  const r = 44100, d = new Float32Array(r * 6), at = [0.5, 1.6, 2.9, 4.4]; for (let i = 0; i < d.length; i++) d[i] = Math.sin(i * 12.9898) * 0.002
  for (const a of at) for (let i = 0; i < r * 0.25; i++) d[Math.floor(a * r) + i] += Math.sin(i * 0.4) * Math.exp(-i / (r * 0.04)) * 0.7
  const e = events(d, r); assert.equal(e.length, 4); e.forEach(([a, z], k) => { assert.ok(Math.abs(a - at[k]) < 0.05); assert.ok(z - a < 0.45) })
})
test('silence holds nothing', () => { assert.deepEqual(events(new Float32Array(44100), 44100), []) })
