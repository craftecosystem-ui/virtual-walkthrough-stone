import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { Drenched, whole } from '../../src/stone/engine/drenched'
import { worded } from '../../src/stone/engine/parts'
import { STONE_FS } from '../../src/stone/engine/shaders'

const stone = (name: string) => new THREE.RawShaderMaterial({ name, vertexShader: 'v', fragmentShader: `#ifdef RAIN\n#endif ${name}`, uniforms: { u: { value: 1 } }, side: THREE.DoubleSide })
const tick = () => new Promise((r) => setTimeout(r))

test('rain waits for the wet programs of what is in sight, changes a few over in a picture, and gives the dry ones back', async () => {
  const scene = new THREE.Scene(), g = new THREE.BufferGeometry(), dry = ['a', 'a', 'b', 'c'].map(stone); dry[1] = dry[0]; const other = new THREE.RawShaderMaterial({ fragmentShader: 'x' })
  const m = [...dry, other].map((x) => new THREE.Mesh(g, x)); m[3].visible = false; scene.add(...m)
  const built: number[] = [], d = new Drenched({ compileAsync: async (t: THREE.Object3D) => { built.push(t.children.length) } } as never, scene, new THREE.Camera())
  d.update(0.1, false, 0); assert.equal(built.length, 0, 'clear weather asks for nothing')
  let most = 0, soon = 0; for (let i = 0; i < 40 && !d.ready; i++) { const was = m.map((x) => x.material); d.update(0.1, true, 0); if (d.ready && m.slice(0, 3).some((x) => !('RAIN' in x.material.defines))) soon++; most = Math.max(most, new Set(was.filter((x, k) => x !== m[k].material)).size); await tick() }
  assert.ok(d.ready); assert.equal(soon, 0, 'no drop before every stone in sight has changed over'); assert.ok(most <= 8)
  for (const k of [0, 1, 2]) { assert.notEqual(m[k].material, dry[k]); assert.equal(m[k].material.uniforms, dry[k].uniforms, 'the same uniforms, not a copy'); assert.equal(m[k].material.side, THREE.DoubleSide); assert.ok('RAIN' in m[k].material.defines) }
  assert.equal(m[0].material, m[1].material, 'who shared a program still shares one'); assert.equal(m[4].material, other)
  for (let i = 0; i < 20; i++) { d.update(0.3, true, 1); await tick() } assert.ok('RAIN' in m[3].material.defines, 'the unseen follow')
  d.update(0.1, false, 0.5); assert.notEqual(m[0].material, dry[0], 'as long as it still rains'); d.update(0.1, false, 0); m.slice(0, 4).forEach((x, k) => assert.equal(x.material, dry[k])); assert.equal(d.ready, false)
})

test('the wet programs serve every room: two for the whole museum, linked and drawn with once before the doors open', async () => {
  const cut = (n: number, mapped: number) => worded(STONE_FS.replace('#define MAPPED 0', `#define MAPPED ${mapped}`), { kinds: 1 << n, cuts: 1, rind: 0, places: 1 << n }), scene = new THREE.Scene(), g = new THREE.BufferGeometry()
  for (const [n, mapped] of [[1, 1], [2, 1], [3, 1], [4, 0], [5, 0]]) scene.add(new THREE.Mesh(g, new THREE.RawShaderMaterial({ vertexShader: 'v', fragmentShader: cut(n, mapped) })))
  assert.equal(new Set([1, 2, 3].map((n) => whole(cut(n, 1)))).size, 1); assert.equal(whole(cut(4, 0)), STONE_FS); assert.notEqual(whole(cut(1, 1)), whole(cut(1, 0)))
  let linked = 0, drawn = 0; const like = new THREE.WebGLRenderTarget(4, 4, { depthTexture: new THREE.DepthTexture(4, 4) }), d = new Drenched({ compileAsync: async () => { linked++ }, render: () => { drawn++ }, setRenderTarget: () => {}, getRenderTarget: () => null, getContext: () => ({ flush() {} }) } as never, scene, new THREE.Camera(), like)
  await d.prime(); assert.equal(linked, 1); assert.equal(drawn, 4, 'two programs, each on what the picture and what a reflection is drawn on'); await d.prime(); assert.equal(drawn, 4)
  for (let i = 0; i < 20; i++) { d.update(0.1, true, 0); await tick() } assert.ok(d.ready); assert.equal(drawn, 4, 'nothing is drawn with for the first time once rain is chosen')
  assert.equal(new Set(scene.children.map((o) => ((o as THREE.Mesh).material as THREE.RawShaderMaterial).fragmentShader)).size, 2)
})

test('every part of rain and bolt is drawn with once, none is passed over', async () => {
  const parts = ['a', 'b', 'c', 'd', 'e', 'f'].map((n) => new THREE.Mesh(new THREE.BufferGeometry(), new THREE.RawShaderMaterial({ vertexShader: n, fragmentShader: n }))), drawn: string[] = []; let on = false
  const d = new Drenched({ compileAsync: async () => {}, render: (s: THREE.Scene) => { assert.ok(on, 'made visible for that moment'); drawn.push(((s.children[0] as THREE.Mesh).material as THREE.RawShaderMaterial).vertexShader) }, setRenderTarget: () => {}, getRenderTarget: () => null, getContext: () => ({ flush() {} }) } as never, new THREE.Scene(), new THREE.Camera(), new THREE.WebGLRenderTarget(4, 4, { depthTexture: new THREE.DepthTexture(4, 4) }))
  await d.prime(parts, () => { on = true; return () => { on = false } }); assert.deepEqual(drawn, ['a', 'b', 'c', 'd', 'e', 'f']); assert.equal(on, false); await d.prime(parts); assert.equal(drawn.length, 6)
})

test('after the doors the wet programs come one by one, each after a rest, and stop when told to', async () => {
  const m = (n: string, rain = false) => new THREE.Mesh(new THREE.BufferGeometry(), new THREE.RawShaderMaterial({ vertexShader: n, fragmentShader: rain ? `${n}\n#ifdef RAIN\n#endif` : n })), parts = [m('a'), m('b')], scene = new THREE.Scene(), told: string[] = []; scene.add(m('c', true), m('d', true))
  const d = new Drenched({ compileAsync: async (o: THREE.Object3D) => { assert.equal(o.children.length, 1); told.push(((o.children[0] as THREE.Mesh).material as THREE.RawShaderMaterial).vertexShader) }, render: () => {}, setRenderTarget: () => {}, getRenderTarget: () => null, getContext: () => ({ flush() {} }) } as never, scene, new THREE.Camera(), new THREE.WebGLRenderTarget(4, 4, { depthTexture: new THREE.DepthTexture(4, 4) }))
  let left = 1; const rest = async () => { told.push('rest'); return left-- > 0 }
  await d.prime(parts, undefined, rest); assert.deepEqual(told, ['rest', 'a', 'rest'], 'stopped'); told.length = 0; left = 9
  await d.prime(parts, undefined, rest); assert.deepEqual(told, ['rest', 'b', 'rest', 'c', 'rest', 'd'], 'and goes on where it was')
})
