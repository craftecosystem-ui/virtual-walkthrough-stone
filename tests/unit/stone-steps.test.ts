import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { MeshoptDecoder } from 'meshoptimizer'
// @ts-expect-error a script without types
import { RECIPE } from '../../scripts/pieces/steps.mjs'
import { unpackSteps } from '../../src/stone/engine/steps.ts'

const dir = path.join(import.meta.dirname, '../../public/pieces')

test('every work has its coarser faces, made from the files that lie beside them', () => {
  const index = JSON.parse(fs.readFileSync(path.join(dir, 'steps.json'), 'utf8')) as Record<string, number[]>, size = (f: string) => (fs.existsSync(path.join(dir, f)) ? fs.statSync(path.join(dir, f)).size : 0)
  const stale = fs.readdirSync(dir).filter((f) => f.endsWith('.glb') && !/\.(far|full)\.glb$/.test(f)).map((f) => f.slice(0, -4)).filter((id) => index[id]?.join() !== [size(id + '.glb'), size(id + '.full.glb'), RECIPE].join() || !size(id + '.steps') || (size(id + '.full.glb') && !size(id + '.full.steps')))
  assert.deepEqual(stale, [], 'run node scripts/pieces/steps.mjs')
})

test('the lists of coarser faces speak only of corners their file has, each shorter than the one before', async () => {
  await MeshoptDecoder.ready
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.steps'))) {
    const b = fs.readFileSync(path.join(dir, f)), { head, data } = unpackSteps(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer)
    for (const parts of Object.values(head)) for (const [corners, faces, ...lists] of parts) { let last = faces, err = 0
      for (const [e, n, from, bytes] of lists) { assert.ok(n < last && n > 0 && e > err, f); last = n; err = e
        const ix = new Uint8Array(n * 12); MeshoptDecoder.decodeGltfBuffer(ix, n * 3, 4, data.subarray(from, from + bytes), 'TRIANGLES'); assert.ok(new Uint32Array(ix.buffer).every((v) => v < corners), f) } }
  }
})
