import assert from 'node:assert/strict'
import { test } from 'node:test'
import { STONE_FS } from '../../src/stone/engine/shaders'

/** What the stone's shader leaves out where it would come to nothing: each time the rule is read out of the shader, and what it leaves out reckoned in full. */
const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const num = (r: RegExp) => { const m = STONE_FS.match(r); assert.ok(m, `${r} is in the shader`); return m!.slice(1).map(Number) }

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
