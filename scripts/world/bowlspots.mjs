/**
 * Where a small oil bowl can stand for a carved figure that the night leaves too dark: on a flat piece of its niche's sill, to one side of it, clear of everything carved, and there where it gives the figure the most.
 *   npx tsx scripts/world/bowlspots.mjs <world folder> <figures.json> <room> [numbers of the figures, by comma]        writes the room's bowls into src/stone/world/nightbowls.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import * as P from '../../src/stone/world/plan.ts'
import { stone } from './sheet.mjs'
const [dir, list, room, only] = process.argv.slice(2), want = only && only !== 'all' ? new Set(only.split(',').map(Number)) : null
const all = JSON.parse(fs.readFileSync(list, 'utf8')).filter((q) => q.n > 3 && q.up < 4.6 && (q.room === 'hall' || (q.lamp < 6 && q.sky < 1))).map((q, i) => ({ ...q, i })).filter((q) => q.room === room && (want ? want.has(q.i) : q.lamp < 6))
const own = fs.readdirSync(dir).filter((f) => new RegExp(`^${room}-(stone|plain)\\.[0-9a-f]+\\.glb$`).test(f)).map((f) => stone(path.join(dir, f))), n = own.reduce((s, g) => s + g.faces.length, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3); let o = 0
for (const g of own) for (const v of g.faces) { for (let q = 0; q < 3; q++) { pos[o + q] = g.at[v * 3 + q]; nor[o + q] = g.facing[v * 3 + q] } o += 3 }
const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const bvh = new MeshBVH(geo, { indirect: true }), ray = new THREE.Ray(), a3 = new THREE.Vector3()
const cast = (p, d, far) => { ray.origin.set(...p); ray.direction.copy(a3.set(...d).normalize()); return bvh.raycastFirst(ray, THREE.DoubleSide, 0, far) }
const ROUND = Array.from({ length: 8 }, (_, k) => [Math.cos((k * Math.PI) / 4), Math.sin((k * Math.PI) / 4)]), median = (l) => [...l].sort((a, b) => a - b)[l.length >> 1] ?? 0
/** The light of a bowl of strength 1 on the points of a figure, as light.mjs reckons it. */
const gives = ([x, y, z], pts) => pts.map(([O, N]) => { const e = [x - O[0], y + 0.2 - O[1], z - O[2]], q2 = e[0] ** 2 + e[1] ** 2 + e[2] ** 2, l = Math.sqrt(q2), c = (e[0] * N[0] + e[1] * N[1] + e[2] * N[2]) / l; return c <= 0 || q2 > 12 || cast([0, 1, 2].map((q) => O[q] + N[q] * 0.012), e, l - 0.06) ? 0 : (c / (4 * Math.PI * (q2 + 0.12))) * (1 - q2 / 12) })
/** How much light a figure should have in all: the rooms show the same light differently. */
const GOAL = { hall: 0.022, upper: 0.009 }[room] ?? 0.0125
const bowls = []
for (const f of all) {
  const [cx, cy, cz] = f.c, F = f.F, S = [-F[1], F[0]], floor = cy - f.up, R = Math.max(0.25, Math.min(f.w, f.size) * 0.5), pts = [], who = `${room} ${f.i} ${f.name} at ${f.c.join(', ')} (${f.w.toFixed(2)} wide, ${f.size} high, its middle ${f.up} up)`
  for (let i = 0; i < pos.length; i += 3) { const p = [pos[i], pos[i + 1], pos[i + 2]], m = [nor[i], nor[i + 1], nor[i + 2]]; if (Math.hypot(p[0] - cx, p[1] - cy, p[2] - cz) < R && m[0] * F[0] + m[2] * F[1] > 0.3) pts.push([p, m]) }
  const few = pts.filter((_, i) => i % Math.max(1, Math.floor(pts.length / 60)) === 0), had = few.map(() => 0); for (const b of bowls) gives(b, few).forEach((v, i) => (had[i] += v * b[3])); if (few.length && median(had) > 0.012) { console.log(`SPOT ${who}: the bowl of its neighbour lights it, ${(1000 * median(had)).toFixed(1)}`); continue }
  let best = null, flat = 0; const sides = {}
  for (const side of [-1, 1]) for (let a = 0.12; a < f.w / 2 + 0.9; a += 0.02) for (let d = -0.4; d <= 0.6; d += 0.02) {
    const x = cx + S[0] * a * side + F[0] * d, z = cz + S[1] * a * side + F[1] * d, h = cast([x, cy, z], [0, -1, 0], f.size / 2 + 0.9); if (!h || Math.abs(h.face.normal.y) < 0.9) continue; const y = h.point.y; if (y < floor + 0.35) continue
    if (ROUND.some(([u, v]) => { const q = cast([x + u * 0.09, y + 0.1, z + v * 0.09], [0, -1, 0], 0.2); return !q || Math.abs(q.distance - 0.1) > 0.02 })) continue; flat++
    if (cast([x, y + 0.02, z], [0, 1, 0], 0.5) || [0.05, 0.09, 0.22].some((t) => ROUND.some(([u, v]) => cast([x, y + t, z], [u, 0, v], t > 0.1 ? 0.08 : 0.1)))) continue
    if ([...P.DIYAS, ...bowls].some((b) => Math.hypot(b[0] - x, b[1] - y, b[2] - z) < 0.5) || a < f.w * 0.3) continue
    const m = median(gives([x, y, z], few)), s = Math.min(m, 0.05) * (0.1 + a / f.w) /* bright enough: then the farther to the side the better */; if (!(sides[side] > m)) sides[side] = m; if (!best || s > best.s) best = { s, m, x, y, z, a: a * side, d }
  }
  if (best && best.m * 0.8 < 0.004) { console.log(`SPOT ${who}: a bowl can stand there but hardly lights it, ${(1000 * best.m).toFixed(1)} of strength 1`); continue }
  if (!best) { console.log(`SPOT ${who}: NO PLACE, ${flat} flat ones too near to what is carved, ${few.length} points of it`); continue }
  const goal = GOAL * (0.82 + 0.36 * ((f.i * 0.618) % 1)) /* no two alike; seen, that is 45 to 90 of 255 */, power = Math.min(0.8, Math.max(0.1, (goal - f.lamp / 1000) / best.m)); bowls.push([+best.x.toFixed(2), +best.y.toFixed(3), +best.z.toFixed(2), +power.toFixed(2), room])
  console.log(`SPOT ${who}: bowl at ${bowls.at(-1).slice(0, 3).join(', ')}, ${best.a.toFixed(2)} beside its middle, ${best.d.toFixed(2)} before it, strength ${power.toFixed(2)}, gives it ${(1000 * best.m * power).toFixed(1)}; it had ${f.lamp} (the most of strength 1: left ${(1000 * (sides[-1] ?? 0)).toFixed(0)}, right ${(1000 * (sides[1] ?? 0)).toFixed(0)})`)
}
const to = path.join(import.meta.dirname, '../../src/stone/world/nightbowls.ts'), src = fs.readFileSync(to, 'utf8'); fs.writeFileSync(to, src.replace(/= \[[\s\S]*\]\n$/, () => `= [\n${bowls.map((b) => `  [${b.slice(0, 4).join(', ')}, '${b[4]}'],\n`).join('')}]\n`)); console.log(`SPOT ${room}: ${bowls.length} bowls for ${all.length} figures`)
