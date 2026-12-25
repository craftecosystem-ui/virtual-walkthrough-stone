import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { bytes } from '../../src/stone/engine/again'
import { Bar, held, LONGEST } from '../../src/stone/engine/ahead'
import { Line, line, PACKED } from '../../src/stone/engine/line'

const list = performance.getEntriesByType
afterEach(() => { performance.getEntriesByType = list })

test('the doors never wait longer than fifteen seconds for the rooms beyond the first, however slow the line', () => {
  assert.equal(LONGEST, 15)
  for (const speed of [0, 0.01, 0.3, 1.6, 3, 6, 12, 100]) for (const left of [0, 1, 20, 80, 500]) for (const had of [0, 35, 116, 300]) { const s = held(left, speed, had); assert.ok(s >= 0 && s <= 15, `${left} MB at ${speed} MB/s after ${had}: ${s} s`) }
})
test('a line that is fast enough opens them at once, and so does one that has nothing left to bring', () => {
  assert.equal(held(80, 12, 40), 0); assert.equal(held(20, 2, 40), 0); assert.equal(held(0, 0, 0), 0); assert.equal(held(0, 1.6, 40), 0)
  assert.equal(held(80, 1.6, 40), 15)
})
test('files of which the browser says that 0 bytes came over the line are counted all the same', async () => {
  performance.getEntriesByType = () => [{ name: 'https://x/world/court.glb', transferSize: 0, encodedBodySize: 4e6, startTime: 0, responseEnd: 1000 }] as never
  const had = line.had, get = (async () => { await new Promise((k) => setTimeout(k, 120)); return new Response(new Uint8Array(3e6)) }) as typeof fetch
  await bytes('/world/court.bin', { get })
  assert.ok(Math.abs(line.had - had - 3) < 1e-9); assert.ok(line.speed > 0 && line.speed < 30)
})
test('the speed is reckoned over the time in which something was on its way, and a packed file by what it weighs on the line', () => {
  let t = 0; const l = new Line(() => t), a = l.begin(); assert.equal(l.speed, 0)
  t = 1000; const b = l.begin(); l.came(2e6); t = 2000; a(); a(); t = 4000; l.came(2e6); b()
  assert.equal(l.speed, 1); t = 60000; assert.equal(l.speed, 1)
  l.came(1e6, true); assert.ok(Math.abs(l.had - 4 - PACKED) < 1e-9)
})
test('the bar follows the time, never goes back and never stands still', () => {
  const bar = new Bar(); let last = 0
  for (let s = 0.2; s < 49; s += 0.2) { const at = bar.step(s, 50 - s); assert.ok(at > last && Math.abs(at - Math.min(0.99, s / 50)) < 0.02, `${s}: ${at}`); last = at }
  const slow = new Bar(); last = 0
  for (let s = 1; s <= 60; s++) { const at = slow.step(s, 10); assert.ok(at > last && at < 1); last = at }
  for (let s = 61; s <= 90; s++) { const at = slow.step(s, 400); assert.ok(at > last && at < 1); last = at }
})
