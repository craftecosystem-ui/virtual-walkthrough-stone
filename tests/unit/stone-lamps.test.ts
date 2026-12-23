import assert from 'node:assert/strict'
import { test } from 'node:test'
import { LAMP, lampColour } from '../../src/stone/engine/lamps'
import { SEES, ZONES } from '../../src/stone/world/plan'

test('every room of the plan has its own strength for the lamps on its works, and none is left over', () => {
  const zones = [...new Set([...Object.keys(SEES), ...ZONES.map((z) => z.id)])].sort()
  assert.deepEqual(Object.keys(LAMP).sort(), zones)
  for (const [z, k] of Object.entries(LAMP)) assert.ok(k > 0 && k < 2, z)
})
test('grey stone under a work’s lamp looks grey, whatever white balance the room has', () => {
  for (const w of [[1, 1, 1], [0.87, 1, 1.3], [1.06, 1, 0.92]]) { const seen = lampColour(w).map((c, i) => c * w[i]); assert.ok(Math.max(...seen) - Math.min(...seen) < 1e-9) }
  const c = lampColour([0.87, 1, 1.3]); assert.ok(Math.abs(0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] - 1) < 1e-9)
})
