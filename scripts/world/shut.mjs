/**
 * Which stone that can be seen from the ways can no light reach? Asked of the stone itself, before any light is baked: a face sunk in another, turned round or closed off stays black
 * however long one bakes. Looks from places all over the ways; where a look ends, many looks go out from there, and those that get away further than a hand say how open the place is.
 *   npx tsx scripts/world/shut.mjs [looks from each place, 12] [metres between places, 1.2] [file with spots: [{ at: [x, y, z], v: [x, y, z] }]]
 */
import fs from 'node:fs'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import * as P from '../../src/stone/world/plan.ts'
import { frame } from './rays.mjs'
import { walked } from './twins.mjs'
globalThis.TRACE_STONE = true
const { stones } = await import('./stones.mjs')
const [around = '12', step = '1.2', file] = process.argv.slice(2), Z = await stones(), pos = [], idx = [], own = [], names = []
for (const [k, c] of Object.entries(Z)) {
  if (!Array.isArray(c?.p) || k === 'land' || k === 'plinth') continue
  const base = pos.length / 3, F = c.from ?? []; let f = 0; for (const v of c.p) pos.push(v)
  for (let t = 0; t < c.i.length; t += 3) { let far = f; while (far + 1 < F.length && F[far + 1][0] <= t) far++; if (far !== f || !t) names.push(`${k} ${(F[far]?.[1] ?? []).slice(0, 5).join(' < ')}`.trim()); f = far; idx.push(c.i[t] + base, c.i[t + 1] + base, c.i[t + 2] + base); own.push(names.length - 1) }
}
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1))
const bvh = new MeshBVH(g, { indirect: true }), ray = new THREE.Ray(), out = new THREE.Ray(); let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
/** Of 96 looks out from a face: how many get further than a hand, how many meet the back of some stone, and how far the middle one goes. */
const open = (p, n, a) => { const [T, B] = frame(n), far = []; let away = 0, back = 0; out.origin.set(...p.map((v, k) => v + n[k] * 0.003)); for (let k = 0; k < a; k++) { const r = Math.sqrt((k + 0.5) / a), t = k * 2.39996, z = Math.sqrt(1 - r * r), x = r * Math.cos(t), y = r * Math.sin(t); out.direction.set(...[0, 1, 2].map((q) => T[q] * x + B[q] * y + n[q] * z)); const h = bvh.raycastFirst(out, THREE.DoubleSide); if (h && h.face.normal.dot(out.direction) > 0) back++; else if (!h || h.distance > 0.15) away++; far.push(h ? h.distance : 99) } far.sort((x, y) => x - y); return { away: away / a, back: back / a, mid: far[a >> 1] } }
const look = () => { const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (!h) return null; const turned = h.face.normal.dot(ray.direction) > 0; return { at: h.point.toArray(), n: h.face.normal.toArray(), d: h.distance, turned, by: names[own[h.faceIndex]] } }
const n2 = (a) => a.map((v) => v.toFixed(2)).join(',')
if (file) for (const q of JSON.parse(fs.readFileSync(file, 'utf8'))) { ray.origin.set(...q.v); ray.direction.set(...q.at.map((v, k) => v - q.v[k])).normalize(); const h = look(); if (!h) { console.log('SPOT', n2(q.at), 'nothing there'); continue } const o = open(h.at, h.n, 384); console.log('SPOT', n2(q.at), `met at ${n2(h.at)}, facing ${n2(h.n)}${h.turned ? ', TURNED ROUND' : ''}; ${(o.away * 100).toFixed(1)} % open, ${(o.back * 100).toFixed(1)} % end on backs, the middle look ${o.mid.toFixed(2)} m;`, h.by) }
const found = new Map(), spots = walked(Number(step)); let n = 0, bad = 0
for (const [x, f, z] of spots) for (let k = 0; k < Number(around); k++) {
  const y = rnd() * 1.7 - 0.75, a = rnd() * Math.PI * 2, c = Math.sqrt(Math.max(0, 1 - y * y)); ray.origin.set(x, f + P.EYE, z); ray.direction.set(Math.cos(a) * c, y, Math.sin(a) * c).normalize(); const h = look(); if (!h || h.d > 60) continue; n++
  let o = open(h.at, h.n, 32); if (!h.turned && o.away > 0.04) continue; o = open(h.at, h.n, 256); if (!h.turned && o.away > 0.015) continue; bad++
  const key = h.by + (h.turned ? ' TURNED' : '') + '|' + h.at.map((v) => Math.round(v / 2)).join(), e = found.get(key) ?? { ...h, n: 0, o, from: [x, f + P.EYE, z] }; e.n++; found.set(key, e)
}
console.log(`${spots.length} places, ${n} looks; ${bad} end on stone no light can reach, in ${found.size} spots`)
for (const e of [...found.values()].sort((a, b) => b.n - a.n).slice(0, 80)) console.log('SHUT', `${e.n} looks at ${n2(e.at)} from ${n2(e.from)}, ${e.turned ? 'turned round' : `${(e.o.away * 100).toFixed(1)} % open, ${(e.o.back * 100).toFixed(1)} % on backs, middle ${e.o.mid.toFixed(3)} m`}:`, e.by)
if (bad / n > 0.0002) process.exitCode = 1
