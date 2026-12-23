import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BACK } from '../../src/stone/engine/panels'
import { LAND, MAP, PLACES, project } from '../../src/stone/world/atlas'
import { PIECES } from '../../src/stone/world/collection'
import { indiaRings, INDIA_BOUNDS } from '../../src/stone/world/indiaGeometry'
import { walkable } from '../../src/stone/world/plan'

const inside = (lon: number, lat: number) => indiaRings().some(([ring, ...holes]) => { const hit = (r: [number, number][]) => { let on = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i], [c, d] = r[j]; if (b > lat !== d > lat && lon < ((c - a) * (lat - b)) / (d - b) + a) on = !on } return on }; return hit(ring) && !holes.some(hit) })
test('the outline is the official one: what it holds, and what it does not', () => {
  for (const [n, lon, lat] of [['Aksai Chin', 79.0, 35.2], ['Gilgit', 74.3, 35.9], ['Muzaffarabad', 73.47, 34.37], ['Itanagar', 93.6, 27.1], ['Delhi', 77.2, 28.6]] as const) assert.ok(inside(lon, lat), n)
  for (const [n, lon, lat] of [['Lhasa', 91.1, 29.65], ['Karachi', 67.0, 24.86]] as const) assert.ok(!inside(lon, lat), n)
  assert.ok(INDIA_BOUNDS.maxLatitude > 37.05 && INDIA_BOUNDS.minLatitude < 6.77); assert.equal(indiaRings().length, 307)
})
test('every place on the map is in India, on a label, and drawn on the panel', () => {
  for (const p of PLACES) { assert.ok(inside(...p.at), p.name); for (const id of p.pieces) assert.ok(PIECES.find((q) => q.id === id)?.place.includes(p.name), `${p.name}: ${id}`); const [x, y] = project(...p.at); assert.ok(Math.abs(x) < MAP.w / 2 && Math.abs(y) < MAP.h / 2) }
  assert.ok(LAND.left > -MAP.w / 2 + 2.4, 'room for the words'); assert.ok(walkable(MAP.x, MAP.z - 3, 0))
})
test('the film curve is undone without a fold', () => { for (let i = 1; i < BACK.length; i++) assert.ok(BACK[i] > BACK[i - 1]) })
