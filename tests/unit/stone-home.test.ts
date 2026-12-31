/** The rooms' files and the sculptures are asked for at the museum's CDN first, and come from the site where that does not answer (engine/home.ts, engine/again.ts, public/sw.js). */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import vm from 'node:vm'
import { bytes, json, Lost } from '../../src/stone/engine/again'
import { Home } from '../../src/stone/engine/home'
import { line } from '../../src/stone/engine/line'

const CDN = 'https://cdn.example.org/stone/assets/0123456789ab', AT = { world: `${CDN}/world`, pieces: `${CDN}/pieces` }, HERE = 'https://museum.example.org', ROOM = '/world/ring.d2d439f2.glb'
const good = () => new Response('{"a":1}'), refused = () => Promise.reject(new TypeError('Failed to fetch')), mute = () => new Promise<Response>(() => {}), status = (n: number) => () => new Response('no', { status: n })
/** A net on which the CDN and the site answer as told. */
const net = (cdn: () => Response | Promise<Response>, site: () => Response | Promise<Response> = good) => { const asked: string[] = []; return { asked, get: (async (u: string) => { asked.push(u.startsWith(CDN) ? 'cdn' : 'site'); return u.startsWith(CDN) ? cdn() : site() }) as unknown as typeof fetch } }

test('rooms and sculptures have an address at the CDN, the lists that name them and everything else have none', () => {
  const h = new Home(AT, () => 0, HERE); assert.equal(h.of(ROOM), `${CDN}/world/ring.d2d439f2.glb`); assert.equal(h.of(HERE + ROOM), `${CDN}/world/ring.d2d439f2.glb`, 'the helpers ask by the full address'); assert.equal(h.of('/pieces/nandi.far.glb'), `${CDN}/pieces/nandi.far.glb`)
  for (const u of ['/world/manifest.json', '/world/scatter.json', '/pieces/full.json', '/basis/a.wasm', '/api/content', 'https://other.example.org/world/a.glb', '/worlds/a.glb']) assert.equal(h.of(u), null, u)
  assert.equal(new Home({}, () => 0, HERE).of(ROOM), null); assert.equal(new Home({ world: AT.world }, () => 0, HERE).of('/pieces/a.glb'), null)
})
test('while the CDN answers, the site is not asked', async () => { const n = net(good); assert.deepEqual(await json(ROOM, { ...n, home: new Home(AT) }), { a: 1 }); assert.deepEqual(n.asked, ['cdn']) })
test('one file missing there comes from the site at once, and the next is asked for there again', async () => {
  for (const s of [403, 404]) { const n = net(status(s)), h = new Home(AT); await bytes(ROOM, { ...n, home: h, pauses: [1e9] }); await bytes(ROOM, { ...n, home: h, pauses: [1e9] }); assert.deepEqual(n.asked, ['cdn', 'site', 'cdn', 'site']) }
})
test('a CDN that is gone, broken or silent is left alone for five minutes, and nobody waits for it twice', async () => {
  for (const bad of [refused, status(503), mute]) {
    let now = 0; const n = net(bad), h = new Home(AT, () => now), o = { ...n, home: h, silent: 40, queued: 40, pauses: [1e9] }, t = performance.now(); await bytes(ROOM, o); await bytes('/world/b.glb', o); assert.deepEqual(n.asked, ['cdn', 'site', 'site']); assert.ok(performance.now() - t < 1000)
    now = 299999; assert.equal(h.of(ROOM), null); now = 300001; assert.ok(h.of(ROOM))
    now = 0; assert.equal(h.of(ROOM), null); await bytes('/pieces/a.glb', o); assert.deepEqual(n.asked.slice(3), ['site']); assert.ok(h.of(ROOM), 'the site only sends on to that host: a sculpture that came by way of it says that it is back')
  }
})
test('a silent CDN is left in time whatever the site sends meanwhile; a sculpture, which is nowhere else, is given up for now', async () => {
  const slowly = () => new Response(new ReadableStream<Uint8Array>({ async start(c) { for (let i = 0; i < 40; i++) { c.enqueue(new Uint8Array(1)); await new Promise((r) => setTimeout(r, 10)) } c.close() } })), h = new Home(AT), n = net(mute, slowly), t = performance.now(), site = bytes('/api/content', { ...n, home: h })
  await bytes(ROOM, { ...n, home: new Home(AT), silent: 60, queued: 60000 }).then(() => assert.ok(performance.now() - t < 900), assert.fail); await site
  const dead = net(mute, mute); h.lost(0); const s = performance.now(); assert.ok(h.hopeless('/pieces/a.glb') && !h.hopeless(ROOM) && !h.hopeless('/pieces/full.json')); await assert.rejects(bytes('/pieces/a.glb', { ...dead, home: h, silent: 60 }), (e: Lost) => e.mute && e.passing); assert.deepEqual(dead.asked, ['site']); assert.ok(performance.now() - s < 500)
})
test('where the CDN does not answer the small copies of the sculptures and the lists about them come from the site itself, under a path of their own; everything else as before', async () => {
  const h = new Home({ ...AT, spare: '/spare/0123456789ab' }, () => 0, HERE), asked: string[] = [], get = (async (u: string) => { asked.push(u); return u.startsWith(CDN) ? refused() : good() }) as unknown as typeof fetch, o = { get, home: h, pauses: [1e9] }
  await bytes('/pieces/nandi.far.glb', o); await bytes(`${HERE}/pieces/durga.far.glb`, o); await json('/pieces/full.json', o)
  assert.deepEqual(asked, [`${CDN}/pieces/nandi.far.glb`, `${HERE}/spare/0123456789ab/nandi.far.glb`, `${HERE}/spare/0123456789ab/durga.far.glb`, `${HERE}/spare/0123456789ab/full.json`])
  assert.ok(!h.hopeless('/pieces/nandi.far.glb')); assert.ok(h.hopeless('/pieces/nandi.glb')); for (const u of ['/pieces/nandi.glb', '/pieces/nandi.full.glb', '/pieces/nandi.steps', '/world/a.far.glb', '/pieces/../a.far.glb']) assert.equal(h.spare(u), null, u); assert.equal(new Home(AT).spare('/pieces/nandi.far.glb'), null)
})
test('a build keeps the small copy of every sculpture in the site, and nothing larger', async () => {
  const { SPARED } = (await import('../../scripts/deploy/spare.mjs' as string)) as { SPARED: RegExp }, files = fs.readdirSync('public/pieces'), kept = files.filter((f) => SPARED.test(f))
  assert.deepEqual(files.filter((f) => /^[\w-]+\.glb$/.test(f)).filter((f) => !kept.includes(f.replace('.glb', '.far.glb'))), []); assert.ok(kept.includes('full.json') && kept.includes('steps.json')); assert.ok(kept.reduce((n, f) => n + fs.statSync(`public/pieces/${f}`).size, 0) < 40e6)
})
test('on a slow line that lives, neither a file that never had its turn nor one that broke off sends the others away from the CDN', async () => {
  const h = new Home(AT), stream = () => new Response(new ReadableStream({ start(c) { let k = 0; const t = setInterval(() => { c.enqueue(new Uint8Array(1)); if (++k === 30) { clearInterval(t); c.close() } }, 20) } }))
  const slow = net(stream), other = bytes('/world/a.glb', { ...slow, home: h, silent: 2000 }), waits = net(() => new Promise<Response>(() => {}))
  await bytes('/world/b.glb', { ...waits, home: h, silent: 200, queued: 300 }); assert.deepEqual(waits.asked, ['cdn', 'site'], 'this one file comes from the site'); assert.ok(h.of('/world/c.glb'), 'the CDN still sends: it is not away')
  const off = net(() => new Response(new ReadableStream({ start(c) { c.enqueue(new Uint8Array(3)); setTimeout(() => c.error(new TypeError('network error')), 5) } }))); await bytes('/world/d.glb', { ...off, home: h }); assert.deepEqual(off.asked, ['cdn', 'site']); assert.ok(h.of('/world/c.glb'))
  await other; assert.deepEqual(slow.asked, ['cdn'])
  let now = 0; const g = new Home(AT, () => now); g.serves(); now = 4000; g.lost(503); assert.ok(g.of('/world/c.glb')); g.lost(0, true); assert.equal(g.of('/world/c.glb'), null, 'nothing for anybody: it is away'); g.serves(); assert.ok(g.of('/world/c.glb'), 'a byte from there: it is back'); now = 9500; g.lost(0); assert.equal(g.of('/world/c.glb'), null)
})
test('a line that breaks off for a moment costs no sculpture; a host that stays away is asked by one question at a time, and serves again as soon as it is back', async () => {
  let now = 0, back = false; const h = new Home(AT, () => now), n = net(refused, () => (back ? good() : refused())), one = '/pieces/a.glb', o = { ...n, home: h, pauses: [1, 1, 1] }
  h.lost(0); const early = bytes(one, { ...o, pauses: [1, 30, 1] }); setTimeout(() => { back = true }, 10); await early; assert.ok(n.asked.length > 1, 'asked again as ever'); assert.equal(h.dead, false)
  back = false; now = 6000; h.lost(0); n.asked.length = 0; now = 12000; assert.ok(h.dead); for (let i = 0; i < 20; i++) await assert.rejects(bytes(one, o), (e: Lost) => e.passing); assert.deepEqual(n.asked, ['site'])
  now = 18000; back = true; await bytes(one, o); assert.equal(h.dead, false); assert.ok(h.of(one)); assert.deepEqual(n.asked, ['site', 'site'])
})
test('a page that stood still for a while under its own work does not take that for the silence of the CDN', async () => {
  const h = new Home(AT), n = net(() => new Promise<Response>((ok) => setTimeout(() => ok(good()), 150))), file = bytes(ROOM, { ...n, home: h, silent: 200 }); await new Promise((r) => setTimeout(r, 5)); const t = performance.now(); while (performance.now() - t < 600); await file; assert.deepEqual(n.asked, ['cdn']); assert.ok(h.of(ROOM))
})
test('a body that breaks off there comes whole from the site', async () => {
  const half = () => new Response(new ReadableStream<Uint8Array>({ start(c) { c.enqueue(new Uint8Array(3)); setTimeout(() => c.error(new TypeError('network error')), 2) } })), n = net(half); assert.equal((await bytes(ROOM, { ...n, home: new Home(AT) })).byteLength, 7); assert.deepEqual(n.asked, ['cdn', 'site'])
})
test('where neither answers it is asked for as often as ever, and then given up', async () => {
  const n = net(refused, refused); await assert.rejects(bytes(ROOM, { ...n, home: new Home(AT), pauses: [1, 1, 1] }), Lost); assert.deepEqual(n.asked, ['cdn', 'site', 'site', 'site', 'site'])
})
test('whoever leaves while the CDN is asked ends it, and the site is not asked', async () => {
  const n = net(mute), stop = new AbortController(), h = new Home(AT); setTimeout(() => stop.abort(), 20); await assert.rejects(bytes(ROOM, { ...n, home: h, signal: stop.signal }), { name: 'AbortError' }); assert.deepEqual(n.asked, ['cdn']); assert.ok(h.of(ROOM), 'the CDN has done nothing wrong')
})
test('shapes from there are counted as packed, though the browser does not say so, and a longer body than was told is whole', async () => {
  const had = line.had, big = net(() => new Response(new Uint8Array(1e6), { headers: { 'content-length': '450000' } })); assert.equal((await bytes(ROOM, { ...big, home: new Home(AT) })).byteLength, 1e6); assert.ok(Math.abs(line.had - had - 0.45) < 0.01)
})

function worker(userAgent: string) {
  const heard: Record<string, (e: unknown) => void> = {}, store = new Map<string, Response>(), asked: string[] = [], name = (k: string | { url: string }) => (typeof k === 'string' ? k : k.url), c = { match: async (k: string) => store.get(name(k))?.clone(), keys: async () => [...store.keys()].map((url) => ({ url })), delete: async (k: string) => store.delete(name(k)), put: async (k: string, a: Response) => { store.set(name(k), new Response(await a.arrayBuffer())) } }
  vm.runInNewContext(fs.readFileSync('public/sw.js', 'utf8'), { self: { navigator: { userAgent }, addEventListener: (k: string, f: (e: unknown) => void) => { heard[k] = f }, location: { origin: HERE } }, URL, caches: { open: async () => c }, fetch: async (r: { url: string }) => { asked.push(r.url); return new Response('abc') } })
  const ask = async (url: string) => { let a: Promise<Response> | null = null; heard.fetch({ request: { method: 'GET', url, mode: 'cors', destination: '', cache: 'default', headers: new Headers() }, respondWith: (p: Promise<Response>) => { a = p } }); const r = await (a as Promise<Response> | null); await r?.arrayBuffer(); await new Promise((ok) => setTimeout(ok, 5)); return !!r }
  return { ask, asked, store }
}
test('a room once fetched is kept on the device, from the CDN or the site, as one copy; an older visitor does not fetch it again', async () => {
  for (const [first, then] of [[AT.world + ROOM.slice(6), HERE + ROOM], [HERE + ROOM, AT.world + ROOM.slice(6)]]) { const w = worker('Chrome/143'); assert.ok(await w.ask(first)); assert.ok(await w.ask(then)); assert.deepEqual(w.asked, [first]); assert.deepEqual([...w.store.keys()], [HERE + ROOM]) }
  const w = worker('Chrome/143'), sky = `${CDN}/world/sky-day.4k.webp`; await w.ask(sky); await w.ask(sky); assert.deepEqual(w.asked, [sky]); assert.deepEqual([...w.store.keys()], [sky], 'its name says nothing of what is in it, the folder does')
})
test('sculptures at the CDN are left to the browser, and in Safari the rooms too', async () => {
  assert.equal(await worker('Chrome/143').ask(`${CDN}/pieces/nandi.far.glb`), false); assert.equal(await worker('AppleWebKit/605.1.15 Version/26.0 Safari/605.1.15').ask(AT.world + ROOM.slice(6)), false); assert.equal(await worker('Chrome/143').ask('https://other.example.org/a.glb'), false)
})
