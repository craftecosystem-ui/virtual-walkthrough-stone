/** A file is fetched once though it is asked for twice (public/sw.js), and there is one unpacker for all who unpack (engine/unpacker.ts). */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import vm from 'node:vm'
import { borrow } from '../../src/stone/engine/unpacker'

const HERE = 'https://museum.example.org', LIGHT = '/world/ring-light.d2d439f2.ktx2'
/** The worker with a store that really keeps, and a net whose answers are given by hand. */
function worker() {
  const heard: Record<string, (e: unknown) => void> = {}, store = new Map<string, Response>(), net: { url: string; send: (r: Response) => void; lose: () => void }[] = []; let full = false
  const c = { match: async (r: { url: string }) => store.get(r.url)?.clone(), keys: async () => [...store.keys()].map((url) => ({ url })), delete: async (k: { url: string }) => store.delete(k.url), put: async (r: { url: string }, a: Response) => { const b = await a.arrayBuffer(); if (full) throw new Error('no room'); store.set(r.url, new Response(b)) } }
  vm.runInNewContext(fs.readFileSync('public/sw.js', 'utf8'), { self: { navigator: { userAgent: 'Chrome/143' }, addEventListener: (k: string, f: (e: unknown) => void) => { heard[k] = f }, location: { origin: HERE } }, URL, AbortController, caches: { open: async () => c }, fetch: (r: { url: string }) => new Promise<Response>((send, no) => net.push({ url: r.url, send, lose: () => no(new TypeError('lost')) })) })
  const ask = (path = LIGHT) => { let a: Promise<Response> | undefined; heard.fetch({ request: { method: 'GET', url: HERE + path, mode: 'cors', destination: '', cache: 'default', headers: new Headers() }, respondWith: (p: Promise<Response>) => { a = p } }); return a! }
  return { ask, net, fill: () => { full = true } }
}
const soon = () => new Promise((ok) => setTimeout(ok, 5)), size = async (r: Promise<Response>) => (await (await r).arrayBuffer()).byteLength

test('a file let go of and asked for again while it still comes is fetched once', async () => {
  const w = worker(), way = new TransformStream<Uint8Array, Uint8Array>(), pen = way.writable.getWriter(), first = w.ask(); await soon(); w.net[0].send(new Response(way.readable)); void (await first).body!.cancel()
  const again = w.ask(); await soon(); assert.equal(w.net.length, 1); void pen.write(new Uint8Array(7)); void pen.close()
  assert.equal(await size(again), 7); assert.equal(await size(w.ask()), 7); assert.equal(w.net.length, 1)
})
test('another file does not wait for it', async () => { const w = worker(); void w.ask(); void w.ask('/world/other.00000000.ktx2'); await soon(); assert.equal(w.net.length, 2) })
test('if the first is lost, refused or cannot be kept, the second is fetched for itself', async () => {
  for (const how of ['lost', 'refused', 'full'] as const) {
    const w = worker(), first = w.ask(); first.catch(() => {}); await soon(); const again = w.ask(); await soon(); assert.equal(w.net.length, 1)
    if (how === 'lost') w.net[0].lose(); else { if (how === 'full') w.fill(); w.net[0].send(new Response('a', { status: how === 'refused' ? 503 : 200 })) }
    await soon(); assert.equal(w.net.length, 2, how); w.net[1].send(new Response('abc')); assert.equal(await size(again), 3, how)
  }
})
test('one unpacker is lent to all, and ends when the last has given it back', () => {
  const gl = {} as never; let made = 0, ended = 0; const make = () => { made++; return { dispose: () => { ended++ } } as never }, a = borrow(gl, make), b = borrow(gl, make)
  assert.equal(a.ktx, b.ktx); assert.equal(made, 1); a.back(); a.back(); assert.equal(ended, 0); b.back(); assert.equal(ended, 1); borrow(gl, make).back(); assert.equal(made, 2); assert.equal(ended, 2)
})
