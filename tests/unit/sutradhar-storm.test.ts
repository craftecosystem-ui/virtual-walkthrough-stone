/** The storm and its lines in Sutradhar: whether it is offered, its lightning, and the time between two flashes, which is never under eight seconds. */
import assert from 'node:assert/strict'
import { afterEach, it } from 'node:test'
import * as THREE from 'three'
import { onMoment } from '../../src/stone/engine/events'
import { Rain, rainUniforms } from '../../src/stone/engine/rain'
import { LEAST, pause, Storm } from '../../src/stone/engine/storm'
import { cleanRows, hold } from '../../src/stone/sutradhar/settings'
import { Soundscape } from '../../src/stone/sound'
import { ofRoom, sounds } from '../../src/stone/sound/captions'
import { nearestSky, skiesOffered } from '../../src/stone/sutradhar/shown'

const row = (key: string, json: unknown, scope = 'museum') => ({ scope, key, json }), STEP = 1 / 60, raw = (vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>) => new THREE.RawShaderMaterial({ vertexShader, fragmentShader, uniforms })
afterEach(() => hold(undefined))
/** So many minutes of storm; when lightning was told of, and whether any of it was seen. */
function weather(minutes: number, each?: (i: number) => void) {
  const scene = new THREE.Scene(), u: Record<string, THREE.IUniform> = { ...rainUniforms(), uTime: { value: 0 } }, rain = new Rain(scene, u, raw, 'low'), storm = new Storm(scene, u, raw), told: number[] = []; let now = 0, seen = 0
  const deaf = onMoment((m) => { if (m.k === 'flash') told.push(now) })
  for (let i = 0; i < minutes * 3600; i++) { each?.(i); now = i * STEP; u.uTime.value = now; rain.update(STEP, true, true, new THREE.Vector3(), true, false); if (storm.update(STEP, rain.storm, false, 3.6)) seen++ }
  deaf(); return { told, seen, u, rain, gaps: told.slice(1).map((t, i) => t - told[i]) }
}

it('offers the storm only where rain may be chosen, and nothing at all where there is no choice', () => {
  assert.deepEqual(skiesOffered(), ['clear', 'rain', 'storm']); assert.equal(nearestSky('storm'), 'storm')
  hold([row('sky.storm', false)]); assert.deepEqual(skiesOffered(), ['clear', 'rain']); assert.equal(nearestSky('storm'), 'rain')
  hold([row('sky.rain', false)]); assert.deepEqual(skiesOffered(), ['clear']); assert.equal(nearestSky('storm'), 'clear'); assert.equal(nearestSky('rain'), 'clear')
})
it('leaves out lightning, and thunder with it, for it is told by the flash; the storm stays', () => {
  hold([row('sky.lightning', false)]); const w = weather(4); assert.deepEqual([w.told.length, w.seen], [0, 0]); assert.equal((w.u.uStorm.value as THREE.Vector4).x, 1)
})
it('puts out a flash that stands in the sky when lightning is taken away', () => {
  let off = 0; const w = weather(2, (i) => { if (i === 20 * 60) { hold([row('sky.lightning', false)]); off = i } }); assert.ok(off && w.told.length > 0 && w.told.every((t) => t < 20))
})
it('lets no two flashes come within eight seconds, whatever is set', () => {
  assert.equal(LEAST, 8)
  // what the form would never let through does not get in, and if it did the storm would not go by it
  for (const v of [0, 1, 7.9, -5, 61, '8', null]) assert.equal(cleanRows([row('sky.lightningGap', v)]), undefined, String(v))
  for (const v of [0, 1, -50, NaN]) { hold([row('sky.lightningGap', v)]); for (let i = 0; i < 200; i++) assert.ok(pause() >= 8, `${v}: ${pause()}`) }
  hold([row('sky.lightningGap', 1)]); const { gaps } = weather(8); assert.ok(gaps.length > 10); for (const g of gaps) assert.ok(g > 7.9, `${g} s`)
})
it('waits longer when that is set', () => {
  hold([row('sky.lightningGap', 40)]); const { gaps } = weather(12); assert.ok(gaps.length > 8); for (const g of gaps) assert.ok(g > 39.9 && g < 57.2, `${g} s`)
})
it('wets the stone in a light rain as in a full one', () => {
  hold([row('sky.rainStrength', 0.5)]); const { u, rain } = weather(1); assert.deepEqual([u.uRain.value, u.uCloudy.value], [0.5, 0.5]); assert.deepEqual([rain.fallen, rain.whole], [1, true])
})
/** How loud the sound of rain and of a clap is told to be, without a machine that plays it. */
function loud(room: string, rain = 1) {
  const heard: Record<string, number> = {}, knob = (n: string) => ({ setTargetAtTime: (v: number) => { heard[n] = v } }), l = { x: 0, y: 1.6, z: 0, yaw: 0, zone: room, hour: 'day', rain, chosen: true, storm: 1, gust: 0.5, told: false }
  const s = Object.assign(Object.create(Soundscape.prototype), { ctx: { currentTime: 0 }, claps: new Set(), clock: 0, spoken: false, wish: null, wetted: true, begun: true, real: true, weather: { rain: {} }, gather() {}, place() {}, drops: { g: { gain: knob('rain') }, f: { frequency: knob('') } }, beds: null })
  s.pour(l, room, 0); s.carry({ g: { gain: knob('thunder') }, e: { gain: knob('') }, f: { frequency: knob('') }, p: {}, loud: 1, yaw: 0, wide: 0 }, l, room, 0.1); return heard
}
it('makes rain and thunder louder or softer each for itself, also in one room only', () => {
  const made = loud('court'); assert.ok(made.rain > 0 && made.thunder > 0)
  hold([row('sound.rain', 0.5)]); assert.deepEqual([loud('court').rain, loud('court').thunder], [made.rain / 2, made.thunder])
  hold([row('sound.thunder', 0.5)]); assert.deepEqual([loud('court').rain, loud('court').thunder], [made.rain, made.thunder / 2])
  hold([row('sound.thunder', 0, 'room:court')]); assert.equal(loud('court').thunder, 0); assert.ok(loud('stepwell').thunder > 0)
})
it('lets a light rain be heard from afar no louder than when it falls', () => {
  const full = loud('court', 1).rain, far = loud('court', 0).rain; assert.ok(far > 0 && far < full)
  hold([row('sky.rainStrength', 0.4)]); assert.ok(loud('court', 0).rain < loud('court', 0.4).rain); assert.ok(Math.abs(loud('court', 0).rain / far - 0.4) < 1e-9)
})
it('names no sound that is silenced', () => {
  assert.deepEqual(ofRoom('court', 'day', true), ['threads', 'rain']); assert.ok(sounds('thunder', 'court', 'day'))
  hold([row('sound.rain', 0), row('sound.thunder', 0)]); assert.deepEqual(ofRoom('court', 'day', true), ['threads']); assert.ok(!sounds('thunder', 'court', 'day'))
  hold([row('sound.quietHours', ['night'])]); assert.deepEqual(ofRoom('court', 'night', false), ['quiet']); assert.deepEqual(ofRoom('court', 'day', false), ['threads', 'birds'])
})
