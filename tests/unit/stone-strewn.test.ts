/** What covers a fold of the rock, and what one can knock against, is drawn on every machine: it stands so early in its list that even low draws it. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
// @ts-expect-error a script without types
import { KINDS, LEAST, shown, within } from '../../scripts/world/kit/strewn.mjs'

const ROOT = path.join(import.meta.dirname, '../..'), placed = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/world/scatter.json'), 'utf8')) as Record<string, { first?: number; at: Record<string, number[]> }>

test('the boulders set by hand and those beside a way are among the ones low draws', () => {
  assert.ok(fs.readFileSync(path.join(ROOT, 'src/stone/engine/engine.ts'), 'utf8').includes(`this.tier === 'low' ? ${LEAST} : 0.6`), 'the engine draws another share on low')
  for (const k of KINDS as string[]) {
    const all = placed[k]!.at.out!, many = all.length / 7, low = Math.ceil(many * LEAST), first = placed[k]!.first!; assert.ok(first <= low, `${k}: ${first} must be drawn, low draws ${low}`)
    for (let i = low; i < many; i++) assert.ok(!within(k, all.slice(i * 7, i * 7 + 7)), `${k} at ${all.slice(i * 7, i * 7 + 3)} can be touched and is not seen on low`)
    for (let i = first; i < many; i++) assert.equal(shown(k, all.slice(i * 7, i * 7 + 7)), 0, `${k} at ${all.slice(i * 7, i * 7 + 3)} is large, seen from the way in, and not drawn on every machine`)
  }
  assert.ok(placed.namaqualand_boulder_04!.first! >= 8, 'the boulders set by hand are marked')
  // these two stand before breaks in the rock that are black holes without them, right and left of the way in
  for (const [k, x, z] of [['namaqualand_boulder_04', 9.54, 111.01], ['namaqualand_boulder_03', -12.81, 121.34]] as const) { const all = placed[k]!.at.out!; assert.ok(Array.from({ length: placed[k]!.first! }, (_, i) => Math.hypot(all[i * 7]! - x, all[i * 7 + 2]! - z)).some((d) => d < 0.05), `${k} at ${x}, ${z}`) }
})
