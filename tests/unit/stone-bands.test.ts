import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bands, LUMP, share } from '../../src/stone/engine/pace'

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
