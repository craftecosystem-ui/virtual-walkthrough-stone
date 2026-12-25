/** The charts of where rain comes to the stone, as they are shipped. */
import assert from 'node:assert/strict'
import test from 'node:test'
import { pack, rainedOf } from '../../src/stone/engine/rained'

const room = (w: number, h: number, of: (i: number) => number) => ({ w, h, points: Uint8Array.from({ length: w * h }, (_, i) => of(i)) })
test('a chart comes back as it was packed, whatever its size', async () => {
  const rooms = { court: room(64, 13, (i) => [0, 255, 128][i % 3]), star: room(7, 3, (i) => (i % 2 ? 255 : 0)), ring: room(32, 8, () => 0) }, b = await pack('a|b', rooms), get = rainedOf(b.buffer, 'a|b')
  for (const [id, r] of Object.entries(rooms)) assert.deepEqual(await get(id), r, id)
  assert.equal(await get('nowhere'), null)
})
test('charts of another stone are not used', async () => { const b = await pack('old', { court: room(8, 8, () => 255) }); assert.equal(await rainedOf(b.buffer, 'new')('court'), null) })
