import assert from 'node:assert/strict'
import test from 'node:test'
import { Sight } from '../../src/stone/engine/sight.ts'

test('a room is left out only where its place on the floor is known and does not see it', () => {
  const head = Buffer.from(JSON.stringify({ rooms: ['a', 'b', 'c'], cells: 2 })), b = Buffer.alloc(4 + head.length + 20); b.writeUInt32LE(head.length); head.copy(b, 4)
  const put = (k: number, x: number, z: number, y: number, seen: number) => { const o = 4 + head.length + k * 10; b.writeInt16LE(x, o); b.writeInt16LE(z, o + 2); b.writeInt16LE(y * 100, o + 4); b.writeUInt32LE(seen, o + 6) }
  put(0, -3, 5, 0, 0b011); put(1, -3, 5, 4, 0b101)
  const s = new Sight(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer), at = (x: number, y: number, z: number) => ['a', 'b', 'c', 'd'].filter(s.may(x, y, z)).join('')
  assert.equal(at(-2.5, 1.66, 5.5), 'abd'); assert.equal(at(-2.5, 5.7, 5.5), 'acd') // the floor one stands on, of two; a room it has never heard of is drawn
  assert.equal(at(-2.5, 3.5, 5.5), 'abcd'); assert.equal(at(40, 1.66, 5.5), 'abcd') // between the floors, and off the map
})
