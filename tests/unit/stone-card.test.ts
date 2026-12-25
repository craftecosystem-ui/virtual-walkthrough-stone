import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answered } from '../../src/stone/engine/card'

const card = (ms: number) => { let from = 0, gone = 0; return { g: { TIMEOUT_EXPIRED: 1, SYNC_GPU_COMMANDS_COMPLETE: 2, fenceSync: () => { from = performance.now(); return {} }, flush() {}, clientWaitSync: () => (performance.now() - from < ms ? 1 : 0), deleteSync() { gone++ } } as never, gone: () => gone } }

test('the page waits for the card as long as it is busy, never longer than told, and not at all where there is nothing to do', async () => {
  const idle = card(0), busy = card(80), stuck = card(1e9); assert.ok((await answered(idle.g, 1000))! < 30)
  const took = (await answered(busy.g, 1000))!; assert.ok(took >= 80 && took < 400, `${took}`); const most = (await answered(stuck.g, 100))!; assert.ok(most >= 100 && most < 400, `${most}`)
  assert.equal(await answered(null, 1000), undefined); assert.equal(await answered({}, 1000), undefined); for (const c of [idle, busy, stuck]) assert.equal(c.gone(), 1, 'nothing left behind')
})
