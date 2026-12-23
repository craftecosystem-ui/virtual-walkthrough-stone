/** Framed views: each has somewhere to stand, in the room it is of, and a name in every language. */
import assert from 'node:assert/strict'
import test from 'node:test'
import { en } from '../../src/stone/i18n/en'
import { PIECES } from '../../src/stone/world/collection'
import { FRAMES, lensFor, standFor } from '../../src/stone/world/frames'
import * as P from '../../src/stone/world/plan'

const obs = P.SLOTS.map((s) => ({ x: s.x, z: s.z, r: s.r * 1.15 }))
test('one can stand where every view is taken from', () => {
  for (const f of FRAMES) { const at = standFor(f, PIECES, obs); assert.ok(at, f.id); assert.ok(P.walkable(at[0], at[1], at[4], obs), f.id); assert.ok(at.every(Number.isFinite), f.id); assert.ok(`frame.${f.id}` in en, f.id); if ('room' in f.from) assert.equal(P.zoneAt(at[0], at[1], at[4]), f.from.room, f.id) }
  assert.equal(new Set(FRAMES.map((f) => f.id)).size, FRAMES.length)
})
test('a view of a work that is put away is not offered', () => { const f = FRAMES.find((q) => q.id === 'lamp')!, id = 'work' in f.from ? f.from.work : ''; assert.equal(standFor(f, PIECES.map((p) => (p.id === id ? { ...p, held: true } : p)), obs), null) })
test('a tall window opens the lens so that the view keeps its width', () => {
  assert.equal(lensFor(60, 16 / 9), 60); const w = (l: number, a: number) => Math.tan((l * Math.PI) / 360) * a; assert.ok(Math.abs(w(lensFor(50, 1.3), 1.3) - w(50, 1.6)) < 1e-9); assert.equal(lensFor(70, 0.46), 92)
})
