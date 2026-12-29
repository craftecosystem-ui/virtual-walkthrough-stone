import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import * as THREE from 'three'
import { Clouds, FAR_AT, fanOf, GOES, LOW, partsBefore, RISES, skyWith, TURN } from '../../src/stone/engine/clouds'
import { moon } from '../../src/stone/engine/moon'
import { SUN_DAY, SUN_GOLD } from '../../src/stone/world/plan'

const DAY = new THREE.Vector3(1, 0, 0), GOLD = new THREE.Vector3(0, 1, 0), programs: string[] = []
/** Clouds as they are once everything of them is made, and their pictures come at once. */
function made() {
  const raw = (vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>, o = {}) => { programs.push(vertexShader, fragmentShader); return new THREE.RawShaderMaterial({ vertexShader, fragmentShader, uniforms, ...o }) }
  const c = new Clouds({} as THREE.WebGLRenderer, {}, raw, 'low', []), q = c as unknown as { left: unknown[]; here: unknown; next: string | null; bring: (k: string) => Promise<void> }
  q.left.length = 0; q.bring = async (kind) => { q.next = kind; q.here = { kind, t: new THREE.Texture() } }; return c
}
const run = (c: Clouds, seconds: number, rim: boolean, w = DAY, storm = 0, set = 0) => { let most = 0, last = c.shown.x; for (let t = 0; t < seconds; t += 1 / 30) { c.update(1 / 30, rim, w, storm, set); most = Math.max(most, Math.abs(c.shown.x - last)); last = c.shown.x } return most }

test('there are clouds only on the Rim: they come up over some seconds, never at once, and go again', () => {
  const c = made(); run(c, 20, false); assert.equal(c.shown.x, 0); assert.equal(c.sea.visible, false)
  const step = run(c, RISES * 0.5, true); assert.ok(c.shown.x > 0.2 && c.shown.x < 0.8 && step < 0.02, `half way ${c.shown.x}, by ${step} in one picture`)
  run(c, RISES, true); assert.equal(c.shown.x, 1); assert.equal(c.sea.visible, LOW)
  assert.ok(run(c, GOES + 0.2, false) < 0.05); assert.equal(c.shown.x, 0); assert.equal(c.sea.visible, false)
})

test('the picture is turned or changed only while no cloud is seen', () => {
  const c = made(); run(c, 10, true); assert.equal(c.turn.x, TURN.day); let was = c.turn.x, kind = c.uniforms.uFar!.value
  for (const [w, storm] of [[GOLD, 0], [GOLD, 1], [DAY, 0]] as const) { for (let k = 0; k < 400; k++) { c.update(1 / 30, true, w, storm, 0); if (c.turn.x !== was || c.uniforms.uFar!.value !== kind) { assert.equal(c.shown.x, 0); was = c.turn.x; kind = c.uniforms.uFar!.value } } assert.equal(c.shown.x, 1) }
})

test('where Sutradhar has set cloud from edge to edge, that sky stays as it is', () => { const c = made(); run(c, 10, true, DAY, 0, 1); assert.equal(c.shown.x, 0) })

test('what polished stone mirrors is drawn without them', () => { const c = made(); run(c, 10, true); c.without(() => { assert.equal(c.shown.x, 0); assert.equal(c.sea.visible, false) }); assert.equal(c.shown.x, 1); assert.equal(c.sea.visible, LOW) })

test('their light comes from where this museum’s sun and moon stand', () => {
  const az = (d: readonly number[]) => (Math.atan2(d[0]!, -d[2]!) * 180) / Math.PI, turned = (d: readonly number[], t: number) => (((az(d) + (t * 180) / Math.PI) % 360) + 360) % 360
  assert.ok(Math.abs(turned(SUN_DAY, TURN.day) - 140) < 0.01); assert.ok(Math.abs(turned(SUN_GOLD, TURN.gold) - 292) < 0.01); assert.ok(Math.abs(turned(SUN_DAY, TURN.night) - 332) < 0.01)
})

test('without them the sky’s program does what it did: every step of theirs stands behind the question whether there are any', () => {
  const was = moon().fs, fs_ = skyWith(was), main = (s: string) => s.slice(s.indexOf('void main(){'))
  const left = main(fs_).replace('vec3 painted=c;if(uClouds.x>0.&&uW.x>.003&&uCloudy<1.)c=mix(c,clearDay(d),uClouds.x*uW.x*(1.-uCloudy));painted-=c;', '').replace(/if\(uClouds\.x>0\.\)\{vec3 was=.*\}\}\n/, '')
  assert.equal(left, main(was))
})

test('no program of theirs calls what it does not hold, and their pictures are there', () => {
  made(); for (const s of [skyWith(moon().fs), ...programs]) for (const f of ['cloudLight', 'cloudGrey', 'farClouds', 'clearDay', 'seaAt', 'skyAt']) if (s.includes(`${f}(`)) assert.match(s, new RegExp(`(vec[234]) ${f}\\(`), f)
  for (const f of Object.values(FAR_AT)) assert.ok(fs.statSync(`public${f}`).size > 1e6, f)
})

test('the low clouds are drawn from the nearest ring to the farthest, looking up, and only before the eye', () => {
  const { at, index } = fanOf('low'); for (let k = 2; k < at.length; k += 2) assert.ok(at[k]! >= at[k - 2]! - 1e-3); assert.ok(Math.max(...index) < at.length / 2)
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 1e4), out: number[] = []; cam.position.set(10, 44.7, 47); cam.lookAt(10, 80, 0); cam.updateMatrixWorld(); assert.equal(partsBefore(cam, out), 0)
  cam.lookAt(-90, 30, 47); cam.updateMatrixWorld(); const k = partsBefore(cam, out); assert.ok(k > 2 && k < 10, String(k))
})

test('a picture in which no time passes changes nothing, and one drawn for a still has them at once', () => {
  const c = made(); run(c, 1, false); for (let k = 0; k < 20; k++) c.update(0, true, DAY, 0, 0); assert.equal(c.shown.x, 0); c.update(Infinity, true, DAY, 0, 0); assert.equal(c.shown.x, 1)
})
