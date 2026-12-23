/** The Upper Walk is a gallery over the court: how much of it has the court or the sky in view (docs/ARCHITECTURE.md, stage 3). */
import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { outline, polar } from '../../src/stone/world/outline'
import * as P from '../../src/stone/world/plan'
import { geometry, palace } from './stone'

test('from most of the Upper Walk one sees the court or the sky', async () => {
  const bvh = new MeshBVH(geometry(await palace())), ray = new THREE.Ray(), court = outline({ k: 'star', c: P.C1, r: P.COURT.r, turns: P.COURT.turns }), share: number[] = [], open: number[] = []
  /** Whether a glance gets out over the court. */
  const reaches = () => { const far = bvh.raycastFirst(ray, THREE.DoubleSide)?.distance ?? Infinity, { origin: o, direction: d } = ray; for (let l = 4; l < Math.min(far, 16); l += 0.5) if (court.holds(o.x + d.x * l, o.z + d.z * l, 0.2)) return true; return false }
  for (let az = 0; az < 360; az += 1.5) {
    const [x, z] = polar(P.C1, 46.3, az); let seen = 0, n = 0; ray.origin.set(x, P.RING.up + P.EYE, z)
    // all round, a little down and up: what a glance takes in without lifting the head
    for (let a = 0; a < 360; a += 3) for (const e of [-14, -5, 4, 13]) { n++; const k = Math.cos((e * Math.PI) / 180); ray.direction.set(Math.sin((a * Math.PI) / 180) * k, Math.sin((e * Math.PI) / 180), -Math.cos((a * Math.PI) / 180) * k); if (reaches()) seen++ }
    share.push(seen / n); let wide = 0; for (let a = 0; a < 360; a++) { ray.direction.set(Math.sin((a * Math.PI) / 180), 0.02, -Math.cos((a * Math.PI) / 180)).normalize(); if (reaches()) wide++ } open.push(wide)
  }
  const over = (l: number[], k: number) => l.filter((v) => v >= k).length / l.length, pc = (v: number) => `${(100 * v).toFixed(0)} %`
  console.log(`level with the eye the court is open over 10 degrees and more from ${pc(over(open, 10))} of the walk, over 20 from ${pc(over(open, 20))}, over 40 from ${pc(over(open, 40))}; it fills a twentieth of all one sees from ${pc(over(share, 0.05))}; nothing of it from ${pc(1 - over(open, 1))}`)
  assert.ok(over(open, 20) >= 2 / 3)
})
