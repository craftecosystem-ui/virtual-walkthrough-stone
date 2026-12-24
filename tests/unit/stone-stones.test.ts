import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as P from '../../src/stone/world/plan'
// @ts-expect-error a script without types
import { placed, PLACES, plainOnes, shapeOf } from '../../scripts/world/stones.mjs'

test('every room of the plan has its place in the bake', () => {
  for (const r of P.LAYOUT.rooms) assert.ok(PLACES.includes(r.zone) || r.zone === 'rim', `${r.id} in ${r.zone}`)
})
// a change of the plan takes a room's carving away without a word, and its picture shows bare stone: look at the carving, then `npx tsx scripts/world/stones.mjs --carved <room>`
test('every room is built from its carving, none from the plan alone', () => { assert.deepEqual([...plainOnes()], []) })
test('a carving goes with its room when that is moved, and is given up when its outline changes', () => {
  const L = P.LAYOUT, hall = L.rooms.find((r) => r.zone === 'hall')!, was = shapeOf('hall')
  const shift = <T extends object>(o: T): T => JSON.parse(JSON.stringify(o)) as T
  const move = (s: typeof hall.shape) => { const q = shift(s) as unknown as Record<string, number>; for (const k of ['z0', 'z1']) if (k in q) q[k] -= 10; return q as unknown as typeof hall.shape }
  const moved = { ...L, rooms: L.rooms.map((r) => (r === hall ? { ...r, shape: move(r.shape) } : r)), doors: L.doors.map((d) => ({ ...d, p: d.a === hall.id ? ([d.p[0], d.p[1] - 10] as typeof d.p) : d.p, q: d.b === hall.id ? ([d.q[0], d.q[1] - 10] as typeof d.q) : d.q })) }
  assert.equal(shapeOf('hall', moved), was)
  assert.notEqual(shapeOf('hall', { ...L, rooms: L.rooms.map((r) => (r === hall ? { ...r, h: 12 } : r)) }), was)
})
test('no pillar of the hall has a neighbour of its own kind, in its ring or across to the next', async () => {
  // @ts-expect-error a script without types
  const { PILLAR, REPEATS, STANDING } = (await import('../../scripts/world/pillar.mjs')) as { PILLAR: { line: number[][] }[]; REPEATS: { standing: number[][] }[]; STANDING: number[][] }
  assert.equal(STANDING.length, P.PILLARS.length); assert.equal(REPEATS.reduce((n, r) => n + r.standing.length, 0), STANDING.length); assert.equal(new Set(STANDING.map((s) => s[3])).size, PILLAR.length)
  const bad: string[] = [], ring = P.HALL.rings.flatMap(([n], r) => Array.from({ length: n }, () => r))
  STANDING.forEach((a, i) => { const near = STANDING.map((b, j) => ({ j, d: Math.hypot(a[0] - b[0], a[1] - b[1]) })).filter((q) => q.j !== i), of = (r: number) => near.filter((q) => ring[q.j] === r).sort((x, y) => x.d - y.d).slice(0, 2); for (const { j } of [...of(ring[i]), ...of(ring[i] + 1), ...of(ring[i] - 1)]) if (STANDING[j][3] === a[3]) bad.push(`${i} and ${j}`) })
  assert.deepEqual(bad, [])
  for (const k of PILLAR) assert.ok(k.line.every((q, i) => i === 0 || q[0] > k.line[i - 1][0]) && k.line.every((q) => q[1] <= 1.56), 'an outline that folds back or stands out further than its bracket')
})
test('stone that is nowhere stops the bake, and names its room', () => {
  assert.throws(() => placed({ cells: { p: [0, 1, 2, NaN, 1, 2] } }), /cells/)
  assert.ok(placed({ cells: { p: [0, 1, 2] }, repeats: {} }))
})
