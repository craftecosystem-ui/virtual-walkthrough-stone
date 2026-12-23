/** The plan written as rooms with outlines answers as the one written in rectangles did (plan-before.ts), at every place and height; and what the few differences are. */
import assert from 'node:assert/strict'
import test from 'node:test'
import * as New from '../../src/stone/world/plan'
import * as Old from './plan-before'

const HEIGHTS = [-19, -9, -1.5, 0, 1.66, 4, 7.9, 8.5, 15, 25, 34.9, 35.5, 40.9, 41.1, 43, 44.66, 60]
/** A place on the terrace's square, or in one of the two giant pillars of the court's north portal (0.9 m, and the 0.45 one keeps clear). */
const terrace = (x: number, z: number) => x > New.RIM.x0 - 0.5 && x < New.RIM.x1 + 0.5 && z > New.RIM.z0 - 0.5 && z < New.RIM.z1 + 0.5
const portal = (x: number, z: number) => New.PORTAL.some(([a, b]) => Math.abs(x - a) < 1.35 && Math.abs(z - b) < 1.35)

/** Every 60 cm over the whole country, not on the round numbers where walls stand, and as many places again at random. */
function* places(): Generator<[number, number]> {
  for (let x = -150.013; x <= 150; x += 0.6) for (let z = -225.017; z <= 152; z += 0.6) yield [x, z]
  let s = 20261223; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  for (let k = 0; k < 120000; k++) yield [-122 + rnd() * 240, -174 + rnd() * 308]
}

test('floor, height, room and water are what they were, at some four hundred thousand places', () => {
  let n = 0, shut = 0; const wrong: string[] = [], no = (what: string, x: number, z: number, y?: number) => { if (wrong.push(`${what} at ${x.toFixed(2)}, ${y ?? '-'}, ${z.toFixed(2)}`) > 20) assert.deepEqual(wrong, []) }
  for (const [x, z] of places()) {
    n++; const w = Old.walkable(x, z), g = Old.groundY(x, z), room = Old.zoneAt(x, z), pool = Old.poolAt(x, z)?.id
    // the one place put right: the plan had open floor where the portal's pillars stand
    if (w && portal(x, z)) { shut++; if (New.MEANT.walkable(x, z)) no('a pillar is open', x, z) } else if (New.MEANT.walkable(x, z) !== w) no(w ? 'floor lost' : 'floor gained', x, z)
    if (New.MEANT.groundY(x, z) !== g) no('height', x, z); if (New.MEANT.zoneAt(x, z) !== room) no('room', x, z); if (New.poolAt(x, z, g)?.id !== pool) no('water', x, z)
    for (const y of HEIGHTS) {
      if (n % 2 && New.zoneIn(x, y, z) !== Old.zoneIn(x, y, z)) no('room of a body', x, z, y)
      // told a height, the answer is the same but under the terrace, which is now a floor above others: below it one is in the cleft or the court, not on it
      const under = terrace(x, z) && y < New.RIM.y - 2
      if (New.zoneAt(x, z, y) !== (under ? (z > New.CLEFT.z1 ? 'cleft' : 'court') : room)) no('room at a height', x, z, y)
      if (!under && New.groundY(x, z, y) !== g) no('height at a height', x, z, y); if (under && New.groundY(x, z, y) > 6) no('the terrace from below', x, z, y)
      if (New.poolAt(x, z, y)?.id !== pool) no('water at a height', x, z, y)
    }
    if (New.walkable(x, z, g) !== New.MEANT.walkable(x, z)) no('floor at its own height', x, z, g)
    if (New.walkable(x, z, g + 5) || New.walkable(x, z, g - 5)) no('floor five metres off', x, z)
  }
  assert.deepEqual(wrong, []); assert.ok(n > 400000, String(n)); assert.ok(shut > 0); console.log(`${n} places, ${HEIGHTS.length} heights; ${shut} of them in the two pillars`)
})
test('things in the way count as they did', () => {
  const round = New.SLOTS.map((s) => ({ x: s.x, z: s.z, r: s.r * 1.15 })), wrong: string[] = []
  for (let x = -120.013; x < 118; x += 1.1) for (let z = -172.017; z < 132; z += 1.1) if (!portal(x, z) && New.MEANT.walkable(x, z, round) !== Old.walkable(x, z, round)) wrong.push(`${x}, ${z}`)
  assert.deepEqual(wrong, [])
})
