import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { stand, standing } from '../../src/stone/engine/standing'

const stone = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); g.setIndex([0, 1, 2]); return g }
test('the water’s picture and the visitor’s have a list of pillars each, and share the stone', () => {
  const from = stone(), [eye, water] = standing(from, 4)
  stand(eye, 0, [1, 2, 0, 1, 0.25, 0.5]); stand(water, 0, [7, 8, 1, 0, 0.75, 0])
  assert.deepEqual([...eye.at.array].slice(0, 4), [1, 2, 0, 1]); assert.deepEqual([...water.at.array].slice(0, 4), [7, 8, 1, 0]); assert.deepEqual([...eye.off.array].slice(0, 2), [0.25, 0.5])
  assert.equal(eye.g.attributes.position, water.g.attributes.position); assert.equal(eye.g.index, water.g.index); assert.notEqual(eye.g.attributes.aAt, water.g.attributes.aAt)
})
test('a list that has not changed is not sent to the chip again', () => {
  const [eye] = standing(stone(), 2), s = [0.1, 22.2, 0.3, 0.95, 0.4, 0.6]; stand(eye, 1, s); const at = eye.at.version, off = eye.off.version; assert.ok(at > 0 && off > 0)
  stand(eye, 1, s); assert.equal(eye.at.version, at); assert.equal(eye.off.version, off); stand(eye, 1, [0.2, ...s.slice(1)]); assert.ok(eye.at.version > at); assert.equal(eye.off.version, off)
})
