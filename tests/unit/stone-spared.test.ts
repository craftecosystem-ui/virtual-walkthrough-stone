import assert from 'node:assert/strict'
import { test } from 'node:test'
import { STONE_FS } from '../../src/stone/engine/shaders'

/** What the stone's shader leaves out where it would come to nothing: each time the rule is read out of the shader, and what it leaves out reckoned in full. */
const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const num = (r: RegExp) => { const m = STONE_FS.match(r); assert.ok(m, `${r} is in the shader`); return m!.slice(1).map(Number) }

test('no vein reaches the points that marble passes over', () => {
  const [line, wide, , side] = num(/if\(d>max\(([\d.]+),wide\*([\d.]+)\*max\(([\d.]+),1\.\+2\.2\*m\)\+fw\*([\d.]+)\)\)return vec2\(0\.\)/) as [number, number, number, number]
  for (const thick of [0.0045, 0.0017, 0.0021]) for (const m of [-0.64, -0.3, 0, 0.36]) for (const fw of [1e-4, 1e-3, 1e-2, 0.1]) for (let on = 0; on <= 1; on += 0.125) {
    const from = Math.max(line, thick * wide * Math.max(0.2, 1 + 2.2 * m) + fw * side), w = thick * (0.35 + 1.3 * on) * Math.max(0.2, 1 + 2.2 * m)
    for (const d of [from, from * 1.01, from + 0.3]) { assert.equal(1 - step(w * 0.35, w + fw * 1.1, d), 0); assert.equal(1 - step(0, 0.05, d), 0) }
  }
})

test('only stones that use the second broad look take it', () => {
  const none = STONE_FS.match(/m2=((?:M==\d+(?:\|\|)?)+)\?0\.:/)![1]!.match(/\d+/g)!.map(Number); assert.deepEqual(none, [3, 4, 5, 8, 9])
  const uses = STONE_FS.split(/[;{}]/).filter((l) => /\bm2\b/.test(l) && !/m2=/.test(l)); assert.equal(uses.length, 7, 'a new use of m2: which stones ask for it?')
})

test('the moat wets nothing above the height up to which it is asked', () => {
  const [top] = num(/if\(w\.y<([\d.]+)\)\{vec2 c=abs\(vec2\(w\.x/) as [number]
  for (const y of [top, top + 0.01, 1, 40]) { assert.equal(step(0.1, -0.15, y), 0); assert.ok(Math.abs(y) > 0.12) }
})

test('no foot has polished the Nave beyond the strip that is asked', () => {
  const [far] = num(/way=mid>([\d.]+)\?0\./) as [number]; for (let grain = 0; grain <= 1; grain += 0.1) assert.equal(step(2.6, 1, far + 0.6 * grain - 0.3), 0)
})

test('the lamps\' flicker is only ever used with their light', () => {
  assert.match(STONE_FS, /vec3 lampF=vec3\(0\.\);if\(pL\.w>0\.\)lampF=/); const uses = STONE_FS.split(/[;{}]/).filter((l) => /\blampF\b/.test(l)); assert.equal(uses.length, 4)
  assert.match(STONE_FS, /lamp=IS\(11\)\?0\.:pL\.w\*pL\.w\*1\.6;/); assert.match(STONE_FS, /E\+=lamp\*leanL\*lampF\*/)
})
