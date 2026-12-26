import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Ahead, answered } from '../../src/stone/engine/card'

const card = (ms: number) => { let from = 0, gone = 0; return { g: { TIMEOUT_EXPIRED: 1, SYNC_GPU_COMMANDS_COMPLETE: 2, fenceSync: () => { from = performance.now(); return {} }, flush() {}, clientWaitSync: () => (performance.now() - from < ms ? 1 : 0), deleteSync() { gone++ } } as never, gone: () => gone } }

test('the page waits for the card as long as it is busy, never longer than told, and not at all where there is nothing to do', async () => {
  const idle = card(0), busy = card(80), stuck = card(1e9); assert.ok((await answered(idle.g, 1000))! < 30)
  const took = (await answered(busy.g, 1000))!; assert.ok(took >= 80 && took < 400, `${took}`); const most = (await answered(stuck.g, 100))!; assert.ok(most >= 100 && most < 400, `${most}`)
  assert.equal(await answered(null, 1000), undefined); assert.equal(await answered({}, 1000), undefined); for (const c of [idle, busy, stuck]) assert.equal(c.gone(), 1, 'nothing left behind')
})

test('no more than two pictures are on their way to the card, one that never answers is let go after a second, and a card that cannot be asked is drawn on as ever', () => {
  const done = new Set<number>(); let n = 0, gone = 0, asks = 0
  const g = { TIMEOUT_EXPIRED: 1, SYNC_GPU_COMMANDS_COMPLETE: 2, fenceSync: () => ({ n: n++ }), flush() {}, clientWaitSync: (s: { n: number }) => (asks++, done.has(s.n) ? 0 : 1), deleteSync() { gone++ } } as never
  const a = new Ahead(g); assert.equal(a.full(0), false); a.drawn(0); assert.equal(a.full(10), false, 'one may wait'); a.drawn(10); assert.equal(a.full(20), true, 'two are enough')
  done.add(0); assert.equal(a.full(30), false, 'the first is finished'); a.drawn(30); assert.equal(a.full(40), true); assert.equal(gone, 1)
  assert.equal(a.full(1020), false, 'the second has not answered for a second'); assert.equal(a.full(1040), false); assert.equal(gone, 3, 'nothing left behind'); const before = asks; assert.equal(a.full(1050), false); assert.equal(asks, before, 'nothing to ask')
  for (const none of [null, undefined, {}]) { const b = new Ahead(none as never); for (let k = 0; k < 5; k++) { b.drawn(k); assert.equal(b.full(k), false) } }
  const lost = new Ahead({ ...(g as object), fenceSync: () => null } as never); for (let k = 0; k < 5; k++) lost.drawn(k); assert.equal(lost.full(5), false, 'a lost card gives no fence')
})
