import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { flown, inParts, MOST, Pace, passed } from '../../src/stone/engine/time'
import { Body, REST } from '../../src/stone/world/body'
import { Collider } from '../../src/stone/world/collide'

/** A floor of forty metres and a wall across it at z = -12, with nothing behind. */
const hall = () => {
  const p: number[] = [], quad = (a: number[], b: number[], c: number[], d: number[]) => p.push(...a, ...b, ...c, ...a, ...c, ...d)
  quad([-20, 0, 20], [20, 0, 20], [20, 0, -12], [-20, 0, -12]); quad([-20, 0, -12], [20, 0, -12], [20, 6, -12], [-20, 6, -12])
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setIndex([...Array(p.length / 3).keys()]); return new Collider(new MeshBVH(g))
}
const walk = (ms: number, run = false) => { const b = new Body(hall()); b.place(0, 0, 0); let t = 0; while (b.p.z > -10 && t < 60) { inParts(passed(ms / 1000), (dt) => b.step(dt, { ...REST, x: 0, z: -1, run })); t += ms / 1000 } return t }

test('ten metres take as long on a slow card as on a quick one, at a walk and at a run', () => {
  for (const run of [false, true]) { const quick = walk(1000 / 60, run); for (const ms of [20, 60, 87, 120, 160, 200, 250]) { const t = walk(ms, run); assert.ok(t >= quick * 0.95 && t <= quick * 1.05 + ms / 1000, `${ms} ms: ${t.toFixed(2)} s, not ${quick.toFixed(2)}`) } }
})
test('nobody runs through a wall at 200 ms a picture', () => {
  for (const ms of [120, 200, 250, 900]) for (const [x, z] of [[0, -1], [0.7, -0.7], [-0.4, -0.9]]) { const b = new Body(hall()); b.place(0, 0, 0); for (let k = 0; k < 60; k++) { inParts(passed(ms / 1000), (dt) => b.step(dt, { ...REST, x, z, run: true, jump: k % 3 === 0 })); if (Math.abs(b.p.x) < 19) assert.ok(b.p.z > -12 && b.p.y > -0.1, `${ms} ms, ${b.p.toArray()}`) } }
})
test('the parts are the whole, none longer than a twentieth of a second, and after a pause no more than a quarter of one is made good', () => {
  for (const dt of [0, 0.004, 0.05, 0.051, 0.087, 0.2, 0.25]) { const l: number[] = []; inParts(dt, (q) => l.push(q)); assert.ok(l.length >= 1 && l.every((q) => q <= 0.0500001)); assert.ok(Math.abs(l.reduce((a, b) => a + b) - dt) < 1e-9) }
  assert.equal(passed(9), MOST); assert.equal(passed(0.087), 0.087); assert.equal(passed(-1), 0)
})
test('steps are heard at the pace one goes, however often the screen ticks between two pictures', () => {
  const p = new Pace(); let n = 0, x = 0; for (let k = 0; k < 60; k++) { const t = 1000 + k * 16; if (k % 6 === 0) { n++; x += 1.4 * 0.096 } const v = p.of(n, t, x, 0); if (k >= 6) assert.ok(Math.abs(v - 1.4) < 0.01, `${v}`) }
  assert.equal(p.of(n, 9000, x, 0), 0, 'no picture for half a second: nobody goes')
})

test('the flight over the mountain goes by the clock: as ever on a quick machine, in a few pictures where one takes seconds', () => {
  const pictures = (real: number) => { let t = 0, n = 0; while (t < 3.4) { t = flown(t, 3.4, Math.min(0.25, real), n ? real : 0); n++ } return n }
  assert.equal(pictures(1 / 60), 205); assert.ok(pictures(0.25) <= 14); assert.equal(pictures(2.5), 4); assert.equal(pictures(30), 4, 'it is always seen'); assert.equal(flown(1, 3.4, 0, 5), 1, 'it waits for a room that is missing')
})
