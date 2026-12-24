import assert from 'node:assert/strict'
import test from 'node:test'
// @ts-expect-error a plain script of the bakers
import { rimOf } from '../../scripts/world/pieces.mjs'

test('the rim of a patch is what only one of its faces touches, however often a corner is written down', () => {
  // a square of two faces that do not share the numbers of their corners, only the places
  const P = new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 0]), rim = rimOf([0, 1, 2, 3, 4, 5], P)
  assert.equal(rim.size, 4); assert.ok(!rim.has('0,0,0|1,1,0'), 'the edge between the two faces is no rim')
})
