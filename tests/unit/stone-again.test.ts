import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bytes, json, Lost } from '../../src/stone/engine/again'
import { Rooms } from '../../src/stone/engine/rooms'

const quick = [1, 2, 3], good = () => new Response('{"a":1}', { headers: { 'content-length': '7' } }), refused = () => Promise.reject(new TypeError('Failed to fetch'))
/** A line that answers as told, one answer after another, the last for ever. */
const line = (...says: (() => Response | Promise<Response>)[]) => { const asked: string[] = []; return { asked, get: (async (u: string) => { asked.push(u); return says[Math.min(asked.length, says.length) - 1]() }) as unknown as typeof fetch } }
/** A body that gives these pieces and then goes on as told. */
const body = (pieces: string[], then: (c: ReadableStreamDefaultController<Uint8Array>) => void, headers: Record<string, string> = {}) => () => new Response(new ReadableStream<Uint8Array>({ start(c) { for (const p of pieces) c.enqueue(new TextEncoder().encode(p)); then(c) } }), { headers })
const status = (n: number) => () => new Response('no', { status: n })

test('what comes at the first question is asked for once and without waiting', async () => {
  const l = line(good), first = json('/a', { ...l, pauses: [1e9] }); assert.equal(l.asked.length, 1, 'the question goes out in the same breath'); assert.deepEqual(await first, { a: 1 }); assert.equal(l.asked.length, 1)
})
test('a download lost once, or three times, comes all the same', async () => {
  for (const n of [1, 3]) { const l = line(...Array.from({ length: n }, () => refused), good); assert.deepEqual(await json('/a', { ...l, pauses: quick }), { a: 1 }); assert.equal(l.asked.length, n + 1) }
})
test('one that is always lost is asked for four times and then given up', async () => {
  const l = line(refused); await assert.rejects(bytes('/a', { ...l, pauses: quick }), (e: Lost) => e instanceof Lost && e.passing && /Failed to fetch/.test(e.message)); assert.equal(l.asked.length, 4)
})
test('a server that is busy or broken is asked again; what is not there is not', async () => {
  for (const n of [429, 500, 503]) { const l = line(status(n), good); assert.deepEqual(await json('/a', { ...l, pauses: quick }), { a: 1 }); assert.equal(l.asked.length, 2) }
  for (const n of [404, 403, 410]) { const l = line(status(n), good); await assert.rejects(bytes('/a', { ...l, pauses: quick }), (e: Lost) => e.status === n && !e.passing); assert.equal(l.asked.length, 1) }
})
test('a body that breaks off, or ends too soon, is lost; a whole one is put together from its pieces', async () => {
  const off = body(['{"a"'], (c) => setTimeout(() => c.error(new TypeError('network error')), 2)), short = body(['{"a"'], (c) => c.close(), { 'content-length': '7' })
  for (const bad of [off, short]) { const l = line(bad, good); assert.deepEqual(await json('/a', { ...l, pauses: quick }), { a: 1 }); assert.equal(l.asked.length, 2) }
  const long = 'x'.repeat(50000); for (const h of [{}, { 'content-length': '150000' }, { 'content-length': '900', 'content-encoding': 'br' }] as Record<string, string>[]) assert.equal(new TextDecoder().decode(await bytes('/a', line(body([long, long, long], (c) => c.close(), h)))), long.repeat(3))
  assert.equal((await bytes('/a', line(() => new Response(null)))).byteLength, 0)
})
test('silence counts as lost, before the answer and in the middle of it; a slow line that still gives something does not', async () => {
  const o = { pauses: quick, silent: 60, queued: 60 }
  for (const mute of [() => new Promise<Response>(() => {}), body(['{'], () => {})]) { const l = line(mute, good); assert.deepEqual(await json('/a', { ...l, ...o }), { a: 1 }); assert.equal(l.asked.length, 2) }
  const slow = line(body([], (c) => { let n = 0; const t = setInterval(() => { c.enqueue(new Uint8Array([n])); if (++n === 8) { clearInterval(t); c.close() } }, 25) })); assert.equal((await bytes('/a', { ...slow, ...o })).byteLength, 8); assert.equal(slow.asked.length, 1)
})
test('one that goes silent again and again is given up sooner where somebody waits for it; one that is refused or slow is not', async () => {
  const mute = () => new Promise<Response>(() => {}), o = { pauses: quick, silent: 40, queued: 40, hangs: 2 }
  const l = line(mute); await assert.rejects(bytes('/a', { ...l, ...o }), (e: Lost) => e.mute && e.passing); assert.equal(l.asked.length, 2)
  const once = line(mute, refused, good); assert.deepEqual(await json('/a', { ...once, ...o }), { a: 1 }); assert.equal(once.asked.length, 3)
  const slow = line(body([], (c) => { let n = 0; const t = setInterval(() => { c.enqueue(new Uint8Array([n])); if (++n === 12) { clearInterval(t); c.close() } }, 20) })); assert.equal((await bytes('/a', { ...slow, ...o })).byteLength, 12); assert.equal(slow.asked.length, 1)
})
test('one that waits its turn while others arrive is given longer', async () => {
  const other = bytes('/b', { ...line(body([], (c) => { let n = 0; const t = setInterval(() => { c.enqueue(new Uint8Array(1)); if (++n === 12) { clearInterval(t); c.close() } }, 25) })), silent: 1000 })
  const l = line(() => new Promise<Response>((k) => setTimeout(() => k(good()), 200)), refused); assert.deepEqual(await json('/a', { ...l, silent: 60, queued: 1000 }), { a: 1 }); assert.equal(l.asked.length, 1); await other
})
test('whoever leaves ends it at once, on the line or between two questions, and it is not asked for again', async () => {
  for (const [says, pauses] of [[() => new Promise<Response>(() => {}), quick], [refused, [5000]], [body(['{'], () => {}), quick]] as const) {
    const l = line(says), stop = new AbortController(), t = performance.now(); setTimeout(() => stop.abort(), 30)
    await assert.rejects(bytes('/a', { ...l, pauses: [...pauses], signal: stop.signal }), { name: 'AbortError' }); assert.ok(performance.now() - t < 1000); assert.equal(l.asked.length, 1)
  }
  const l = line(good); await assert.rejects(bytes('/a', { ...l, signal: AbortSignal.abort() }), { name: 'AbortError' }); assert.equal(l.asked.length, 0)
})
test('all tries together may be given a time', async () => {
  const t = performance.now(); await assert.rejects(bytes('/a', { ...line(refused), pauses: [20, 5000], within: 80 }), Lost); assert.ok(performance.now() - t < 1000)
})

const rooms = (says: Record<string, (() => Response | Promise<Response>)[]>, later = 10) => {
  const lines = new Map(Object.entries(says).map(([u, s]) => [u, line(...s)])), r = new Rooms(1e9, (id) => (id === 'a' ? 0 : 1), (u, signal) => bytes(u, { signal, get: lines.get(u)!.get, pauses: quick }), later)
  r.set(['a', 'b'].map((id) => ({ id, files: Object.keys(says).filter((u) => u.startsWith(id)) }))); return { r, asked: (u: string) => lines.get(u)!.asked.length }
}
const until = async (ok: () => boolean) => { for (let k = 0; k < 200 && !ok(); k++) await new Promise((r) => setTimeout(r, 10)); assert.ok(ok()) }

test('a room whose file cannot be had does not hold the others, and is asked for in the background until it comes', async () => {
  const { r, asked } = rooms({ a1: [...Array.from({ length: 9 }, () => refused), good], b1: [good] }); await r.bring(['a1', 'b1']); assert.ok(r.has('a') && !r.here(['a1']) && r.here(['b1'])); assert.equal(asked('a1'), 4)
  await until(() => r.here(['a1'])); assert.equal(asked('a1'), 10); r.stop()
})
test('a room’s file that is not there is not asked for again in the background; and after leaving nothing is', async () => {
  const { r, asked } = rooms({ a1: [status(404)], b1: [refused] }); r.follow(); await until(() => r.has('a') && r.has('b')); r.stop(); const n = asked('b1'); await new Promise((k) => setTimeout(k, 60)); assert.equal(asked('a1'), 1); assert.equal(asked('b1'), n)
})
test('a download ends when the last who wants it turns away, and not before; that is no failure, and it can be had later', async () => {
  let give: (r: Response) => void = () => {}; const wait = () => new Promise<Response>((k) => (give = k)), { r, asked } = rooms({ a1: [wait, wait, good], b1: [good] }), one = new AbortController(), two = new AbortController()
  const p = r.take('a1', one.signal), q = r.take('a1', two.signal); one.abort(); await assert.rejects(p, { name: 'AbortError' }); give(good()); assert.equal((await q).byteLength, 7); assert.equal(asked('a1'), 1)
  const s = rooms({ a1: [wait, good], b1: [good] }), gone = new AbortController(), l = s.r.take('a1', gone.signal); gone.abort(); await assert.rejects(l, { name: 'AbortError' }); assert.ok(!s.r.has('a')); assert.equal((await s.r.take('a1')).byteLength, 7); assert.equal(s.asked('a1'), 2); r.stop(); s.r.stop()
})
