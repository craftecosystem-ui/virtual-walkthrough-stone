import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import * as THREE from 'three'
import { lowLamp, lowLine, SIDES } from '../../src/stone/engine/lowlamp'
import { LAMPS, LOW_LAMP } from '../../src/stone/world/plan'
// the carved one, as the room's file holds it
// @ts-expect-error a script without types
import { lamp } from '../../scripts/world/kit/pillars.mjs'

type Line = [number, number][]
const carved = () => { let got: { line: Line; sides: number } | undefined; lamp({ lathe: (_x: number, _z: number, line: Line, sides: number) => { got = { line, sides } } }, LAMPS.find((l) => l.p === LOW_LAMP)); return got! }
/** Along a ray, how far to the first face; nothing where it goes by. */
const meets = (g: THREE.BufferGeometry, from: THREE.Vector3, to: THREE.Vector3) => { const r = new THREE.Raycaster(from, to.clone().normalize()), h = r.intersectObject(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.FrontSide }))); return h[0]?.point }

test('the finely turned low lamp covers the carved one on every side', () => {
  const { line, sides } = carved(), g = lowLamp(), [X, , Z] = LOW_LAMP; assert.equal(line.length, 9); assert.equal(sides, 20)
  for (let k = 1; k < line.length; k++) for (let t = 0; t <= 1; t += 0.05) for (const a of [0, 0.049, 1.3, 2.9, 4.4]) {
    const [r0, y0] = line[k - 1]!, [r1, y1] = line[k]!, r = r0 + (r1 - r0) * t, y = Math.max(0.0005, y0 + (y1 - y0) * t), s = Math.sin(a), c = Math.cos(a)
    if (k === 8) { const top = meets(g, new THREE.Vector3(X + s * r, 0.8, Z + c * r), new THREE.Vector3(0, -1, 0)); assert.ok(top && top.y > y + 0.003, `from above, ${r.toFixed(3)}: ${top?.y} over ${y}`); continue }
    if (k === 7) continue // its rim lies under the lip, which the ray from above and the one from the side both meet
    const p = meets(g, new THREE.Vector3(X + s, y, Z + c), new THREE.Vector3(-s, 0, -c)); assert.ok(p, `nothing at ${y}`); const over = Math.hypot(p.x - X, p.z - Z) - r, gap = Math.min(...lowLine(12).map(([u, v]) => Math.hypot(u - r, v - y))); assert.ok(over > 0.003 && gap > 0.003 && gap < 0.027, `${(over * 1000).toFixed(1)} mm over it, ${(gap * 1000).toFixed(1)} mm away, at ${y.toFixed(3)}`)
  }
  const rim = meets(g, new THREE.Vector3(X + 0.21, 0.8, Z), new THREE.Vector3(0, -1, 0)); assert.ok(rim && rim.y > 0.483 && rim.y < 0.5)
})
test('it is brass all over, smoothly turned, and its faces and light are whole', () => {
  const g = lowLamp(), p = g.getAttribute('position'), n = g.getAttribute('normal'), s = g.getAttribute('_surface'), l = g.getAttribute('_light'), ix = g.index!.array, [X, Y, Z] = LOW_LAMP; assert.ok(ix.length / 3 < 16000)
  for (let i = 0; i < p.count; i++) { assert.equal(s.getX(i), 9); assert.ok(Math.abs(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) - 1) < 1e-5); assert.ok(p.getY(i) >= -1e-6 && p.getY(i) < Y /* where the shader dims the light of its own flame */ && Math.hypot(p.getX(i) - X, p.getZ(i) - Z) < 0.3); assert.ok(l.getW(i) > 0.05) }
  const [a, b, c, f, m] = Array.from({ length: 5 }, () => new THREE.Vector3()); for (let t = 0; t < ix.length; t += 3) { a!.fromBufferAttribute(p, ix[t]!); b!.fromBufferAttribute(p, ix[t + 1]!); c!.fromBufferAttribute(p, ix[t + 2]!); f!.crossVectors(b!.sub(a!), c!.sub(a!)); if (f!.length() < 1e-9) continue; m!.fromBufferAttribute(n, ix[t]!); assert.ok(f!.dot(m!) > 0, `face ${t / 3} looks inward`) }
  for (const k of ['_surface', '_light', '_tint', 'normal']) { const q = g.getAttribute(k); for (let j = 0; j < p.count; j += SIDES + 1) for (let e = 0; e < 4 && e < q.itemSize; e++) assert.ok(Math.abs(q.getComponent(j, e) - q.getComponent(j + SIDES, e)) < 1e-6, `${k} meets itself behind`) }
})
test('it is drawn with the room it stands in, and a photograph draws it too', () => {
  const e = readFileSync('src/stone/engine/engine.ts', 'utf8'); assert.match(e, /this\.lowly = new THREE\.Mesh\(lowLamp\(\), raw\(S\.STONE_VS, S\.STONE_FS, \{ \.\.\.u, uLo/); assert.match(e, /private sitters\(\) \{[^]{0,700}this\.lowly/)
})
