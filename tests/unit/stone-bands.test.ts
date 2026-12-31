import assert from 'node:assert/strict'
import { test } from 'node:test'
import { arrived, bands, bit, drew, LUMP, share, Spare, times, unseen } from '../../src/stone/engine/pace'

test('a layered picture goes up in pieces that cover every row of every layer once', () => {
  for (const [wide, high, deep] of [[4096, 2912, 3], [2560, 1888, 3], [1280, 944, 3], [640, 474, 3], [6, 3, 20], [1, 1, 20]]) {
    const row = Math.ceil(wide / 4) * 16, seen = new Uint8Array(Math.ceil(high / 4) * deep); let next = 0
    for (const b of bands(high, deep, row)) {
      assert.equal(b.from, next); next += b.bytes; assert.equal(b.y % 4, 0); assert.ok(b.h % 4 === 0 || b.y + b.h === high, 'only the last piece may end between two rows of four'); assert.ok(b.bytes <= Math.max(1e6, row))
      for (let y = b.y; y < b.y + b.h; y += 4) seen[b.z * Math.ceil(high / 4) + y / 4]++
    }
    assert.equal(next, row * Math.ceil(high / 4) * deep); assert.ok(seen.every((n) => n === 1))
  }
})
test('one frame sends no more than its share, and always something', () => {
  const it = bands(2912, 3, 1024 * 16)[Symbol.iterator](), sizes = { next: () => { const q = it.next(); return q.done ? { done: true as const, value: undefined } : { done: false as const, value: q.value.bytes } } }
  let frames = 0; for (;;) { let sent = 0; const done = share({ next: () => { const q = sizes.next(); sent += q.done ? 0 : q.value; return q } }, LUMP, 1e9); frames++; assert.ok(sent <= LUMP && (done || sent > 0)); if (done) break }
  assert.equal(frames, 5) // 36 MB
})
test('where a chip drops the pieces of a packed picture every layer goes over whole', () => {
  assert.deepEqual([...bands(1456, 3, 512 * 16, Infinity)].map((b) => [b.z, b.y, b.h, b.from]), [0, 1, 2].map((z) => [z, 0, 1456, z * 364 * 512 * 16]))
  const px = new Uint8Array(64).fill(255); assert.ok(arrived(px)); px.fill(0, 32); assert.ok(!arrived(px), 'the second piece is missing')
})

test('the picture in the water is left out only where nobody can see it and a machine is slow', () => {
  assert.ok(unseen(0, 2.2)); assert.ok(!unseen(0, 0.05), 'a quick chip gets it ready behind closed eyes'); assert.ok(!unseen(0.01, 5), 'whoever sees anything sees the water whole'); assert.ok(!unseen(1, 5))
})

test('work nobody sees gets its part of a picture that takes seconds, and no more than ever of a quick one', () => {
  try {
    for (const [s, waits] of [[0.0167, true], [0.034, true], [0.05, false], [0.15, false]] as const) { drew(s, waits); assert.equal(bit(), 5); assert.equal(times(), 1) }
    drew(0.08, true); assert.equal(Math.round(bit()), 24, 'a chip that is hard at work, while somebody waits')
    drew(1.7, false); assert.equal(bit(), 425); drew(1.7, true); assert.equal(bit(), 850); assert.equal(times(), 4); drew(9, true); assert.equal(bit(), 1000, 'nobody stands still for longer than a second of it')
    // what goes over in one picture: a quick machine's lump, and four of them on a slow one
    const all = () => { let n = 0; share({ next: () => ({ done: false, value: (n += 1e6, 1e6) }) }); return n }; const slow = all(); drew(0.0167, true); const quick = all(); assert.ok(quick <= LUMP && slow > quick && slow <= 4 * LUMP, `${quick} ${slow}`)
  } finally { drew(0, false) }
})

test('while somebody waits for a room a slow machine draws fewer pictures of the old one, a quick one as many as ever', () => {
  const s = new Spare(); s.begins(0); assert.ok(!s.holds(16, true), 'a quick one'); s.begins(16); assert.ok(s.holds(1216, true)); assert.ok(s.holds(1800, true)); assert.ok(!s.holds(1820, true)); assert.equal(s.begins(1820), 604)
  assert.ok(!s.holds(3820, false), 'nobody waits'); s.begins(3820); assert.ok(s.holds(13820, true)); assert.ok(s.holds(14800, true)); assert.ok(!s.holds(14820, true), 'a second at most')
})
