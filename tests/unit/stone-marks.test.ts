import assert from 'node:assert/strict'
import test from 'node:test'
import { en } from '../../src/stone/i18n/en'
import { groundY, poolAt, SLOTS, STATIONS, walkable } from '../../src/stone/world/plan'
import { MARKS } from '../../src/stone/world/marks'

test('every masons’ mark can be reached, on foot or by swimming, and has a clue', () => {
  assert.equal(new Set(MARKS.map((m) => m.id)).size, MARKS.length)
  for (const m of MARKS) {
    const [x, y, z] = m.at; assert.ok(m.lines.length > 0 && m.lines.length <= 6, m.id); assert.ok(`mark.${m.id}` in en, `${m.id} has no clue`)
    if (m.wet) { const p = poolAt(x, z, y); assert.ok(p && y < p.y - 0.8 && y > p.bed + 0.5, `${m.id} is not in the water`) }
    else { assert.ok(walkable(x, z, y - 1.35), `${m.id} is not on open floor`); assert.ok(Math.abs(y - groundY(x, z, y - 1.35) - 1.35) < 0.01, m.id) }
    for (const s of [...SLOTS, ...STATIONS]) if (Math.abs(s.x - x) + Math.abs(s.z - z) < 1.2 && Math.abs(groundY(s.x, s.z, s.y) - y) < 3) assert.fail(`${m.id} is at ${s.id}`)
  }
})
