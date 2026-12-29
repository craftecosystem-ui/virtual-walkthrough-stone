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
      let on = 0, shut = 0; for (let a = 0; a < 8; a++) { const u = Math.cos((a * Math.PI) / 4), w = Math.sin((a * Math.PI) / 4), h = cast(x + 0.065 * u, y + 0.05, z + 0.065 * w, 0, -1, 0, 0.2) /* its foot is 5.4 cm at most (alight.ts, clay); the rim, 9 cm, may stand over an edge */; if (h && Math.abs(h.distance - 0.05) < 0.02) on++; if (cast(x, y + 0.08, z, u, 0, w, 0.095)) shut++ }
      const next = Math.min(9, ...P.DIYAS.filter((b) => b[0] !== x || b[1] !== y || b[2] !== z).map((b) => Math.hypot(b[0] - x, b[1] - y, b[2] - z)))
      if (on < 8 || shut || cast(x, y + 0.08, z, 0, 1, 0, 0.4) || next < 0.4 || power < 0.1 || power > 1) bad.push(`${zone} ${x}, ${y}, ${z}: stone under ${on} of 8 sides, ${shut} shut, the next ${next.toFixed(2)} m away, strength ${power}`)
    }
  }
  assert.deepEqual(bad, [])
})
test('beside every bowl on a sill the sheet says from which side its light comes, or the carving looks as if seen through fog', async () => {
  // @ts-expect-error a script without types
  const { seen, stone } = (await import('../../scripts/world/sheet.mjs')) as { seen: (ktx: Buffer) => Promise<{ w: number; h: number; layers: Uint8Array[] }[]>; stone: (file: string) => Record<'at' | 'facing' | 'map' | 'along', Float64Array> & { wide: number } }
  type Bowl = readonly [number, number, number, ...unknown[]]; const dir = 'public/world', rooms = (JSON.parse(fs.readFileSync(`${dir}/manifest.json`, 'utf8')) as { rooms: Record<string, { lightSmall: string; most: number[]; bowls?: number; sided?: number }> }).rooms, bad: string[] = []
  const older: Record<string, readonly Bowl[]> = { upper: P.WALK_BOWLS, dawn: P.DAWN_SILLS, moon: P.MOON_BOWLS.filter((b) => b[1] > 1), sanctum: P.ALTAR_BOWLS.filter((b) => b[1] > 1) }, made = Object.values(rooms).some((r) => r.bowls || r.sided) // after a bake no room is marked, and all are looked at
  for (const zone of new Set([...P.NIGHT_BOWLS.map((b) => b[4] as string), ...Object.keys(older)])) {
    const list: Bowl[] = [...P.NIGHT_BOWLS.filter((b) => b[4] === zone), ...(!made || rooms[zone].sided ? older[zone] ?? [] : [])]; if (!list.length) continue
    const { w, h, layers } = (await seen(fs.readFileSync(`${dir}/${rooms[zone].lightSmall}`)))[0], sum = list.map(() => [0, 0, 0])
    for (const f of fs.readdirSync(dir).filter((q) => new RegExp(`^${zone}-(stone|plain)\\.[0-9a-f]+\\.glb$`).test(q))) { const g = stone(`${dir}/${f}`)
      for (let v = 0; v < g.at.length / 3; v++) for (const [k, b] of list.entries()) {
        const e = [b[0] - g.at[v * 3], b[1] + 0.2 - g.at[v * 3 + 1], b[2] - g.at[v * 3 + 2]], d = Math.hypot(...e); if (d > 0.9 || d < 0.15) continue
        const dot = (a: number[], c: number[]) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2], N = [0, 1, 2].map((q) => g.facing[v * 3 + q]), t = [0, 1, 2].map((q) => g.along[v * g.wide + q]), c = dot(N, e) / d; if (c < 0.2 || c > 0.8) continue
        const away = dot(t, N), T = t.map((x, q) => x - N[q] * away), m = Math.hypot(...T); if (m < 0.2) continue; const U = [N[1] * T[2] - N[2] * T[1], N[2] * T[0] - N[0] * T[2], N[0] * T[1] - N[1] * T[0]]
        const p = (Math.min(h - 1, Math.floor(g.map[v * 4 + 1] * h)) * w + Math.min(w - 1, Math.floor(g.map[v * 4] * w))) * 4, all = (layers[1][p + 2] / 255) ** 2 * rooms[zone].most[3], its = ((Number(b[3] ?? 0) || 0.2) * c) / (4 * Math.PI * (d * d + 0.12)) * (1 - (d * d) / 12); if (its < all / 2 || its > all * 1.5) continue // in its shadow, or where a larger lamp outshines it
        const lies = [layers[2][p + 2] / 255 - 0.5, layers[2][p + 3] / 255 - 0.5], x = dot(T, e), y = dot(U, e), far = Math.hypot(x, y) || 1
        sum[k][0]++; sum[k][1] += (lies[0] * x + lies[1] * y) / far; sum[k][2] += Math.hypot(...lies)
      } }
    for (const [k, [n, towards, all]] of sum.entries()) if (n < 12 ? list[k][4] === zone : towards < 0.35 * all) bad.push(`${zone} ${list[k].slice(0, 3).join(', ')}: of ${n} corners round it the light leans to it by ${(towards / all).toFixed(2)}`)
  }
  assert.deepEqual(bad, [])
})
