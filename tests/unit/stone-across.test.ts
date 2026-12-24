import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Worker } from 'node:worker_threads'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
// @ts-expect-error a script without types
import { Chunk } from '../../scripts/world/kit/chunk.mjs'
// @ts-expect-error a script without types
import { flag } from '../../scripts/world/kit/floors.mjs'

/* Where a whole row of a patch runs together in one point (the middle of a flagstone, the crown of a dome) the stone knows no way across. The bake once sent every look
 * of such a point straight along its normal: from the bottom of the Cleft into the open sky, and every slab had a bright star in its middle. Here the real bake lights one of each. */
const AT = [900, 0, 900], CH = 13, OUTS = 20 // far from the museum's own lamps and windows
type V = number[]
const sab = (n: number) => new SharedArrayBuffer(n)
async function lit(c: Chunk, tris: [V, V, V, number][]) {
  const nf = tris.length, pos = sab(nf * 36), P = new Float32Array(pos), fn = sab(nf * 12), F = new Float32Array(fn), B = sab(nf * CH * 4), n = c.verts, at = sab(n * 36), A = new Float32Array(at), out = sab(n * OUTS * 4)
  tris.forEach(([a, b, d, glow], f) => { P.set([...a, ...b, ...d], f * 9); const u = b.map((x, k) => x - a[k]), v = d.map((x, k) => x - a[k]), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m); F.set(m.map((x) => x / l), f * 3); new Float32Array(B)[f * CH + 1] = glow })
  for (let v = 0; v < n; v++) A.set([...c.p.slice(v * 3, v * 3 + 3), ...c.n.slice(v * 3, v * 3 + 3), ...c.map.tan.slice(v * 3, v * 3 + 3)], v * 9)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(nf * 3).map((_, i) => i), 1))
  const tree = MeshBVH.serialize(new MeshBVH(g, { indirect: true, useSharedArrayBuffer: true })), skin = { p: sab(36), i: sab(12) }; new Float32Array(skin.p).set([-2000, -50, -2000, 0, -50, 3000, 2000, -50, -2000]); new Uint32Array(skin.i).set([0, 1, 2])
  const w = new Worker(new URL('../../scripts/world/light.mjs', import.meta.url), { workerData: { skin, pos, fn, fc: sab(nf * 12), D: sab(nf * 12), H: sab(4), HW: sab(4), B, at, chart: sab(n * 4), near: sab(n * 4), out, tmp: sab(n * OUTS * 4), tree, own: nf, w: n, rays: 4096, room: 'cleft', texel: 0.07, aim: 0 } }), said = () => new Promise((ok, no) => { w.once('message', ok); w.once('error', no) })
  await said(); w.postMessage({ job: 'points', a: 0, b: n }); await said(); w.postMessage({}); return new Float32Array(out)
}
const quad = (a: V, b: V, c: V, d: V, glow = 0): [V, V, V, number][] => [[a, b, c, glow], [a, c, d, glow]]
const [X, , Z] = AT, p = (x: number, y: number, z: number): V => [X + x, y, Z + z]
/** The light of the points in the middle beside that of the ring round it. */
const beside = (c: Chunk, L: Float32Array, k: number, near: (d: number) => boolean) => {
  const mid: number[] = [], lean: number[] = [], ring: number[] = []
  for (let v = 0; v < c.verts; v++) { const l = L[v * OUTS + k], d = Math.hypot(c.p[v * 3] - X, c.p[v * 3 + 2] - Z); if (Math.hypot(...c.map.tan.slice(v * 3, v * 3 + 3)) < 0.5) { mid.push(l); lean.push(...[15, 16, 17, 18].map((e) => Math.abs(L[v * OUTS + e]))) } else if (near(d)) ring.push(l) }
  assert.ok(mid.length > 3 && ring.length > 3); const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length; console.log(`      middle ${mean(mid).toFixed(4)}, round it ${mean(ring).toFixed(4)}`); assert.ok(Math.max(...lean) < 1e-9, `leans ${Math.max(...lean)}`); return mean(mid) / mean(ring)
}
test('the middle of a flagstone at the bottom of a cleft is as bright as the stone round it', async () => {
  const c = new Chunk().mapped(); flag(c, [X, Z], 0.7, 0.55, 11, () => 0, 4, { sunk: 0.02, deep: 0.13, laid: true, lean: 0.004 })
  const L = await lit(c, [...quad(p(-1.6, 0, -40), p(-1.6, 25, -40), p(-1.6, 25, 40), p(-1.6, 0, 40)), ...quad(p(1.6, 0, -40), p(1.6, 0, 40), p(1.6, 25, 40), p(1.6, 25, -40)), ...quad(p(-1.6, 0, -40), p(1.6, 0, -40), p(1.6, 25, -40), p(-1.6, 25, -40)), ...quad(p(-1.6, 0, 40), p(-1.6, 25, 40), p(1.6, 25, 40), p(1.6, 0, 40))])
  const k = beside(c, L, 0, (d) => d > 0.1 && d < 0.26); assert.ok(k > 0.9 && k < 1.1, `${k}`)
})
test('the crown of a dome over a bright place is as bright as the stone round it', async () => {
  const c = new Chunk().mapped(), R = 3; c.patch((s: number, t: number) => { const a = s * 2 * Math.PI, e = (0.2 + 0.8 * t) * (Math.PI / 2), r = t === 1 ? 0 : R * Math.cos(e); return p(Math.cos(a) * r, 2 + R * Math.sin(e), Math.sin(a) * r) }, 24, 12, 1, { normal: (i: number, j: number) => { const a = (i / 24) * 2 * Math.PI, e = (0.2 + (0.8 * j) / 12) * (Math.PI / 2), r = j === 12 ? 0 : Math.cos(e); return [-Math.cos(a) * r, -Math.sin(e), -Math.sin(a) * r] } })
  const L = await lit(c, [...quad(p(-20, 0, -20), p(-20, 0, 20), p(20, 0, 20), p(20, 0, -20)), ...quad(p(-0.5, 0.01, -0.5), p(-0.5, 0.01, 0.5), p(0.5, 0.01, 0.5), p(0.5, 0.01, -0.5), 1)])
  const k = beside(c, L, 1, (d) => d > 0.05 && d < 0.4); assert.ok(k > 0.9 && k < 1.1, `${k}`)
})
