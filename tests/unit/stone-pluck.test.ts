import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
// @ts-expect-error a script without types
import { opened } from '../../scripts/world/patches.mjs'
// @ts-expect-error a script without types
import { named, plucked, SURPLUS } from '../../scripts/world/pluck.mjs'

type P3 = [number, number, number]
test('surplus faces go from the finished file, every other face, every length and every corner stays', async () => {
  await MeshoptDecoder.ready; await MeshoptEncoder.ready
  const man = JSON.parse(fs.readFileSync('public/world/manifest.json', 'utf8')) as { chunks: Record<string, { file: string; patches?: unknown }> }, c = man.chunks.workshop, file = fs.readFileSync('public/world/' + c.file), was = opened(file, c)
  const mid = (o: typeof was, l: Uint32Array, t: number) => [0, 1, 2].map((a) => (o.pos[l[t] * 3 + a] + o.pos[l[t + 1] * 3 + a] + o.pos[l[t + 2] * 3 + a]) / 3), some = mid(was, was.lists[0], 3000), rule = { is: (q: P3[]) => [0, 1, 2].every((a) => Math.abs((q[0][a] + q[1][a] + q[2][a]) / 3 - some[a]) < 0.4) }
  const r = plucked(file, c, [rule]), now = opened(r.file, c); assert.ok(r.sum[0] > 0); assert.deepEqual(now.pos, was.pos); let gone = 0
  for (const [k, l] of now.lists.entries()) { const o = was.lists[k]; assert.equal(l.length, o.length); for (let t = 0; t < l.length; t += 3) { const same = [l[t], l[t + 1], l[t + 2]].sort().join() === [o[t], o[t + 1], o[t + 2]].sort().join(); if (!same) { assert.ok(l[t] === l[t + 1] && l[t] === l[t + 2]); gone++ } } }
  assert.equal(gone, r.sum.reduce((a: number, b: number) => a + b, 0)); assert.deepEqual(plucked(r.file, c, [rule]).sum.some(Boolean), false)
})
test('round the stone flower only the spikes are surplus, not the marble ring, its petals or the bed', () => {
  const is = SURPLUS[0].is as (q: P3[], stone: number) => boolean, at = (r: number, y: number, a = 0.3): P3 => [-79.5 + Math.sin(a) * r, y, 16.4 - Math.cos(a) * r]
  assert.ok(is([at(1.15, -0.4), at(1.15, -0.4, 0.5), at(1.15, 0.35)], 1)); assert.ok(!is([at(1.162, -0.34), at(1.162, -0.34, 0.5), at(1.162, -0.03)], 3)); assert.ok(!is([at(1.15, -0.4), at(1.15, -0.4, 0.5), at(1.15, -0.3)], 1)); assert.ok(!is([at(1.15, 0.05), at(1.1, 0.2), at(1.0, 0.1)], 3))
})
test('a face named corner by corner is found in any order and a centimetre off, and none beside it', () => {
  const is = named([[0, 0, 0, 1, 0, 0, 0, 1, 0]]) as (q: P3[]) => boolean
  assert.ok(is([[0, 1.005, 0], [0.004, 0, 0], [1, 0, 0.006]])); assert.ok(!is([[0, 1.03, 0], [0, 0, 0], [1, 0, 0]])); assert.ok(!is([[0, 0, 0], [0, 0, 0], [1, 0, 0]]))
})
