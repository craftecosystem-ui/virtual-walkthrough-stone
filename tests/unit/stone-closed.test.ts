import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import * as P from '../../src/stone/world/plan'
// @ts-expect-error a script without types
import { Chunk } from '../../scripts/world/kit/chunk.mjs'

interface Stone { p: number[]; i: number[]; m: number[]; mapped(): void }
(globalThis as { BARE_STONE?: boolean }).BARE_STONE = true // the outlines are enough, without the scans' reliefs
const cut = () => new Proxy({} as Record<string, Stone>, { get: (t, k) => (typeof k === 'string' ? (t[k] ??= new Chunk(k) as Stone) : undefined) })

test('nobody looks into the hollow of the tower: every storey stands on the one below, and the dome on its neck', async () => {
  // @ts-expect-error a script without types
  const { tower } = (await import('../../scripts/world/rooms/tower.mjs')) as { tower: (Z: object) => void }
  const Z = cut(); Z.court.mapped(); tower(Z); const c = Z.court, [, cz] = P.C1, B = P.BRIDGE.y1, p = c.p.slice(), i = c.i.slice()
  // its two doors lead to rooms and stairs that are carved elsewhere
  const shut = (z: number, w: number, y0: number, y1: number) => { const b = p.length / 3; p.push(-w, y0, z, w, y0, z, w, y1, z, -w, y1, z); i.push(b, b + 1, b + 2, b, b + 2, b + 3) }, doors = i.length / 3; shut(cz + P.MONO.half * 0.965 - 0.02, P.MONO.doorW + 0.1, -0.1, P.MONO.doorH + 0.1); shut(cz - 8.47, 0.85, B - 0.1, B + 2.45)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(i); const bvh = new MeshBVH(g, { indirect: true }), eyes: [number, number, number][] = []
  for (let x = -40; x <= 40; x += 0.8) for (let z = cz - 46; z <= cz + 48; z += 0.8) for (const y of P.floorsAt(x, z)) if ([0, P.RING.up, B, P.RIM.y].some((v) => Math.abs(v - y) < 0.01) && P.MUSEUM.walkable(x, z, y) && !(y < 1 && Math.hypot(x, z - cz) < 11)) eyes.push([x, y + P.EYE, z])
  let s = 7, met = 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, ray = new THREE.Ray(), into: string[] = []
  for (let k = 0; k < 150000; k++) {
    ray.origin.set(...eyes[Math.floor(rnd() * eyes.length)]); ray.direction.set((rnd() * 2 - 1) * 11, rnd() * 35, cz + (rnd() * 2 - 1) * 11).sub(ray.origin).normalize(); const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (!h) continue
    met++; if (h.faceIndex! < doors && h.face!.normal.dot(ray.direction) > 0.02) into.push(h.point.toArray().map((v) => v.toFixed(1)).join())
  }
  assert.ok(met > 80000); assert.ok(into.length < met * 0.0005, `${into.length} of ${met} looks go behind the stone, at ${into.slice(0, 12).join(' | ')}`)
})
test('every flame of the Sanctum has its bowl, and every small bowl stands on stone', async () => {
  // @ts-expect-error a script without types
  const { carve } = (await import('../../scripts/world/rooms/sanctum.mjs')) as { carve: (Z: object) => void }, Z = cut(); carve(Z); const c = Z.sanctum, bad: string[] = []
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(c.p, 3)); g.setIndex(c.i); const bvh = new MeshBVH(g, { indirect: true }), ray = new THREE.Ray(), at = ([x, y, z]: number[], h: number) => { let near = 9; for (let v = 0; v < c.p.length; v += 3) near = Math.min(near, Math.hypot(c.p[v] - x, c.p[v + 1] - y - h, c.p[v + 2] - z)); return near }
  const lamps = P.lampsIn('sanctum'), small = [...lamps.filter((l) => l.ledge).map((l) => (l.reach ? [l.wall![0], l.ledge!, l.wall![1]] /* in the hidden stair */ : [l.p[0], l.ledge!, l.p[2]])), ...P.ALTAR_BOWLS.map((b) => b.slice(0, 3))]; assert.equal(lamps.length, 4 + P.NICHES.filter((n) => n.stair === 'tower').length)
  for (const l of lamps) if (at(l.p, -0.08) > 0.22) bad.push(`no bowl under ${l.p.join()}`)
  for (const b of small) { if (at(b, 0.078) > 0.1) bad.push(`no bowl at ${b.join()}`); let on = 0; for (const [i, j] of [[0.11, 0], [-0.11, 0], [0, 0.11], [0, -0.11], [0.08, 0.08], [-0.08, 0.08]]) { ray.origin.set(b[0] + i, b[1] + 0.05, b[2] + j); ray.direction.set(0, -1, 0); const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (h && Math.abs(h.distance - 0.05) < 0.03 && h.face!.normal.y > 0.8) on++ } if (on < 2) bad.push(`${b.join()} stands on nothing: ${on}`) }
  assert.deepEqual(bad, [])
})
test('every flame of the two galleries has its bowl, and every ring of flames its chandelier', async () => {
  for (const room of ['ring', 'upper'] as const) {
    const { carve } = (await import(`../../scripts/world/rooms/${room}.mjs`)) as { carve: (Z: object) => void }, Z = cut(); carve(Z); const c = Z[room], bare: string[] = []
    for (const l of P.lampsIn(room)) { const [x, y, z] = l.p, r = l.hang ? P.CHANDELIER_R : 0; let near = 9; for (let v = 0; v < c.p.length; v += 3) near = Math.min(near, Math.hypot(c.p[v] - x, c.p[v + 1] - y + 0.08, c.p[v + 2] - z - r)); if (near > 0.22) bare.push(`${x.toFixed(1)}, ${z.toFixed(1)}: ${near.toFixed(2)} m`) }
    assert.deepEqual(bare, [], room)
    if (room === 'upper') { // an oil bowl stands on the sill of a niche, not in the air and not in the stone
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(c.p, 3)); g.setIndex(c.i); const bvh = new MeshBVH(g, { indirect: true }), ray = new THREE.Ray(), off: string[] = []
      for (const [x, y, z] of P.WALK_BOWLS) { let on = 0; for (const [a, b] of [[0.12, 0], [-0.12, 0], [0, 0.12], [0, -0.12]]) { ray.origin.set(x + a, y + 0.05, z + b); ray.direction.set(0, -1, 0); const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (h && Math.abs(h.distance - 0.05) < 0.02 && h.face!.normal.y > 0.9) on++ } if (on < 2) off.push(`${x}, ${y}, ${z}: ${on}`) }
      assert.deepEqual(off, [])
    }
  }
})
test('the oil bowls of the courts of the morning and the moon stand on stone, out of the way, clear of what is carved and of each other', async () => {
  for (const [room, bowls, sure] of [['dawn', P.DAWN_BOWLS, (n: number) => n >= 24 && n <= 40], ['moon', P.MOON_BOWLS, (n: number) => n === 5]] as const) {
    const { carve } = (await import(`../../scripts/world/rooms/${room}.mjs`)) as { carve: (Z: object) => void }, Z = cut(); carve(Z); const c = Z[room], off: string[] = []
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(c.p, 3)); g.setIndex(c.i); const bvh = new MeshBVH(g, { indirect: true }), ray = new THREE.Ray()
    for (const [k, [x, y, z]] of bowls.entries()) {
      let on = 0; for (let a = 0; a < 8; a++) { ray.origin.set(x + 0.12 * Math.cos((a * Math.PI) / 4), y + 0.05, z + 0.12 * Math.sin((a * Math.PI) / 4)); ray.direction.set(0, -1, 0); const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (h && Math.abs(h.distance - 0.05) < 0.02 && Math.abs(h.face!.normal.y) > 0.9) on++ }
      const near = Math.min(...bowls.filter((_, i) => i !== k).map((b) => Math.hypot(b[0] - x, b[2] - z))), rim = y === 0
      if (on < (rim ? 8 : 4) || near < 1 || (rim && P.MUSEUM.walkable(x, z, 0))) off.push(`${x.toFixed(2)}, ${y}, ${z.toFixed(2)}: stone under ${on} of 8 sides, the next ${near.toFixed(2)} m away`)
    }
    assert.deepEqual(off, [], room); assert.ok(sure(bowls.length), room)
  }
})
