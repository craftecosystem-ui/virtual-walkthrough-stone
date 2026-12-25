import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { onMoment } from '../../src/stone/engine/events'
import { Rain, rainUniforms } from '../../src/stone/engine/rain'
import { Life } from '../../src/stone/engine/life'
import { Storm } from '../../src/stone/engine/storm'

const raw = (vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.RawShaderMaterial({ vertexShader, fragmentShader, uniforms }), STEP = 1 / 60
function made() { const scene = new THREE.Scene(), u: Record<string, THREE.IUniform> = { ...rainUniforms(), uTime: { value: 0 } }; return { scene, u, rain: new Rain(scene, u, raw, 'low'), storm: new Storm(scene, u, raw) } }
/** `minutes` of storm, step by step: when light rose, when it was told, and how bright it came. */
function weather(minutes: number, still: boolean) {
  const { u, rain, storm } = made(), told: number[] = [], away: number[] = [], rises: number[] = []; let now = 0, was = 0, up = false, most = 0, jump = 0
  const deaf = onMoment((m) => { if (m.k === 'flash') { told.push(now); away.push(m.away) } })
  for (let i = 0; i < minutes * 3600; i++) { now = i * STEP; u.uTime.value = now; rain.update(STEP, true, true, new THREE.Vector3(), true, false); const f = storm.update(STEP, rain.storm, still, 3.6), k = f ? Math.max(f.sky, f.straight) : 0; if (k > was + 0.05 && !up) { rises.push(now); up = true } if (k < was) up = false; jump = Math.max(jump, k - was); was = k; most = Math.max(most, k) }
  deaf(); return { told, away, rises, most, jump }
}

test('lightning harms nobody: at most three pulses in any second, eight seconds at least between two flashes', () => {
  const { told, away, rises, most } = weather(20, false)
  assert.ok(told.length > 45, `${told.length} flashes in twenty minutes`)
  told.slice(1).forEach((t, i) => { const gap = t - told[i]; assert.ok(gap > 7.9 && gap < 25.2, `${gap} s between two flashes`) })
  for (const a of rises) assert.ok(rises.filter((b) => b >= a && b < a + 1).length <= 3)
  for (const d of away) assert.ok(d / 343 > 0.95 && d / 343 < 8, `thunder after ${d / 343} s`)
  assert.ok(most <= 1)
})
test('no lightning while reflections are being drawn, and none in the picture after the last of them', () => {
  const { rain, storm } = made(); let lit = 0, first = 0
  for (let i = 0; i < 90 * 60; i++) { rain.update(STEP, true, true, new THREE.Vector3(), true, false); const f = storm.update(STEP, rain.storm, false, 0, i < 60 * 60); if (f && i < 60 * 60) lit++; if (f && !first) first = i / 60 - 60 }
  assert.equal(lit, 0); assert.ok(first > 0.35 && first < 0.5, `${first} s after the last`)
})
test('with motion reduced there is only a slow, soft glow, and it is told of all the same', () => {
  const { told, most, jump } = weather(10, true)
  assert.ok(told.length > 20); assert.ok(most < 0.35, `${most}`); assert.ok(jump < 0.01, `${jump} brighter from one picture to the next`)
})
test('when the storm is over nothing of it is left to draw', () => {
  const { scene, u, rain, storm } = made(), go = (s: number, on: boolean) => { for (let i = 0; i < s * 60; i++) { rain.update(STEP, on, on, new THREE.Vector3(), true, false); storm.update(STEP, rain.storm, false, 0) } }
  go(60, true); assert.equal(u.uRain.value, 1); assert.equal(rain.update(STEP, true, true, new THREE.Vector3(), true, false), 0, 'in steady rain the light is not set again and again'); go(120, false)
  assert.equal(rain.update(STEP, false, false, new THREE.Vector3(), true, false), 0); assert.equal(storm.update(STEP, 0, false, 0), null); assert.equal(u.uRain.value, 0)
  const s = u.uStorm.value as THREE.Vector4; assert.deepEqual([s.x, s.y, s.w], [0, 0, 0]); for (const o of scene.children) assert.equal(o.visible, false, o.name)
})

test('the pigeons go when rain comes, stay away as long as it falls, and come back; in clear weather nothing changes for them', () => {
  const raw = () => new THREE.RawShaderMaterial(), scene = new THREE.Scene(), life = new Life(scene, {}, raw as never, false), floor = scene.children[0], sky = scene.children[1], walk = (seconds: number, rain: (t: number) => number) => { for (let t = 0; t < seconds; t += 0.05) life.update(0.05, 1, rain(t), null, true, false, false) }
  walk(5, () => 0); assert.equal(floor.visible, true); assert.equal(sky.visible, true); assert.equal(life.aloft, 0)
  walk(3, (t) => t / 3); assert.ok(life.aloft > 0, 'they went up'); assert.equal(floor.visible, true, 'and are seen going')
  walk(20, () => 1); assert.equal(floor.visible, false); assert.equal(sky.visible, false); assert.equal(life.aloft, 0)
  walk(3, (t) => 1 - t / 3); walk(1, () => 0); assert.ok(life.aloft > 0, 'they come in'); assert.equal(floor.visible, true); assert.equal(sky.visible, true)
  walk(25, () => 0); assert.equal(life.aloft, 0, 'and settle')
  const late = new THREE.Scene(), other = new Life(late, {}, raw as never, false); other.update(0.05, 1, 1, null, true, false, false); assert.equal(late.children[0].visible, false, 'who arrives in the rain finds none')
})

test('cloud gathers before the first drop, no drop falls before it can be drawn, and the cloud goes last', () => {
  const { u, rain } = made(), go = (s: number, on: boolean, ready: boolean) => { for (let i = 0; i < s * 60; i++) rain.update(STEP, on, false, new THREE.Vector3(), true, false, ready) }
  go(0.5, true, true); assert.ok((u.uCloudy.value as number) > 0.2, 'the sky answers at once'); go(0.5, true, true); assert.equal(u.uRain.value, 0, 'cloud alone at first'); go(0.5, true, true); assert.ok((u.uRain.value as number) > 0, 'the first drop'); go(20, false, true); go(60, true, false); assert.equal(u.uCloudy.value, 1); assert.equal(u.uRain.value, 0, 'it waits for as long as it takes')
  go(6, true, true); assert.equal(u.uRain.value, 1); go(5, false, true); assert.ok((u.uCloudy.value as number) > 0.5 && (u.uRain.value as number) < 0.3); go(20, false, true); assert.equal(u.uCloudy.value, 0)
})
