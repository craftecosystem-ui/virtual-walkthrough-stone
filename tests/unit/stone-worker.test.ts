/** What the service worker (public/sw.js) leaves to the browser, and that a download lost with a worker is asked for again past it (engine/again.ts). */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import vm from 'node:vm'
import { bytes, Lost } from '../../src/stone/engine/again'

const HERE = 'https://museum.example.org', MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15'
const IPAD_CHROME = 'Mozilla/5.0 (iPad; CPU OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0 Mobile/15E148 Safari/604.1'
const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36', FIREFOX = 'Mozilla/5.0 (X11; Linux x86_64; rv:146.0) Gecko/20100101 Firefox/146.0'
const LARGE = ['/world/relief.20425b58.ktx2', '/world/terrain.4e915d96.glb', '/world/sky-day.4k.webp', '/world/moon.1k.webp']
function worker(userAgent: string, kept: string[] = []) {
  const heard: Record<string, (e: unknown) => void> = {}, store = new Set(kept.map((p) => HERE + p)), c = { match: async () => undefined, put: async (u: string) => { store.add(u) }, keys: async () => [...store].map((url) => ({ url })), delete: async (k: { url: string }) => store.delete(k.url) }
  vm.runInNewContext(fs.readFileSync('public/sw.js', 'utf8'), { self: { navigator: { userAgent }, addEventListener: (k: string, f: (e: unknown) => void) => { heard[k] = f }, location: { origin: HERE }, clients: { claim: async () => {} } }, URL, caches: { open: async () => c, keys: async () => [] }, fetch: async () => new Response(''), Response, console })
  const takes = (path: string, o: object = {}) => { let t = false; heard.fetch({ request: { method: 'GET', url: HERE + path, mode: 'cors', destination: '', cache: 'default', headers: new Headers(), ...o }, respondWith: (p: Promise<unknown>) => { t = true; void p.catch?.(() => {}) }, waitUntil() {} }); return t }
  const say = (data: unknown) => { let p: Promise<unknown> | undefined; heard.message({ data, waitUntil: (q: Promise<unknown>) => { p = q } }); return p }
  return { takes, store, say, wake: () => new Promise<void>((ok) => heard.activate({ waitUntil: (p: Promise<void>) => void p.then(ok) })) }
}
test('in Safari, and in every browser on an iPad, the large files of the rooms do not go through the worker', () => {
  for (const who of [MAC, IPAD_CHROME]) { const w = worker(who); for (const p of LARGE) assert.equal(w.takes(p), false, p); for (const p of ['/_next/static/a.js', '/api/content', '/audio/a.mp3']) assert.equal(w.takes(p), true, p); assert.equal(w.takes('/gallery', { mode: 'navigate' }), true) }
  for (const who of [CHROME, FIREFOX]) for (const p of LARGE) assert.equal(worker(who).takes(p), true, p)
})
test('there it lets go of what an earlier worker kept of them, and of nothing else', async () => {
  const other = '/_next/static/a.js', a = worker(MAC, [...LARGE, other]), b = worker(CHROME, [...LARGE, other]); await a.wake(); await b.wake()
  assert.deepEqual([...a.store], [HERE + other]); assert.equal(b.store.size, LARGE.length + 1)
})
test('what is asked for again goes past the worker in every browser', () => { for (const who of [MAC, CHROME, FIREFOX]) for (const p of [...LARGE, '/audio/a.mp3']) assert.equal(worker(who).takes(p, { cache: 'reload' }), false, p) })

test('only the first question goes the usual way', async () => {
  const how: unknown[] = [], get = (async (_: string, o: RequestInit) => { how.push(o.cache); if (how.length < 3) throw new TypeError('Service Worker context closed'); return new Response('a') }) as unknown as typeof fetch
  await bytes('/a', { get, pauses: [1, 1, 1] }); assert.deepEqual(how, [undefined, 'reload', 'reload'])
})
test('a model whose end is missing is lost, though it came packed and nothing else says so', async () => {
  const glb = new Uint8Array(64), v = new DataView(glb.buffer); v.setUint32(0, 0x46546c67, true); v.setUint32(4, 2, true); v.setUint32(8, 64, true)
  const send = (n: number) => new Response(glb.slice(0, n), { headers: { 'content-encoding': 'br', 'content-length': '20' } }); let k = 0
  assert.equal((await bytes('/a.glb', { get: (async () => send(k++ ? 64 : 40)) as unknown as typeof fetch, pauses: [1] })).byteLength, 64); assert.equal(k, 2)
  await assert.rejects(bytes('/a.glb', { get: (async () => send(40)) as unknown as typeof fetch, pauses: [1] }), (e: Lost) => e.passing)
})
test('a room’s file put together out of two parts is kept under the room’s name, and nothing else is', async () => {
  const w = worker(CHROME); await w.say({ type: 'KEEP', url: 'https://cdn.example/stone/assets/abcdef012345/world/court.01234567.ktx2', body: new Uint8Array(9) }); const far = 'https://cdn.example/stone/assets/abcdef012345/world/rock.webp'; await w.say({ type: 'KEEP', url: far, body: new Uint8Array(9) }); assert.ok(w.store.has(far)); await w.say({ type: 'KEEP', url: '/api/content', body: new Uint8Array(9) })
  assert.deepEqual([...w.store].filter((u) => /court|api/.test(u)), [HERE + '/world/court.01234567.ktx2']); const m = worker(MAC); await m.say({ type: 'KEEP', url: '/world/court.01234567.ktx2', body: new Uint8Array(9) }); assert.equal(m.store.size, 0)
})
