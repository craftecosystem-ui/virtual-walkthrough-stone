import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import { laid, TABLES, begins, entrance, FIRSTROOM, owed, ahead, allowed, bereft, DUE, due, expected, levelled, rings, shown, SIGHT, stands } from '../../src/stone/engine/ahead'
import { PIECES } from '../../src/stone/world/collection'
import { SEES, SLOT_BY_ID, ZONES } from '../../src/stone/world/plan'

const rank = (id: string, m = 50) => ahead(id, rings(undefined, 0, 0, 'cleft', SEES), () => m)
test('every room is to stand before the fine points of any are fetched, and the visitor’s own is never let go of', () => {
  const first = ZONES.map((z) => rank(stands(z.id), 9999)), then = ZONES.map((z) => rank(z.id, 0))
  assert.ok(Math.max(...first) < Math.min(...then)); assert.equal(rank('cleft'), 0); assert.ok(then.every((k, i) => k > 0 || ZONES[i].id === 'cleft'))
})
test('what is seen from here comes first, then what will be seen from there, then the nearer', () => {
  assert.ok(rank('ring', 9000) < rank('stepwell', 1)); assert.ok(rank('stepwell', 9000) < rank('frieze', 1)); assert.ok(rank('nave', 10) < rank('marble', 20))
})
test('with a table of what is seen from where, the rooms follow it and not the plan’s list', () => {
  const table = { around: (_x: number, _z: number, m: number) => new Set(m < 10 ? ['cleft', 'moon'] : ['cleft', 'moon', 'star']) } as never, ring = rings(table, 0, 0, 'cleft', SEES)
  assert.deepEqual(['cleft', 'moon', 'star', 'court'].map((z) => ring(z as never)), [0, 1, 2, 3]); assert.deepEqual(shown(table, ZONES.find((z) => z.id === 'cleft')!, 5, SEES).sort(), ['cleft', 'moon'])
})

test('wherever one is set down, the picture waits only for works that may be fetched from there', () => {
  let waited = 0
  for (const z of ZONES) for (const rooms of [undefined, new Set<string>(SEES[z.id]), new Set<string>([z.id]), new Set<string>()]) for (const p of PIECES) {
    const s = SLOT_BY_ID[p.slot]; if (!s) continue
    const d = Math.hypot(s.x - z.arrive[0], s.z - z.arrive[1]); if (due(s.zone, d, ZONES.map((q) => q.id), rooms)) { waited++; assert.ok(allowed(s.zone, d, rooms), `${p.id} is waited for in ${z.id}, ${d.toFixed(0)} m away, and never fetched`) }
  }
  assert.ok(waited > 100); assert.ok(DUE < SIGHT)
  // whoever goes to a long room is not set down before the figure at its far end stands; next door the nearer works are enough
  assert.ok(expected('nave', 49, 'nave')); assert.ok(!expected('nave', 49, 'court')); assert.ok(expected('nave', 44, 'court')); assert.ok(!expected('court', SIGHT, 'court'))
})

test('the craftspeople set out as soon as one turns towards their door, and not when one turns away', async () => {
  const { bound } = await import('../../src/stone/engine/ahead.ts'), { LAYOUT } = await import('../../src/stone/world/plan.ts'), d = LAYOUT.doors.find((q) => q.a === 'ring' && q.b === 'workshop')!, [x, z] = d.p, [i, k] = [d.q[0] - x, d.q[1] - z], l = Math.hypot(i, k), eye = { x: x - (20 * i) / l, z: z - (20 * k) / l }
  assert.ok(bound(eye, { x: i, z: k }, 'workshop', LAYOUT.doors)); assert.ok(!bound(eye, { x: -i, z: -k }, 'workshop', LAYOUT.doors)); assert.ok(!bound({ x: 0, z: 118 }, { x: 0, z: -1 }, 'workshop', LAYOUT.doors))
})

test('farther off, the order serves whoever misses most, and what several places need comes before what one needs', () => {
  const needs = new Map([['a', ['a:', 'x:']], ['b', ['b:', 'x:']], ['c', ['c:']]]), mb: Record<string, number> = { 'a:': 10, 'b:': 10, 'x:': 8, 'c:': 1 }
  const order = levelled(needs, (s) => mb[s]); assert.equal(order[0], 'x:'); assert.equal(order.at(-1), 'c:'); assert.deepEqual([...order].sort(), ['a:', 'b:', 'c:', 'x:'])
  const ring = rings(undefined, 0, 0, 'cleft', SEES), off = ZONES.filter((z) => ring(z.id) > 2).slice(0, 2).map((z) => stands(z.id)), k = (id: string) => ahead(id, ring, () => 50, () => 0, new Map([[off[1], 0], [off[0], 1]]))
  assert.ok(k(off[1]) < k(off[0])); assert.ok(k('ring:') < k(off[1])); assert.ok(k(off[0]) < Math.min(...ZONES.map((z) => ahead(z.id, ring, () => 0))) || ZONES[0].id === 'cleft')
})

test('an empty stand in sight is told of as soon as its work could not be had, and until it is there; none that is only on its way, out of sight or not wanted here', () => {
  const w = { zone: 'ring', metres: 10, here: false, lost: true }, sees = ['ring', 'court']
  assert.ok(bereft([w], sees)); assert.ok(bereft([{ ...w, here: true }, w], sees, new Set(['ring'])))
  for (const o of [{ here: true }, { lost: false }, { zone: 'hall' }, { metres: DUE }]) assert.equal(bereft([{ ...w, ...o }], sees), false, JSON.stringify(o)); assert.equal(bereft([w], sees, new Set(['court'])), false); assert.equal(bereft([], sees), false)
  // the engine stops waiting for works that have just failed (`hung`); the word about them once hung on that as well, and was silent for up to a quarter of a minute
  const engine = fs.readFileSync('src/stone/engine/engine.ts', 'utf8'), from = engine.indexOf('private missing('), body = engine.slice(from, engine.indexOf('private bare(', from)); assert.ok(from > 0 && body.includes('bereft(')); assert.ok(!body.includes('hung'))
})
test('the doors wait first for the room one comes in by, then for the Court, then for what the flight looks down on, each once', () => {
  assert.deepEqual(entrance('cleft', ['court', 'cleft', 'nave'], ['cleft', 'ring', 'court', 'hall']), ['cleft', 'court', 'nave', 'ring', 'hall'])
})
test('copies whose files are still on their way never hold up those that are here', () => {
  assert.ok(begins(true, 0, 2, 2)); assert.ok(!begins(false, 0, 2, 2)); assert.ok(!begins(true, 2, 0, 2)); assert.ok(begins(false, 1, 1, 2))
})
test('for somebody who will not wait the bar counts the first room alone, and never what comes after it', () => {
  assert.equal(owed(null, 10), FIRSTROOM - 10); assert.equal(owed(null, 80), 1); assert.equal(owed(4, 80), 4); assert.equal(owed(0, 5), 0)
})

test('nobody is set down in the Workshop before its demonstrations stand, nor anywhere before the tables that show there', async () => {
  const P = await import('../../src/stone/world/plan'), at = (zone: import('../../src/stone/world/plan').ZoneId) => { const [x, z] = P.ZONES.find((q) => q.id === zone)!.arrive; return { zone, x, z } }
  const shop = laid(P.STATIONS, at('workshop'), P.SEES.workshop).map((s) => s.id); for (const s of P.STATIONS.filter((s) => s.kind === 'making')) assert.ok(shop.includes(s.id) || Math.hypot(s.x - at('workshop').x, s.z - at('workshop').z) >= TABLES, s.id); assert.ok(shop.includes('making-figure') && shop.includes('making-lathe'))
  const t = { zone: 'nave', x: 0, z: 0 }; assert.equal(laid([t], { zone: 'court', x: 0, z: 9 }, ['court']).length, 0, 'behind a wall'); assert.equal(laid([t], { zone: 'nave', x: 0, z: TABLES }, ['nave']).length, 0, 'too far to be drawn'); assert.equal(laid([t], { zone: 'court', x: 0, z: 9 }, ['court', 'nave']).length, 1)
})
