import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { FILM_STOPS as KEYS, filmAt } from '../../src/stone/content/film'
import { flood, type Place } from '../../src/stone/world/layout'
import * as P from '../../src/stone/world/plan'
import { geometry, palace } from './stone'

const STEP = 0.2
const obstacles = P.SLOTS.map((s) => ({ x: s.x, z: s.z, r: s.r * 1.15, y0: P.groundY(s.x, s.z, s.y) - 0.2, y1: s.y + 2 }))
/** Everywhere a visitor can walk to from the canyon, up the stairs too, on a 20 cm grid. */
const cleft = P.ZONES.find((z) => z.id === 'cleft')!, walked = flood(P.MUSEUM, [{ x: cleft.arrive[0], y: cleft.floor, z: cleft.arrive[1] }], STEP, obstacles).places

test('one can walk from the canyon to every room and every floor', () => {
  const got = new Set(walked.map((p) => P.zoneAt(p.x, p.z, p.y))); assert.deepEqual(P.ZONES.map((z) => z.id).filter((z) => !got.has(z)), [])
})
test('every place to arrive is on walkable floor', () => {
  for (const z of P.ZONES) assert.ok(P.walkable(z.arrive[0], z.arrive[1], z.floor, obstacles), z.id)
})
test('one can stand within reach of every sculpture', () => {
  const far = P.SLOTS.map((s) => [s.id, walked.reduce((m, p) => (Math.abs(p.y - P.groundY(s.x, s.z, s.y)) < 1 ? Math.min(m, Math.hypot(p.x - s.x, p.z - s.z)) : m), 1e9) - s.r] as const).filter(([, d]) => d > 1.6)
  assert.deepEqual(far, [])
})
test('sculptures do not stand inside one another', () => {
  const bad: string[] = []
  P.SLOTS.forEach((a, i) => P.SLOTS.slice(i + 1).forEach((b) => { if (Math.abs(a.y - b.y) < 4 && Math.hypot(a.x - b.x, a.z - b.z) < a.r + b.r && !P.SHARED.some((q) => q.ids.includes(a.id) && q.ids.includes(b.id))) bad.push(`${a.id} ${b.id}`) }))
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
  const { pos, idx, own } = await palace()
  assert.ok(idx.length > 1e6, 'the palace was read')
  const bvh = new MeshBVH(geometry({ pos, idx, own }), { indirect: true } as never), miss = new Map<string, number>(); let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647)
  const byZone = new Map<string, Place[]>(); for (const c of walked) { const z = P.zoneAt(c.x, c.z, c.y), l = byZone.get(z); if (l) l.push(c); else byZone.set(z, [c]) }
  const from = new Map<string, string>(), ray = new THREE.Ray(), behind = new Map<string, number>(), n0 = new THREE.Vector3(), at = new THREE.Vector3()
  for (const [zone, cells] of byZone) for (let n = 0; n < 12000; n++) {
    const { x, y: foot, z } = cells[Math.floor(rnd() * cells.length)], y = rnd() * 1.3 - 0.45, a = rnd() * Math.PI * 2, c = Math.sqrt(Math.max(0, 1 - y * y))
    ray.origin.set(x, foot + P.EYE, z); ray.direction.set(Math.cos(a) * c, y, Math.sin(a) * c).normalize()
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
  const room = { pigeons: 'court', nave: 'nave', fall: 'stepwell', dive: 'stepwell', colossus: 'colossus' } as Record<string, string>
  for (const m of MOMENTS) if (m.at) { assert.ok(plan.walkable(m.at[0], m.at[1], m.at[4]), m.id); assert.equal(plan.zoneAt(m.at[0], m.at[1], m.at[4]), room[m.id]) }
})
