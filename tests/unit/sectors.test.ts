import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { ALL, liesIn, looksInto, SECTORS, wider } from '../../src/stone/engine/sectors'

const sector = (x: number, z: number) => ((Math.round((Math.atan2(x, -z) / (2 * Math.PI)) * SECTORS) % SECTORS) + SECTORS) % SECTORS
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647

test('north is the first sector, then sunwise', () => { assert.equal(sector(0, -1), 0); assert.equal(sector(1, 0), 4); assert.equal(sector(0, 1), 8); assert.equal(sector(-1, 0), 12) })

test('no point of any picture lies in a sector that is not named', () => {
  for (let n = 0; n < 4000; n++) {
    const c = new THREE.PerspectiveCamera(20 + 80 * rnd(), 0.45 + 2 * rnd()); c.rotation.set((rnd() - 0.5) * Math.PI, rnd() * 7, n % 3 ? 0 : (rnd() - 0.5) * 1.2, 'YXZ'); c.updateMatrixWorld()
    const bits = looksInto(c.projectionMatrix.elements, c.matrixWorld.elements)
    for (let k = 0; k < 120; k++) { const e = k < 40, v = new THREE.Vector3(e && k & 1 ? Math.sign(rnd() - 0.5) : 2 * rnd() - 1, e && !(k & 1) ? Math.sign(rnd() - 0.5) : 2 * rnd() - 1, 0.5).unproject(c); assert.ok(bits & (1 << sector(v.x, v.z)), `picture ${n}: heading ${sector(v.x, v.z)} is not in ${bits.toString(2)}`) }
  }
})
test('an ordinary look names few of them, a look at the zenith or the ground all', () => {
  const c = new THREE.PerspectiveCamera(60, 1440 / 810); c.updateMatrixWorld(); const bits = looksInto(c.projectionMatrix.elements, c.matrixWorld.elements), many = bits.toString(2).replaceAll('0', '').length
  assert.equal(many, 5); assert.ok(bits & 1); assert.equal(wider(bits).toString(2).replaceAll('0', '').length, 7)
  for (const s of [1, -1]) { c.rotation.set((s * Math.PI) / 2, 0.3, 0, 'YXZ'); c.updateMatrixWorld(); assert.equal(looksInto(c.projectionMatrix.elements, c.matrixWorld.elements), ALL) }
})
test('a box is found in every sector in which a corner or any of its points lies, and all round from within', () => {
  assert.equal(liesIn(0, 0, -1, -1, 1, 1), ALL)
  for (let n = 0; n < 3000; n++) { const x0 = 40 * rnd() - 20, z0 = 40 * rnd() - 20, x1 = x0 + 12 * rnd(), z1 = z0 + 12 * rnd(), bits = liesIn(0, 0, x0, z0, x1, z1); for (let k = 0; k < 60; k++) assert.ok(bits & (1 << sector(x0 + (x1 - x0) * rnd(), z0 + (z1 - z0) * rnd()))) }
})
