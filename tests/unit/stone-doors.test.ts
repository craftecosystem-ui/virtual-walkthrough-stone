import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { bytes } from '../../src/stone/engine/again'
import { Bar, FAST, held, LONGEST } from '../../src/stone/engine/ahead'
import { Line, line, PACKED } from '../../src/stone/engine/line'

const list = performance.getEntriesByType
afterEach(() => { performance.getEntriesByType = list })

test('the doors never wait longer than five seconds for the rooms beyond the first, however slow the line', () => {
  assert.equal(LONGEST, 5)
  for (const speed of [0, 0.01, 0.3, 1.6, 3, 6, 12, 100]) for (const left of [0, 1, 20, 80, 500]) { const s = held(left, speed); assert.ok(s >= 0 && s <= 5, `${left} MB at ${speed} MB/s: ${s} s`) }
})
test('from some 25 Mbit a second they open at once, and so they do where nothing is left to bring', () => {
  assert.ok(FAST <= 25 / 8); assert.equal(held(500, 25 / 8), 0); assert.equal(held(500, 6), 0); assert.equal(held(20, 2), 0); assert.equal(held(0, 0), 0); assert.equal(held(0, 1.6), 0)
  assert.equal(held(80, 1.6), 5)
})
test('files of which the browser says that 0 bytes came over the line are counted all the same', async () => {
  performance.getEntriesByType = () => [{ name: 'https://x/world/court.glb', transferSize: 0, encodedBodySize: 4e6, startTime: 0, responseEnd: 1000 }] as never
  const had = line.had, get = (async () => { await new Promise((k) => setTimeout(k, 120)); return new Response(new Uint8Array(3e6)) }) as typeof fetch
  await bytes('/world/court.bin', { get })
  assert.ok(Math.abs(line.had - had - 3) < 1e-9); assert.ok(line.speed > 0)
})
test('the speed is that of the best two seconds, a pause does not lessen it, and a file told of only when it is whole does not raise it', () => {
  let t = 10000; const l = new Line(() => t); assert.equal(l.speed, 0)
  for (let k = 0; k < 40; k++) { t += 100; l.came(2e5) } assert.ok(Math.abs(l.speed - 2) < 0.26, String(l.speed)); const was = l.speed
  t += 60000; l.came(1e5); assert.equal(l.speed, was); l.came(9e7, { whole: true }); assert.equal(l.speed, was)
  assert.ok(Math.abs(l.had - 98.1) < 1e-9); l.came(1e6, { packed: true }); assert.ok(Math.abs(l.had - 98.1 - PACKED) < 1e-9)
})
test('the bar follows the time, never goes back and never stands still', () => {
  const bar = new Bar(); let last = 0
  for (let s = 0.2; s < 49; s += 0.2) { const at = bar.step(s, 50 - s); assert.ok(at > last && Math.abs(at - Math.min(0.99, s / 50)) < 0.02, `${s}: ${at}`); last = at }
  const slow = new Bar(); last = 0
  for (let s = 1; s <= 60; s++) { const at = slow.step(s, 10); assert.ok(at > last && at < 1); last = at }
  for (let s = 61; s <= 90; s++) { const at = slow.step(s, 400); assert.ok(at > last && at < 1); last = at }
})
test('what came out of the browser’s own store does not make a slow line a quick one for the whole visit', () => {
  let t = 10000; const l = new Line(() => t); l.came(5e7); assert.ok(l.speed > 20)
  for (let k = 0; k < 400; k++) { t += 100; l.came(4e4) } assert.ok(Math.abs(l.speed - 0.4) < 0.06, String(l.speed))
})
