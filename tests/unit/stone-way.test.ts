/** The way a click leads: found by the planner, then walked by the visitor's own body against the real stone. */
import assert from 'node:assert/strict'
import test from 'node:test'
import { Body, REST, STEP, TALL, WIDE } from '../../src/stone/world/body'
import { stone } from './stone'
import { standing } from '../../src/stone/content/fit'
import { bundledContent } from '../../src/stone/content/seed'
import * as P from '../../src/stone/world/plan'
import { Stroll, Way, type Spot } from '../../src/stone/world/way'

const c = await stone()
c.posts = [...standing(bundledContent().pieces), ...P.STATIONS.filter((s) => s.kind === 'making').map((s) => ({ x: s.x, z: s.z, r: s.r, y0: -0.2, y1: 2.6 }))]
const way = new Way(c), at = (x: number, z: number, y = P.MEANT.groundY(x, z)): Spot => ({ x, y, z }), say = (p: Spot) => [p.x, p.y, p.z].map((v) => v.toFixed(1)).join(',')
/** Walks it, and gives back what went wrong, if anything. */
function walk(from: Spot, to: Spot, dt = 1 / 30) {
  const b = new Body(c); b.place(from.x, from.y, from.z); const r = way.find({ x: b.p.x, y: b.p.y, z: b.p.z }, to); if (!r) return { b, r, bad: 'no way' }
  const s = new Stroll(r.path, b.p); let wet = false
  for (let t = 0; t < 180; t += dt) { const ask = { ...REST }, is = s.step(b, dt, ask); if (is === 'there') return { b, r, bad: wet ? 'got wet' : '' }; if (is === 'stuck') return { b, r, bad: 'stuck at ' + say(b.p) }; b.step(dt, ask); wet ||= b.wet !== 'dry'; if (b.fell || b.lost) return { b, r, bad: 'fell' } }
  return { b, r, bad: 'too long' }
}
const rnd = ((s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647)(20261)
const room: Partial<Record<P.ZoneId, Spot[]>> = {}
for (let k = 0; k < 400000 && Object.values(room).reduce((n, l) => n + l.length, 0) < P.ZONES.length * 24; k++) { const x = -120 + rnd() * 240, z = -188 + rnd() * 318, on = P.MUSEUM.floorsAt(x, z, c.posts), y = on[Math.floor(rnd() * on.length)]; if (y === undefined || !c.free(x, y, z, STEP, TALL, WIDE)) continue; /* behind the sanctum's corner pillars the plan has floor but a body has no room */ const id = P.zoneAt(x, z, y), l = (room[id] ??= []); if (l.length < 24) l.push(at(x, z, y)) }

test('within a room, any two places are joined and the body gets there', () => {
  const bad: string[] = []; let n = 0
  for (const [id, l] of Object.entries(room)) for (let k = 0; k + 1 < l.length; k += 2) { const q = walk(l[k], l[k + 1]); n++; if (q.bad || !q.r?.whole || Math.hypot(q.b.p.x - l[k + 1].x, q.b.p.z - l[k + 1].z) > 0.5) bad.push(`${id} ${say(l[k])} to ${say(l[k + 1])}: ${q.bad || 'elsewhere, ' + say(q.b.p)}`) }
  assert.ok(n > 120, String(n)); assert.deepEqual(bad, [])
})
test('from room to room through the doorways, and down the stairs', () => {
  const ids = (Object.keys(room) as P.ZoneId[]), bad: string[] = []
  for (let k = 0; k < 40; k++) { const a = room[ids[k % ids.length]]!, b = room[ids[(k * 5 + 1 + (k / ids.length | 0)) % ids.length]]!, p = a[k % a.length], q = b[(k * 7) % b.length]; if (Math.hypot(p.x - q.x, p.z - q.z) > 75) continue; const w = walk(p, q); if (w.bad || !w.r?.whole) bad.push(`${say(p)} to ${say(q)}: ${w.bad || 'only as far as ' + say(w.b.p)}`) }
  assert.deepEqual(bad, [])
  const down = walk(at(0, P.WELL_STAIR.z0 + 3), at(0, P.WELL_STAIR.z1 + 2)); assert.equal(down.bad, ''); assert.ok(down.b.p.y < -11, say(down.b.p))
})
test('round the moat, dry', () => { const w = walk(at(24, 6), at(-24, -4)); assert.equal(w.bad, ''); assert.ok(w.r!.whole && w.r!.path.length > 1); assert.ok(Math.hypot(w.b.p.x + 24, w.b.p.z + 4) < 0.5) })
test('slow frames change nothing', () => { for (const dt of [1 / 144, 1 / 20]) assert.equal(walk(at(24, 6), at(-24, -4), dt).bad, '') })
test('where no foot can go, one ends as near as one can', () => {
  const w = walk(at(24, 6), { x: 12.5, y: P.MONO.bed, z: P.MONO.z }); assert.equal(w.bad, ''); assert.equal(w.r!.whole, false); assert.ok(Math.hypot(w.b.p.x - 12.5, w.b.p.z - P.MONO.z) < 7, say(w.b.p))
  const s = P.SLOT_BY_ID['court-e'], q = walk(at(0, 34), at(s.x, s.z)); assert.equal(q.bad, ''); assert.ok(Math.hypot(q.b.p.x - s.x, q.b.p.z - s.z) < 2.4, 'beside the plinth, not in it')
})
test('every sculpture can be walked up to from the middle of its room', () => {
  const bad: string[] = []
  for (const s of P.SLOTS) { const z = P.ZONES.find((q) => q.id === s.zone)!.arrive, from = at(z[0], z[1], P.ZONES.find((q) => q.id === s.zone)!.floor), a = (s.yaw * Math.PI) / 180, y = P.groundY(s.x, s.z, s.y), r = way.find(from, { x: s.x + Math.sin(a) * (s.r * 1.15 + 1), y, z: s.z - Math.cos(a) * (s.r * 1.15 + 1) }); if (!r?.whole) bad.push(s.id) }
  assert.deepEqual(bad, [])
})
test('beside the work in every cell one gets, and out again', () => {
  const bad: string[] = []; let n = 0
  for (const s of P.SLOTS.filter((q) => q.zone === 'cells')) {
    const a = (s.yaw * Math.PI) / 180, y = P.groundY(s.x, s.z, s.y), by = (f: number, r: number): Spot => ({ x: s.x + Math.sin(a) * f + Math.cos(a) * r, y, z: s.z - Math.cos(a) * f + Math.sin(a) * r })
    for (const r of [-1.3, -1.1, -0.95, -0.8, 0, 0.8, 0.95, 1.1, 1.3]) for (const f of [-1.1, -0.85, -0.6, -0.3, 0, 0.3]) { const p = by(f, r); if (!c.free(p.x, y, p.z, STEP, TALL, WIDE)) continue; n++; const q = walk(p, by(1.6, 0)); if (q.bad || !q.r?.whole) bad.push(`${s.id} ${say(p)}: ${q.bad || 'no whole way'}`); const i = walk(by(1.6, 0), p); if (i.bad || !i.r?.whole || Math.hypot(i.b.p.x - p.x, i.b.p.z - p.z) > 0.5) bad.push(`${s.id} in to ${say(p)}: ${i.bad || 'only to ' + say(i.b.p)}`) }
  }
  assert.ok(n > 90, String(n)); assert.deepEqual(bad, [])
})
test('a search never holds a frame up for long', () => {
  const worst = [[at(24, 6), at(-24, -4)], [at(0, 34), { x: 20, y: 43, z: 50 }], [at(0, 120), at(0, 60)], [at(0, -124), at(-29, -176)]].map(([a, b]) => { const s = new Way(c).search(a, b); let most = 0, all = 0; for (;;) { const t = performance.now(), r = s.next(), d = performance.now() - t; most = Math.max(most, d); all += d; if (r.done) return [most, all] } })
  console.log(worst.map(([m, a]) => `${m.toFixed(1)} of ${a.toFixed(0)} ms`).join(', ')); assert.ok(worst.every(([m]) => m < 60))
})
/** From the middle of every room to one next to it, one some way off and two far ones. */
const far = () => P.ZONES.flatMap((z, i) => [1, 4, 9, 14].map((k) => [z, P.ZONES[(i + k) % P.ZONES.length]] as const)).map(([a, b]) => [at(a.arrive[0], a.arrive[1], a.floor), at(b.arrive[0], b.arrive[1], b.floor), `${a.id} to ${b.id}`] as const)
test('what one sets off along is the beginning of the way, wherever one goes, and what was learned before changes nothing', () => {
  const bad: string[] = [], old = new Way(c); let early = 0
  for (const [a, b, n] of far()) { const heads: Spot[][] = [], s = old.search(a, b); let r = s.next(); for (; !r.done; r = s.next()) if (r.value) heads.push(r.value); const way = r.value; if (heads.length) early++; if (!way?.whole || heads.some((h) => JSON.stringify(h) !== JSON.stringify(way.path.slice(0, h.length)))) bad.push(n); if (JSON.stringify(new Way(c).find(a, b)) !== JSON.stringify(way)) bad.push(n + ', another way') }
  assert.deepEqual(bad, []); assert.ok(early > 60, String(early))
})
test('one sets off within three tenths of a second, to the farthest room too', () => {
  const late: string[] = [], all: number[] = []; let w = new Way(c), was = ''
  // the helper has learned the floor round the visitor by then (engine/router.worker.ts); the best of three, as other work on the machine is not what is judged
  for (const [a, b, n] of far()) { if (was !== n.split(' ')[0]) { was = n.split(' ')[0]; w = new Way(c); for (const s = w.learn(a); !s.next().done; ); } let ms = Infinity
    for (let k = 0; k < 3 && ms > 150; k++) { const t = performance.now(), s = w.search(a, b); for (;;) { const r = s.next(); if (r.done || r.value) break } ms = Math.min(ms, performance.now() - t) } all.push(ms); if (ms > 300) late.push(`${n}: ${ms.toFixed(0)} ms`) }
  all.sort((p, q) => p - q); console.log(`first step: half within ${all[all.length >> 1].toFixed(0)} ms, the longest ${all.at(-1)!.toFixed(0)} ms`); assert.deepEqual(late, [])
})
test('a way that grows while it is walked is walked like one known from the start', () => {
  const bad: string[] = []; for (const [a, b, n] of far().filter((_, i) => i % 5 === 0)) {
    const s = new Way(c).search(a, b), heads: Spot[][] = []; let r = s.next(); for (; !r.done; r = s.next()) if (r.value) heads.push(r.value); if (!r.value?.whole) { bad.push(n); continue }
    const body = new Body(c); body.place(a.x, a.y, a.z); const parts = [...heads, r.value.path], l = new Stroll(parts.shift()!, body.p); let t = 0, is = 'go'; for (; t < 240; t += 1 / 30) { if (parts.length && (is === 'there' || t > 6)) { l.extend(parts.shift()!) } const ask = { ...REST }; is = l.step(body, 1 / 30, ask); if (is === 'stuck' || body.fell || body.lost || (is === 'there' && !parts.length)) break; if (is === 'go') body.step(1 / 30, ask) }
    if (is !== 'there' || Math.hypot(body.p.x - b.x, body.p.z - b.z) > 0.5) bad.push(`${n}: ${is} at ${say(body.p)}`) }
  assert.deepEqual(bad, [])
})
test('from the hall into the tower, whose door is on its far side beyond the moat', () => {
  for (const [a, b] of [[at(11, -61), at(-2.8, -3.4)], [at(-12.5, -61.5), at(2.4, -6.3)], [at(0, -57), at(0, -2)]]) { const w = walk(a, b); assert.equal(w.bad, ''); assert.ok(w.r!.whole && Math.hypot(w.b.p.x - b.x, w.b.p.z - b.z) < 0.5, say(w.b.p)) }
})
test('when other sculptures arrive only the floor round them is forgotten, and every way is the one a fresh search finds', () => {
  const all = c.posts, w = new Way(c), here = P.ZONES.map((z) => ({ x: z.arrive[0], y: z.floor, z: z.arrive[1] })), pick = <T,>(l: readonly T[]) => l[Math.floor(rnd() * l.length)], bad: string[] = []
  try { for (let k = 0; k < 16; k++) { c.posts = all.filter(() => rnd() < (k % 3 ? 0.97 : 0.6)).map((p) => (rnd() < 0.05 ? { ...p, r: p.r * 1.5 } : { ...p })); const a = pick(here), b = pick(here); if (JSON.stringify(w.find(a, b)) !== JSON.stringify(new Way(c).find(a, b))) bad.push(`${say(a)} to ${say(b)}`) } } finally { c.posts = all }
  assert.deepEqual(bad, [])
})
