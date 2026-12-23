/**
 * Finds holes in the palace. The renderer draws front faces only, so a surface a visitor would meet from behind is a gap
 * to the sky. Looks from everywhere one can walk, and names the lines of rooms/ and kit/ that built each offender.
 *   npx tsx scripts/world/check.mjs [rays per room, default 60000]
 */
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
globalThis.TRACE_STONE = true
const { stones } = await import('./stones.mjs'), P = await import('../../src/stone/world/plan.ts')
const rays = +(process.argv[2] ?? 60000), Z = await stones(), chunks = Z.Z ?? Z, pos = [], idx = [], own = []
for (const [k, c] of Object.entries(chunks)) {
  if (!Array.isArray(c?.p)) continue
  if (k === 'land' || k === 'plinth') continue
  const base = pos.length / 3, F = c.from ?? []; for (const v of c.p) pos.push(v); let f = 0
  for (let t = 0; t < c.i.length; t += 3) { while (f + 1 < F.length && F[f + 1][0] <= t) f++; idx.push(c.i[t] + base, c.i[t + 1] + base, c.i[t + 2] + base); own.push([k, F[f]?.[1] ?? []]) }
}
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1))
const spots = [], bvh = new MeshBVH(g, { indirect: true }), cells = {}, ray = new THREE.Ray(), found = new Map(), front = new Map(), seen = {}
for (let x = Math.floor(P.REACH.x0); x <= P.REACH.x1; x += 0.4) for (let z = Math.floor(P.REACH.z0); z <= P.REACH.z1; z += 0.4) for (const y of P.floorsAt(x, z)) (cells[P.zoneAt(x, z, y + 1)] ??= []).push([x, y, z])
let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
for (const [zone, cs] of Object.entries(cells)) for (let n = 0; n < rays; n++) {
  const [x, f, z] = cs[Math.floor(rnd() * cs.length)], y = rnd() * 1.4 - 0.45, a = rnd() * Math.PI * 2, c = Math.sqrt(Math.max(0, 1 - y * y))
  ray.origin.set(x, f + P.EYE, z); ray.direction.set(Math.cos(a) * c, y, Math.sin(a) * c).normalize()
  const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (!h) continue
  const [k, lines] = own[h.faceIndex], key = `${k} line ${lines.join(' < ')}`; if (h.face.normal.dot(ray.direction) <= 0.02) { front.set(key, (front.get(key) ?? 0) + 1); continue }
  const e = found.get(key) ?? { n: 0, from: {}, at: h.point.toArray().map((v) => +v.toFixed(1)) }
  if (k === 'terrain') spots.push(zone + ' ' + h.point.toArray().map((v) => Math.round(v)).join(',')); e.n++; e.from[zone] = (e.from[zone] ?? 0) + 1; found.set(key, e); seen[zone] = (seen[zone] ?? 0) + 1
}
for (const [k, e] of [...found].sort((a, b) => b[1].n - a[1].n).slice(0, 60)) console.log(String(e.n).padStart(5), 'behind,', String(front.get(k) ?? 0).padStart(5), 'in front:', k, JSON.stringify(e.from), 'e.g.', e.at.join(','))
if (process.argv.includes('--terrain')) console.log(spots.slice(0, 40).join(' | '))
const total = Object.values(seen).reduce((a, b) => a + b, 0); console.log(`${total} of ${rays * Object.keys(cells).length} looks meet the back of a surface`)
