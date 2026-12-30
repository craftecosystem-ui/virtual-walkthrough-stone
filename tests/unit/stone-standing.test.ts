import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import * as THREE from 'three'
import { FIRST_VS, STONE_VS } from '../../src/stone/engine/shaders'
import { standing, type Pillar } from '../../src/stone/engine/standing'

const uniforms = () => ({ uAt: { value: new THREE.Vector4() }, uOff: { value: new THREE.Vector2() } }), PLACES = [[1, 2, 0, 1, 0.25, 0.5], [7, 8, 1, 0, 0.75, 0]]
const say = (p: Pillar, m: THREE.RawShaderMaterial) => { p.onBeforeRender(null!, null!, null!, p.geometry, m, null!); return [...(m.uniforms.uAt.value as THREE.Vector4).toArray(), ...(m.uniforms.uOff.value as THREE.Vector2).toArray()] }
test('every pillar says its own place when it is drawn, and all share one stone', () => {
  const stuff = new THREE.RawShaderMaterial({ uniforms: uniforms() }), all = standing(new THREE.BufferGeometry(), stuff, PLACES)
  assert.deepEqual([...stuff.uniforms.uAt.value.toArray()], PLACES[0].slice(0, 4), 'drawn aside it stands somewhere real'); assert.equal(all[0].geometry, all[1].geometry); assert.equal(all[0].material, all[1].material)
  for (const k of [1, 0, 1]) { stuff.uniformsNeedUpdate = false; assert.deepEqual(say(all[k], stuff), PLACES[k]); assert.ok(stuff.uniformsNeedUpdate, 'and the chip is told') }
})
test('in the rain and for a photograph it says so to the stuff it wears then', () => {
  const [, p] = standing(new THREE.BufferGeometry(), new THREE.RawShaderMaterial({ uniforms: uniforms() }), PLACES), wet = new THREE.RawShaderMaterial({ uniforms: uniforms() }); assert.deepEqual(say(p, wet), PLACES[1])
})
test('no stone reads its place from a list, nor the walls from an empty one', () => {
  for (const s of [STONE_VS, FIRST_VS]) assert.doesNotMatch(s, /\baAt\b|\baOff\b/); const [walls, pillar] = [0, 1].map((k) => STONE_VS.replace('#define STANDS 0', `#define STANDS ${k}`)); assert.notEqual(walls, pillar)
  for (const f of ['carved', 'standing', 'charted']) assert.doesNotMatch(fs.readFileSync(`src/stone/engine/${f}.ts`, 'utf8'), /setAttribute\('a(At|Off)'/)
})
