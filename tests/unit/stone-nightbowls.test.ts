import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import * as P from '../../src/stone/world/plan'

test('the bowls for the dark figures stand on stone, clear of what is carved and of each other, and the light of their room holds every one of them', async () => {
  // @ts-expect-error a script without types
  const { stone } = (await import('../../scripts/world/sheet.mjs')) as { stone: (file: string) => { at: Float64Array; faces: Uint32Array } }
  const dir = 'public/world', rooms = (JSON.parse(fs.readFileSync(`${dir}/manifest.json`, 'utf8')) as { rooms: Record<string, { bowls?: number }> }).rooms, bad: string[] = [], ray = new THREE.Ray()
  for (const zone of new Set(P.NIGHT_BOWLS.map((b) => b[4]))) {
    const mine = P.NIGHT_BOWLS.filter((b) => b[4] === zone), held = rooms[zone].bowls; if (held !== undefined && held !== mine.length) bad.push(`${zone}: ${mine.length} bowls, and light of ${held}`) // a bake lights them all and leaves no number
    const near: number[] = []; for (const f of fs.readdirSync(dir).filter((q) => new RegExp(`^${zone}-(stone|plain)\\.[0-9a-f]+\\.glb$`).test(q))) { const g = stone(`${dir}/${f}`)
      for (let i = 0; i < g.faces.length; i += 3) { const v = [0, 1, 2].map((k) => g.faces[i + k] * 3); if (mine.some((b) => ([0, 1, 2] as const).every((q) => Math.min(...v.map((k) => g.at[k + q])) < b[q] + 0.6 && Math.max(...v.map((k) => g.at[k + q])) > b[q] - 0.3))) for (const k of v) near.push(g.at[k], g.at[k + 1], g.at[k + 2]) } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(near, 3)); const bvh = new MeshBVH(geo, { indirect: true }), cast = (x: number, y: number, z: number, u: number, v: number, w: number, far: number) => { ray.origin.set(x, y, z); ray.direction.set(u, v, w); return bvh.raycastFirst(ray, THREE.DoubleSide, 0, far) }
    for (const [x, y, z, power] of mine) {
      let on = 0, shut = 0; for (let a = 0; a < 8; a++) { const u = Math.cos((a * Math.PI) / 4), w = Math.sin((a * Math.PI) / 4), h = cast(x + 0.09 * u, y + 0.05, z + 0.09 * w, 0, -1, 0, 0.2); if (h && Math.abs(h.distance - 0.05) < 0.02) on++; if (cast(x, y + 0.08, z, u, 0, w, 0.095)) shut++ }
      const next = Math.min(9, ...P.DIYAS.filter((b) => b[0] !== x || b[1] !== y || b[2] !== z).map((b) => Math.hypot(b[0] - x, b[1] - y, b[2] - z)))
      if (on < 8 || shut || cast(x, y + 0.08, z, 0, 1, 0, 0.4) || next < 0.4 || power < 0.1 || power > 0.6) bad.push(`${zone} ${x}, ${y}, ${z}: stone under ${on} of 8 sides, ${shut} shut, the next ${next.toFixed(2)} m away, strength ${power}`)
    }
  }
  assert.deepEqual(bad, [])
})
