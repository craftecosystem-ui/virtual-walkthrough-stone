import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compiled, Crew, DOUBT, Quiet, Vain, VAIN } from '../../src/stone/engine/patience'
import { picture } from '../../src/stone/engine/unpacker'

/** A clock that goes on only when everybody waits, always to whoever wakes first, so that minutes take no time and two who wait do not make it run twice as fast. */
const clock = () => {
  let t = 0, due = false; const asleep: { at: number; wake: () => void }[] = []
  const next = () => { due = false; const s = asleep.sort((a, b) => a.at - b.at).shift(); if (!s) return; t = Math.max(t, s.at); s.wake(); if (asleep.length) turn() }, turn = () => { if (!due) { due = true; setImmediate(next) } }
  return { now: () => t, wait: (ms: number) => new Promise<void>((wake) => { asleep.push({ at: t + ms, wake }); turn() }) }
}
/** A renderer whose programs become ready at the times given. */
const painter = (at: number[], now: () => number, lost = () => false) => {
  const kinds = at.map((ms) => ({ ms })), of = new Map(kinds.map((k) => [k, { currentProgram: { isReady: () => now() >= k.ms } }]))
  return { compile: () => new Set(kinds), properties: { get: (k: never) => of.get(k) }, getContext: () => ({ getExtension: () => ({}), isContextLost: lost }) } as never
}
const thing = {} as never, silent = async (f: () => Promise<unknown>) => { const was = console.warn, said: string[] = []; console.warn = (...a: unknown[]) => { said.push(a.join(' ')) }; try { await f() } finally { console.warn = was } return said }

test('programs are waited for as long as one after the other becomes ready, however long all of it takes', async () => {
  const c = clock(), said = await silent(() => compiled(painter([10, VAIN - 1000, 2 * VAIN - 3000, 3 * VAIN - 5000], c.now), thing, thing, null, c.wait, c.now))
  assert.ok(c.now() >= 3 * VAIN - 5000 && c.now() < 3 * VAIN, `${c.now()}`); assert.deepEqual(said, [])
})

test('a program that never becomes ready holds nobody for ever', async () => {
  const c = clock(), said = await silent(() => compiled(painter([20, Infinity], c.now), thing, thing, null, c.wait, c.now))
  assert.ok(c.now() >= VAIN && c.now() < VAIN + 2000, `${c.now()}`); assert.equal(said.length, 1)
  const from = c.now(); await silent(() => compiled(painter([Infinity], c.now), thing, thing, null, c.wait, c.now)); assert.ok(c.now() - from < DOUBT + 100, 'the next step does not wait as long again')
  const t = c.now(); await compiled(painter([t + 100], c.now), thing, thing, null, c.wait, c.now); await silent(() => compiled(painter([Infinity], c.now), thing, thing, null, c.wait, c.now)); assert.ok(c.now() - t >= VAIN, 'one has come again: patient as before')
})

test('nobody waits for programs of a card that was lost', async () => {
  const c = clock(); await compiled(painter([Infinity], c.now, () => c.now() > 500), thing, thing, null, c.wait, c.now); assert.ok(c.now() < 1000, `${c.now()}`)
})

test('a page that stood still, or a laptop that slept, has waited for nobody', () => {
  let t = 0; const q = new Quiet(() => t); q.since('a'); t += 3600e3; assert.ok(q.since('a') <= 1000); t += 500; assert.ok(q.since('a') <= 1500); assert.equal(q.since('b'), 0)
})

test('what helpers owe is given up all at once after no sign, and asked for once more of others', async () => {
  const c = clock(); let sent = 0; const crew = new Crew(() => { sent++ }, c.wait, c.now), job = (k: number) => () => (sent ? Promise.resolve(k) : new Promise<number>(() => {}))
  const said = await silent(async () => assert.deepEqual(await Promise.all([1, 2, 3].map((k) => crew.again(job(k), `file ${k}`))), [1, 2, 3])); assert.equal(sent, 1, 'sent away once for all of them'); assert.ok(c.now() < VAIN + 5000, `${c.now()}`); assert.equal(said.length, 3)
})

test('helpers that answer slowly are waited for, their own mistakes are told at once, and those who never answer are not asked for ever', async () => {
  const c = clock(), crew = new Crew(() => {}, c.wait, c.now), late = async (ms: number) => { while (c.now() < ms) await new Promise((r) => setImmediate(r)); return ms }
  assert.deepEqual(await Promise.all([VAIN - 5000, 2 * VAIN - 20000].map((ms) => crew.brings(late(ms), 'a file'))), [VAIN - 5000, 2 * VAIN - 20000])
  await assert.rejects(crew.again(() => Promise.reject(new Error('broken')), 'a file'), /broken/)
  await silent(() => assert.rejects(crew.again(() => new Promise(() => {}), 'a file'), Vain))
})

test('a packed picture is unpacked from a copy, so that it can be asked for again', async () => {
  const b = new ArrayBuffer(8), got: ArrayBuffer[] = [], ktx = { parse: (x: ArrayBuffer, yes: (t: never) => void) => { got.push(x); yes('picture' as never) } }
  assert.equal(await picture(ktx as never, b, 'a file'), 'picture'); assert.notEqual(got[0], b); assert.equal(b.byteLength, 8)
})
