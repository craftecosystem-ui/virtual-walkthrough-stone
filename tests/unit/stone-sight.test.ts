import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import { Sight, sightOf, stoneName } from '../../src/stone/engine/sight.ts'

test('a room or a patch of wall is left out only where its place on the floor is known and does not see it', () => {
  const head = Buffer.from(JSON.stringify({ stone: 'x', rooms: ['a', 'b', 'c'], cells: 4, water: { pool: 0b100 }, first: { a: 0 }, patches: 40, rows: 3 })), n = 4 + head.length, b = Buffer.alloc(n + 48 + 24); b.writeUInt32LE(head.length); head.copy(b, 4)
  const put = (k: number, x: number, z: number, y: number, seen: number, row: number) => { const o = n + k * 12; b.writeInt16LE(x, o); b.writeInt16LE(z, o + 2); b.writeInt16LE(y * 100, o + 4); b.writeUInt32LE(seen, o + 6); b.writeUInt16LE(row, o + 10) }
  put(0, -3, 5, 0, 0b011, 1); put(1, -3, 5, 4, 0b001, 2); put(2, 30, 5, 0, 0b001, 0); put(3, 33, 5, 0, 0b100, 0); [[1, 0], [1 ^ 6, 128], [6 ^ 8, 128 ^ 0]].flat().forEach((w, k) => b.writeUInt32LE(w, n + 48 + k * 4)) // rows 1|0, 6|128, 8|0, each as what differs from the one before
  const s = new Sight(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer), at = (x: number, y: number, z: number) => ['a', 'b', 'c', 'd'].filter(s.may(x, y, z)).join('')
  assert.equal(at(-2.5, 1.66, 5.5), 'abd'); assert.equal(at(30.5, 1.66, 5.5), 'acd') // what shows from a few steps beside counts too; a room it has never heard of is drawn
  assert.equal(at(-2.5, 3.5, 5.5), 'abcd'); assert.equal(at(60, 1.66, 5.5), 'abcd') // between the floors, and off the map
  assert.deepEqual([...s.patches(-2.5, 1.66, 5.5)!], [6, 128]); assert.deepEqual([...s.patches(-2.5, 5.7, 5.5)!], [8, 0]); assert.equal(s.patches(40, 1.66, 5.5), undefined); assert.deepEqual([...s.mirrored('pool')!], [1, 0])
})

test('the table of what is seen from where was worked out for the stone that is shipped', async () => {
  const man = JSON.parse(fs.readFileSync('public/world/manifest.json', 'utf8')) as { chunks: Record<string, { file: string; patches?: unknown }> }, file = 'public/world/sight.bin'
  if (!fs.existsSync(file)) return assert.ok(!Object.values(man.chunks).some((c) => c.patches), 'the stone lies there in patches, and no table with it: npx tsx scripts/world/sight.mjs')
  const b = fs.readFileSync(file); assert.equal((await sightOf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer)).stone, stoneName(man.chunks), 'the stone has changed since: npx tsx scripts/world/sight.mjs')
})
