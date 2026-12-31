import assert from 'node:assert/strict'
import { test } from 'node:test'
import { NEVER, Rooms } from '../../src/stone/engine/rooms'

const tick = () => new Promise((r) => setTimeout(r, 5))
const make = (at: { room: string }, limit = 1e9, fail: Record<string, number> = {}) => {
  const asked: string[] = [], order = ['a', 'b', 'c']
  const r = new Rooms(limit, (id) => Math.abs(order.indexOf(id) - order.indexOf(at.room)), async (u) => { asked.push(u); await tick(); if (fail[u]) { fail[u]--; throw new Error('no') } return new ArrayBuffer(100) })
  r.set(order.map((id) => ({ id, files: [`${id}.far.glb`, `${id}.glb`] }))); return { r, asked }
}

test('rooms follow nearest first, each whole before the next', async () => {
  const { r, asked } = make({ room: 'a' }); r.follow(1); while (r.left) await tick()
  assert.deepEqual(asked, ['a.far.glb', 'a.glb', 'b.far.glb', 'b.glb', 'c.far.glb', 'c.glb'])
})
test('the order turns when the visitor does', async () => {
  const at = { room: 'a' }, { r, asked } = make(at); r.follow(1); await tick(); at.room = 'c'; while (r.left) await tick()
  assert.ok(asked.indexOf('c.glb') < asked.indexOf('b.glb'))
})
test('what the first rooms need is there before the doors open, and nothing is fetched twice', async () => {
  const { r, asked } = make({ room: 'a' }); let k = 0
  await r.bring(['a.far.glb', 'a.glb', 'a.glb', 'b.far.glb'], (n) => { assert.ok(n >= k); k = n })
  assert.equal(k, 1); assert.ok(r.has('a')); assert.ok(!r.has('b')); r.follow(3)
  await Promise.all([r.take('b.glb'), r.take('b.glb')]); while (r.left) await tick()
  assert.equal(new Set(asked).size, asked.length)
})
test('a file that never comes does not hold the doors, and is asked for anew by whoever needs it', async () => {
  const { r, asked } = make({ room: 'a' }, 1e9, { 'a.glb': 1, 'b.glb': 99 }); await r.bring(['a.glb', 'b.glb']); assert.ok(!r.here(['a.glb']))
  assert.equal(asked.filter((u) => u === 'b.glb').length, 1) // the question itself is repeated in again.ts
  await assert.rejects(r.take('b.glb')); assert.equal((await r.take('a.glb')).byteLength, 100); r.stop()
})
test('over the limit the farthest room is let go of, never the visitor’s own, and it can be had again', async () => {
  const { r, asked } = make({ room: 'a' }, 400); await r.bring(['c.far.glb', 'c.glb', 'a.far.glb', 'a.glb', 'b.far.glb', 'b.glb'])
  const n = asked.length; await r.take('a.glb'); await r.take('a.far.glb'); assert.equal(asked.length, n)
  await r.take('c.glb'); assert.equal(asked.length, n + 1)
})
test('it can be told whether a room’s own files are here, and what is still to come', async () => {
  const { r } = make({ room: 'a' }); assert.ok(!r.here(['a.glb'])); assert.equal(r.coming.length, 6)
  await r.bring(['a.glb', 'a.far.glb']); assert.ok(r.here(['a.glb', 'a.far.glb'])); assert.ok(!r.here(['a.glb', 'b.glb'])); assert.deepEqual(r.coming, ['b.far.glb', 'b.glb', 'c.far.glb', 'c.glb'])
})
test('what is wished for comes before the visitor’s own room, and afterwards the old order goes on', async () => {
  const { r, asked } = make({ room: 'a' }); r.prefer(['c.glb', 'c.far.glb']); r.follow(1); while (r.left) await tick()
  assert.deepEqual(asked, ['c.glb', 'c.far.glb', 'a.far.glb', 'a.glb', 'b.far.glb', 'b.glb'])
})
test('for a jump the other rooms’ downloads end, those it needs itself go on, and nothing is lost by it', async () => {
  const asked: string[] = [], ended: string[] = [], go = new AbortController(), r = new Rooms(1e9, () => 0, (u, signal) => new Promise((ok, no) => { asked.push(u); signal.addEventListener('abort', () => { ended.push(u); no(new Error('stopped')) }); setTimeout(() => ok(new ArrayBuffer(1)), 30) }))
  r.set([{ id: 'a', files: ['a1', 'a2', 'a3', 'a4'] }, { id: 'b', files: ['b1'] }]); r.follow(3, go.signal); await tick()
  r.prefer(['a2', 'b1']); r.hold(['a2', 'b1']); go.abort(); await tick(); assert.deepEqual(ended.sort(), ['a1', 'a3'])
  r.follow(3, new AbortController().signal); while (r.left) await tick()
  assert.equal(asked[3], 'b1'); assert.equal(asked.filter((u) => u === 'a2').length, 1); assert.equal(asked.filter((u) => u === 'a1').length, 2)
})
test('a room of no rank is not fetched ahead, but can be had', async () => {
  const asked: string[] = [], r = new Rooms(1e9, (id) => (id === 'far' ? NEVER : 0), async (u) => { asked.push(u); return new ArrayBuffer(1) }); r.set([{ id: 'near', files: ['n'] }, { id: 'far', files: ['f'] }])
  r.follow(2); await tick(); assert.deepEqual(asked, ['n']); r.prefer(['f']); r.follow(2); await tick(); assert.deepEqual(asked, ['n', 'f'])
})
test('while a place is waited for alone nothing else is begun, and the rest goes on by itself afterwards', async () => {
  const asked: string[] = [], open = new Map<string, () => void>(), r = new Rooms(1e9, () => 1, (u) => new Promise((ok) => { asked.push(u); open.set(u, () => ok(new ArrayBuffer(1))) })), soon = () => new Promise((k) => setTimeout(k, 5))
  r.set([{ id: 'a', files: ['a1', 'a2', 'a3'] }]); r.prefer(['x', 'y'], true); r.follow(6); await soon(); assert.deepEqual(asked, ['x', 'y'])
  open.get('x')!(); await soon(); assert.deepEqual(asked, ['x', 'y']); open.get('y')!(); await soon(); assert.deepEqual(asked, ['x', 'y', 'a1', 'a2', 'a3'])
})

test('a device held in the hand lets go of what it has unpacked, but only once its browser gives it back at once, and never of the light copies', async () => {
  const near = (i: number) => `/pieces/${i}.glb`, far = (i: number) => `/pieces/${i}.far.glb`, N = 12, files = [...Array(N)].flatMap((_, i) => [far(i), near(i)]), nap = (ms: number) => new Promise((k) => setTimeout(k, ms)), kept = (r: Rooms) => (r as unknown as { kept: Map<string, ArrayBuffer> }).kept
  const world = (few?: number) => { const w = { wait: 0, gone: false, asked: [] as string[], r: null as unknown as Rooms }; w.r = new Rooms(1000, (id) => Number(id), async (u) => { w.asked.push(u); if (w.wait) await nap(w.wait); if (w.gone) throw new Error('no line'); return new ArrayBuffer(10) }, 1e6); w.r.set([...Array(N)].map((_, i) => ({ id: String(i), files: [far(i), near(i)] }))); if (few) w.r.sparing(few); return w }
  { const w = world(150); await w.r.bring(files); assert.equal(kept(w.r).size, 24); w.r.used(far(0)); w.r.used(near(0)); w.r.used(near(1)); await nap(5) // the store answers at once
    assert.deepEqual(w.asked.slice(24), [near(0)]); assert.ok(!kept(w.r).has(near(0)) && !kept(w.r).has(near(1))); for (let i = 0; i < N; i++) assert.ok(kept(w.r).has(far(i)), `the light copy ${i} stays`); assert.equal(kept(w.r).size, 15) /* and of the others the nearest rooms' */; assert.ok(kept(w.r).has(near(2)) && !kept(w.r).has(near(11)))
    assert.ok(w.r.here(files)); assert.equal(w.r.next(), null); assert.equal((await w.r.take(near(1))).byteLength, 10); w.r.used(near(1)); assert.ok(!kept(w.r).has(near(1)))
    w.gone = true; await w.r.take(far(9)); await assert.rejects(w.r.take(near(9))); w.gone = false // no connection and nothing in the store: the light copy is there, and from now on all is kept
    await w.r.take(near(5)); await w.r.take(near(9)); await w.r.take(near(1)); w.r.used(near(1)); await nap(5); assert.ok(kept(w.r).has(near(1)) && kept(w.r).has(near(9))); w.r.stop() }
  { const w = world(150), store = () => (w.r as unknown as { store: boolean }).store; await w.r.bring(files); w.r.used(near(0)); await nap(5); assert.ok(store()) // the page itself stands still for over a second while a file comes: the store is not to blame
    w.wait = 5; const file = w.r.take(near(0)); for (const t = performance.now(); performance.now() - t < 1300; ); await file; assert.ok(store()); w.wait = 1400; await w.r.take(near(1)).catch(() => {}); assert.ok(store(), 'it was here'); w.r.used(near(1)); await w.r.take(near(1)); assert.ok(!store(), 'and this one really was slow'); w.r.stop() }
  { const w = world(150); await w.r.bring(files); w.wait = 300; for (let i = 0; i < 5; i++) { w.r.used(near(i)); await nap(320) } assert.equal(kept(w.r).size, 24); assert.equal(w.asked.length, 24 + 3); w.r.stop() } // no store: tried three times, and nothing let go of
  { const w = world(150); await w.r.bring(files); w.gone = true; for (let i = 0; i < 5; i++) { w.r.used(near(i)); await nap(2) } assert.equal(kept(w.r).size, 24); assert.ok(w.r.here(files)); w.r.stop() } // no connection while it is tried
  { const w = world(); await w.r.bring(files); w.r.used(near(0)); await nap(5); assert.equal(w.asked.length, 24); assert.equal(kept(w.r).size, 24); w.r.stop() } // elsewhere all is as it was
})
test('however often the order is asked again, nothing stays behind on the signal', async () => {
  let on = 0; const stop = new AbortController(), s = stop.signal, add = s.addEventListener.bind(s), off = s.removeEventListener.bind(s)
  s.addEventListener = ((...a: Parameters<typeof add>) => { on++; add(...a) }) as typeof add; s.removeEventListener = ((...a: Parameters<typeof off>) => { on--; off(...a) }) as typeof off
  const { r } = make({ room: 'a' }); r.prefer(['a.glb', 'b.glb'], true); for (let n = 0; n < 50; n++) r.follow(3, s); await tick(); r.prefer([]); r.follow(3, s); while (r.left) await tick(); await tick()
  for (let n = 0; n < 50; n++) r.follow(3, s); await tick(); assert.equal(on, 0)
})
test('a file that could not go on later where it stopped is brought to its end, whoever turns away', async () => {
  const ended: string[] = [], go = new AbortController(), r = new Rooms(1e9, () => 0, (u, signal) => new Promise((ok, no) => { signal.addEventListener('abort', () => { ended.push(u); no(new Error('stopped')) }); setTimeout(() => ok(new ArrayBuffer(1)), 30) }), undefined, (u) => u === 'packed')
  r.set([{ id: 'a', files: ['packed', 'open'] }]); r.follow(3, go.signal); await tick(); go.abort(); await new Promise((k) => setTimeout(k, 50)); assert.deepEqual(ended, ['open']); assert.ok(r.here(['packed']))
})
test('for whoever will not wait the first room gets the whole line: what is under way for it goes on, the rest stops, and what had not begun follows', async () => {
  const asked: string[] = [], ended: string[] = [], go = new AbortController(), r = new Rooms(1e9, () => 0, (u, signal) => new Promise((ok, no) => { asked.push(u); signal.addEventListener('abort', () => { ended.push(u); no(new Error('stopped')) }); setTimeout(() => ok(new ArrayBuffer(1)), 30) }))
  const first = Array.from({ length: 10 }, (_, k) => `f${k}`), others = ['o1', 'o2', 'o3', 'o4', 'o5', 'o6', 'o7', 'o8']; const all = r.bring(['f0', 'f1', ...others, ...first.slice(2)], undefined, undefined, go.signal); await tick()
  r.hold(first); go.abort(); await all; assert.deepEqual(ended, others.slice(0, 6)); await r.bring(first); assert.ok(r.here(first)); assert.equal(asked.filter((u) => u === 'f0').length, 1); assert.ok(!asked.includes('o8'))
})
