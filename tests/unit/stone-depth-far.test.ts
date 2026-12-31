import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { mayLook, PUT_OFF, rest, shadeShare } from '../../src/stone/engine/post'

const cam = new THREE.PerspectiveCamera(62, 1, 0.12, 14000), P = cam.projectionMatrix.elements, f = Math.fround
const depth = (z: number) => Math.round(((-P[10]! * z + P[14]!) / z + 1) / 2 * (2 ** 24 - 1)) / (2 ** 24 - 1)
/** A chip that keeps `bits` true figures after every step. */
const chip = (bits: number) => (v: number) => { if (!v) return 0; const e = 2 ** (Math.floor(Math.log2(Math.abs(v))) - bits); return Math.round(v / e) * e }

test('distance from depth is right all the way, on a true chip', () => {
  const [a, b] = rest(cam); for (const z of [0.2, 1, 5, 20, 45, 200]) { const d = f(depth(z)), at = -f(f(a) / f(f(b) - f(2 * f(1 - d)))); assert.ok(Math.abs(-at / z) > 0.998 && Math.abs(at / z) < 1.002, `${z} m came out as ${at}`) }
})
test('a chip that reckons coarsely loses less by it than by the way round one', () => {
  const [a, b] = rest(cam), c = chip(20); let now = 0, was = 0
  for (let z = 10; z < 45; z += 0.37) { const d = depth(z); now = Math.max(now, Math.abs(Math.abs(c(a / c(c(b) - c(2 * c(1 - d))))) / z - 1)); was = Math.max(was, Math.abs(Math.abs(c(a / c(c(c(2 * c(d)) - 1) + c(P[10]!)))) / z - 1)) }
  assert.ok(now < was / 4, `${now} against ${was}`)
})
const row = (shade: number, z: number) => { const r = new Uint16Array(400); for (let i = 0; i < 400; i += 4) { r[i] = THREE.DataUtils.toHalfFloat(shade); r[i + 1] = THREE.DataUtils.toHalfFloat(z) } return r }
test('shade over everything near is told from a true picture, and the far and the sky do not count', () => {
  assert.equal(shadeShare([row(0.1, 20)]), 1); assert.equal(shadeShare([row(0.95, 20)]), 0); assert.equal(shadeShare([row(0.1, 20), row(1, 20), row(1, 5), row(1, 60)]), 1 / 3); assert.equal(shadeShare([row(1, 900)]), null)
})

test('a look at what the chip drew waits while a room is being set up, but never for ever', () => {
  assert.equal(mayLook(1000, 2000, false), false); assert.equal(mayLook(2000, 2000, false), true)
  assert.equal(mayLook(2000, 2000, true), false); assert.equal(mayLook(2000 + PUT_OFF - 1, 2000, true), false); assert.equal(mayLook(2000 + PUT_OFF, 2000, true), true)
})
