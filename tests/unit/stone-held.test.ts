/** Whoever is held on the way, because the room ahead is not here yet, goes on to where they clicked once it is. */
import assert from 'node:assert/strict'
import test from 'node:test'
import { Body, REST } from '../../src/stone/world/body'
import { Stroll } from '../../src/stone/world/way'
import { on, SMALL, spot, walker } from './small-plan'

const { c, way } = walker(SMALL), DT = 1 / 30
/** Walks round the ring and is held after two seconds for `hold` seconds, as the engine does it: the frame is walked, and then taken back. */
function walk(hold: number, told: boolean) {
  const from = spot(on(16.5, 60)), to = spot(on(16.5, 100)), b = new Body(c); b.place(from.x, from.y, from.z)
  const s = new Stroll(way.find({ x: b.p.x, y: b.p.y, z: b.p.z }, to)!.path, b.p); let at = b.p.clone()
  for (let t = 0; t < 60; t += DT) {
    const ask = { ...REST }, is = s.step(b, DT, ask); if (is !== 'go') return { is, off: Math.hypot(b.p.x - to.x, b.p.z - to.z) }
    b.step(DT, ask); if (t >= 2 && t < 2 + hold) { b.stop(at); if (told) s.held() } else at = b.p.clone()
  }
  return { is: 'too long', off: Infinity }
}
test('a walk that is held goes on to its end, however long it was held', () => {
  for (const hold of [0, 0.5, 3, 12]) { const w = walk(hold, true); assert.equal(w.is, 'there', `held ${hold} s`); assert.ok(w.off < 0.5, `held ${hold} s: ends ${w.off.toFixed(1)} m away`) }
})
test('and one that comes no nearer for another reason still gives up', () => { assert.equal(walk(3, false).is, 'stuck') })
