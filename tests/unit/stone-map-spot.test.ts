import assert from 'node:assert/strict'
import { test } from 'node:test'
import { lookFrom, pointOn, spotOn } from '../../src/stone/ui/mapSpot'
import { sheetAt, sheetOf } from '../../src/stone/ui/plan2d'
import { groundY, MUSEUM, PILLARS, walkable, ZONES, zoneAt } from '../../src/stone/world/plan'

const on = (sheet: string) => (x: number, z: number, y: number) => sheetAt(x, z, y) === sheet
test('a click on the map leads to the very spot that was clicked, in every room', () => {
  for (const q of ZONES) {
    const [ax, az] = q.arrive, sheet = sheetOf(q.id); let n = 0
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) {
      const x = ax + i * 0.9, z = az + j * 0.9; if (!MUSEUM.floorsAt(x, z).some((f) => zoneAt(x, z, f) === q.id && sheetAt(x, z, f) === sheet)) continue
      const at: ReturnType<typeof spotOn> = spotOn(MUSEUM, q.id, x, z, on(sheet)); assert.ok(at, `${q.id} ${x} ${z}`); assert.deepEqual([at.x, at.z], [x, z], q.id); assert.ok(walkable(x, z, at.y)); assert.equal(zoneAt(x, z, at.y), q.id); n++
    }
    assert.ok(n > 3, `${q.id}: ${n}`)
  }
})
test('on a pillar one comes to stand beside it, in the same room', () => {
  for (const [x, z] of PILLARS) { const zone = zoneAt(x, z, groundY(x, z, 0)); const at: ReturnType<typeof spotOn> = spotOn(MUSEUM, zone, x, z, on('ground')); assert.ok(at, `${x} ${z}`); assert.ok(Math.hypot(at.x - x, at.z - z) < 3, `${x} ${z}`); assert.equal(zoneAt(at.x, at.z, at.y), zone); assert.ok(walkable(at.x, at.z, at.y)) }
})
test('one looks as before where the way is open, and never straight at a wall', () => {
  for (const q of ZONES) { const [x, z] = q.arrive, at = { x, y: groundY(x, z, q.floor), z }; for (let yaw = 0; yaw < 360; yaw += 45) { const to = lookFrom(MUSEUM, at, yaw), a = (to * Math.PI) / 180, b = (yaw * Math.PI) / 180, free = (c: number) => walkable(x + Math.sin(c) * 0.5, z - Math.cos(c) * 0.5, at.y); if (to === yaw) continue; assert.ok(free(a) || !free(b), `${q.id} ${yaw}`) } }
})
test('the point in the drawing is found at every size, and a key means the room', () => {
  const svg = { currentCSSZoom: 1, getBoundingClientRect: () => ({ left: 100, top: 50, width: 200, height: 300 }), viewBox: { baseVal: { x: -10, y: -20, width: 20, height: 20 } } } as unknown as SVGSVGElement, at = pointOn(svg, { clientX: 300, clientY: 200, detail: 1 })!
  assert.ok(Math.abs(at.x - 10) < 1e-9 && Math.abs(at.y + 10) < 1e-9); assert.equal(pointOn(svg, { clientX: 300, clientY: 200, detail: 0 }), null)
})
