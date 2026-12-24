import assert from 'node:assert/strict'
import { test } from 'node:test'
import { dimsOf, footOf, footprint, obstacles, standUnder } from '../../src/stone/content/fit'
import { bundledContent } from '../../src/stone/content/seed'
import { ENGLISH, tongue } from '../../src/stone/i18n/core'
import { scaleNote } from '../../src/stone/ui/content'
import { copyOf, larger } from '../../src/stone/world/copy'
import { placesOf } from '../../src/stone/world/twins'

const shown = bundledContent().pieces, big = shown.filter((p) => larger(p) && dimsOf(p))
const all = big.flatMap((p) => placesOf(p, shown).map((s) => ({ p, s, c: copyOf(p, s, footprint(p, s)!.r, footOf(p), dimsOf(p)!) })))

test('the copy at true size stays on the stand, off the walk, and clear of the work', () => {
  assert.ok(all.filter((a) => a.c).length > 15, 'the small ones have one')
  for (const { p, s, c } of all) if (c) {
    const st = standUnder(p, s), f = footOf(p)!; assert.ok(Math.abs(c.x) + c.w <= st.along && c.z + c.d <= st.across, `${p.id} hangs over the edge`)
    assert.ok(Math.abs(c.x - f[0]) >= f[2] + c.w || Math.abs(c.z - f[1]) >= f[3] + c.d, `${p.id} stands in the work`); assert.ok(c.hides <= 0.1 && c.z > 0, `${p.id} is hidden by its copy`)
    const th = Math.PI - (s.yaw * Math.PI) / 180, on = obstacles(p, s), corners = [-1, 1].flatMap((u) => [-1, 1].map((v) => [c.x + u * c.w, c.z + v * c.d]))
    assert.ok(corners.every(([a, b]) => on.some((o) => Math.hypot(o.x - (s.x + a * Math.cos(th) + b * Math.sin(th)), o.z - (s.z - a * Math.sin(th) + b * Math.cos(th))) < o.r + 0.2 * st.across)), `${p.id} stands in the walk`)
  }
})

test('every work five times its true size or more has a copy beside it', () => {
  assert.deepEqual(all.filter((a) => a.p.height / a.p.real! < 3 && a.c).map((a) => a.p.id), [], 'below three times life size it would read as a second figure')
  assert.deepEqual(all.filter((a) => a.p.height / a.p.real! >= 5 && !a.c).map((a) => a.p.id), [])
})

test('a work at its true size, or whose size nobody states, has none', () => {
  const s = { x: 0, z: 0, yaw: 0, r: 0.5 }, size = { w: 0.5, h: 1, d: 0.5 }
  assert.equal(copyOf({ height: 1, real: 1 }, s, 0.3, [0, 0, 0.2, 0.2], size), null); assert.equal(copyOf({ height: 1 }, s, 0.3, [0, 0, 0.2, 0.2], size), null)
  const c = copyOf({ height: 1, real: 0.1 }, s, 0.3, [0, 0, 0.2, 0.2], size)!; assert.ok(c.x > 0 && c.z > 0.3, 'in the front corner')
  assert.ok(copyOf({ height: 1, real: 0.1 }, s, 0.3, [0.2, 0.2, 0.25, 0.25], size)!.x < 0, 'on the other side when the foot is in the way')
})

test('the label says how much larger, and the true height', () => {
  const w = tongue('en', ENGLISH), p = { ...shown[0], height: 0.85, real: 0.077 }
  assert.equal(scaleNote(p, w), 'Shown 11 times larger; true height 7.7 cm.')
  assert.match(scaleNote({ ...p, height: 0.5, real: 1 }, w), /tall in life/)
})
