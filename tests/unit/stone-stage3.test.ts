/** The court's plan (docs/ARCHITECTURE.md, stage 3) against the museum of the day before (scripts/architecture/plan-before.ts, before.json): it holds, nothing is lost, and everything stands where the approved plan puts it. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
// @ts-expect-error a plain script, without types
import * as Script from '../../scripts/architecture/design.mjs'
import * as Old from '../../scripts/architecture/plan-before'
import { CARVED, geometry, palace, stone } from './stone'
import { Collider } from '../../src/stone/world/collide'
import { standUnder } from '../../src/stone/content/fit'
import { bundledContent } from '../../src/stone/content/seed'
import { INDIA_BOUNDS } from '../../src/stone/world/indiaGeometry'
import { faults, type Stood } from '../../src/stone/world/layout-check'
import { FACES, LAND, MAP, PARTNERS, project } from '../../src/stone/world/atlas'
import { bedOf } from '../../src/stone/world/beds'
import { readPose, written } from '../../src/stone/world/before'
import { outline } from '../../src/stone/world/outline'
import * as P from '../../src/stone/world/plan'
import { SIGNS } from '../../src/stone/world/signs'
import { rounds } from '../../src/stone/world/stand'
import { placesOf } from '../../src/stone/world/twins'

type Spot = { id: string; x: number; z: number; yaw: number }
const D = Script as unknown as { PLACES: Spot[]; STATIONS: Spot[] }, was = JSON.parse(fs.readFileSync('scripts/architecture/before.json', 'utf8'))
const shown = bundledContent().pieces, on = new Map(shown.flatMap((p) => placesOf(p, shown).map((s) => [s.id, rounds(s, standUnder(p, s))] as const)))
const STANDS: Stood[] = [
  // works on one bed are one stand: the bed keeps its distances like any other
  ...P.SHARED.map(({ ids, rounds }) => { const s = P.SLOT_BY_ID[ids[0]]; return { id: ids.join('+'), x: s.x, z: s.z, r: s.r, zone: s.zone, y: P.groundY(s.x, s.z, s.y), rounds } }),
  ...P.SLOTS.filter((s) => !P.SHARED.some((b) => b.ids.includes(s.id))).map((s) => ({ id: s.id, x: s.x, z: s.z, r: s.r, zone: s.zone, y: P.groundY(s.x, s.z, s.y), rounds: on.get(s.id) })),
  ...P.STATIONS.map((s) => ({ id: s.id, x: s.x, z: s.z, r: s.r, zone: s.zone, y: s.y })),
  ...P.BENCHES.map((b) => ({ id: `bench ${b.id}`, x: b.x, z: b.z, r: P.BENCH.deep, zone: b.zone, y: b.y, rounds: [-1, 0, 1].map((k) => { const a = (b.yaw * Math.PI) / 180, l = k * (b.along - P.BENCH.deep); return { x: b.x + Math.cos(a) * l, z: b.z + Math.sin(a) * l, r: P.BENCH.deep * 1.15 } }) })),
]
export const DOOR = (([x, z]) => ({ x, y: P.MEANT.groundY(x, z), z }))(P.ZONES[0].arrive)

test('the plan holds: rock between the rooms, every door at its rooms, every floor and every work within reach', () => {
  // these two keep the distance they had before: nobody walks between them, both have their backs to the wall
  assert.deepEqual(faults(P.MUSEUM, { from: DOOR, stands: STANDS }), ['nave-s3 and nave-s7 stand too close'])
})

test('no work, bench or demonstration stands in a pillar, in the water, before a door or in the footing of a wall', () => {
  const bad: string[] = [], rooms = P.LAYOUT.rooms.map((r) => ({ r, out: outline(r.shape) })), doors = P.MUSEUM.spaces.filter((s) => s.kind === 'door').map((s) => ({ s, y: s.out.shape.k === 'strip' ? s.floors(...s.out.shape.p)[0] : 0 }))
  const solids = P.LAYOUT.solids!.map((s) => ({ s, out: outline(s.shape), but: (s.but ?? []).map(([q]) => outline(q)) })), own = (id: string, x: number, z: number) => Math.hypot(x - (STANDS.find((s) => s.id === id)!.x), z - STANDS.find((s) => s.id === id)!.z)
  for (const s of STANDS) for (const o of (s.rounds ?? [{ x: s.x, z: s.z, r: s.r * 1.15 }]).map((o) => ({ ...o, r: o.r / 1.15 }))) {
    const homes = rooms.filter(({ r, out }) => r.zone === s.zone && out.holds(o.x, o.z)).map(({ r }) => r.id)
    for (const q of solids) if ((q.s.in ? homes.some((h) => [q.s.in!].flat().includes(h)) : s.y === 0) && !q.but.some((b) => b.holds(o.x, o.z)) && q.out.depth(o.x, o.z) > -o.r && !(own(s.id, ...middle(q.s.shape)) < 0.05)) bad.push(`${s.id} in a solid at ${middle(q.s.shape).map((v) => v.toFixed(1))}`)
    for (const { s: d, y } of doors) if (Math.abs(y - s.y!) < 2 && d.out.holds(o.x, o.z, -o.r)) bad.push(`${s.id} in the door ${d.id}`)
  }
  for (const p of shown) for (const s of placesOf(p, shown).filter((q) => !bedOf(q.id))) {
    const st = standUnder(p, s), a = ((180 - s.yaw) * Math.PI) / 180; let least = 9
    for (const u of [-1, -0.5, 0, 0.5, 1]) for (const v of [-1, 1]) { const x = u * st.along * 1.09, z = v * st.across * 1.09, X = s.x + x * Math.cos(a) + z * Math.sin(a), Z = s.z - x * Math.sin(a) + z * Math.cos(a); least = Math.min(least, Math.max(...rooms.filter(({ r }) => r.zone === s.zone).map(({ out }) => out.depth(X, Z)))) }
    if (least < 0.15) bad.push(`${p.id} in ${s.id} stands ${least.toFixed(2)} m from the wall`)
  }
  assert.deepEqual([...new Set(bad)], [])
})
const middle = (s: Parameters<typeof outline>[0]): [number, number] => { const b = outline(s).box; return [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2] }

test('inside every room, on its floor, one is in that room', () => {
  const bad = new Map<string, number>()
  for (const r of P.LAYOUT.rooms) { const o = outline(r.shape), { x0, x1, z0, z1 } = o.box, inner = P.LAYOUT.rooms.filter((q) => q.within === r.id && (q.level ?? '') === (r.level ?? '')).map((q) => outline(q.shape))
    for (let x = x0 + 0.21; x < x1; x += 0.7) for (let z = z0 + 0.17; z < z1; z += 0.7) if (o.holds(x, z, 0.05) && !inner.some((q) => q.holds(x, z))) { const y = typeof r.y === 'function' ? r.y(x, z) : (r.y ?? 0), free = P.walkable(x, z, y), got = P.zoneAt(x, z, y + 0.1), way = P.MUSEUM.spaces.some((s) => s.kind !== 'room' && s.out.holds(x, z)); if (free && got !== r.zone && !way) bad.set(`${r.id} is taken for ${got}`, (bad.get(`${r.id} is taken for ${got}`) ?? 0) + 1); if (free && !way && Math.abs(P.groundY(x, z, y) - y) > 0.01) bad.set(`${r.id} has another floor`, (bad.get(`${r.id} has another floor`) ?? 0) + 1) } }
  assert.deepEqual([...bad], [])
})

test('every stand and every thing to do has the place the approved plan gives it', () => {
  const off = (l: readonly Spot[], of: Record<string, Spot>) => l.flatMap((s) => { const n = of[s.id], d = Math.hypot(n.x - s.x, n.z - s.z), turn = Math.abs(((n.yaw - s.yaw + 540) % 360) - 180); return d > 0.3 || (turn > 0.5 && !P.STATION_BY_ID[s.id]) ? [`${s.id}: ${d.toFixed(2)} m, ${turn.toFixed(0)} degrees`] : [] })
  assert.deepEqual([...off(D.PLACES, P.SLOT_BY_ID as Record<string, Spot>), ...off(D.STATIONS, P.STATION_BY_ID)], [])
  // what is worked at in the turned rooms is turned with them: one stands before it with one's back to the middle of the room
  for (const s of P.STATIONS.filter((q) => q.kind === 'making')) { const w = Old.STATION_BY_ID[s.id]; assert.ok(Math.abs(((s.yaw - w.yaw - 35 + 540) % 360) - 180) < 0.01, s.id) }
})

test('nothing of the museum before is lost', async () => {
  const [{ STOPS }, { FRAMES }, { MOMENTS }, { MARKS }, { BEASTS }, { PIECES }, { MOTIF }, { PERCHES }, { FILM_STOPS }] = await Promise.all([import('../../src/stone/tour/stops'), import('../../src/stone/world/frames'), import('../../src/stone/world/moments'), import('../../src/stone/world/marks'), import('../../src/stone/trail/beasts'), import('../../src/stone/world/collection'), import('../../src/stone/ui/seals'), import('../../src/stone/aloft/perch'), import('../../src/stone/content/film')])
  const gone = (what: string, before: readonly unknown[], now: readonly unknown[]) => before.map((v) => JSON.stringify(v)).filter((v) => !now.some((n) => JSON.stringify(n) === v)).map((v) => `${what} ${v}`)
  assert.deepEqual([
    ...gone('zone', was.zones, P.ZONES.map((z) => z.id)), ...gone('stop', was.tour, STOPS), ...gone('frame', was.frames, FRAMES.map((f) => f.id)), ...gone('moment', was.moments, MOMENTS.map((m) => m.id)), ...gone('beast', was.beasts, BEASTS), ...gone('work', was.works, PIECES.map((p) => [p.id, p.slot])), ...gone('seal', was.seals, Object.keys(MOTIF)), ...gone('perch', was.perches, PERCHES.map((p) => p.id)),
    ...gone('mark', was.marks, MARKS.map((m) => [m.id, P.zoneIn(...m.at), !!m.wet])), ...gone('line', was.film.filter((k: { say?: string }) => k.say && !/^Thirteen/.test(k.say)).map((k: { say: string }) => k.say), FILM_STOPS.map((k) => k.say)),
    // the works of the cloister stand in the gallery that took its place; every other in the room it was in, on the stand it had
    ...gone('stand', Old.SLOTS.map((s) => [s.id, s.id.startsWith('cloister') ? 'ring' : s.zone, s.stand, s.y, s.r]), P.SLOTS.map((s) => [s.id, s.zone, s.stand, s.y, s.r])),
    ...gone('station', Old.STATIONS.map((s) => [s.id, s.kind, s.zone, s.r, s.name, s.line]), P.STATIONS.map((s) => [s.id, s.kind, s.zone, s.r, s.name, s.line])),
    ...gone('water', Old.POOLS.map((p) => [p.id, p.y, p.bed]), P.POOLS.map((p) => [p.id, p.y, p.bed])),
  ], [])
  // lamps by room, each as strong as it was or stronger, the cloister's with the ring
  const lamps = (p: typeof Old | typeof P) => p.LAMPS.reduce<Record<string, number[]>>((n, l) => { const z = p.zoneUnder(l.p[0], l.p[2], l.p[1]), k = `${z === 'court' && l.power === 16 ? 'ring' : z}${l.hang ? ' hanging' : ''}`; n[k] = [...(n[k] ?? []), l.power].sort((a, b) => b - a); return n }, {}), now = lamps(P)
  assert.deepEqual(Object.entries(lamps(Old)).filter(([k, n]) => !n.every((w, i) => (now[k]?.[i] ?? 0) >= w)), [])
  for (const k of ['PILLARS', 'NAVE_COLS', 'BLOCKS', 'COURT_FALLS', 'PORTAL', 'RELIEFS', 'TIERS'] as const) assert.equal(P[k].length, Old[k].length, k)
  assert.equal(P.HALL.wells.length, Old.HALL.wells.length); assert.equal(P.JALI.z.length, Old.JALI.z.length); assert.ok(P.JALIS.length >= 2 * Old.JALI.z.length); assert.ok(P.DIYAS.length >= Old.DIYAS.length && P.CLOISTER.length >= Old.CLOISTER.length)
  assert.deepEqual([P.SUN_DAY, P.SUN_GOLD, P.NAVE_BEAM, P.EYE, P.RELIEFS, P.RIM.y], [Old.SUN_DAY, Old.SUN_GOLD, Old.NAVE_BEAM, Old.EYE, Old.RELIEFS, Old.RIM.y])
})

test('India, the institute and the partners hang on whole walls', () => {
  const doors = P.MUSEUM.spaces.filter((q) => q.kind === 'door'), court = outline(P.LAYOUT.rooms.find((r) => r.id === 'court')!.shape)
  for (const [name, m, face] of [['map', MAP, FACES[0]], ['partners', PARTNERS, FACES[1]]] as const) {
    assert.ok(face.level < 0.01, `${name}: its wall runs straight east and west`); assert.ok(face.w > m.w + 0.3, `${name}: ${m.w} m on a wall of ${face.w.toFixed(2)}`); assert.ok(m.bottom + m.h < P.COURT.wall)
    for (let k = -10; k <= 10; k++) {
      const x = m.x + (k / 20) * m.w; assert.ok(court.holds(x, m.z, 0.05), `${name} is in the rock at ${x}`); assert.ok(!court.holds(x, face.z + 0.05), `${name} has no wall behind it at ${x}`)
      for (let z = face.z - 0.4; z < face.z + 0.6; z += 0.1) assert.ok(!doors.some((q) => q.out.holds(x, z)), `a door goes through the ${name}`)
    }
  }
  // the land keeps its shape: a degree is as long in the hall of today as it was, and all of it is on the plate
  for (const [lon, lat] of [[INDIA_BOUNDS.minLongitude, INDIA_BOUNDS.minLatitude], [INDIA_BOUNDS.maxLongitude, INDIA_BOUNDS.maxLatitude]]) { const [x, y] = project(lon, lat); assert.ok(Math.abs(x) < MAP.w / 2 && Math.abs(y) < MAP.h / 2) }
  assert.deepEqual([MAP.w, MAP.h, PARTNERS.w, PARTNERS.h], [8.4, 5.34, 2.2, 3.67]); assert.ok(LAND.metresPerDegree > 0.15)
})

test('a link from before leads to the same room, and a new one to its own floor', () => {
  const bad: string[] = [], to = (zone: string, id = '') => (id.startsWith('cloister') ? 'ring' : zone), ask = (what: string, x: number, z: number, yaw: number, zone: string) => { const at = readPose([x, z, yaw, 0]); if (!at) bad.push(`${what}: nowhere`); else if (P.zoneAt(at[0], at[1], at[4]) !== zone || !P.walkable(at[0], at[1], at[4])) bad.push(`${what}: ${P.zoneAt(at[0], at[1], at[4])}, not ${zone}`) }
  for (const z of Old.ZONES) if (z.id !== 'rim') ask(z.id, ...z.arrive, z.id)
  for (const s of Old.SLOTS) { const a = (s.yaw * Math.PI) / 180, d = s.r + 1.6; if (Old.MEANT.walkable(s.x + Math.sin(a) * d, s.z - Math.cos(a) * d)) ask(s.id, s.x + Math.sin(a) * d, s.z - Math.cos(a) * d, s.yaw + 180, to(s.zone, s.id)) }
  assert.deepEqual(bad, []); assert.equal(readPose([400, 400, 0]), null)
  for (const z of P.ZONES) { const p = written([z.arrive[0], z.arrive[1], 0, 0, z.floor]); assert.equal(p.length, 5); const q = readPose(p)!; assert.equal(P.zoneAt(q[0], q[1], q[4]), z.id) }
})

test('beside every door and stair a sign says where it leads', () => {
  const want = new Set(P.LAYOUT.doors.flatMap((d) => { const a = P.LAYOUT.rooms.find((r) => r.id === d.a)!, b = P.LAYOUT.rooms.find((r) => r.id === d.b)!; return a.zone === b.zone ? [] : [`${a.zone} to ${b.zone}`, `${b.zone} to ${a.zone}`] })), have = new Set(SIGNS.map((s) => `${s.zone} to ${s.to}`))
  assert.deepEqual([...want].filter((w) => !have.has(w)), [])
  assert.deepEqual(P.STAIRS.flatMap((s) => [`${s.id}.foot`, `${s.id}.head`]).filter((id) => !SIGNS.some((s) => s.id === id)), [])
  const bad: string[] = []; for (const s of SIGNS) { const a = (s.yaw * Math.PI) / 180, x = s.x + Math.sin(a) * 0.5, z = s.z - Math.cos(a) * 0.5; if (P.zoneAt(x, z, s.y) !== s.zone) bad.push(`${s.id} faces ${P.zoneAt(x, z, s.y)}`); for (const q of STANDS) if (Math.abs(q.y! - (s.y - 1.6)) < 2 && Math.hypot(q.x - s.x, q.z - s.z) < q.r + 0.4) bad.push(`${s.id} behind ${q.id}`) }
  for (const [i, a] of SIGNS.entries()) for (const b of SIGNS.slice(i + 1)) if (Math.hypot(a.x - b.x, a.z - b.z) < 0.9 && Math.abs(a.y - b.y) < 1) bad.push(`${a.id} on ${b.id}`)
  assert.deepEqual(bad, [])
})

test('the mountain lies two metres thick and more over every roof', () => {
  // a room open to the sky may have a roof over a part of it: the cloister, the niche of the Colossus
  const open = P.LAYOUT.rooms.filter((r) => r.h === undefined).map((r) => ({ out: outline(r.shape), under: r.roof && outline(r.roof.over) })), thin: string[] = [], asked: Record<string, number> = {}
  for (const s of P.MUSEUM.spaces) {
    const room = P.LAYOUT.rooms.find((r) => r.id === s.id), part = room?.roof && outline(room.roof.over), h = s.kind === 'door' ? s.h : (room?.h ?? room?.roof?.h); if (!h || !Number.isFinite(h)) continue
    const b = s.out.box; let least = Infinity, at = ''
    for (let x = b.x0; x <= b.x1; x += 0.5) for (let z = b.z0; z <= b.z1; z += 0.5) {
      if (!s.out.holds(x, z) || (part && !part.holds(x, z)) || open.some((o) => o.out.holds(x, z) && !o.under?.holds(x, z))) continue; asked[s.id] = (asked[s.id] ?? 0) + 1
      const top = s.floors(x, z)[0] + (part ? h : room?.clear?.(x, z) ?? h), over = P.mountainY(x, z) - top; if (over < least) { least = over; at = `${x.toFixed(1)}, ${z.toFixed(1)}` }
    }
    if (least < 2) thin.push(`${s.id}: ${least.toFixed(2)} m at ${at}`)
  }
  assert.deepEqual(thin, []); assert.ok(asked.stepwell > 1000 && asked.colossus > 100 && asked.hall > 4000, JSON.stringify(asked))
})

// the floor one sees; what is walked on is crossed on foot in stone-slits.test.ts
test('there is stone under every floor of the plan, on every storey', async () => {
  const c = CARVED ? new Collider(new MeshBVH(geometry(await palace()))) : await stone(), holes: string[] = [], open: string[] = [], o = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0)
  const lacks = (x: number, g: number, z: number) => 1.4 - c.cast(o.set(x, g + 1.4, z), down, 6) < -0.32
  for (let x = P.REACH.x0; x <= P.REACH.x1; x += 0.7) for (let z = P.REACH.z0; z <= P.REACH.z1; z += 0.7) for (const g of P.floorsAt(x, z)) {
    const f = c.floor(x, g + 1.4, z, 3); if (Math.abs(f - g) < 0.32) continue
    const at = `${P.zoneAt(x, z, g + 1)} ${x.toFixed(1)}, ${g.toFixed(1)}, ${z.toFixed(1)}: ${f.toFixed(2)}`; holes.push(at)
    // how wide it is open there, in the narrowest of twelve directions
    if (lacks(x, g, z)) { let least = 1; for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 12; let w = 0; for (const s of [1, -1]) for (let r = 0.0005; r < 0.5 && lacks(x + s * r * Math.sin(a), g, z + s * r * Math.cos(a)); r += 0.0005) w += 0.0005; least = Math.min(least, w) } if (least >= 0.002) open.push(`${at}, open ${(least * 1000).toFixed(1)} mm`) }
  }
  assert.deepEqual(open, []) // never, whatever is written down
  // edges of steps, chips, boulders and hairs under 2 mm of the last bake, measured one by one: one more is a fault
  const known = new Set<string>(CARVED ? JSON.parse(fs.readFileSync('tests/unit/floor-edges.json', 'utf8')) : []); assert.deepEqual(holes.filter((h) => !known.has(h)), [])
})
