import assert from 'node:assert/strict'
import { test } from 'node:test'
// @ts-expect-error a script without types
import { meeting } from '../../scripts/world/meet.mjs'

test('a moulding’s hidden edge goes onto the lining’s corners, once, and nothing else moves', () => {
  const rule = { at: [0, 0], out: [0, 1], y: [0, 2], deep: 0.03 }
  // the lining's two corners in the wall's face; the edge 3 cm behind them; one just as deep with no corner before it; one above the opening
  const pos = [0, 1, 0, 1, 1, 0, 0.001, 1, -0.03, 1, 1.001, -0.03, 0.5, 1, -0.03, 0, 2.5, -0.03]
  const go = meeting(pos, rule, 0.0016) as [number, number][]
  assert.deepEqual(go, [[2, 0], [3, 1]])
  for (const [v, w] of go) for (const k of [0, 1, 2]) pos[v * 3 + k] = pos[w * 3 + k]
  assert.deepEqual(meeting(pos, rule, 0.0016), [])
})
