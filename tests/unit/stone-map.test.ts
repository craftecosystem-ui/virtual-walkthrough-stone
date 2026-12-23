import assert from 'node:assert/strict'
import { test } from 'node:test'
import { drawLater, ROOMS, VIEW } from '../../src/stone/ui/plan2d'
import { ZONES } from '../../src/stone/world/plan'

test('every zone of the plan is on the map, inside its frame', () => {
  assert.deepEqual(ZONES.map((z) => z.id).filter((id) => !ROOMS.some((r) => r.id === id)), [])
  const [x, z, w, h] = VIEW.split(' ').map(Number)
  for (const q of ZONES) assert.ok(q.arrive[0] > x && q.arrive[0] < x + w && q.arrive[1] > z && q.arrive[1] < z + h, q.id)
})
test('a room added to the plan draws itself: a hall, a court beyond it, a round chamber, and one without numbers', () => {
  const at = (id: string, x: number, z: number) => ({ id, arrive: [x, z, 0] }) as unknown as (typeof ZONES)[number]
  const [hall, court, star, bare] = drawLater([at('frieze', 40, -124.5), at('colossus', 92, -124.5), at('star', -43.5, -124.5), at('new', 0, 0)],
    { FRIEZE: { x0: 38, x1: 86, zc: -124.5, half: 7, door: 1.9 }, COLOSSUS: { x0: 90, x1: 116, zc: -124.5, half: 13 }, STAR: { x: -54, zc: -124.5, r: 12, door: 1.9 } }, [{ x0: -32, x1: 32, z0: -170, z1: -106 }])
  assert.deepEqual([hall.x0, hall.x1, court.x1, star.x0], [38, 86, 116, -66])
  assert.match(hall.d, /^M38 -131\.5H86V-117\.5H38Z/); assert.match(hall.d, /M32 -126\.4H38\.4/, 'the way in from the well'); assert.match(hall.d, /H90V/, 'the way on to the court')
  assert.match(star.d, /^M-66 -124\.5a12 12/); assert.match(star.d, /H-32V/); assert.match(bare.d, /^M-9 0a9 9/)
})
