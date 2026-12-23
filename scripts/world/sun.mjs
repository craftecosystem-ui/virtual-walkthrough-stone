/**
 * Follows both suns indoors: from places people can walk it looks at the walls, and names every patch that sees the sun and the way the light came in.
 * A sunbeam through a door or an oculus belongs there; one through solid rock is a gap in the carving (rooms/).
 *   npx tsx scripts/world/sun.mjs [zone,zone] [rays per room, default 40000]
 */
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
const { stones } = await import('./stones.mjs'), P = await import('../../src/stone/world/plan.ts')
const only = process.argv[2]?.split(',') ?? ['star', 'frieze', 'hall', 'sanctum', 'nave', 'marble', 'workshop', 'bazaar'], rays = +(process.argv[3] ?? 40000)
const Z = await stones(), chunks = Z.Z ?? Z, pos = [], idx = []
for (const [k, c] of Object.entries(chunks)) { if (!Array.isArray(c?.p) || k === 'land') continue; const base = pos.length / 3; for (const v of c.p) pos.push(v); for (const i of c.i) idx.push(i + base) }
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1))
const bvh = new MeshBVH(g, { indirect: true }), ray = new THREE.Ray(), cells = {}; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
for (let x = Math.floor(P.REACH.x0); x <= P.REACH.x1; x += 0.4) for (let z = Math.floor(P.REACH.z0); z <= P.REACH.z1; z += 0.4) for (const y of P.floorsAt(x, z)) (cells[P.zoneAt(x, z, y + 1)] ??= []).push([x, y, z])
for (const zone of only) for (const [name, S] of [['day', P.SUN_DAY], ['evening', P.SUN_GOLD]]) {
  const sun = new THREE.Vector3(...S).normalize(), lit = new Map(); let n = 0
  for (let k = 0; k < rays; k++) {
    const [x, f, z] = cells[zone][Math.floor(rnd() * cells[zone].length)], y = rnd() * 2 - 1, a = rnd() * 6.2832, c = Math.sqrt(1 - y * y)
    ray.origin.set(x, f + P.EYE, z); ray.direction.set(Math.cos(a) * c, y, Math.sin(a) * c)
    const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (!h || P.zoneAt(h.point.x, h.point.z, h.point.y) !== zone) continue
    const N = h.face.normal.clone(); if (N.dot(ray.direction) > 0) N.negate(); if (N.dot(sun) <= 0.02) continue
    ray.origin.copy(h.point).addScaledVector(N, 0.03); ray.direction.copy(sun); if (bvh.raycastFirst(ray, THREE.DoubleSide)) continue
    n++; const q = h.point.toArray().map((v) => Math.round(v)).join(','); lit.set(q, (lit.get(q) ?? 0) + 1)
  }
  if (n) console.log(zone.padEnd(9), name.padEnd(8), `${((n / rays) * 100).toFixed(2)} % of what is seen is in the sun, at`, [...lit].sort((p, q) => q[1] - p[1]).slice(0, 8).map(([k, v]) => `${k} (${v})`).join('  '))
}
