import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Helper } from '../../src/stone/engine/router'
import { brought } from '../../src/stone/ui/brought'

test('a part of the program that is lost on the way is asked for again, but not for ever and not for nobody', async () => {
  let n = 0; const lossy = (k: number) => async () => { if (++n <= k) throw new Error('lost'); return 'here' }
  assert.equal(await brought(lossy(3), undefined, [1, 1, 1]), 'here'); assert.equal(n, 4)
  n = 0; await assert.rejects(brought(lossy(9), undefined, [1, 1, 1]), /lost/); assert.equal(n, 4)
  n = 0; await assert.rejects(brought(lossy(9), () => true, [1, 1, 1]), /lost/); assert.equal(n, 1)
})
test('the helper for the ways is started again when its file is lost, gets the stone all the same, and is given up after the third time', async (t) => {
  const made: { onerror?: (e: { message: string }) => void; onmessage?: (e: { data: unknown }) => void; said: { k: string }[]; ended: boolean }[] = [], was = globalThis.Worker, warn = console.warn; console.warn = () => {}
  globalThis.Worker = class { said: { k: string }[] = []; ended = false; constructor() { made.push(this) } postMessage(m: { k: string }) { this.said.push(m) } terminate() { this.ended = true } } as unknown as typeof Worker
  t.mock.timers.enable({ apis: ['setTimeout'] }); t.after(() => { globalThis.Worker = was; console.warn = warn })
  const h = new Helper(); let gone = 0; h.gone = () => { gone++ }
  made[0].onerror!({ message: '' }); assert.ok(made[0].ended); assert.equal(made.length, 1); h.open(new ArrayBuffer(8)); t.mock.timers.tick(400); assert.equal(made.length, 2)
  made[1].onmessage!({ data: { k: 'up' } }); assert.deepEqual(made[1].said.map((m) => m.k), ['open']); made[1].onmessage!({ data: { k: 'lost', why: 'its other half' } }); t.mock.timers.tick(1200); assert.equal(made.length, 3)
  made[2].onmessage!({ data: { k: 'up' } }); assert.deepEqual(made[2].said.map((m) => m.k), ['open'], 'the stone is given to every new one'); made[2].onmessage!({ data: { k: 'ready' } }); assert.ok(h.ready); assert.equal(gone, 0); h.stop()
  const g = new Helper(); g.gone = () => { gone++ }; for (const ms of [400, 1200]) { made.at(-1)!.onerror!({ message: 'no' }); t.mock.timers.tick(ms) } assert.equal(gone, 0); made.at(-1)!.onerror!({ message: 'no' }); assert.equal(gone, 1); assert.equal(made.length, 6)
  const s = new Helper(); made.at(-1)!.onerror!({ message: 'no' }); s.stop(); t.mock.timers.tick(5000); assert.equal(made.length, 7, 'whoever has left starts none')
})
