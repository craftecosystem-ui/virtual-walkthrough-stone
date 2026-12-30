/**
 * Floors over one another. Every question put to the plan comes with a height: TypeScript refuses a caller without one, and here the scripts,
 * which it does not read, are read. Then the things that ask are tried where two and three floors lie over one spot.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import * as THREE from 'three'
import type { Engine } from '../../src/stone/engine/engine'
import { aimAt } from '../../src/stone/engine/walkto'
import { by, Lead } from '../../src/stone/tour/lead'
import { drawPlan, GROUND, sheetFinder } from '../../src/stone/ui/plan2d'
import { alongside, beside } from '../../src/stone/world/along'
import { arrival, before, readPose, written } from '../../src/stone/world/before'
import { Body, REST } from '../../src/stone/world/body'
import { MARKS } from '../../src/stone/world/marks'
import { MOMENTS } from '../../src/stone/world/moments'
import { faults } from '../../src/stone/world/layout-check'
import { turning, type Place } from '../../src/stone/world/layout'
import * as P from '../../src/stone/world/plan'
import { Stroll } from '../../src/stone/world/way'
import { arc, standOn, toMuseum } from '../../src/stone/xr/aim'
import { C, off, on, spot, STOREYS, walker } from './small-plan'

/* ---------------------------------------------------------------- nobody forgets */
/** How many of these a call must be given. */
const ASKS: Record<string, number> = { groundY: 3, zoneAt: 3, zoneUnder: 3, zoneIn: 3, walkable: 3, poolAt: 3 }
/** Calls without a height, or with the obstacles where it belongs, as `name(what it was given)`. A call on MEANT needs none. */
function forgotten(src: string): string[] {
  const s = src.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`])\/\/.*$/gm, '$1'), out: string[] = []
  for (const m of s.matchAll(/(MEANT\s*\.\s*|meant\s*\.\s*|function\s+|)\b(groundY|zoneAt|zoneUnder|zoneIn|walkable|poolAt)\s*\(/g)) {
    if (m[1]) continue
    let depth = 0, n = 1, k = m.index + m[0].length, any = false, quote = '', third = ''; const from = k
    for (; k < s.length; k++) {
      const c = s[k]; if (quote) { if (c === '\\') k++; else if (c === quote) quote = ''; continue }
      if (c === "'" || c === '"' || c === '`') { quote = c; any = true } else if ('([{'.includes(c)) { depth++; any = true } else if (')]}'.includes(c)) { if (!depth--) break } else if (c === ',' && !depth) { if (s.slice(k + 1).trimStart()[0] !== ')' && ++n === 3) third = s.slice(k + 1, k + 40) } else if (c.trim()) any = true
    }
    if (!any || n < ASKS[m[2]] || /^\s*(\[|obs|obstacles|standing|taken|stands)/.test(third)) out.push(`${m[2]}(${s.slice(from, k)})`)
  }
  return out
}
const filesIn = (dir: string, of: RegExp): string[] => fs.readdirSync(dir, { withFileTypes: true, recursive: true }).filter((f) => f.isFile() && of.test(f.name)).map((f) => path.join(f.parentPath, f.name).replaceAll('\\', '/'))
test('every caller says at what height, in the scripts as well', () => {
  assert.deepEqual(forgotten("a.walkable((i + a) * step, f(1, 2)); groundY(x, z); P.zoneAt(l.p[0], l.p[2]) === 'court'; walkable(\n x,\n z,\n); walkable(x, z, obs); walkable(x, z, [])"), ['walkable((i + a) * step, f(1, 2))', 'groundY(x, z)', 'zoneAt(l.p[0], l.p[2])', 'walkable(\n x,\n z,\n)', 'walkable(x, z, obs)', 'walkable(x, z, [])'])
  assert.deepEqual(forgotten("P.MEANT.groundY(x, z); groundY(x, z, y - 1); walkable(x, z, f(1), [{ x: 1, z: 2, r: 3 }]) // groundY(x, z)\n/* zoneAt(x, z) */"), [])
  const bad = [...filesIn('scripts', /\.m?[jt]s$/), ...filesIn('src/stone', /\.tsx?$/), ...filesIn('src/admin/pages/stone', /\.tsx?$/)].filter((f) => f !== 'src/stone/world/layout.ts').flatMap((f) => forgotten(fs.readFileSync(f, 'utf8')).map((c) => `${f}: ${c}`))
  assert.deepEqual(bad, [], 'say at what height; only what really has none asks MEANT')
})
test('only those with no height to give ask for the floor the plan means', () => {
  const may: Record<string, string> = {
    'src/stone/world/plan.ts': 'makes it',
    'src/stone/world/before.ts': 'links from before heights were written',
    'scripts/architecture/plan-before.ts': 'the plan of the day before, kept as it was',
    'src/stone/live-visitors/protocol.ts': 'visitors whose page is from before heights were sent',
    'src/stone/ui/StoneApp.tsx': 'the hook of the picture scripts, which give x and z',
    'src/stone/ui/mapSpot.ts': 'a click on the flat map has no height: of two floors in the room that was clicked, the one the plan means',
    'src/stone/sound/rooms.ts': 'the country between two open rooms, crossed in the air: its ground is what lies under the sky',
    'scripts/world/rooms/cleft.mjs': 'the slope of the cleft', 'scripts/world/scatter.mjs': 'the slope of the cleft',
  }
  const ask = [...filesIn('scripts', /\.m?[jt]s$/), ...filesIn('src', /\.tsx?$/)].filter((f) => /\bMEANT\b|\.meant\b/.test(fs.readFileSync(f, 'utf8')))
  assert.deepEqual(ask.filter((f) => !may[f]), [], 'a new one needs a reason here'); assert.deepEqual(Object.keys(may).filter((f) => !ask.includes(f)), [], 'no longer asks')
})
test('everything with a place of its own is on a floor of its own room, at the height it says', () => {
  const bad: string[] = [], is = (id: string, zone: string, x: number, z: number, y: number, near = 0.05) => { const f = P.groundY(x, z, y); if (Math.abs(f - y) > near) bad.push(`${id}: ${y}, but the floor is at ${f}`); if (P.zoneAt(x, z, f) !== zone) bad.push(`${id} is in ${P.zoneAt(x, z, f)}, not ${zone}`) }
  for (const z of P.ZONES) { const [x, zz, , , y] = arrival(z.id); is(`arriving in ${z.id}`, z.id, x, zz, z.floor); assert.ok(P.walkable(x, zz, y), z.id) }
  for (const s of P.STATIONS) is(s.id, s.zone, s.x, s.z, s.y); for (const s of P.SLOTS) is(s.id, s.zone, s.x, s.z, s.y, P.SHARED[0].ids.includes(s.id) ? P.FRIEZE_SILL.y + 0.01 : 1.2) // three lie on a sill in the wall
  const room = { arrival: '', pigeons: 'court', nave: 'nave', fall: 'stepwell', dive: 'stepwell', colossus: 'colossus', rim: 'rim' }; for (const m of MOMENTS) if (m.at) is(m.id, room[m.id], m.at[0], m.at[1], m.at[4])
  for (const m of MARKS) if (!m.wet) assert.ok(P.walkable(m.at[0], m.at[2], m.at[1] - 1.35), m.id)
  for (const l of P.LAMPS) assert.ok(P.lampsIn(l.room ?? P.zoneUnder(l.p[0], l.p[2], l.p[1])).includes(l)); assert.equal(P.ZONES.reduce((n, z) => n + P.lampsIn(z.id).length, 0), P.LAMPS.length)
  assert.deepEqual(bad, [])
})

/* ---------------------------------------------------------------- three floors over one spot */
const { g, c, way, walk } = walker(STOREYS), stair = turning(STOREYS.stairs![1]), Y = [0, 4.6, 9.2], ZONE = ['ring', 'upper', 'loft']
/** One spot in the round gallery, and what stands there: the same work on every floor. */
const HERE = on(18, 20), stand = (k: number) => ({ x: HERE[0], z: HERE[1], y: Y[k] + 1, yaw: 200, zone: ZONE[k], r: 0.5 }), stands = [0, 1, 2].map(stand), round = (k: number) => ({ x: HERE[0], z: HERE[1], r: 0.6, y0: Y[k] - 0.2, y1: Y[k] + 2 })
const under = (y: number) => ({ y: g.groundY(...HERE, y), zone: g.zoneAt(...HERE, y) })
/** Walks as a guide leads: a point a few steps ahead, again and again, until \`by\` says one is there. */
function led(from: Place, to: Place) {
  const b = new Body(c), r = way.find(from, to); assert.ok(r?.whole); b.place(from.x, from.y, from.z); const lead = new Lead(way, r.path); let on_ = 0, s: Stroll | null = null, ask = 0
  for (let t = 0; t < 120; t += 1 / 30) { if (by(b.p, lead.end, 0.3, g)) return { ...b.p } as Place; if (t >= ask) { ask = t + 0.12; s = new Stroll([lead.next(b.p)], b.p, on_) } const q = { ...REST }; s!.step(b, 1 / 30, q); on_ = s!.time; b.step(1 / 30, q); assert.ok(!b.fell && !b.lost) }
  return null
}
test('the plan of three storeys holds', () => {
  assert.deepEqual(faults(g, { from: spot(on(5, 180)), stands: stands.map((s, k) => ({ ...s, id: s.zone, y: Y[k] })) }), []); assert.ok(stair.sweep > 720 && stair.headroom < 3, `${stair.sweep} degrees, ${stair.headroom} m`)
})
test('the floor, the room and the lamp over one spot are those of its own storey', () => {
  Y.forEach((y, k) => {
    for (const up of [0, 0.4, 0.89]) assert.deepEqual(under(y + up), { y, zone: ZONE[k] }); assert.equal(g.zoneAt(...HERE, y + P.EYE), ZONE[k], 'by the eyes as well')
    for (const up of [0.3, 1.6, 2.6, 3.5]) assert.equal(g.zoneUnder(...HERE, y + up), ZONE[k], `a lamp ${up} m up`)
    assert.ok(g.walkable(...HERE, y) && !g.walkable(...HERE, y, [round(k)]) && g.walkable(...HERE, y, [round((k + 1) % 3)]), 'a stand keeps nobody off the floor above or below'); assert.equal(g.raisedAt(...HERE, y + 1), k > 0)
  })
  assert.ok(g.parted(spot(HERE, 0), spot(HERE, 4.6)) && g.parted(spot(HERE, 9.2), spot(HERE, 4.6)) && !g.parted(spot(HERE, 4.6), spot(on(18, 60), 4.5))); assert.ok(g.parted(spot(on(5, 0)), spot(HERE, 4.6)), 'seen from the court')
  // on the bridge, and under it
  assert.equal(g.zoneAt(...C, 0), 'court'); assert.equal(g.zoneAt(...C, 4.6), 'upper'); assert.ok(g.parted(spot(C), spot(C, 4.6)))
})
test('on every step of a tight stair the floor is the one under the feet', () => {
  const s = STOREYS.stairs![1]; let n = 0
  for (let u = 40; u < stair.sweep - 40; u += 7) { const a = ((s.foot + stair.dir * u) * Math.PI) / 180, x = s.c[0] + Math.sin(a), z = s.c[1] - Math.cos(a), y = stair.y(u); n++; for (const up of [0, 0.3, 0.8]) assert.ok(Math.abs(g.groundY(x, z, y + up) - y) < 1e-6, `${u} degrees`); assert.ok(g.walkable(x, z, y)) }
  assert.ok(n > 100); const w = walk(spot(on(16.5, 100)), spot(on(16.5, 160), 9.2)); assert.equal(w.bad, ''); assert.ok(w.whole && off(w, spot(on(16.5, 160), 9.2)) < 0.5); const d = walk(spot(on(16.5, 160), 9.2), spot(on(16.5, 100))); assert.equal(d.bad, ''); assert.ok(d.end.y < 0.1)
})
test('a click upstairs leads there, and a click past the edge of the bridge leads down', () => {
  const eyes = (at: Place, to: Place) => { const cam = new THREE.PerspectiveCamera(60, 1.5, 0.1, 200); cam.position.set(at.x, at.y + P.EYE, at.z); cam.lookAt(to.x, to.y, to.z); cam.updateMatrixWorld(); return { camera: cam, visitor: { body: { c } }, pick: () => null, placed: new Map(), floorOf: () => [] } as unknown as Engine }
  const click = (at: Place, to: Place) => { const a = aimAt(eyes(at, to), new THREE.Vector2(0, 0)); return a?.k === 'floor' ? a.p : null }
  for (const y of Y) { const from = spot(on(16.5, 20), y), to = spot(on(16.5, 34), y), p = click(from, to); assert.ok(p && Math.abs(p.y - y) < 0.05, `from ${y}: ${p?.toArray()}`); const w = walk(from, p); assert.equal(w.bad, ''); assert.ok(off(w, to) < 0.6) }
  // from the bridge: along it, and past its edge to the court's floor under it
  const from = spot(on(6, 90), 4.6), rail = spot([C[0] + 5, C[1] - 0.85], 6.4) /* leaning over: the bridge of rough stone has a high parapet */, along = click(from, spot(C, 4.6))!, down = click(rail, spot([C[0] + 5, C[1] - 6.2]))!; assert.ok(Math.abs(along.y - 4.6) < 0.05); assert.ok(Math.abs(down.y) < 0.05, `${down.y}`)
  const a = walk(from, along), b = walk(from, down); assert.equal(a.bad + b.bad, ''); assert.ok(off(a, along) < 0.6 && a.low > 4.5); assert.ok(off(b, down) < 0.6 && b.whole)
})
test('the map has a drawing for each storey, and shows on it what stands there', () => {
  const sheet = sheetFinder(g), drawn = drawPlan(STOREYS), of = [GROUND, 'upper', 'loft']; assert.deepEqual([...new Set(drawn.map((r) => r.sheet))], of)
  stands.forEach((s, k) => assert.equal(sheet(s.x, s.z, s.y), of[k])); Y.forEach((y, k) => assert.equal(sheet(...HERE, y), of[k])) // stands, and visitors
  assert.equal(sheet(...C, 0), GROUND); assert.equal(sheet(...C, 4.6), 'upper', 'the bridge')
})
test('one stands before a work on its own floor; the tour leads up to it and does not think itself there from below', () => {
  const obs = [0, 1, 2].map(round), at = stands.map((s) => before(obs, s, 2, 1.4, g)!), feet = at.map((p) => ({ x: p[0], y: p[4], z: p[1] }))
  at.forEach((p, k) => { assert.equal(p[4], Y[k]); assert.equal(g.zoneAt(p[0], p[1], p[4]), ZONE[k]); assert.deepEqual(p.slice(0, 4), at[0].slice(0, 4), 'one over the other') })
  assert.ok(before([round(0), { ...round(0), x: feet[0].x, z: feet[0].z }], stands[1], 2, 1.4, g)!.every((v, i) => v === at[1][i]), 'what stands downstairs is not in the way')
  for (const [a, b] of [[0, 1], [1, 0], [0, 2], [2, 1]]) { assert.ok(!by(feet[a], feet[b], 0.3, g)); const end = led(feet[a], feet[b]); assert.ok(end && Math.hypot(end.x - feet[b].x, end.z - feet[b].z) < 0.35 && Math.abs(end.y - Y[b]) < 0.1, `${a} to ${b}: ${JSON.stringify(end)}`) }
})
test('in a headset one lands on the floor the arc comes down on', () => {
  const from = on(16.5, 40), a = ((40 + 90) * Math.PI) / 180, dir: [number, number, number] = [Math.sin(a), 0.1, -Math.cos(a)], head = { x: 0.3, y: 1.6, z: 0.2 }
  Y.forEach((y, k) => {
    const { land } = arc([from[0], y + 1.3, from[1]], dir, [], 4, g); assert.ok(land && land[1] === y, `from ${y}: ${land}`)
    const f = standOn({ x: 0, y: 0, z: 0, turn: 0.4 }, head, land); assert.ok(Math.abs(toMuseum(f, head)[1] - y - 1.6) < 1e-9)
    const there = (q: number) => ({ x: land[0], z: land[2], r: 0.5, y0: Y[q] - 0.2, y1: Y[q] + 2 }); assert.equal(arc([from[0], y + 1.3, from[1]], dir, [there(k)], 4, g).land, null); assert.ok(arc([from[0], y + 1.3, from[1]], dir, [there((k + 1) % 3)], 4, g).land)
  })
  assert.equal(arc([from[0], 1.3, from[1]], [0.1, 0.99, 0], [], 11, g).land, null, 'not through the ceiling'); const p = on(3, 0); assert.equal(arc([p[0], 1.3, p[1]], [0, 0, 1], [], 4, g).land?.[1], 0, 'under the bridge, not on to it')
})
test('a visitor comes back to their own floor: from a link, after a fall, and next to somebody they follow', () => {
  Y.forEach((y, k) => {
    const l = written([...HERE, 90, 0, y], g); assert.equal(l.length, 5, 'a link always says the height'); assert.deepEqual(readPose(l, g), [...HERE, 90, 0, y]); assert.deepEqual(readPose([...HERE, 90], g), [...HERE, 90, 0, 0], 'an older link')
    const b = new Body(c); b.place(HERE[0], y, HERE[1]); for (let t = 0; t < 1; t += 1 / 30) b.step(1 / 30, { ...REST, x: 0.2 }); b.p.y = -40; b.recover(); assert.ok(Math.abs(b.p.y - y) < 0.05, `put back at ${b.p.y}`)
    const at = beside(spot(HERE, y), [], g)!; assert.equal(at[4], y); assert.equal(g.zoneAt(at[0], at[1], at[4]), ZONE[k])
    const next = alongside(spot(on(16.5, 60), y), spot(on(16.5, 40), y), [], g); assert.ok(next && next !== 'here' && next.y === y)
    assert.equal(alongside(spot(HERE, y), spot(on(18, 24), y), [], g), 'here'); for (const o of Y) if (o !== y) assert.equal(alongside(spot(HERE, o), spot(HERE, y), [], g), null, 'right over or under them is not beside them')
  })
  assert.equal(readPose([...HERE, 0, 0, Number.NaN], g), null); assert.equal(readPose([], g), null)
})
