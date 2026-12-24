import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import { Sight, sightOf, stoneName } from '../../src/stone/engine/sight.ts'

test('what shows from a few steps beside counts too, and a place nobody looked from is not known', () => {
  const head = Buffer.from(JSON.stringify({ stone: 'x', rooms: ['a', 'b', 'c'], cells: 4 })), n = 4 + head.length, b = Buffer.alloc(n + 56); b.writeUInt32LE(head.length); head.copy(b, 4)
  const put = (k: number, x: number, z: number, y: number, seen: number) => { const o = n + k * 14; b.writeInt16LE(x, o); b.writeInt16LE(z, o + 2); b.writeInt16LE(y * 100, o + 4); b.writeUInt32LE(seen, o + 6); b.writeUInt32LE(seen & 0b001, o + 10) }
  put(0, -3, 5, 0, 0b011); put(1, -3, 5, 4, 0b001); put(2, 30, 5, 0, 0b001); put(3, 33, 5, 0, 0b100)
  const s = new Sight(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer), at = (x: number, z: number, m: number) => [...(s.around(x, z, m) ?? '?')].join('')
  assert.equal(at(-2.5, 5.5, 4), 'ab'); assert.equal(at(30.5, 5.5, 4), 'ac'); assert.equal(at(30.5, 5.5, 2), 'a'); assert.deepEqual([...s.around(30.5, 5.5, 4, true)!], ['a']); assert.equal(at(60, 5.5, 4), '?')
  assert.deepEqual([[-2.5, 1.66, 5.5], [-2.5, 0.6, 5.5], [-2.5, 3.5, 5.5], [-2.5, 5.7, 5.5], [60, 1.66, 5.5]].map(([x, y, z]) => s.knows(x, y, z)), [true, true, false, true, false])
})

test('the table of what is seen from where was worked out for the stone that is shipped', async () => {
  const man = JSON.parse(fs.readFileSync('public/world/manifest.json', 'utf8')) as { stone?: Record<string, string>; chunks: Record<string, { file: string; patches?: unknown }> }, file = 'public/world/sight.bin'
  if (!fs.existsSync(file)) return assert.ok(!Object.values(man.chunks).some((c) => c.patches), 'the stone lies there in patches, and no table with it: scripts/look/sees.mjs')
  const b = fs.readFileSync(file); assert.equal((await sightOf(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer)).stone, stoneName(man), 'the stone has changed since: scripts/look/sees.mjs')
})
