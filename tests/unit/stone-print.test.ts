import assert from 'node:assert/strict'
import test from 'node:test'
// @ts-expect-error a plain script of the bakers
import { agree, printed, printOf } from '../../scripts/world/stones.mjs'

const Z = (y = 1, last = 2) => ({ hall: { p: [0, 0, 0, 1, y, 0, 1, 0, 1], i: [0, 1, last], verts: 3 }, nave: { p: [0, 0, 0, 1, 0, 0, 1, 0, 1], i: [0, 1, 2], verts: 3 }, plinth: { p: [0, 0, 0], i: [], verts: 1 } })
test('the same stone has the same fingerprint, and a millimetre more or another face has not', () => {
  assert.deepEqual(printOf(Z()), printOf(Z())); assert.equal(printed(printOf(Z())), printed(printOf(Z())))
  assert.notEqual(printOf(Z(1.001)).hall, printOf(Z()).hall); assert.equal(printOf(Z(1.001)).nave, printOf(Z()).nave); assert.notEqual(printOf(Z(1, 1)).hall, printOf(Z()).hall)
})
test('a machine that has laid other stone, less or more of it, stops', () => {
  const now = printOf(Z()); agree(now, now, 'test'); agree(now, undefined, 'test')
  assert.throws(() => agree(printOf(Z(1.001)), now, 'test'), /not the stone.*hall/); assert.throws(() => agree({ hall: now.hall }, now, 'test'), /nave is missing/); assert.throws(() => agree(now, { hall: now.hall }, 'test'), /nave is new/)
})
