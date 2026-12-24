import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
// @ts-expect-error a script without types
import { twice } from '../../scripts/world/kit/twice.mjs'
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
test('a second face that lies in the plane of built stone goes; one safely behind it, the mountain\'s own and the front stay', () => {
  const pos: number[] = [], mat: number[] = [], list: number[] = [], face = (x: number, d: number, stone: number, back: boolean) => { const v = mat.length; for (const [y, z] of [[0, 0], [0, 0.2], [0.06, 0]]) { pos.push(x + d, y, z); mat.push(stone) } list.push(...(back ? [v, v + 2, v + 1] : [v, v + 1, v + 2])); return list.length - 3 }
  // y to z to x: the front looks to -x, so further on in x is behind it
  const front = face(0, 0, 1, false), flat = face(0, 0, 10, true), far = face(1, 0, 1, false), behind = face(1, 0.006, 10, true), rock = face(2, 0, 10, false), own = face(2, 0, 10, true), alone = face(3, 0, 10, true)
  const go = twice({ pos: Float32Array.from(pos), lists: [Uint32Array.from(list), Uint32Array.from(list)], stone: (v: number) => mat[v] }) as (k: number, t: number) => boolean
  assert.deepEqual([front, flat, far, behind, rock, own, alone].map((t) => go(0, t)), [false, true, false, false, false, false, false])
  assert.deepEqual([front, flat, far, behind, rock, own, alone].map((t) => go(1, t)), [false, true, false, true, false, false, false]) // the coarser lists have moved their fronts: there none of them is safe
})
