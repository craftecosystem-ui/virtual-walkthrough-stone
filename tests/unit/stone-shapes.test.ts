/** Rooms of any shape on several levels, walked by the visitor's own body: round a ring, through a turned door, up a turning stair, over a bridge. And the approved plan, whole. */
import assert from 'node:assert/strict'
import test from 'node:test'
import { Body, REST } from '../../src/stone/world/body'
import { faults } from '../../src/stone/world/layout-check'
import { flood, lay, turning, type Layout, type Place } from '../../src/stone/world/layout'
import { outline, polar, roomLeft, type Pt, type Shape } from '../../src/stone/world/outline'
import { drawPlan } from '../../src/stone/ui/plan2d'
import { arcOf, meet, placeNames } from '../../src/stone/ui/planNames'
import * as P from '../../src/stone/world/plan'
import { Stroll, Way } from '../../src/stone/world/way'
import { D, DESIGN, ENTRANCE, STANDS } from './design-plan'
import { stoneOf } from './stone-of'

/* A small museum away from the water of the real one: a ring round a court, a hall behind a door turned 33 degrees, the ring again 4.6 m up, and a bridge over the court. */
const C: Pt = [90, 90], T = 33, on = (r: number, az: number) => polar(C, r, az), ring: Shape = { k: 'ring', c: C, r0: 14, r1: 19 }
const SMALL: Layout = {
  rooms: [
    { id: 'court', zone: 'court', shape: { k: 'star', c: C, r: 12, turns: 2 } }, { id: 'ring', zone: 'ring', shape: ring, h: 3.6 }, { id: 'hall', zone: 'hall', shape: { k: 'poly', p: [[-6, 22], [6, 22], [6, 34], [-6, 34]].map(([q, t]): Pt => { const a = on(t, T), b = polar([0, 0], q, T + 90); return [a[0] + b[0], a[1] + b[1]] }) }, h: 4 },
    { id: 'upper', zone: 'upper', level: 'upper', shape: ring, y: 4.6, h: 3 },
  ],
  doors: [
    { a: 'court', b: 'ring', p: on(11.2, 180), q: on(14.2, 180), w: 2.4, h: 3, pad: 0.35 }, { a: 'ring', b: 'hall', p: on(19, T), q: on(22, T), w: 2.4, h: 3, pad: 0.35 },
    { a: 'upper', b: 'upper', p: on(14, 90), q: on(14, 270), w: 2.6, y: [4.6, 4.6], pad: 0.35 },
  ],
  stairs: [{ id: 'up', a: 'ring', b: 'upper', c: on(21.6, 250), r: 1.8, y0: 0, y1: 4.6, foot: 70, head: 70 }],
}
interface Walked { bad: string; path: Place[]; whole: boolean; end: Place; low: number; high: number; /** how near the middle of the small court it came */ mid: number }
/** From one place to another as a click has it: the way is found, and the body walks it, never off the plan's floor and never through it. */
function walker(l: Layout) {
  const g = lay(l), c = stoneOf(g), way = new Way(c, g)
  return { g, c, way, walk(from: Place, to: Place, dt = 1 / 30): Walked {
    const b = new Body(c); b.place(from.x, from.y, from.z); const r = way.find({ x: b.p.x, y: b.p.y, z: b.p.z }, to), out: Walked = { bad: '', path: r?.path ?? [], whole: !!r?.whole, end: from, low: b.p.y, high: b.p.y, mid: Infinity }; if (!r) return { ...out, bad: 'no way' }
    const s = new Stroll(r.path, b.p), say = () => [b.p.x, b.p.y, b.p.z].map((v) => v.toFixed(1)).join(', ')
    for (let t = 0; t < 400; t += dt) {
      const ask = { ...REST }, is = s.step(b, dt, ask); out.mid = Math.min(out.mid, Math.hypot(b.p.x - C[0], b.p.z - C[1])); if (is !== 'go') { out.bad = is === 'there' ? '' : 'stuck at ' + say(); break }
      b.step(dt, ask); out.low = Math.min(out.low, b.p.y); out.high = Math.max(out.high, b.p.y)
      const f = g.groundY(b.p.x, b.p.z, b.p.y); if (b.fell || b.lost || Math.abs(f - b.p.y) > 0.45) { out.bad = `off the floor at ${say()}, where the plan has ${f.toFixed(1)}`; break }
      out.bad = 'too long'
    }
    return { ...out, end: { x: b.p.x, y: b.p.y, z: b.p.z } }
  } }
}
const spot = ([x, z]: Pt, y = 0): Place => ({ x, y, z }), off = (w: Walked, to: Place) => Math.hypot(w.end.x - to.x, w.end.y - to.y, w.end.z - to.z)
const small = walker(SMALL)
const go = (from: Place, to: Place, dt?: number) => { const w = small.walk(from, to, dt); assert.equal(w.bad, ''); assert.ok(w.whole, 'the whole way'); assert.ok(off(w, to) < 0.5, JSON.stringify([w.end, to])); return w }

test('a shape holds what is inside it, and knows how far its wall is', () => {
  const shapes: Shape[] = [{ k: 'box', x0: -4, z0: -3, x1: 5, z1: 6 }, { k: 'block', c: [1, 2], hx: 4, hz: 3 }, { k: 'circle', c: [1, -1], r: 5 }, { k: 'ring', c: [0, 0], r0: 3, r1: 7 }, { k: 'frame', c: [0, 1], r0: 2, r1: 6 }, { k: 'sector', c: [0, 0], r0: 3, r1: 8, a0: 250, a1: 300 }, { k: 'sector', c: [0, 0], r0: 3, r1: 8, a0: 300, a1: 420 }, { k: 'star', c: [1, 1], r: 7, turns: 4 }, { k: 'star', c: [1, 1], r: 7, turns: 2, off: 10 }, { k: 'poly', p: [[-6, -6], [6, -5], [2, 0], [5, 6], [-5, 5]], holes: [[[-2, -2], [0, -2], [0, 0], [-2, 0]]] }]
  for (const s of shapes) {
    let h: Pt = [0, 0], most = -Infinity; const o = outline(s), edge = o.rings().flatMap((q) => q.flatMap((a, i) => { const b = q[(i + 1) % q.length]; return [...Array(40)].map((_, k): Pt => [a[0] + ((b[0] - a[0]) * k) / 40, a[1] + ((b[1] - a[1]) * k) / 40]) }))
    for (let x = -9.03; x < 9; x += 0.5) for (let z = -9.03; z < 9; z += 0.5) {
      const near = Math.min(...edge.map(([a, b]) => Math.hypot(a - x, b - z))), d = o.depth(x, z), at = `${s.k} ${x.toFixed(2)}, ${z.toFixed(2)}`
      if (d > most) { most = d; h = [x, z] } assert.equal(o.holds(x, z), d > 0, at); assert.equal(o.holds(x, z, 0.45), d > 0.45, at); if (d > 0) { assert.ok(d < near + 0.05, at); assert.ok(s.k === 'frame' || d > near - 0.35, `${at}: ${d} but ${near}`) }
    }
    assert.ok(roomLeft(o, ...h, 0.3, 0.3) > 0 && roomLeft(o, o.box.x1 + 2, 0, 0.3, 0.3) < 0)
  }
  const strip = outline({ k: 'strip', p: [0, 0], q: on(10, T).map((v, i) => v - C[i]) as unknown as Pt, w: 2 }); assert.ok(strip.holds(...polar([0, 0], 5, T), 0.9)); assert.ok(!strip.holds(...polar([0, 0], 10.1, T))); assert.ok(!strip.holds(1.5, 0))
})
test('the small museum holds, and what is wrong with a plan is named', () => {
  assert.deepEqual(faults(small.g, { from: spot(on(5, 180)) }), [])
  const with_ = (l: Partial<Layout>) => faults(lay({ ...SMALL, ...l }), { from: spot(on(5, 180)), stands: [{ id: 'one', x: on(18.8, 0)[0], z: on(18.8, 0)[1], r: 0.5, zone: 'ring', y: 0 }] }).join('; ')
  assert.match(with_({}), /one touches the wall/); assert.match(with_({ stairs: [] }), /upper cannot be reached/); assert.match(with_({ doors: SMALL.doors.filter((d) => d.b !== 'hall') }), /hall cannot be reached/)
  assert.match(with_({ rooms: SMALL.rooms.map((r) => (r.id === 'court' ? { ...r, shape: { k: 'circle', c: C, r: 13.5 } } : r)) }), /court and ring: 0\.50 m of rock/)
  assert.match(with_({ rooms: SMALL.rooms.map((r) => (r.id === 'upper' ? { ...r, y: 3 } : r)) }), /ring and upper overlap/)
  assert.match(with_({ doors: [...SMALL.doors, { a: 'court', b: 'hall', p: on(11, T), q: on(22.8, T), w: 2 }] }), /door court-hall runs into ring/); assert.match(with_({ doors: [...SMALL.doors, { a: 'court', b: 'hall', p: on(11, 90), q: on(13, 90), w: 2 }] }), /does not reach hall/)
})
test('round the inside of a ring, both ways, close to either wall', () => {
  for (const r of [14.7, 16.5, 18.3]) for (const [a, b] of [[0, 170], [350, 190], [100, 300], [20, 60]]) { const w = go(spot(on(r, a)), spot(on(r, b))); assert.ok(w.high - w.low < 0.05) }
})
test('pushed along a curved wall one slides and does not catch', () => {
  for (const [r, want, a0] of [[18.5, 1, 100], [14.5, -1, 200]]) { // into the outer wall, and along the inner
    const b = new Body(small.c); let az = a0; const p = on(r, az); b.place(p[0], 0, p[1]); let least = 9
    for (let t = 0; t < 12; t += 1 / 30) { const a = ((az + 90 - want * 25) * Math.PI) / 180, x0 = b.p.x, z0 = b.p.z; b.step(1 / 30, { ...REST, x: Math.sin(a), z: -Math.cos(a) }); az = (Math.atan2(b.p.x - C[0], C[1] - b.p.z) * 180) / Math.PI; if (t > 0.5) least = Math.min(least, Math.hypot(b.p.x - x0, b.p.z - z0) * 30) }
    assert.ok(least > 1.6, `slowest ${least.toFixed(2)} m/s`); assert.equal(b.lost, 0)
  }
})
test('through a door turned 33 degrees, from the middle, from its corners and at any frame rate', () => {
  for (const from of [on(16.5, 33), on(18.2, 10), on(18.2, 58), on(5, 180)]) for (const [q, t] of [[0, 28], [-5, 23], [5, 33]]) { const a = on(t, T), b = polar([0, 0], q, T + 90), to = spot([a[0] + b[0], a[1] + b[1]]); go(spot(from), to); go(to, spot(from), 1 / 20) }
})
test('up a turning stair and down again', () => {
  const t = turning(SMALL.stairs![0]); assert.ok(t.headroom > 2.3 && t.sweep >= 360)
  const up = go(spot(on(16.5, 120)), spot(on(16.5, 40), 4.6)); assert.ok(up.end.y > 4.5); const down = go(spot(on(16.5, 40), 4.6), spot(on(16.5, 120))); assert.ok(down.end.y < 0.1)
  // from half way on the steps, to either end; and to a step
  const half = small.g.stairs[0].path[Math.floor(small.g.stairs[0].path.length / 2)]; assert.ok(half.y > 1.5 && half.y < 3.2)
  go(half, spot(on(16.5, 200))); go(half, spot(on(16.5, 200), 4.6)); const w = small.walk(spot(on(16.5, 200)), half); assert.equal(w.bad, ''); assert.ok(off(w, half) < 0.6)
})
test('across a bridge above a floor, and under it', () => {
  const w = go(spot(on(16.5, 80), 4.6), spot(on(16.5, 280), 4.6)); assert.ok(w.low > 4.5, `lowest ${w.low}`); assert.ok(w.mid < 1.3, `over it, not round: ${w.mid}`)
  const under = go(spot(on(8, 0)), spot(on(8, 180))); assert.ok(under.high < 0.1)
  // one place, two floors
  assert.equal(small.g.groundY(...C, 0), 0); assert.equal(small.g.groundY(...C, 5), 4.6); assert.equal(small.g.zoneAt(...C, 1), 'court'); assert.equal(small.g.zoneAt(...C, 6), 'upper'); assert.deepEqual(small.g.floorsAt(...C), [0, 4.6])
  assert.ok(small.g.between(...C, -1, 5) && !small.g.between(...C, 0.5, 2)); assert.ok(small.g.walkable(...C, [{ x: C[0], z: C[1], r: 1, y0: 0, y1: 2 }], 4.6) && !small.g.walkable(...C, [{ x: C[0], z: C[1], r: 1, y0: 0, y1: 2 }], 0))
})
test('nobody falls through, wherever they push', () => {
  let s = 20261; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, all = flood(small.g, [spot(on(5, 180))], 0.5).places, bad: string[] = []; assert.ok(all.some((p) => p.y > 4.5))
  for (let k = 0; k < 120; k++) {
    const p = all[Math.floor(rnd() * all.length)], b = new Body(small.c); b.place(p.x, p.y, p.z); let a = rnd() * 6.283
    for (let t = 0; t < 20; t += 1 / 30) { if (rnd() < 0.03) a = rnd() * 6.283; b.step(1 / 30, { ...REST, x: Math.sin(a), z: Math.cos(a), run: k % 2 === 0 }); if (b.p.y < -0.1 || b.lost) { bad.push(`${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}`); break } }
  }
  assert.deepEqual(bad, [])
})

/* ---------------------------------------------------------------- the approved plan */
const design = walker(DESIGN), at = (id: string, y = 0) => { const s = STANDS.find((q) => q.id === id)!, r = DESIGN.rooms.find((q) => q.zone === s.zone && outline(q.shape).holds(s.x, s.z)); assert.ok(r, id); const w = design.way.beside(spot([s.x, s.z], y), 3); assert.ok(w, id); return w }
test('the approved plan can be written down: every room reached, rock between them, every stand in its room and within reach', () => {
  assert.equal(DESIGN.rooms.length, D.VOIDS.length + 7); assert.equal(DESIGN.doors.length, D.DOORS.length + 2); assert.equal(STANDS.length, P.SLOTS.length + P.STATIONS.length + 29)
  // these two keep today's distance, 0.55 m: nobody walks between them, both have their backs to the wall
  assert.deepEqual(faults(design.g, { from: ENTRANCE, stands: STANDS }), ['nave-s3 and nave-s7 stand too close'])
})
test('and walked: from the ring up to the Upper Walk, across to the tower, and by the long stair to the Rim', () => {
  const start = spot(polar(D.C1, 46.5, 20)), upper = spot(polar(D.C1, 46.5, 100), D.RING.up), tower = spot([10, 0], D.BRIDGE.y1), rim = spot([21, 52], P.RIM.y)
  for (const [a, b] of [[start, upper], [upper, tower], [tower, spot([0, 0])], [upper, rim], [rim, start]]) { const w = design.walk(a, b); assert.equal(w.bad, '', JSON.stringify([a, b])); assert.ok(w.whole && off(w, b) < 0.5, JSON.stringify([w.end, b])) }
  for (const [a, b] of [['cloister-e1', 'marble-n3'], ['marble-dome', 'sky-w1'], ['hall-axis-1', 'well-e1'], ['frieze-c1', 'star-1'], ['quarry-0', 'nave-s3']]) { const from = at(a), to = at(b), w = design.walk(from, to); assert.equal(w.bad, '', `${a} to ${b}`); assert.ok(w.whole, `${a} to ${b}`) }
})
test('its map draws the Upper Walk by itself, and no two names touch', () => {
  const all = drawPlan(DESIGN), sheets = new Set(all.map((r) => r.sheet)); assert.deepEqual([...sheets], ['ground', 'upper', 'rim'])
  for (const sheet of sheets) { const names = placeNames(all.filter((r) => r.sheet === sheet).map((r) => ({ id: r.id as P.ZoneId, name: D.VOIDS.find((v) => v.id === r.id)?.id ?? r.id, box: r.box, arc: arcOf(r.room.shape) })), 5.4, { x0: -130, x1: 130, z0: -210, z1: 138 }); names.forEach((a, i) => { for (const b of names.slice(i + 1)) assert.ok(!(a.parts ?? [a.box]).some((p) => (b.parts ?? [b.box]).some((q) => meet(p, q))), `${sheet}: ${a.id} on ${b.id}`) }) }
})
