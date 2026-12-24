import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { arrival } from '../../src/stone/world/before'
import * as P from '../../src/stone/world/plan'
// @ts-expect-error a script without types
import { Chunk } from '../../scripts/world/kit/chunk.mjs'

test('who arrives on the Rim sees the whole tower, from its foot to its top: no post, sill or rail of the look-out before it', async () => {
  (globalThis as { BARE_STONE?: boolean }).BARE_STONE = true // its outlines are enough, without the scans' reliefs
  // @ts-expect-error a script without types
  const { carve } = (await import('../../scripts/world/rooms/rim.mjs')) as { carve: (Z: object) => void }
  const c = new Chunk('terrain') as { p: number[]; i: number[] }; carve({ terrain: c })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(c.p, 3)); g.setIndex(c.i.filter((_, k) => { const v = c.i[k - (k % 3)] * 3; return c.p[v + 2] < P.RIM.z0 && Math.abs(c.p[v] - P.LOOKOUT.x) < P.LOOKOUT.half + 0.4 }))
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(), [x, z] = arrival('rim'), eye = new THREE.Vector3(x, P.RIM.y + P.EYE, z), hidden: string[] = []
  assert.ok(P.walkable(x, z, P.RIM.y))
  for (const y of [0, 2, 4, 8, 12, 16, 20, 25, P.MONO.h]) for (let k = -4; k <= 4; k++) { ray.set(eye, new THREE.Vector3((k / 4) * P.MONO.half, y, P.MONO.z + P.MONO.half).sub(eye).normalize()); if (ray.intersectObject(m).length) hidden.push(`${(k / 4) * P.MONO.half} at ${y} m`) }
  assert.deepEqual(hidden, [])
})
