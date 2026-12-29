import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import * as THREE from 'three'
import type { Engine } from '../../src/stone/engine/engine'
import { aimAt } from '../../src/stone/engine/walkto'
import { STEP } from '../../src/stone/world/body'
import { colliderOf, unpacked } from '../../src/stone/world/collide'
import { EYE } from '../../src/stone/world/plan'

const there = fs.existsSync('public/world/touch.bin')
test('from the foot of the main flight in the Descent a click on the front of a step means the step above it', { skip: !there }, async () => {
  const c = colliderOf(await unpacked(new Uint8Array(fs.readFileSync('public/world/touch.bin')).buffer)), foot = c.floor(0, 3, -144.5, 60); assert.ok(foot > -Infinity)
  const cam = new THREE.PerspectiveCamera(60, 1.6, 0.1, 200); cam.position.set(0, foot + EYE, -144.5)
  const e = { camera: cam, visitor: { body: { c } }, pick: () => null, placed: new Map() } as unknown as Engine
  // the way the flight goes up: where the floor eight metres on is highest
  const way = [0, 1, 2, 3].map((k) => new THREE.Vector3(Math.sin((k * Math.PI) / 2), 0, Math.cos((k * Math.PI) / 2))).sort((a, b) => c.floor(b.x * 6, foot + 8, -144.5 + b.z * 6, 9) - c.floor(a.x * 6, foot + 8, -144.5 + a.z * 6, 9))[0]
  cam.lookAt(way.x * 10, foot + EYE + 3, -144.5 + way.z * 10); cam.updateMatrixWorld()
  let steps = 0, met = 0; const heights = new Set<string>()
  for (let j = 0; j < 40; j++) for (let i = -2; i <= 2; i++) {
    const n = new THREE.Vector2(i * 0.05, -0.9 + j * 0.04), ray = new THREE.Raycaster(), f = new THREE.Vector3(); ray.setFromCamera(n, cam); const q = c.cast(ray.ray.origin, ray.ray.direction, 90, f)
    const a = aimAt(e, n); if (q === Infinity) { assert.equal(a, null); continue }
    const hit = ray.ray.at(q, new THREE.Vector3()), on = c.floor(hit.x + way.x * 0.1, hit.y + STEP, hit.z + way.z * 0.1, STEP * 2), front = Math.abs(f.y) < 0.2 && f.dot(way) < -0.8
    if (a?.k === 'floor') { const y = c.floor(a.p.x, a.p.y + 0.3, a.p.z, 0.7); assert.ok(Math.abs(y - a.p.y) < 0.03, `the mark lies on stone: ${a.p.toArray()} and ${y}`); assert.ok(a.p.y - hit.y < STEP + 0.03 && a.p.distanceTo(hit) < 0.6) }
    if (front && on > hit.y && on - hit.y < 0.3) { met++; if (a?.k === 'floor') { steps++; heights.add(a.p.y.toFixed(1)) } }
  }
  console.log(`fronts met ${met}, answered ${steps}, on ${heights.size} heights, foot ${foot.toFixed(2)}`)
  assert.ok(met > 20 && steps / met > 0.9 && heights.size > 4, `${steps} of ${met} fronts, ${heights.size} heights`)
})
test('a wall, a high ledge and a ceiling are no steps', { skip: !there }, async () => {
  const c = colliderOf(await unpacked(new Uint8Array(fs.readFileSync('public/world/touch.bin')).buffer)); let walls = 0, wrong = 0
  for (let k = 0; k < 400; k++) {
    const t = k * 2.399, r = 2 + (k % 40) * 0.9, x = Math.cos(t) * r, z = 40 + Math.sin(t) * r, y = c.floor(x, 6, z, 9); if (y === -Infinity) continue
    const cam = new THREE.PerspectiveCamera(60, 1.6, 0.1, 200); cam.position.set(x, y + EYE, z); cam.lookAt(x + Math.cos(t * 3), y + EYE, z + Math.sin(t * 3)); cam.updateMatrixWorld()
    const a = aimAt({ camera: cam, visitor: { body: { c } }, pick: () => null, placed: new Map() } as unknown as Engine, new THREE.Vector2(0, 0)); if (a === null) { walls++; continue }
    const n = new THREE.Vector3(); c.cast(cam.position, cam.getWorldDirection(new THREE.Vector3()), 90, n); if (n.y > 0.6) continue // plain floor, or a stone lying on it: as before
    if (a.k === 'floor') { const u = c.floor(a.p.x, a.p.y + 0.3, a.p.z, 0.7); if (Math.abs(u - a.p.y) > 0.03) wrong++ }
  }
  assert.equal(wrong, 0, 'a mark in the air or in the stone'); assert.ok(walls > 150, String(walls))
})
