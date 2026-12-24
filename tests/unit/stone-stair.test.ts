import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import * as P from '../../src/stone/world/plan'
// @ts-expect-error a script without types
import { Chunk } from '../../scripts/world/kit/chunk.mjs'

interface Stone { p: number[]; i: number[]; from: [number, string[]][] }
test('the great stair of the Descent is closed all round, under water too: no look from its steps, the landings or the pool goes through it', async () => {
  Object.assign(globalThis, { BARE_STONE: true, TRACE_STONE: true }) // the outlines are enough, without the scans' reliefs
  const { carve } = (await import('../../scripts/world/rooms/stepwell.mjs')) as { carve: (Z: object) => void }
  const Z = new Proxy({} as Record<string, Stone>, { get: (t, k) => (typeof k === 'string' ? (t[k] ??= new Chunk(k) as Stone) : undefined) }); carve(Z)
  const c = Z.stepwell, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(c.p, 3)); g.setIndex(c.i)
  const bvh = new MeshBVH(g, { indirect: true }), ray = new THREE.Ray(), S = P.WELL_STAIR, W = P.WELL, w = W.stair; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  const line = (face: number) => { let a = 0, b = c.from.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (c.from[m][0] <= face * 3) a = m; else b = m - 1 } return c.from[a][1].slice(0, 2).join(' < ') }
  // from where: every place one can walk on round the stair, eyes high and low, on the edge of the water as well; and the water before and beside its foot
  const steps: number[][] = [], round: number[][] = [], wet: number[][] = []
  for (let x = -16; x <= 16; x += 0.4) for (let z = S.z1 - 14; z <= S.z0 + 3; z += 0.4) for (const y of P.floorsAt(x, z)) if (P.walkable(x, z, y)) for (const up of [0.5, 1.1, P.EYE]) (Math.abs(x) < w && z > S.z1 ? steps : round).push([x, y + up, z])
  for (let x = -7; x <= 7; x += 0.5) for (let z = S.z1 - 12; z < S.z1 - 0.3; z += 0.5) if ((P.groundY(x, z, 0.5) ?? 0) < W.shelf - 1) for (const y of [W.water + 0.1, W.water - 0.4, -16, -18, W.bed + 0.5]) wet.push([x, y, z])
  assert.ok(steps.length > 500 && round.length > 2000 && wet.length > 500, `${steps.length}, ${round.length}, ${wet.length} places`)
  const through = new Map<string, { n: number; at: string }>(); let met = 0
  const look = (eye: number[], to: number[], aimed = true) => {
    ray.origin.set(eye[0], eye[1], eye[2]); ray.direction.set(to[0], to[1], to[2]).sub(ray.origin).normalize(); const h = bvh.raycastFirst(ray, THREE.DoubleSide), [x, , z] = h ? h.point.toArray() : [0, 0, 0]
    if (!h && !aimed) return
    if (h && (Math.abs(x) > w + 0.1 || z < S.z1 - 0.1 || z > S.z0 + 0.1)) return; met++; if (h && h.face!.normal.dot(ray.direction) < 0.02) return
    const key = h ? line(h.faceIndex!) : 'nothing at all', e = through.get(key) ?? { n: 0, at: `${eye.map((v) => v.toFixed(2)).join()} to ${(h ? h.point.toArray() : to).map((v) => v.toFixed(2)).join()}` }; e.n++; through.set(key, e)
  }
  // to where: anywhere on the stair, its steps, its sides and what lies under it down to the bed
  for (const eyes of [steps, round, wet]) for (let k = 0; k < 120000; k++) { const z = S.z1 + (S.z0 - S.z1) * rnd(), top = -S.drop * ((S.z0 - z) / (S.z0 - S.z1)); look(eyes[Math.floor(rnd() * eyes.length)], [(rnd() * 2 - 1) * (w + 0.02), k % 3 ? top - 0.15 * rnd() : W.bed + (top - W.bed) * rnd(), z]) }
  // and the views in which the rooms beyond showed through its steps (outbox 11): heading, pitch
  for (const [x, y, z, turned, pitch] of [[1.13, -9.46, -140.21, 189, -18], [-2.96, -9.43, -140.98, 165, 26], [-4.86, -10.68, -142.46, 143, 3], [5.91, -7.35, -141.94, 236, 26], [-0.31, -2.89, -130.64, 209, -15]]) for (let k = 0; k < 20000; k++) {
    const a = ((turned + (rnd() - 0.5) * 100) * Math.PI) / 180, b = ((pitch + (rnd() - 0.5) * 70) * Math.PI) / 180; ray.origin.set(x, y, z); ray.direction.set(Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)); look([x, y, z], ray.direction.clone().multiplyScalar(30).add(ray.origin).toArray(), false) }
  assert.ok(met > 150000, `${met} looks met the stair`)
  assert.deepEqual([...through].sort((a, b) => b[1].n - a[1].n).map(([k, e]) => `${e.n} of ${met} behind ${k}: ${e.at}`), [])
})
