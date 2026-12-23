import assert from 'node:assert/strict'
import { test } from 'node:test'
import { docentKeys, LIVE, readSigned, sign, signedBy, publicKey, tidy, type Claims, type Meta, type Wire } from '../../src/stone/live-visitors/protocol'
import { LiveSession, type World } from '../../src/stone/live-visitors/session'
import { Presence, realtime } from '../../src/stone/live-visitors/wire'

const soon = (ms = 120) => new Promise((r) => setTimeout(r, ms))
/** Waits for something to become true; signing takes longer on a busy machine. */
const until = async (f: () => void) => { for (let k = 0; ; k++) { try { return f() } catch (e) { if (k > 150) throw e; await soon(20) } } }
/** A channel in memory: everyone hears everyone else, and `raw` is what a stranger could send. */
function bus() {
  const ends = new Map<number, Parameters<Wire['open']>[0]>(), metas = new Map<string, Meta>(), log: { event: string; payload: unknown }[] = []; let n = 0, up = 0
  const all = () => ends.forEach((e) => e.presence(new Map(metas)))
  const wire = (id: () => string): Wire => { const me = n++; return { open: (on) => { ends.set(me, on); setTimeout(() => { up++; on.status('online') }) }, track: (m) => { metas.set(id(), m); all() }, send: (event, payload) => { const p: unknown = JSON.parse(JSON.stringify(payload)); log.push({ event, payload: p }); ends.forEach((e, k) => { if (k !== me) e.message(event, p) }) }, close: () => { ends.delete(me); metas.delete(id()); all() } } }
  return { wire, log, online: () => up, raw: (event: string, payload: unknown) => ends.forEach((e) => e.message(event, payload)) }
}
const clock = { t: 1_800_000_000_000 }
function person(b: ReturnType<typeof bus>, name: string, at = { x: 0, y: 0, z: 0, yaw: 0 }, more: Partial<World> = {}) {
  let s: LiveSession | null = null; const w: World = { room: 'r', here: () => at, open: () => null, name: () => name, now: () => clock.t, verify: async (t) => JSON.parse(t) as Claims, mint: async (pub) => { const exp = clock.t / 1000 + 1800; return { token: JSON.stringify({ sub: name, name, room: 'r', pub, exp }), exp } }, ...more }
  s = new LiveSession(b.wire(() => s!.id), w); return { s, at }
}

test('two visitors see where the other stands, without a name', async () => {
  const b = bus(), a = person(b, 'Ann'), c = person(b, 'Cai', { x: 3, y: 7.5, z: 4, yaw: 1 }); await soon()
  a.s.tick(); c.s.tick(); await soon()
  assert.equal(a.s.view.others, 1); const p = a.s.peers.get(c.s.id)!; assert.deepEqual([p.x, p.y, p.z, p.placed, p.name], [3, 7.5, 4, true, ''])
  b.raw('p', { id: c.s.id, x: 3, z: 4, y: 1 }); assert.equal(p.y, 0, 'a page from before heights were sent: the floor the plan means'); b.raw('p', { id: c.s.id, x: 3, z: 4, y: 1, h: 'up' }); assert.equal(p.y, 0)
  b.raw('p', { id: c.s.id, x: 20, z: 45, y: 1 }); assert.equal(p.y, 43); b.raw('p', { id: c.s.id, x: 3, z: 4, y: 1, h: 7.5 }); assert.equal(p.y, 7.5)
  assert.doesNotMatch(JSON.stringify(b.log), /Ann|Cai/)
  b.raw('p', { id: c.s.id, x: 'no', z: 1, y: 0 }); b.raw('p', { id: c.s.id, x: 9e9, z: 1, y: 0 }); b.raw('p', null); assert.equal(p.x, 3)
  clock.t += LIVE.staleMs + 1; a.s.tick(); assert.equal(p.placed, false)
  c.s.close(); await soon(); assert.equal(a.s.view.others, 0)
})
test('a tour: invited, followed, spoken to, ended', async () => {
  const b = bus(), at = { x: 1, y: 0, z: 2, yaw: 0 }, d = person(b, 'Dee', at, { open: () => 'durga' }), v = person(b, 'Vee'); await until(() => assert.equal(b.online(), 2))
  assert.equal(await d.s.lead(), true); await until(() => assert.deepEqual(v.s.view.tours.map((t) => t.name), ['Dee']))
  v.s.join(v.s.view.tours[0].id); await until(() => { d.s.tick(); assert.equal(d.s.view.leading!.group, 1); assert.equal(v.s.view.showing, 'durga'); assert.deepEqual([v.s.leader()!.x, v.s.leader()!.z], [1, 2]) })
  v.s.raise(true); await until(() => assert.deepEqual(d.s.view.leading!.hands.map((h) => h.name), ['Vee']))
  d.s.seen(v.s.id); await until(() => { assert.equal(v.s.view.hand, false); assert.equal(v.s.view.note?.key, 'live.seen') })
  assert.equal(v.s.talk('Hello   there'), true); assert.equal(v.s.talk('again'), false, 'too soon'); await until(() => assert.equal(d.s.view.chat[0].text, 'Hello there'))
  clock.t += 2000; d.s.talk('Welcome'); await until(() => assert.deepEqual([v.s.view.chat[1].text, v.s.view.chat[1].docent], ['Welcome', true]))
  d.s.silence(v.s.id, true); await until(() => assert.equal(v.s.view.muted, true)); clock.t += 2000; assert.equal(v.s.talk('hm'), false)
  v.s.follow(false); assert.equal(v.s.leader(), null)
  await d.s.stop(); await until(() => { assert.equal(v.s.view.joined, null); assert.equal(v.s.view.note?.key, 'live.ended') })
})
test('nobody can pretend to be the docent', async () => {
  const b = bus(), d = person(b, 'Dee', { x: 1, y: 0, z: 2, yaw: 0 }), v = person(b, 'Vee'); await soon(); await d.s.lead(); await soon(); v.s.join(v.s.view.tours[0].id); d.s.tick(); await soon()
  const tour = v.s.view.joined!.id, from = d.s.id, evil = await docentKeys(), base = { tour, from, seq: clock.t + 1e6, t: clock.t, k: 'at' as const, d: '{"x":50,"z":50,"y":0}' }
  b.raw('d', await sign(evil.key, base)); b.raw('p', { id: from, x: 50, z: 50, y: 0 }); await soon(); assert.equal(v.s.leader()!.x, 1)
  const real = b.log.filter((m) => m.event === 'd').map((m) => readSigned(m.payload)!); const old = real.find((m) => m.k === 'at')!; d.at.x = 5; clock.t += 300; d.s.tick(); await soon(); assert.equal(v.s.leader()!.x, 5)
  b.raw('d', old); await soon(); assert.equal(v.s.leader()!.x, 5, 'an old message is not played again')
  b.raw('d', { ...real[0], d: real[0].d.replace('Dee', 'Eve') }); await soon(); assert.deepEqual(v.s.view.tours.map((t) => t.name), ['Dee'])
  const no = person(b, 'Nia', undefined, { verify: async () => null }); await soon(); clock.t += LIVE.announceMs; d.s.tick(); await soon(); assert.equal(no.s.view.tours.length, 0, 'the server does not know this token')
  clock.t += LIVE.goneMs + 1; v.s.tick(); assert.equal(v.s.view.joined, null)
})
test('signatures cover every field', async () => {
  const k = await docentKeys(), m = await sign(k.key, { tour: 'a', from: 'b', seq: 1, t: 2, k: 'at', d: '{}' }), pub = await publicKey(k.pub)
  assert.equal(await signedBy(pub, m), true); for (const x of [{ seq: 2 }, { t: 3 }, { k: 'end' as const }, { d: '{ }' }, { tour: 'c' }, { s: 'zz' }]) assert.equal(await signedBy(pub, { ...m, ...x }), false)
  assert.equal(readSigned({ ...m, k: 'own' }), null); assert.equal(readSigned({ ...m, seq: 1.5 }), null)
})
test('talk is tidied, and innocent words are left alone', () => { assert.equal(tidy(' a\u202e b\u0000 '), 'a b'); assert.match(tidy('sh1t'), /^s•+$/); assert.equal(tidy('Classic Scunthorpe, नमस्ते বাংলা'), 'Classic Scunthorpe, नमस्ते বাংলা'); assert.equal(tidy('x'.repeat(999)).length, LIVE.chatLength) })

test('presence follows state and diff by reference', () => {
  const p = new Presence(), m = (r: string, hand = false) => ({ metas: [{ phx_ref: r, hand }] })
  p.state({ a: m('1') }); p.diff({ joins: { a: m('2', true), b: m('3') }, leaves: { a: m('1') } }); assert.deepEqual([...p.now.keys()], ['a', 'b']); assert.equal(p.now.get('a')!.hand, true)
  p.diff({ joins: {}, leaves: { b: m('3') } }); assert.deepEqual([...p.now.keys()], ['a'])
})
test('the realtime wire joins, tracks, sends and hears', () => {
  const out: { topic: string; event: string; payload: Record<string, unknown>; ref: string }[] = []; let sock: { onopen?: () => void; onmessage?: (e: { data: string }) => void; readyState: number; url: string } | null = null
  const keep = (f: Fake) => { sock = f }
  class Fake { readyState = 1; onopen?: () => void; onmessage?: (e: { data: string }) => void; constructor(public url: string) { keep(this) } send(s: string) { out.push(JSON.parse(s) as never) } close() { this.readyState = 3 } }
  const w = realtime('https://x.example', 'k&y', 'room', 'me', Fake as never), said: unknown[] = []
  w.open({ status: (s) => said.push(s), presence: (a) => said.push([...a.keys()]), message: (e, p) => said.push([e, p]) }); w.track({ hand: false }); w.send('p', {}); assert.equal(out.length, 0, 'nothing before it has joined')
  assert.equal(sock!.url, 'wss://x.example/realtime/v1/websocket?apikey=k%26y&vsn=1.0.0'); sock!.onopen!()
  const j = out[0], tell = (event: string, payload: unknown, ref: string | null = null) => sock!.onmessage!({ data: JSON.stringify({ topic: j.topic, event, payload, ref }) }); assert.equal(j.topic, 'realtime:live:room'); assert.equal(j.event, 'phx_join')
  tell('phx_reply', { status: 'ok', response: {} }, j.ref); assert.equal(out[1].event, 'presence'); assert.deepEqual(out[1].payload, { type: 'presence', event: 'track', payload: { hand: false } })
  tell('presence_state', { you: { metas: [{ phx_ref: '1' }] } }); tell('broadcast', { type: 'broadcast', event: 'p', payload: { x: 1 } }); w.send('p', { x: 2 }); assert.deepEqual(out[2].payload, { type: 'broadcast', event: 'p', payload: { x: 2 } })
  assert.deepEqual(said, ['connecting', 'online', ['you'], ['p', { x: 1 }]]); w.close()
})
