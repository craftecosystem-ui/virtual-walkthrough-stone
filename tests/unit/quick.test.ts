import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { MeshBVH, SAH } from 'three-mesh-bvh'
// @ts-expect-error a plain script of the bakers
import { quick } from '../../scripts/world/kit/quick.mjs'

/** The bakers' own search must meet the same stone as the library's, whichever side counts and however far it may look. */
test('the quick look meets the same stone as the library', () => {
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  const p = new Float32Array(6000 * 9); for (let t = 0; t < 6000; t++) { const o = [rnd() * 20, rnd() * 20, rnd() * 20], z = t % 9 ? 0.8 : 9; for (let k = 0; k < 9; k++) p[t * 9 + k] = o[k % 3] + (rnd() - 0.5) * z }
  const make = (strategy?: number) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(18000).map((_, i) => i), 1)); return new MeshBVH(g, { targetLeafSize: 6, indirect: true, ...(strategy === undefined ? {} : { strategy }) }) }
  const slow = make(), fast = quick(make(SAH)) as MeshBVH, ray = new THREE.Ray(); let met = 0
  for (let k = 0; k < 6000; k++) {
    ray.origin.set(rnd() * 24 - 2, rnd() * 24 - 2, rnd() * 24 - 2); ray.direction.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(); if (k % 10 === 0) ray.direction.set(0, 0, 0).setComponent(k % 3, k % 4 ? 1 : -1)
    const side = [THREE.FrontSide, THREE.BackSide, THREE.DoubleSide][k % 3], far = k % 5 ? Infinity : rnd() * 6, a = slow.raycastFirst(ray, side, 0, far), b = fast.raycastFirst(ray, side, 0, far)
    assert.equal(!!a, !!b, `look ${k}`); if (!a || !b) continue; met++
    assert.ok(Math.abs(a.distance - b.distance) < 1e-5, `look ${k}: ${a.distance} ${b.distance}`); assert.equal(a.faceIndex, b.faceIndex); assert.ok(a.face!.normal.distanceTo(b.face!.normal) < 1e-6)
  }
  assert.ok(met > 2000)
})
