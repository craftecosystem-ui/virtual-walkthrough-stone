/** Carving that is folded over itself shows the back of a face: a pale torn sliver. It is found, and stone that is drawn with `sound` has none. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
// @ts-expect-error a script without types
import { folds } from '../../scripts/world/folds.mjs'
// @ts-expect-error a script without types
import { Chunk } from '../../scripts/world/geometry.mjs'

type P3 = [number, number, number]
const up = () => [0, 0, 1], count = (c: { p: number[] }) => (folds(c) as { n: number }[]).reduce((n, f) => n + f.n, 0)
/** A strip of stone whose third row lies under its second. */
const folded = (_: number, __: number, i: number, j: number): P3 => [i * 0.02, [0, 0.03, 0.01, 0.05][j], j === 2 ? 0.004 : 0]
/** A narrow groove over a foot, as under the rings of a pilaster: between its two sides a point faces neither. */
const GROOVE = [[0.24, 0], [0.24, 0.17], [0.235, 0.1736], [0.16, 0.1748], [0.27, 0.179], [0.27, 0.25]], groove = (_: number, __: number, i: number, j: number): P3 => [i * 0.03, GROOVE[j][1], GROOVE[j][0]]

test('a face that is turned over is counted, a flat one is not', () => {
  const bad = new Chunk('bad'), good = new Chunk('good'); bad.patch(folded, 6, 3, 1, { normal: up }); good.patch((u: number, v: number): P3 => [u, v, 0], 6, 6, 1)
  assert.ok(count(bad) >= 6, `${count(bad)} found`); assert.equal(count(good), 0)
})
test('in a narrow groove every face looks the way its points do once it is asked to be sound', () => {
  const plain = new Chunk('plain').mapped(), sound = new Chunk('sound').mapped(); plain.patch(groove, 10, 5, 1); sound.patch(groove, 10, 5, 1, { even: true, sound: true })
  assert.ok(count(plain) > 0, 'the trial shows the fault'); assert.equal(count(sound), 0); assert.equal(sound.i.length, plain.i.length, 'and it costs no more triangles')
  const M = sound.map; assert.deepEqual([M.of.length, M.uv.length / 2, M.tan.length / 3, M.orn.length / 4], Array(4).fill(sound.verts), 'every point has its place on the light map')
})
