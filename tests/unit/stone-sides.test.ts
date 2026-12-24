import assert from 'node:assert/strict'
import { test } from 'node:test'
// @ts-expect-error a script without types
import { side } from '../../scripts/world/sides.mjs'

test('a face says itself which way round its picture lies, whatever its corners say', () => {
  // a wall that looks to +z, its picture running to the right and up; the face beside it carries the same picture mirrored: it runs down where the other runs up
  const n = [[0, 0, 1], [0, 0, 1], [0, 0, 1]], t = [[1, 0, 0], [1, 0, 0], [1, 0, 0]], p = [[0, 0, 0], [1, 0, 0], [0, 1, 0]]
  assert.equal(side(p, n, t, [[0, 0], [1, 0], [0, 1]])[0], 1)
  assert.equal(side(p, n, t, [[0, 1], [1, 1], [0, 0]])[0], -1)
  assert.equal(side([p[1], p[2], p[0]], n, t, [[1, 0], [0, 1], [0, 0]])[0], 1) // from whichever corner it begins
  assert.equal(side(p, n, t, [[0, 0], [1, 0], [2, 0]])[0], 0) // no picture there to speak of
})
