/** Two stairs that begin at one point of the well's star share its landing: nothing stays open between their halves. */
import assert from 'node:assert/strict'
import test from 'node:test'
import { CROSSINGS, WELL } from '../../src/stone/world/north'

test('the two halves of every landing in a point of the star end on one line', () => {
  const bad: string[] = []; let n = 0
  for (const a of CROSSINGS) for (const b of CROSSINGS) {
    if (a === b || a.tier !== b.tier || a.face % 2 !== 1 || b.face !== (a.face + 1) % 16) continue // of the two halves
    const far = (p: readonly number[], q: readonly number[]) => Math.hypot(p[0]! - q[0]!, p[1]! - q[1]!), tip = [a.top[0]!, b.top[0]!] as const, end = [a.top.at(-1)!, b.top.at(-1)!] as const
    if (far(...tip) > 0.3 || far(...end) > 0.3) continue; n++
    if (far(...tip) > 1e-6 || far(...end) > 0.01) bad.push(`tier ${a.tier}, faces ${a.face} and ${b.face}: ${(far(...tip) * 100).toFixed(1)} cm open`)
  }
  assert.ok(n >= WELL.tiers * 6, String(n)); assert.deepEqual(bad, [])
})
