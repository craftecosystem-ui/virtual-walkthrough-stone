import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PACK_FS, read, trial, trits, unpack192 } from '../../src/stone/engine/astc'

test('the numbers a packed block keeps are those of the format: 192 colours, and five thirds in a byte', () => {
  const all = new Set<number>(); for (let t = 0; t < 3; t++) for (let m = 0; m < 64; m++) { const v = unpack192(m, t); assert.ok(v >= 0 && v <= 255); all.add(v) }
  assert.equal(all.size, 192); assert.ok(all.has(0) && all.has(255)); const l = [...all].sort((a, b) => a - b); assert.ok(l.every((v, i) => !i || v - l[i - 1]! <= 3)); assert.ok(l.every((v) => all.has(255 - v)))
  const five = new Set<string>(); for (let T = 0; T < 256; T++) { const t = trits(T); assert.ok(t.every((v) => v >= 0 && v <= 2)); five.add(t.join('')) } assert.equal(five.size, 243)
  for (let t = 0; t < 3; t++) assert.deepEqual(trits(t), [t, 0, 0, 0, 0]) // the last colour's third stands alone, in two bits
})

test('a block made by hand is read as the format says', () => {
  const b = new Uint32Array(4), put = (v: number, at: number, n: number) => { for (let i = 0; i < n; i++) if ((v >> i) & 1) b[(at + i) >> 5]! |= (1 << ((at + i) & 31)) >>> 0 }
  put(0x242 | (8 << 13), 0, 17); for (const at of [25, 40, 55]) put(63, at, 6) // dark first; each second colour with all its low bits set, and no thirds
  for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) put((i >> j) & 1, 127 - i * 4 - j, 1)
  const dots = read(b), end = unpack192(63, 0); assert.deepEqual(dots[0], [0, 0, 0]); assert.deepEqual(dots[15], [end, end, end]); assert.ok(dots.every((d, i) => !i || d[0]! >= dots[i - 1]![0]!)); assert.ok(Math.abs(dots[8]![0]! - (end * 35) / 64) <= 1)
  assert.throws(() => read(new Uint32Array(4)), /another form/)
  assert.match(PACK_FS, /^#version 300 es/); assert.equal((PACK_FS.match(/uint NEAREST\[64\]/g) ?? []).length, 1); assert.equal((PACK_FS.match(/uint FIVE\[61\]/g) ?? []).length, 1)
})

test('the picture the chip is tried with is as soft as stone: no value runs over, and no two neighbours are far apart', () => {
  const N = 64, d = trial(N); let step = 0; for (let y = 0; y < N; y++) for (let x = 1; x < N; x++) for (let c = 0; c < 3; c++) step = Math.max(step, Math.abs(d[(y * N + x) * 4 + c]! - d[(y * N + x - 1) * 4 + c]!)); assert.ok(step < 12, String(step))
})
