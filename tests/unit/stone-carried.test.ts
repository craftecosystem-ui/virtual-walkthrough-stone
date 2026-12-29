/** The one pair of stones whose tables were carried from the one to the other (scripts/world/carried.mjs): the proof that nothing but the ends of the friezes on the Descent's stairs lies between them, and that no other pair is let through. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
// @ts-expect-error a script without types
import { BY, PROOF, compared, looks, undone, unpacked } from '../../scripts/world/carried.mjs'
import { strange } from '../../scripts/deploy/tables'
import { stoneName } from '../../src/stone/engine/sight'
import rays from '../../src/stone/engine/rays.json'

type Pair = { was: { file: string; name: string }; now: { file: string; name: string }; moved: number; most: number; corners: string }
const W = 'public/world/', K = JSON.parse(fs.readFileSync('scripts/world/carried.json', 'utf8')) as Pair, man = JSON.parse(fs.readFileSync(W + 'manifest.json', 'utf8')) as { stone: Record<string, string>; chunks: Record<string, { file: string }> }
const skip = man.chunks.stepwell!.file !== K.now.file && 'the Descent was carved anew since: carried.mjs, carried.json and this test can go', sha = (b: Buffer) => createHash('sha1').update(b).digest('hex').slice(0, 8)
const head = (f: string) => { let b = fs.readFileSync(W + f); if (b[0] === 0x1f) b = zlib.gunzipSync(b); return JSON.parse(b.toString('utf8', 4, 4 + b.readUInt32LE(0))) as { stone: string; made?: { stone: string; by: string } } }

test('between the stone the tables were made for and the one that is shown, only the ends of the friezes have moved, and looks, sun and rain meet the same', { skip }, async () => {
  await MeshoptDecoder.ready; await MeshoptEncoder.ready; const now = fs.readFileSync(W + K.now.file), moved = unpacked(K.corners) as number[][], old = undone(now, moved) as Buffer
  assert.equal(`stepwell-stone.${sha(now)}.glb`, K.now.file); assert.equal(`stepwell-stone.${sha(old)}.glb`, K.was.file, 'taken back, it is not the file the tables were made for'); assert.equal(moved.length, K.moved)
  const r = compared(old, now, man.chunks.stepwell, moved) as { bad: string[]; most: number; turned: number[] }; assert.deepEqual(r.bad, []); assert.deepEqual(r.turned.map(() => 0), r.turned, 'a face turned over'); assert.ok(r.most < 0.005)
  for (const [name, q] of Object.entries(looks(old, now, man.chunks.stepwell, moved, 20000, 1) as Record<string, { n: number; other: number; strip: number; eg: string[] }>)) { assert.ok(q.n >= 10000, name); assert.deepEqual([name, q.other, q.eg], [name, 0, []]) }
})
test('the tables say for which stone they were made, and only this pair is let through', { skip }, async () => {
  assert.equal(stoneName(man), K.now.name); const own = (n: string) => n.split(', ').filter((q) => !q.startsWith('stepwell ')); assert.deepEqual(own(K.was.name), own(K.now.name), 'another room differs')
  for (const h of [head('sight.bin'), head('rained-1024.bin'), head('rained-2048.bin'), rays as { stone: string; made?: { stone: string; by: string } }]) assert.deepEqual([h.stone, h.made], [K.now.name, { stone: K.was.name, by: BY, proof: PROOF }])
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'carried-')); for (const f of ['manifest.json', 'touch.bin', 'touch-first.bin', 'rained-1024.bin', 'rained-2048.bin', 'sight.bin']) fs.copyFileSync(W + f, path.join(dir, f))
  assert.deepEqual(await strange(dir, true), []); const b = zlib.gunzipSync(fs.readFileSync(W + 'sight.bin')), n = b.readUInt32LE(0), h = JSON.parse(b.toString('utf8', 4, 4 + n)) as object, put = (made: object) => { const t = Buffer.from(JSON.stringify({ ...h, made })), l = Buffer.alloc(4); l.writeUInt32LE(t.length); fs.writeFileSync(path.join(dir, 'sight.bin'), zlib.gzipSync(Buffer.concat([l, t, b.subarray(4 + n)]))) }
  for (const made of [{ stone: K.was.name.replace('stepwell ', 'stepwell 0'), by: BY }, { stone: K.was.name, by: 'somebody else' }]) { put(made); const bad = await strange(dir, true); assert.equal(bad.length, 1); assert.match(bad[0]!, /carried over from another stone/) }
  fs.rmSync(dir, { recursive: true })
})
