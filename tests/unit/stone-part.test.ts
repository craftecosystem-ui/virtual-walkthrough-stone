import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import * as THREE from 'three'
import { colliderOf, inPart, openCollider, PART, unpacked } from '../../src/stone/world/collide'
import { Body } from '../../src/stone/world/body'
import * as P from '../../src/stone/world/plan'

const file = (f: string) => new Uint8Array(fs.readFileSync(`public/world/${f}`)).buffer
const there = fs.existsSync('public/world/touch-first.bin')
let seed = 7; const some = () => (seed = (seed * 16807) % 2147483647) / 2147483647

test('round the way in the first part of the stone is met exactly as the whole', { skip: !there }, async () => {
  const part = await openCollider(file('touch-first.bin')), all = colliderOf(await unpacked(file('touch.bin'))); let met = 0
  for (let k = 0; k < 4000; k++) {
    const x = (some() - 0.5) * 2 * (PART.x - 4), z = PART.z0 + 4 + some() * (PART.z1 - PART.z0 - 8), y = some() * 30, a = part.floor(x, y, z, 40), b = all.floor(x, y, z, 40)
    if (a === -Infinity || b === -Infinity) assert.equal(a, b, `${x} ${y} ${z}`); else { met++; assert.ok(Math.abs(a - b) < 1e-4, `${x} ${y} ${z}: ${a} and ${b}`) }
    const t = some() * Math.PI * 2, o = new THREE.Vector3(x, y, z), d = new THREE.Vector3(Math.cos(t), 0, Math.sin(t)), far = 0.9, c = part.cast(o, d, far), e = all.cast(o, d, far); assert.ok(c === e || Math.abs(c - e) < 1e-4, `${x} ${y} ${z} along ${t}: ${c} and ${e}`)
  }
  assert.ok(met > 2000, String(met))
})

test('whoever walks round the way in or in the court goes the same steps on either', { skip: !there }, async () => {
  const [part, all] = await Promise.all(['touch-first.bin', 'touch.bin'].map((f) => openCollider(file(f)))); let walked = 0
  for (const id of ['cleft', 'court'] as const) for (const way of [0, 1.2, 2.4, 3.6, 4.8]) {
    const [x, z] = P.ZONES.find((q) => q.id === id)!.arrive, bodies = [part!, all!].map((c) => { const b = new Body(c); b.place(x, P.groundY(x, z, 0), z); return b }), [a, b] = bodies as [Body, Body]
    for (let k = 0; k < 60 * 12; k++) {
      const yaw = way + Math.sin(k / 200) * 0.6; for (const q of bodies) q.step(1 / 60, { x: Math.sin(yaw), z: -Math.cos(yaw), run: false, jump: false, down: false, pitch: 0 })
      if (!inPart(a.p.x, a.p.z)) break; assert.ok(a.p.distanceTo(b.p) < 0.02, `${id} ${way} step ${k}: ${a.p.toArray()} and ${b.p.toArray()}`)
    }
    walked += a.walked
  }
  assert.ok(walked > 60, String(walked))
})
