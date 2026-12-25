import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { leave } from '../../src/stone/engine/leave'

const chip = (g: THREE.BufferGeometry) => { g.addEventListener('dispose', () => {}); return g }
const group = (...l: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...l); return g }

test('a room behind walls is left out although pieces of it have never been on the chip, and those are asked for', () => {
  const wall = new THREE.Mesh(chip(new THREE.BufferGeometry())), near = new THREE.Mesh(new THREE.BufferGeometry()), depth = new THREE.Mesh(new THREE.BufferGeometry()), work = new THREE.Mesh(new THREE.BufferGeometry()); near.visible = false // a pillar as it is from near by, where nobody has stood yet
  const hall = group(wall, near), first = group(depth), root = group(work), own = group(new THREE.Mesh(new THREE.BufferGeometry())), seen = group(new THREE.Mesh(new THREE.BufferGeometry()))
  const up = leave([{ room: 'hall', parts: [hall, first] }, { room: 'hall', parts: [root, null] }, { room: 'court', parts: [own] }, { room: 'nave', parts: [seen] }], new Set(['hall', 'court']), 'court')
  assert.deepEqual([hall.visible, first.visible, root.visible], [false, false, false], 'walls, pillars, their depth and the works'); assert.ok(own.visible, 'never the room one stands in'); assert.ok(seen.visible)
  assert.deepEqual(new Set(up), new Set([near.geometry, depth.geometry, work.geometry]))
})

test('of a block whose patches have lists of their own, only the lists in use are asked for, and nothing of what sleeps', () => {
  const used = new THREE.Mesh(new THREE.BufferGeometry()), idle = new THREE.Mesh(new THREE.BufferGeometry()), asleep = group(new THREE.Mesh(new THREE.BufferGeometry())); asleep.visible = false
  for (const [m, level] of [[used, 1], [idle, 2]] as const) m.userData.patches = { own: { used: 0b010 }, level }
  assert.deepEqual(leave([{ room: 'hall', parts: [group(used, idle)] }, { room: 'hall', parts: [asleep] }], new Set(['hall']), 'court'), [used.geometry])
})
