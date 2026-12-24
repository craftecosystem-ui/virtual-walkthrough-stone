/** The close look: the part of the picture shown, and an honest measure. */
import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'
import { ENGLISH, tongue } from '../../src/stone/i18n/core'
import { about, bar, NEAREST, offset, perCentimetre, slid, inUnits, within, type Part } from '../../src/stone/closer/scale'

const W = 1200, H = 800, near = (a: number, b: number, d = 1e-6) => assert.ok(Math.abs(a - b) < d, `${a} is not ${b}`)
test('going nearer keeps still what is under the pointer', () => {
  const p: Part = { z: 2, x: 0.45, y: 0.6 }, u = 0.7, v = 0.3, q = about(p, 1.5, u, v); near(p.x + (u - 0.5) / p.z, q.x + (u - 0.5) / q.z); near(p.y + (v - 0.5) / p.z, q.y + (v - 0.5) / q.z)
  assert.equal(about(p, 1e9).z, NEAREST); assert.deepEqual(about({ z: 1.01, x: 0.5, y: 0.5 }, 0.1), { z: 1, x: 0.5, y: 0.5 }); assert.equal(within({ z: 1, x: 3, y: -3 }).x <= 0.75, true)
  near(slid({ z: 4, x: 0.5, y: 0.5 }, 1, 0).x, 0.25)
})
test('the measure agrees with the camera itself', () => {
  // a point of the real work one centimetre from another, drawn by the very camera the museum uses
  const c = new PerspectiveCamera(60, W / H, 0.12, 500), part = { z: 5, x: 0.5, y: 0.5 }; c.position.set(0, 0, 3); c.setViewOffset(...offset(part, W, H)); c.updateMatrixWorld()
  const height = 1.75, real = 0.35, depth = 2.4, shown = (height / real) * 0.01, x = (v: Vector3) => ((v.project(c).x + 1) / 2) * W
  const px = x(new Vector3(shown, 0, 3 - depth)) - x(new Vector3(0, 0, 3 - depth)); near(px, perCentimetre({ fov: 60, tall: H, z: part.z, depth, height, real })!, 1e-3)
})
test('no true size, no measure', () => { assert.equal(perCentimetre({ fov: 60, tall: H, z: 3, depth: 2, height: 1.7 }), null); assert.equal(perCentimetre({ fov: 60, tall: H, z: 3, depth: 2, height: 1.7, real: 0 }), null) })
test('the bar is a round length that fits', () => {
  assert.deepEqual(bar(30, 160), { cm: 5, px: 150 }); assert.deepEqual(bar(300, 160), { cm: 0.5, px: 150 }); assert.equal(bar(1e6, 160), null)
  const w = tongue('en', ENGLISH), said = (cm: number) => w.length(...inUnits(cm)); assert.deepEqual([0.5, 5, 100].map(said), ['5 mm', '5 cm', '1 m'])
})
