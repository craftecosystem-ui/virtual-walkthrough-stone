import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
// @ts-expect-error a script without types
import { beneath, skinOf } from '../../scripts/world/rays.mjs'

test('inside the rock no way leads to the sky, not even under the edge of the mountain', () => {
  // a plateau twenty metres on a side and ten high, with a pit four metres wide in the middle
  const p: number[] = [], i: number[] = [], at = [-10, -2, 2, 10]; for (const z of at) for (const x of at) p.push(x, 10, z)
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) if (r !== 1 || c !== 1) { const a = r * 4 + c; i.push(a, a + 4, a + 1, a + 1, a + 4, a + 5) }
  const under = beneath(skinOf(new Float32Array(p), new Uint32Array(i))), look = (o: number[], d: number[]) => under(new THREE.Ray(new THREE.Vector3(...o), new THREE.Vector3(...d).normalize())) > 0
  for (const d of [[1, 0, 0], [-1, 0.05, 0], [0, 0, 1], [0.1, 0.1, -1], [1, 0.02, 0.7]]) assert.ok(look([0, 5, 0], d), `level ${d}`)
  assert.ok(look([5, 5, 0], [0, 1, 0]), 'straight up through rock')
  assert.ok(!look([0, 5, 0], [0, 1, 0]), 'up through the pit')
  assert.ok(!look([5, 11, 0], [1, 0.01, 0]), 'level over the ground')
})
