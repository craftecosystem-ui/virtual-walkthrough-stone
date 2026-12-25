/** Whoever stands too near is pushed out of stone and out of sculptures, but never through a wall. The place is the Ambulatory's outer wall beside the winged lion, where walk 281 of the robots once ended inside the rock. */
import assert from 'node:assert/strict'
import test from 'node:test'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { Body, REST } from '../../src/stone/world/body'
import { Collider, type Post } from '../../src/stone/world/collide'

const MID = [0, -4], WALL = 49.1, at = (r: number, az: number): [number, number] => [MID[0] + Math.sin(az) * r, MID[1] - Math.cos(az) * r]
/** The ring's floor and its outer wall as one sheet, a ledge at 3.4 m a hand's breadth deep, and behind the wall nothing at all. */
function ring(closed = true): Collider {
  const tris: number[] = [], quad = (a: number[], b: number[], c: number[], d: number[]) => { tris.push(...a, ...b, ...c, ...a, ...c, ...d) }
  for (let k = 0; k < 360; k++) {
    const a = (k * Math.PI) / 180, b = ((k + 1) * Math.PI) / 180, p = (r: number, z: number, y: number) => { const [x, w] = at(r, z); return [x, y, w] }
    quad(p(40, a, 0), p(40, b, 0), p(WALL, b, 0), p(WALL, a, 0)); quad(p(WALL, a, 0), p(WALL, b, 0), p(WALL, b, 7), p(WALL, a, 7)); quad(p(40, a, 0), p(40, b, 0), p(40, b, 7), p(40, a, 7)); quad(p(WALL - 0.1, a, 3.4), p(WALL - 0.1, b, 3.4), p(WALL, b, 3.4), p(WALL, a, 3.4))
    if (closed) quad(p(56, a, -9), p(56, b, -9), p(56, b, 7), p(56, a, 7))
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tris), 3)); g.setIndex([...Array(tris.length / 3).keys()]); return new Collider(new MeshBVH(g))
}
/** The lion's ten cylinders. */
const LION: Post[] = [...Array(10)].map((_, k) => ({ x: -10.26 + (1.59 * k) / 9, z: -51.32 - (0.54 * k) / 9, r: 0.86, y0: -0.2, y1: 3.45 }))
const out = (b: Body) => Math.hypot(b.p.x - MID[0], b.p.z - MID[1]), dice = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647
/** The body as it was at 46.07 s. */
const moment = (c: Collider, rnd = () => 0.5) => { const b = new Body(c); b.place(-13, 0, -50); b.p.set(-10.23 + (rnd() - 0.5) * 0.6, 3.53 + (rnd() - 0.5) * 0.3, -51.51 + (rnd() - 0.5) * 0.3); b.v.set(3 + (rnd() - 0.5), -3.45 + (rnd() - 0.5), -1.25 + (rnd() - 0.5)); b.onFloor = false; return b }
const WANT = { ...REST, x: 0.77, z: -0.64, run: true }

test('who comes down on a sculpture beside a wall slides off it and never goes through the wall', () => {
  const c = ring(), rnd = dice(281), bad: string[] = []; c.posts = LION
  for (let k = 0; k < 4000; k++) {
    const b = moment(c, k ? rnd : undefined), from = b.p.toArray().map((v) => v.toFixed(2)).join(); if (out(b) > WALL - 0.02) continue
    for (let t = 0; t < (k % 10 ? 9 : 45); t++) { const x = b.p.x, z = b.p.z; b.step(1 / 30, WANT); const far = Math.hypot(b.p.x - x, b.p.z - z); if (out(b) > WALL || far > 0.4 || b.lost) { bad.push(`${from}: ${b.lost ? 'lost' : far.toFixed(2) + ' m in one step'}, now at ${b.p.toArray().map((v) => v.toFixed(2)).join()}`); break } }
  }
  assert.equal(bad.length, 0, `${bad.length} of 4000, e.g. ${bad.slice(0, 3).join(' | ')}`)
})
test('from there one gets down to the floor again, whichever way one asks to go', () => {
  const c = ring(), bad: string[] = []; c.posts = LION
  for (let k = 0; k < 16; k++) for (const start of [0, 1, 2]) {
    const b = moment(c, start ? dice(k * 7 + start) : undefined), a = (k * Math.PI) / 8, ask = { ...REST, x: Math.sin(a), z: -Math.cos(a) }; let t = 0
    for (; t < 12 && !(b.p.y < 0.01 && b.onFloor); t += 1 / 30) b.step(1 / 30, ask)
    if (t >= 12 || b.lost || out(b) > WALL) bad.push(`way ${k}: ${b.p.toArray().map((v) => v.toFixed(2)).join()} after ${t.toFixed(1)} s, lost ${b.lost}`)
  }
  assert.deepEqual(bad, [])
})
test('a sculpture in the way stops a runner as before, at every rate of pictures', () => {
  for (const dt of [1 / 120, 1 / 30, 0.1]) { const c = ring(); c.posts = [{ x: 0, z: -50, r: 0.6, y0: 0, y1: 2 }]; const b = new Body(c); b.place(0, 0, -47); for (let t = 0; t < 2; t += dt) { b.step(dt, { ...REST, z: -1, run: true }); assert.ok(b.p.z > -50 + 0.6 + 0.27 - 0.03 || Math.abs(b.p.x) > 0.4, `${dt}: ${b.p.z}`) } assert.ok(b.p.y < 0.01 && !b.lost) }
})
test('who does end inside the stone is back on firm ground within a second', () => {
  const c = ring(), b = new Body(c); b.place(-13, 0, -50); const safe = b.p.clone(); b.p.set(-9.93, 3.41, -52.76); b.onFloor = false; let t = 0; for (; t < 3 && !b.lost; t += 1 / 30) b.step(1 / 30, WANT)
  assert.equal(b.lost, 1); assert.ok(t < 1, `${t} s`); assert.ok(b.lostAt.y > 0, `fell to ${b.lostAt.y}`); assert.ok(b.p.distanceTo(safe) < 0.05)
  // under the open sky it is a fall like any other
  const o = new Body(ring(false)); o.place(-13, 0, -50); o.p.set(-9.93, 3.41, -52.76); o.onFloor = false; for (let k = 0; k < 20; k++) o.step(1 / 30, REST); assert.equal(o.lost, 0)
})
/** Walls of one sheet each round a square, facing in or out, on a wide floor. */
function box(half: number, high: number, out: boolean): Collider {
  const tris: number[] = [-30, 0, -30, -30, 0, 30, 30, 0, 30, -30, 0, -30, 30, 0, 30, 30, 0, -30]
  for (const [x, z] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const a = [(x - z) * half, (z + x) * half], b = [(x + z) * half, (z - x) * half], q = [[a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], high, b[1]], [a[0], high, a[1]]], w = out ? q : [...q].reverse(); tris.push(...w[0], ...w[1], ...w[2], ...w[0], ...w[2], ...w[3]) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tris), 3)); g.setIndex([...Array(tris.length / 3).keys()]); return new Collider(new MeshBVH(g))
}
test('who is caught where no way leads out is set down on the last firm floor, and who only leans on a wall is left alone', () => {
  const c = box(0.5, 4, false), b = new Body(c); b.place(6, 0, 0); for (let t = 0; t < 1; t += 1 / 30) b.step(1 / 30, REST); const safe = b.p.clone(); b.p.set(0, 0, 0); let t = 0
  for (; t < 15 && !b.freed; t += 1 / 30) b.step(1 / 30, { ...REST, x: Math.sin(t), z: Math.cos(t) }); assert.equal(b.freed, 1); assert.ok(t > 3 && t < 10, `${t} s`); assert.ok(b.p.distanceTo(safe) < 0.05); assert.equal(b.lost, 0)
  const w = new Body(c); w.place(3, 0, 0); for (let k = 0; k < 600; k++) w.step(1 / 30, { ...REST, x: -1 }); assert.equal(w.freed, 0); assert.ok(Math.abs(w.p.x - 0.77) < 0.06, `${w.p.x}`)
  const idle = new Body(c); idle.place(0, 0, 0); for (let k = 0; k < 300; k++) idle.step(1 / 30, REST); assert.equal(idle.freed, 0, 'who does not want to go is not caught')
})
test('nobody walks into a boulder, whoever stands half in it is pushed out, and whoever is right inside is helped out', () => {
  const c = box(0.6, 3, true), b = new Body(c); b.place(3, 0, 0); b.p.set(0.65, 0, 0.1); for (let k = 0; k < 30; k++) b.step(1 / 30, { ...REST, x: 1 }); assert.ok(b.p.x > 0.83, `${b.p.x}`); assert.equal(b.lost + b.freed, 0)
  for (let k = 0; k < 90; k++) b.step(1 / 30, { ...REST, x: -1, run: true }); assert.ok(b.p.x > 0.83, `${b.p.x}`)
  b.p.set(0.1, 0, 0.1); for (let k = 0; k < 360; k++) b.step(1 / 30, { ...REST, x: 1 }); assert.ok(b.p.x > 0.83, `${b.p.x}`)
})

test('a place without a floor is none to come back to: one is told so, and stands on the last firm floor again', () => {
  const c = ring(false), b = new Body(c); b.place(0, 0, -50); assert.ok(b.onFloor && !b.nowhere); const [x, z] = at(WALL + 3, 0.4)
  b.place(x, 0, z); assert.ok(b.nowhere); b.recover(); assert.ok(b.onFloor && !b.nowhere); assert.ok(Math.hypot(b.p.x, b.p.z + 50) < 0.01)
})
