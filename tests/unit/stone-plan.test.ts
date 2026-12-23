import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import * as THREE from 'three'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'
import { MeshBVH } from 'three-mesh-bvh'
import { FILM_STOPS as KEYS, filmAt } from '../../src/stone/content/film'
import * as P from '../../src/stone/world/plan'

const STEP = 0.2, key = (i: number, j: number) => i * 10000 + j
const obstacles = P.SLOTS.map((s) => ({ x: s.x, z: s.z, r: s.r * 1.15 }))
/** Everywhere a visitor can walk to from a point, on a 20 cm grid. */
function reach(x: number, z: number) {
  const seen = new Map<number, [number, number]>(), todo: [number, number][] = [[Math.round(x / STEP), Math.round(z / STEP)]]
  while (todo.length) {
    const [i, j] = todo.pop()!, k = key(i, j)
    if (seen.has(k) || !P.MEANT.walkable(i * STEP, j * STEP, obstacles)) continue
    seen.set(k, [i * STEP, j * STEP]); todo.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1])
  }
  return [...seen.values()]
}
const cleft = P.ZONES.find((z) => z.id === 'cleft')!, palace = reach(cleft.arrive[0], cleft.arrive[1]), rimZone = P.ZONES.find((z) => z.id === 'rim')!, rim = reach(rimZone.arrive[0], rimZone.arrive[1])

test('one can walk from the canyon to every room, and the terrace holds together above', () => {
  const got = new Set(palace.map(([x, z]) => P.MEANT.zoneAt(x, z)))
  assert.deepEqual(P.ZONES.map((z) => z.id).filter((z) => z !== 'rim' && !got.has(z)), [])
  assert.ok(rim.length > 500, `terrace ${rim.length} cells`)
})
test('every place to arrive is on walkable floor', () => {
  for (const z of P.ZONES) assert.ok(P.walkable(z.arrive[0], z.arrive[1], z.floor, obstacles), z.id)
})
test('one can stand within reach of every sculpture', () => {
  const far = P.SLOTS.map((s) => [s.id, (s.zone === 'rim' ? rim : palace).reduce((m, [x, z]) => Math.min(m, Math.hypot(x - s.x, z - s.z)), 1e9) - s.r] as const).filter(([, d]) => d > 1.6)
  assert.deepEqual(far, [])
})
test('sculptures do not stand inside one another', () => {
  const bad: string[] = []
  P.SLOTS.forEach((a, i) => P.SLOTS.slice(i + 1).forEach((b) => { if (Math.hypot(a.x - b.x, a.z - b.z) < a.r + b.r) bad.push(`${a.id} ${b.id}`) }))
  assert.deepEqual(bad, [])
})
test('a room lit point by point is all there, as large as its list says', () => {
  const man = JSON.parse(fs.readFileSync('public/world/manifest.json', 'utf8')) as { rooms?: Record<string, { files: { file: string; bytes: number }[]; light: string; lightSmall: string; relief?: string; reliefSmall?: string; repeats: { copies: { file: string }[]; standing: number[][] }[] }> }
  for (const r of Object.values(man.rooms ?? {})) {
    for (const f of r.files) assert.equal(fs.statSync(`public/world/${f.file}`).size, f.bytes, f.file)
    const names = new Set(r.files.map((f) => f.file)); for (const f of [r.light, r.lightSmall, ...(r.relief ? [r.relief, r.reliefSmall!] : []), ...r.repeats.flatMap((k) => k.copies.map((c) => c.file))]) assert.ok(names.has(f), f)
    for (const s of r.repeats.flatMap((k) => k.standing)) assert.ok(s[4] >= 0 && s[4] < 1 && s[5] >= 0 && s[5] < 1, 'every stone that stands many times has its place on the map')
  }
})
test('no room is hidden while it can be seen (SEES, against the real walls)', async () => {
  await MeshoptDecoder.ready
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }), man = JSON.parse(fs.readFileSync('public/world/manifest.json', 'utf8'))
  const pos: number[] = [], idx: number[] = [], own: string[] = []
  for (const [zone, m] of Object.entries<{ file: string; lo: number[]; ext: number }>(man.chunks)) {
    if (zone === 'land' || zone === 'plinth' || !fs.existsSync(`public/world/${m.file}`)) continue
    const doc = await io.read(`public/world/${m.file}`)
    for (const p of doc.getRoot().listMeshes().slice(0, 1).flatMap((x) => x.listPrimitives())) {
      const a = p.getAttribute('POSITION')!, I = p.getIndices()!, base = pos.length / 3, v = [0, 0, 0]
      for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); pos.push(m.lo[0] + v[0] * m.ext, m.lo[1] + v[1] * m.ext, m.lo[2] + v[2] * m.ext) }
      for (let i = 0; i < I.getCount(); i++) idx.push(base + I.getScalar(i)); for (let i = 0; i < I.getCount() / 3; i++) own.push(zone === 'pillars' ? 'hall' : zone.replace('+', '')) // kept in a file of their own, seen with the hall
    }
  }
  assert.ok(idx.length > 1e6, 'the palace was read')
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1))
  const bvh = new MeshBVH(g, { indirect: true } as never), miss = new Map<string, number>(); let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const byZone = new Map<string, [number, number][]>(); for (const c of [...palace, ...rim]) { const z = P.MEANT.zoneAt(c[0], c[1]), l = byZone.get(z); if (l) l.push(c); else byZone.set(z, [c]) }
  const from = new Map<string, string>(), ray = new THREE.Ray(), behind = new Map<string, number>(), n0 = new THREE.Vector3(), at = new THREE.Vector3()
  for (const [zone, cells] of byZone) for (let n = 0; n < 12000; n++) {
    const [x, z] = cells[Math.floor(rnd() * cells.length)], y = rnd() * 1.3 - 0.45, a = rnd() * Math.PI * 2, c = Math.sqrt(Math.max(0, 1 - y * y))
    ray.origin.set(x, P.MEANT.groundY(x, z) + P.EYE, z); ray.direction.set(Math.cos(a) * c, y, Math.sin(a) * c).normalize()
    const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (!h) continue
    const to = own[h.faceIndex!]
    // the renderer draws front faces only, so a surface met from behind is a hole in the palace
    if (n0.copy(h.face!.normal).dot(ray.direction) > 0.02) { at.copy(h.point); const k = `${zone}: ${to} at ${[at.x, at.y, at.z].map((v) => Math.round(v / 3) * 3).join(',')}`; behind.set(k, (behind.get(k) ?? 0) + 1) }
    const gap = P.OPENINGS[zone as P.ZoneId]?.[to as P.ZoneId]; if (gap && !ray.intersectBox(new THREE.Box3(new THREE.Vector3(gap[0], gap[1], gap[2]), new THREE.Vector3(gap[3], gap[4], gap[5])), at)) { const k = `${zone} sees ${to} past its doorway at ${[h.point.x, h.point.y, h.point.z].map((v) => Math.round(v / 2) * 2).join(',')}`; miss.set(k, (miss.get(k) ?? 0) + 1) }
    if (to === 'terrain' || P.SEES[zone as P.ZoneId].includes(to as P.ZoneId)) continue
    const k = `${zone} sees ${to}`; miss.set(k, (miss.get(k) ?? 0) + 1); from.set(k, `from ${[ray.origin.x, ray.origin.y, ray.origin.z].map((v) => v.toFixed(2)).join(', ')} at ${[h.point.x, h.point.y, h.point.z].map((v) => v.toFixed(2)).join(', ')}`)
  }
  assert.deepEqual([...miss].filter(([, n]) => n > 1).map(([k, n]) => [k, n, from.get(k)]), [])
  // the film's camera keeps its distance from every wall, pillar and roof
  const p = new THREE.Vector3(), film = (t: number, v: THREE.Vector3) => { v.fromArray(filmAt(KEYS, t).p); if (v.y < 14) v.y = Math.max(v.y, P.groundY(v.x, v.z, v.y - 0.9) + 0.9) }, near: string[] = []
  for (let t = 0; t <= KEYS[KEYS.length - 1].t; t += 0.25) { film(t, p); const h = bvh.closestPointToPoint(p); if (h && h.distance < 0.5) near.push(`${t}s: ${h.distance.toFixed(2)} m at ${p.toArray().map((v) => v.toFixed(1))}, ${own[h.faceIndex]}`) }
  // and never crosses one
  const a = new THREE.Vector3(), cross: string[] = []; film(0, a)
  for (let t = 0.25; t <= KEYS[KEYS.length - 1].t; t += 0.25) { film(t, p); ray.origin.copy(a); ray.direction.copy(p).sub(a); const d = ray.direction.length(); if (d > 1e-4) { ray.direction.normalize(); const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (h && h.distance < d) cross.push(`${t}s ${own[h.faceIndex!]} at ${h.point.toArray().map((v) => v.toFixed(1))}`) } a.copy(p) }
  assert.deepEqual({ near, cross }, { near: [], cross: [] })
  // slivers and the view out through the carved screens are allowed; scripts/world/check.mjs names the lines behind the rest
  const n = [...behind.values()].reduce((a, b) => a + b, 0), looks = byZone.size * 12000
  assert.ok(n / looks < 0.006, `${n} of ${looks} looks meet the back of a surface`)
})

test('every moment to have again starts on a floor, in the room it is named for', async () => {
  const { MOMENTS } = await import('../../src/stone/world/moments'), plan = await import('../../src/stone/world/plan')
  const room = { pigeons: 'court', nave: 'nave', fall: 'stepwell' } as Record<string, string>
  for (const m of MOMENTS) if (m.at) { assert.ok(plan.walkable(m.at[0], m.at[1], m.at[4]), m.id); assert.equal(plan.zoneAt(m.at[0], m.at[1], m.at[4]), room[m.id]) }
})
