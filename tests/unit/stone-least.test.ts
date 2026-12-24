/**
 * The approved plan (scripts/architecture/design.mjs, docs/architecture/plan.png) is the least the museum has to be: every room, door, stair, balcony,
 * stand and thing to do in it is built, in its place and turned as drawn, and no room is smaller, lower or narrower at its doors. More is welcome.
 * Nothing is due any more: this is the whole plan.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
// @ts-expect-error a plain script, without types
import * as Script from '../../scripts/architecture/design.mjs'
import { outline, type Outline, type Pt } from '../../src/stone/world/outline'
import * as P from '../../src/stone/world/plan'

interface Void { id: string; name: string; poly: Pt[]; hole?: Pt[]; h?: number }
interface Door { a: string; b: string; p: Pt; q: Pt; w: number; h: number; poly: Pt[]; point?: number }
interface Stair { id: string; c: Pt; r: number; y0: number; y1: number }
const D = Script as unknown as { VOIDS: Void[]; DOORS: Door[]; STAIRS: Stair[]; LINKS: [string, string][]; BRIDGE: { w: number; z0: number; z1: number; y0: number; y1: number; ledge: number; piers: number[] }; PLACES: { id: string; zone: string }[]; MORE: { id: string; x: number; z: number; zone: string }[]; STATIONS: { id: string; kind: string }[]; RING: { r0: number; r1: number; up: number; uh: number }; COURT: { wall: number } }

/** Stands that cannot be where they are drawn, and why. */
const ASIDE: Record<string, [number, string]> = { 'upper-3': [4.6, 'drawn before the door of the stair that comes down from the Rim'] }
/** The stands added by the plan, as the museum names them. */
const named = (id: string) => id.replace(/^quarry-(\d)$/, (_, n) => `quarry-${+n + 1}`).replace(/^sky-([ew])(\d)$/, (_, k, n) => `${k === 'e' ? 'dawn' : 'moon'}-${+n + 1}`).replace(/^upper-(\d)$/, (_, n) => `upper-${+n + 1}`)

/** Drawn with a vault or a dome: h is the height of its crown (the Star Chamber: walls of six metres, "dome to 12.6"). */
const STEP = 0.1, VAULTED = new Set(['nave', 'dome', 'star'])
const over = (o: Outline, each: (x: number, z: number) => void) => { const b = o.box; for (let x = b.x0 + STEP / 2; x < b.x1; x += STEP) for (let z = b.z0 + STEP / 2; z < b.z1; z += STEP) if (o.holds(x, z)) each(x, z) }
const drawnRooms: Void[] = [...D.VOIDS, { id: 'upper', name: 'The Upper Walk', poly: D.VOIDS.find((v) => v.id === 'ring')!.poly, hole: D.VOIDS.find((v) => v.id === 'ring')!.hole, h: D.RING.uh }]
const shapeOf = (v: Void): Outline => { const o = outline({ k: 'poly', p: v.poly }); if (!v.hole) return o; const n = outline({ k: 'poly', p: v.hole }); return { ...o, holds: (x, z, m = 0) => o.holds(x, z, m) && !n.holds(x, z, -m) } }

test('no room is smaller or lower than drawn, and each lies where it is drawn', () => {
  const bad: string[] = [], table: string[] = []
  for (const v of drawnRooms) {
    const r = P.LAYOUT.rooms.find((q) => q.id === v.id)
    if (!r) { bad.push(`${v.id} is missing`); continue }
    const want = shapeOf(v), built = outline(v.id === 'cleft' ? r.drawn! : r.shape) /* its first metres lie before the mountain */, top = (x: number, z: number) => (r.h === undefined ? Infinity : r.id === 'hall' ? P.hallTop(x, z) : ['workshop', 'bazaar', 'nave', 'dome', 'star'].includes(r.id) ? r.clear!(x, z) + (r.id === 'nave' ? 0.4 : 0) /* what flying keeps from the vault */ : r.h)
    // the mouth of the cleft and its last metres under the Ambulatory belong to the door there
    let area = 0, lost = 0, low = 0, crown = 0, vol = 0; const joins = P.MUSEUM.spaces.filter((s) => s.kind === 'door' && s.id.includes(v.id))
    over(want, (x, z) => { area++; if (!built.holds(x, z, -0.05) && !(v.id === 'cleft' && joins.some((s) => s.out.holds(x, z, -0.6)))) lost++; if (v.h && !VAULTED.has(v.id) && top(x, z) < v.h - 0.05) low++ })
    let has = 0; over(built, (x, z) => { has++; if (r.h !== undefined) { const h = top(x, z); vol += h; crown = Math.max(crown, h) } })
    const k = STEP * STEP, a = area * k, b = has * k, full = v.h && !VAULTED.has(v.id) ? a * v.h : 0
    table.push(`${v.name.padEnd(24)} floor ${a.toFixed(0).padStart(5)} drawn ${b.toFixed(0).padStart(5)} built   height ${v.h ? v.h.toFixed(1).padStart(5) : ' open'} drawn ${r.h === undefined ? ' open' : crown.toFixed(1).padStart(5)} built at its highest   ${full ? `volume ${full.toFixed(0)} drawn, ${(vol * k).toFixed(0)} built` : ''}`)
    if (lost * k > a * 0.004) bad.push(`${v.id}: ${(lost * k).toFixed(1)} m² of its drawn floor are rock`)
    if (v.id !== 'cleft' && b < a * 0.996) bad.push(`${v.id}: ${b.toFixed(0)} m², drawn ${a.toFixed(0)}`)
    if (low) bad.push(`${v.id}: lower than ${v.h} m over ${(low * k).toFixed(1)} m²`); if (v.h && crown < v.h - 0.15) bad.push(`${v.id}: ${crown.toFixed(1)} m high, drawn ${v.h}`)
    if (full && vol * k < full * 0.996) bad.push(`${v.id}: ${(vol * k).toFixed(0)} m³, drawn ${full.toFixed(0)}`)
  }
  console.log(table.join('\n')); assert.equal(P.COURT.wall, D.COURT.wall); assert.deepEqual(bad, [])
})

test('every door, stair, balcony and bridge of the plan is there, as wide and as high as drawn', () => {
  const bad: string[] = [], off = (d: Door, m: Pt) => { const l = Math.hypot(d.q[0] - d.p[0], d.q[1] - d.p[1]), u = [(d.q[0] - d.p[0]) / l, (d.q[1] - d.p[1]) / l], a = m[0] - (d.p[0] + d.q[0]) / 2, b = m[1] - (d.p[1] + d.q[1]) / 2; return [Math.abs(a * u[1] - b * u[0]), Math.abs(a * u[0] + b * u[1])] }
  for (const d of D.DOORS) {
    const found = P.LAYOUT.doors.find((q) => [q.a, q.b].sort().join() === [d.a, d.b].sort().join() && (() => { const [side, along] = off(d, [(q.p[0] + q.q[0]) / 2, (q.p[1] + q.q[1]) / 2]); return side < 0.6 && along < 3 })())
    if (!found) bad.push(`no door ${d.a} to ${d.b}${d.point === undefined ? '' : ` at ${d.point}`}`)
    else { if (found.w < d.w - 0.05) bad.push(`${d.a} to ${d.b}: ${found.w} m wide, drawn ${d.w}`); const roof = Math.min(d.h, ...drawnRooms.filter((v) => [d.a, d.b].includes(v.id) && v.h).map((v) => v.h!)); if ((found.h ?? 0) < roof - 0.05) bad.push(`${d.a} to ${d.b}: ${found.h} m high, drawn ${roof}`) }
  }
  for (const s of D.STAIRS) { const b = P.STAIRS.find((q) => q.id === s.id); if (!b) bad.push(`no stair ${s.id}`); else if (Math.hypot(b.c[0] - s.c[0], b.c[1] - s.c[1]) > 0.05 || b.r < s.r - 0.05 || Math.abs(b.y0 - s.y0) > 0.05 || Math.abs(b.y1 - s.y1) > 0.05) bad.push(`stair ${s.id} differs`) }
  // the balconies: every point of the star but the two with the map and the partners' slab, no floor less than drawn
  const upper = P.LAYOUT.rooms.filter((r) => r.zone === 'upper').map((r) => outline(r.shape)), points = P.LAYOUT.rooms.filter((r) => r.id.startsWith('balcony-')).map((r) => +r.id.slice(8)); assert.equal(points.length, 14)
  for (const az of points) { const g = az % 90 === 0; for (let r = g ? 38.7 : 40.05; r < 44; r += 0.1) for (let q = g ? -2.45 : -1.45; q < (g ? 2.5 : 1.5); q += 0.1) { const a = (az * Math.PI) / 180, x = P.C1[0] + r * Math.sin(a) + q * Math.cos(a), z = P.C1[1] - r * Math.cos(a) + q * Math.sin(a), court = !outline({ k: 'star', c: P.C1, r: P.COURT.r, turns: P.COURT.turns }).holds(x, z); if (!upper.some((o) => o.holds(x, z)) && court) { bad.push(`balcony ${az} lacks floor`); r = 99; break } } }
  const B = D.BRIDGE; assert.deepEqual([P.BRIDGE.w, P.BRIDGE.y0, P.BRIDGE.y1, P.BRIDGE.ledge, [...P.BRIDGE.piers].sort()], [B.w, B.y0, B.y1, B.ledge, [...B.piers].sort()])
  for (const [a, b] of D.LINKS) if (!P.LAYOUT.stairs!.some((s) => [s.a, s.b].sort().join() === [a, b].sort().join()) && !P.LAYOUT.doors.some((d) => [d.a, d.b].map((r) => (r.startsWith('balcony') ? 'upper' : r)).sort().join() === [a, b].sort().join())) bad.push(`${a} does not lead to ${b}`)
  assert.deepEqual(bad, [])
})

test('all 161 stands, the new ones, and everything to do, to hear and to find', async () => {
  const [{ MOMENTS }, { MARKS }] = await Promise.all([import('../../src/stone/world/moments'), import('../../src/stone/world/marks')]), was = JSON.parse(fs.readFileSync('scripts/architecture/before.json', 'utf8')), bad: string[] = []
  assert.equal(D.PLACES.length, 161); for (const s of D.PLACES) if (!P.SLOT_BY_ID[s.id]) bad.push(`no stand ${s.id}`)
  for (const s of D.STATIONS) if (P.STATION_BY_ID[s.id]?.kind !== s.kind) bad.push(`no ${s.id}`)
  assert.equal(D.MORE.length, 29)
  for (const s of D.MORE) {
    const mine = P.SLOT_BY_ID[named(s.id)]
    const d = mine ? Math.hypot(mine.x - s.x, mine.z - s.z) : Infinity; if (d > (ASIDE[s.id]?.[0] ?? 0.05)) bad.push(`${s.id}: ${d.toFixed(2)} m from its place`)
  }
  assert.equal(P.RELIEFS.length, 16); assert.equal(P.COURT_FALLS.length, 2); assert.ok(P.FALL.half * 2 >= 13); assert.ok(P.POOLS.length >= was.pools?.length || P.POOLS.length >= 4)
  assert.ok(MOMENTS.length >= was.moments.length && MARKS.length >= 12); assert.equal(P.STATIONS.filter((s) => s.kind === 'game').length, 5); assert.equal(P.STATIONS.filter((s) => s.kind === 'making').length, 6)
  for (const id of ['basin', 'dawn', 'moon', 'channel', 'lotus']) if (!P.WATERS.some((w) => w.id === id)) bad.push(`no water ${id}`)
  assert.deepEqual(bad, [])
})

test('the open courts keep 1.2 metres of rock to every room and way but their own doors, and those reach the rooms', () => {
  const bad: string[] = []
  for (const id of ['quarry', 'lotus', 'dawn', 'moon']) {
    const v = D.VOIDS.find((q) => q.id === id)!, o = outline({ k: 'poly', p: v.poly }), least = new Map<string, number>()
    for (const s of P.MUSEUM.spaces) { if (s.id === id || s.id === 'flight' || (s.kind === 'door' && s.id.split('-').includes(id)) || s.id.startsWith('rim')) continue; const b = s.out.box; if (b.x0 > o.box.x1 + 2 || b.x1 < o.box.x0 - 2 || b.z0 > o.box.z1 + 2 || b.z1 < o.box.z0 - 2) continue; for (let x = b.x0 - 1.3; x <= b.x1 + 1.3; x += 0.1) for (let z = b.z0 - 1.3; z <= b.z1 + 1.3; z += 0.1) if (o.holds(x, z)) { const d = -s.out.depth(x, z); if (d < (least.get(s.id) ?? 1.2)) least.set(s.id, d) } }
    for (const [s, d] of least) bad.push(`${id} and ${s}: ${d.toFixed(2)} m`)
    for (const d of D.DOORS.filter((q) => [q.a, q.b].includes(id))) { const other = d.a === id ? d.b : d.a, r = P.LAYOUT.rooms.find((q) => q.id === other); if (!r) { bad.push(`no ${other}`); continue } const end = d.a === id ? d.q : d.p; if (!outline(r.shape).holds(...end)) bad.push(`the door from ${other} to ${id} ends in the rock`); for (const s of [...P.SLOTS, ...P.STATIONS]) if (s.zone === r.zone && outline({ k: 'poly', p: d.poly }).holds(s.x, s.z, -s.r)) bad.push(`${s.id} stands in the door to ${id}`) }
  }
  assert.deepEqual(bad, [])
})

test('ten loops and no dead end: two rooms joined count once, a cell is an alcove, the court’s balconies are the walk they belong to', () => {
  const one = (id: string) => (id.startsWith('balcony') ? 'upper' : id === 'terrace' || id === 'bridge' ? 'sanctum' : id === 'rim-lookout' ? 'rim' : id), V = [...new Set(P.LAYOUT.rooms.filter((r) => !r.within || r.id === 'ledge' || r.id === 'sanctum').map((r) => one(r.id)))], ways = [...P.LAYOUT.doors, ...P.LAYOUT.stairs!, { a: 'ledge', b: 'stepwell' } /* the dive */].map((d) => [one(d.a), one(d.b)].sort().join()).filter((e) => e.split(',')[0] !== e.split(',')[1]), E = new Set(ways)
  const all = [...E].map((e) => e.split(',')), degree = (id: string) => ways.filter((e) => e.split(',').includes(id)).length, loops = all.length - V.length + 1
  const reached = new Set(['cleft']); for (let more = true; more; ) { more = false; for (const [a, b] of all) if (reached.has(a) !== reached.has(b)) { reached.add(a).add(b); more = true } }
  console.log(`${V.length} spaces, ${all.length} joins, ${loops} loops`); assert.deepEqual(V.filter((v) => !reached.has(v)), [])
  assert.ok(loops >= 10, `${loops} loops`); assert.deepEqual(V.filter((v) => degree(v) < 2 && !v.startsWith('cell') && v !== 'cleft'), [])
})
