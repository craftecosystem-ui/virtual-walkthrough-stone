import assert from 'node:assert/strict'
import { test } from 'node:test'
import { clearPassport, complete, onStamp, SEALS, stamp, stamps } from '../../src/stone/ui/passport'
import { edge, MOTIF } from '../../src/stone/ui/seals'
import { STATIONS, ZONES } from '../../src/stone/world/plan'

test('one seal for every room and station, each with its own drawing', () => {
  assert.equal(SEALS.length, ZONES.length + STATIONS.length); assert.equal(new Set(SEALS.map((s) => s.id)).size, SEALS.length)
  const seen = new Set<string>(); for (const s of SEALS) { const m = MOTIF[s.id]; assert.ok(m && (m.f || m.s), s.id); assert.doesNotMatch(m.f + m.s + edge(s.id, true), /NaN|undefined/); seen.add(m.f + m.s) }
  assert.equal(seen.size, SEALS.length); assert.deepEqual(Object.keys(MOTIF).sort(), SEALS.map((s) => s.id).sort())
})
test('a seal is cut once, unknown ones never, and all of them finish the passport', () => {
  clearPassport(); const told: string[] = [], off = onStamp((id) => told.push(id))
  assert.equal(stamp('court'), true); assert.equal(stamp('court'), false); assert.equal(stamp('elephant'), false); assert.deepEqual(told, ['court']); assert.equal(complete(), false)
  for (const s of SEALS) stamp(s.id); assert.equal(complete(), true); assert.equal(Object.keys(stamps()).length, SEALS.length); off(); clearPassport(); assert.deepEqual(stamps(), {})
})
