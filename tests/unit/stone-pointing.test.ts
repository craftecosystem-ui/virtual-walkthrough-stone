import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { footOf, footprint } from '../../src/stone/content/fit'
import type { Placed } from '../../src/stone/engine/engine'
import { struck } from '../../src/stone/engine/struck'
import { bedOf } from '../../src/stone/world/beds'
import { PIECES } from '../../src/stone/world/collection'
import { SLOT_BY_ID } from '../../src/stone/world/plan'
import { rounds, standOf } from '../../src/stone/world/stand'

;(globalThis as { requestAnimationFrame?: unknown }).requestAnimationFrame ??= () => 0
const { beyond } = await import('../../src/stone/engine/walkto')
const V = THREE.Vector3, down = new V(0, 0, -1)
const made = (z: number, g: THREE.BufferGeometry) => { const far = new THREE.Mesh(g); far.position.z = z; far.updateMatrixWorld(true); return { far, copy: null as THREE.Object3D | null, radius: 1, piece: { height: 2, real: 0.2 } } }

test('the form that is drawn is meant: one looks through a ring at what stands behind it, and a hair beside a form still means it', () => {
  const ring = made(4, new THREE.TorusGeometry(0.9, 0.08, 8, 48)), behind = made(2, new THREE.BoxGeometry(1.6, 1.6, 0.1)), at = (x: number, y: number, far = 40) => struck([behind, ring], new THREE.Ray(new V(x, y, 9), down), far)?.q
  assert.equal(at(0, 0), behind); assert.equal(at(0.9, 0), ring); assert.equal(at(0.995, 0), ring); assert.equal(at(1.05, 0), undefined); assert.equal(at(0, 0, 5), undefined, 'what lies behind the stone is not seen')
  assert.deepEqual([...behind.far.geometry.index!.array], [...new THREE.BoxGeometry().index!.array], 'the faces that are drawn keep their order')
  const copy = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.1)); copy.position.set(3, 0, 4); copy.updateMatrixWorld(true); ring.copy = copy; assert.equal(at(3, 0), ring, 'the copy at true size means its work')
})
test('no stand and no floor under one is left out where a ray comes near it', () => {
  let n = 0
  for (const p of PIECES) { const s = SLOT_BY_ID[p.slot]; if (!s || p.held) continue; const foot = footOf(p), radius = footprint(p, s)?.r ?? s.r, q = { slot: s, foot, radius } as unknown as Placed
    for (const f of bedOf(s.id)?.rounds ?? rounds(s, standOf(s, radius, foot))) for (let a = 0; a < 360; a += 15) { const d = new V(Math.cos((a * Math.PI) / 180), -0.2, Math.sin((a * Math.PI) / 180)).normalize(), l = Math.hypot(d.x, d.z), o = new V(f.x - (d.z / l) * f.r - d.x * 9, 2, f.z + (d.x / l) * f.r - d.z * 9); n++; assert.equal(beyond(q, o, d), false, `${p.id} on ${s.id}`) } }
  assert.ok(n > 4000, String(n))
})
