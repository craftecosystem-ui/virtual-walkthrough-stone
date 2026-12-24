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
