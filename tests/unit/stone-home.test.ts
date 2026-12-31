/** The rooms' files and the sculptures are asked for at the museum's CDN first, and come from the site where that does not answer (engine/home.ts, engine/again.ts, public/sw.js). */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import vm from 'node:vm'
import { bytes, json, letting, Lost } from '../../src/stone/engine/again'
import { Home } from '../../src/stone/engine/home'
import { Lanes, lanes } from '../../src/stone/engine/lanes'
import { line } from '../../src/stone/engine/line'

const CDN = 'https://cdn.example.org/stone/assets/0123456789ab', AT = { world: `${CDN}/world`, pieces: `${CDN}/pieces` }, HERE = 'https://museum.example.org', ROOM = '/world/ring.d2d439f2.glb'
const good = () => new Response('{"a":1}'), refused = () => Promise.reject(new TypeError('Failed to fetch')), mute = () => new Promise<Response>(() => {}), status = (n: number) => () => new Response('no', { status: n })
/** A net on which the CDN and the site answer as told, the CDN also when it is only asked whether it is there: `alive`, else as it answers for a file. */
const net = (cdn: () => Response | Promise<Response>, site: () => Response | Promise<Response> = good, alive = cdn) => { const asked: string[] = [], heads = { n: 0 }; return { asked, heads, answer: 60, get: (async (u: string, o?: RequestInit) => { if (o?.method === 'HEAD') { heads.n++; assert.ok(u.startsWith(CDN) && o.cache === 'no-store'); return alive() } asked.push(u.startsWith(CDN) ? 'cdn' : 'site'); return u.startsWith(CDN) ? cdn() : site() }) as unknown as typeof fetch } }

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
    let now = 0; const n = net(bad), h = new Home(AT, () => now), o = { ...n, home: h, silent: 40, queued: 40, alone: 40, pauses: [1e9] }, t = performance.now(); await bytes(ROOM, o); await bytes('/world/b.glb', o); assert.deepEqual(n.asked, ['cdn', 'site', 'site']); assert.ok(performance.now() - t < 1000)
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
  const h = new Home({ ...AT, spare: '/spare/0123456789ab' }, () => 0, HERE), asked: string[] = [], get = (async (u: string, q?: RequestInit) => { if (q?.method === 'HEAD') return refused(); asked.push(u); return u.startsWith(CDN) ? refused() : good() }) as unknown as typeof fetch, o = { get, home: h, pauses: [1e9] }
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
  const slow = net(stream), t = performance.now(), other = bytes('/world/a.glb', { ...slow, home: h, silent: 2000 }), waits = net(mute, good, good)
  await bytes('/world/b.glb', { ...waits, home: h, silent: 200, queued: 300, alone: 300 }); assert.equal(waits.asked.pop(), 'site', 'a file that alone stands still comes from the site in the end'); assert.ok(waits.asked.length >= 2 && waits.asked.every((q) => q === 'cdn'), 'first it is asked for again where it was'); assert.ok(performance.now() - t > 600, 'and not while the others were still arriving'); assert.ok(h.of('/world/c.glb'), 'the CDN still sends: it is not away')
  const off = net(() => new Response(new ReadableStream({ start(c) { c.enqueue(new Uint8Array(3)); setTimeout(() => c.error(new TypeError('network error')), 5) } })), good, good); await bytes('/world/d.glb', { ...off, home: h }); assert.deepEqual(off.asked, ['cdn', 'cdn', 'site']); assert.ok(h.of('/world/c.glb'))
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
test('a body that breaks off there twice comes whole from the site', async () => {
  const half = () => new Response(new ReadableStream<Uint8Array>({ start(c) { c.enqueue(new Uint8Array(3)); setTimeout(() => c.error(new TypeError('network error')), 2) } })), n = net(half, good, good); assert.equal((await bytes(ROOM, { ...n, home: new Home(AT) })).byteLength, 7); assert.deepEqual(n.asked, ['cdn', 'cdn', 'site'])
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

test('silence alone sends nobody away: a host that says it is there is waited for, and its file is neither thrown away nor asked for twice', async () => {
  for (const cdn of [() => new Promise<Response>((ok) => setTimeout(() => ok(good()), 500)), () => new Response(new ReadableStream<Uint8Array>({ start(c) { c.enqueue(new Uint8Array(3)); setTimeout(() => { c.enqueue(new Uint8Array(4)); c.close() }, 500) } }))]) {
    const h = new Home(AT), n = net(cdn, good, good), all = await Promise.all(['a', 'b', 'c'].map((k) => bytes(`/world/${k}.glb`, { ...n, home: h, silent: 40 }))); assert.deepEqual(all.map((b) => b.byteLength), [7, 7, 7]); assert.deepEqual(n.asked, ['cdn', 'cdn', 'cdn']); assert.ok(n.heads.n >= 1 && n.heads.n <= 14, `one question for all of them, not one each: ${n.heads.n}`); assert.ok(h.of(ROOM))
  }
})
test('a file that has not its first byte yet, before its answer or after it, is not asked for again while its host is there, however short the wait for others is', async () => {
  const late = (head: number, body: number) => () => new Promise<Response>((ok) => setTimeout(() => ok(new Response(new ReadableStream<Uint8Array>({ start(c) { setTimeout(() => { c.enqueue(new Uint8Array(7)); c.close() }, body) } }))), head))
  for (const cdn of [late(400, 0), late(0, 400)]) { const n = net(cdn, good, good), h = new Home(AT); assert.equal((await bytes(ROOM, { ...n, home: h, silent: 30, queued: 60, hangs: 2 })).byteLength, 7); assert.deepEqual(n.asked, ['cdn']); assert.ok(h.of(ROOM)) }
})
test('the answer to that question may take as long as a slow line needs; a byte of any file from there does as well; and only when neither comes is the host away', async () => {
  const late = net(() => new Promise<Response>((ok) => setTimeout(() => ok(good()), 400)), good, () => new Promise<Response>((ok) => setTimeout(() => ok(good()), 150))), h = new Home(AT); await bytes(ROOM, { ...late, home: h, silent: 40, answer: 5000 }); assert.deepEqual(late.asked, ['cdn'])
  const g = new Home(AT), asking = g.alive(ROOM, net(mute).get, 80); g.heard = 1; assert.equal(await asking, true); assert.equal(await g.alive(ROOM, net(mute).get, 40), false); assert.equal(await g.alive(ROOM, net(status(403)).get, 40), true, 'it has not got the file, but it is there'); assert.equal(await g.alive(ROOM, net(status(503)).get, 40), false)
})
test('what goes silent is asked for until it comes, in growing pauses, unless somebody said how often', async () => {
  let k = 0; const n = net(mute, () => (++k < 8 ? mute() : good()), mute); assert.equal((await bytes(ROOM, { ...n, home: new Home(AT), silent: 20, queued: 20, alone: 20, pauses: [1, 1] })).byteLength, 7); assert.equal(n.asked.length, 9)
})
test('what the opening cannot do without is not given up while the line still brings something; anything else is, after four times', async () => {
  let k = 0; const n = net(refused, () => (++k < 9 ? refused() : good())), o = { ...n, home: new Home(AT), pauses: [1, 1, 1] }; await bytes('/api/content', { ...net(good), home: new Home(AT) }); assert.equal((await bytes(ROOM, { ...o, needed: true })).byteLength, 7); assert.equal(k, 9); k = 0; await assert.rejects(bytes(ROOM, o), Lost); assert.equal(k, 4)
  await assert.rejects(bytes(ROOM, { ...net(status(404), status(404)), home: new Home(AT), needed: true }), Lost, 'what is not there is not there')
})
test('a helper that finds the CDN away tells the page once; the page does not believe it while it is being served', () => {
  let now = 0, told = 0; const h = new Home(AT, () => now); h.told = () => { told++ }; h.lost(0, true); h.lost(0, true); assert.equal(told, 1); assert.ok(h.away)
  const p = new Home(AT, () => now); p.serves(); now = 1000; p.hearsay(); assert.ok(!p.away); now = 9000; p.hearsay(); assert.ok(p.away)
})
test('large files come six at a time on a slow line, in the order they were asked for, and more on a quick one; whoever leaves gives up the place', async () => {
  assert.deepEqual([0, 0.37, 0.75, 1, 2, 8].map(lanes), [6, 6, 6, 12, 12, 24])
  let most = 2; const l = new Lanes(() => most), went: string[] = [], stop = new AbortController(); assert.ok(l.enter() && l.enter() && !l.enter()); const left = l.turn(stop.signal).then(() => went.push('left'), () => went.push('gone')); void l.turn().then(() => went.push('a')); void l.turn().then(() => went.push('b')); void l.turn().then(() => went.push('c'))
  stop.abort(); await left; assert.deepEqual(went, ['gone']); l.leave(); await new Promise((r) => setTimeout(r)); assert.deepEqual(went, ['gone', 'a']); most = 4; l.stir(); await new Promise((r) => setTimeout(r)); assert.deepEqual(went, ['gone', 'a', 'b', 'c'])
  let on = 0, top = 0; const get = (async () => { top = Math.max(top, ++on); await new Promise((r) => setTimeout(r, 5)); on--; return good() }) as unknown as typeof fetch; await Promise.all(Array.from({ length: 45 }, (_, i) => bytes(`/world/${i}.glb`, { get, home: new Home(AT) }))); assert.ok(top >= 6 && top <= 24, String(top))
})

function worker(userAgent: string) {
  const heard: Record<string, (e: unknown) => void> = {}, store = new Map<string, Response>(), asked: string[] = [], name = (k: string | { url: string }) => (typeof k === 'string' ? k : k.url), c = { match: async (k: string) => store.get(name(k))?.clone(), keys: async () => [...store.keys()].map((url) => ({ url })), delete: async (k: string) => store.delete(name(k)), put: async (k: string, a: Response) => { store.set(name(k), new Response(await a.arrayBuffer())) } }
  vm.runInNewContext(fs.readFileSync('public/sw.js', 'utf8'), { self: { navigator: { userAgent }, addEventListener: (k: string, f: (e: unknown) => void) => { heard[k] = f }, location: { origin: HERE } }, URL, AbortController, caches: { open: async () => c }, fetch: async (r: { url: string }) => { asked.push(r.url); return new Response('abc') } })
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
test('a download the page gives up is given up by the service worker as well, and the next one is asked for anew', async () => {
  const heard: Record<string, (e: unknown) => void> = {}, ends: AbortSignal[] = [], c = { match: async () => undefined, keys: async () => [], delete: async () => true, put: (_: unknown, a: Response) => a.arrayBuffer() }
  vm.runInNewContext(fs.readFileSync('public/sw.js', 'utf8'), { self: { navigator: { userAgent: 'Chrome/143' }, addEventListener: (k: string, f: (e: unknown) => void) => { heard[k] = f }, location: { origin: HERE } }, URL, AbortController, caches: { open: async () => c }, fetch: (_: unknown, o: { signal: AbortSignal }) => { ends.push(o.signal); return new Promise((_ok, no) => o.signal.addEventListener('abort', () => no(o.signal.reason))) } })
  const url = AT.world + ROOM.slice(6), ask = () => { let a!: Promise<Response>; heard.fetch({ request: { method: 'GET', url, mode: 'cors', destination: '', cache: 'default', headers: new Headers() }, respondWith: (p: Promise<Response>) => { a = p } }); return a }
  const one = ask(); await new Promise((r) => setTimeout(r, 5)); heard.message({ data: { type: 'LET_GO', url: 'https://other.example.org/a' } }); assert.equal(ends[0].aborted, false); heard.message({ data: { type: 'LET_GO', url } }); await assert.rejects(one); assert.ok(ends[0].aborted); void ask().catch(() => {}); await new Promise((r) => setTimeout(r, 5)); assert.equal(ends.length, 2); assert.equal(ends[1].aborted, false)
})
test('the page tells the service worker when it asks again for what is still under way there', async () => {
  const was = letting.go, told: string[] = []; letting.go = (u) => { told.push(u) }
  try { const n = net(mute, good, good); await bytes(ROOM, { ...n, home: new Home(AT), silent: 20, queued: 60, alone: 60 }); assert.deepEqual(told, [AT.world + ROOM.slice(6)]); await bytes(ROOM, { ...net(good), home: new Home(AT) }); assert.equal(told.length, 1) } finally { letting.go = was }
})

/** One file after another arrives from there for so many milliseconds. */
const busy = (ms: number) => () => new Response(new ReadableStream({ start(c) { const t0 = performance.now(), t = setInterval(() => { c.enqueue(new Uint8Array(1)); if (performance.now() - t0 > ms) { clearInterval(t); c.close() } }, 10) } }))
test('a file that gets nothing while others arrive is waiting its turn: it stays at the CDN, however often it is asked for again, and is never given up', async () => {
  let k = 0; const h = new Home(AT), n = net(() => (++k < 4 ? mute() : good()), good, good), other = bytes('/world/a.glb', { ...net(busy(1500)), home: h, silent: 1000 }), t = performance.now()
  assert.equal((await bytes(ROOM, { ...n, home: h, silent: 200, alone: 60, queued: 60, hangs: 1 })).byteLength, 7); assert.deepEqual(n.asked, ['cdn', 'cdn', 'cdn', 'cdn']); assert.ok(performance.now() - t > 1100, 'each time it is given longer: 200, 400 and 800'); await other
})
test('from the site as well: no room is called whole without a file that others were served before; once nothing else comes it is given up as before', async () => {
  const h = new Home({}), one = { home: h, silent: 80, queued: 100, hangs: 1, pauses: [1] }, other = bytes('/world/a.glb', { ...net(good, busy(900)), home: h, silent: 1000 }), n = net(good, mute), t = performance.now()
  await assert.rejects(bytes(ROOM, { ...n, ...one }), Lost); assert.ok(performance.now() - t > 850, 'not while others arrive'); assert.ok(n.asked.length > 2 && n.asked.length < 6); await other
})
test('page and helpers tell one another once a second that files come; whoever is told does not say it again', () => {
  const h = new Home(AT); let n = 0; h.fed = () => { n++ }; h.brings(5000); h.brings(5500); assert.equal(n, 1); h.brings(6100); assert.equal(n, 2); h.brings(9000, false); assert.equal(n, 2); assert.equal(h.came, 9000)
})
