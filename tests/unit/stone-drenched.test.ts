import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { Drenched, whole } from '../../src/stone/engine/drenched'
import { late } from '../../src/stone/engine/card'
import { worded } from '../../src/stone/engine/parts'
import { STONE_FS } from '../../src/stone/engine/shaders'

const stone = (name: string) => new THREE.RawShaderMaterial({ name, vertexShader: 'v', fragmentShader: `#ifdef RAIN\n#endif ${name}`, uniforms: { u: { value: 1 } }, side: THREE.DoubleSide })
const tick = () => new Promise((r) => setTimeout(r))

test('stones change over a few in a picture, the room one stands in first; a room gets wet only then, and slowly; the dry ones come back', async () => {
  const scene = new THREE.Scene(), g = new THREE.BufferGeometry(), dry = ['a', 'a', 'b', 'c'].map(stone); dry[1] = dry[0]; const other = new THREE.RawShaderMaterial({ fragmentShader: 'x' })
  const m = [...dry, other].map((x) => new THREE.Mesh(g, x)); scene.add(...[...m].reverse())
  const built: string[] = [], far: THREE.Object3D[] = [], d = new Drenched({ compileAsync: async (t: THREE.Object3D) => { built.push(...t.children.map((c) => ((c as THREE.Mesh).material as THREE.RawShaderMaterial).fragmentShader.slice(-1))) } } as never, scene, new THREE.Camera()), soak = (k: number) => dry[k].uniforms.uSoak?.value ?? 0
  d.rank = (x) => (x === m[3] ? 2 : x === m[2] ? 1 : 0); d.apart = (x) => far.push(x)
  assert.equal(d.update(0.1, false, 0), false); assert.equal(built.length, 0, 'clear weather asks for nothing'); assert.equal(d.ready, false); await d.prime([]); assert.ok(d.ready, 'the drops wait for no stone')
  assert.deepEqual(built, ['c', 'b', 'a']); let last = 0, most = 0, steps = 0
  for (let i = 0; i < 100; i++) { const turning = d.update(0.1, true, 1); const wet = 'RAIN' in m[0].material.defines; if (!wet) assert.equal(soak(0), 0, 'dry until its own program is there'); most = Math.max(most, soak(0) - last); if (soak(0) > last) { steps++; assert.ok(turning) } last = soak(0); await tick() }
  assert.equal(last, 1); assert.ok(most < 0.04 && steps > 25, 'slowly'); assert.equal(soak(3), 1); assert.deepEqual(far, [m[3]]); assert.equal(d.update(0.1, true, 1), false); assert.ok(d.settled(() => true, 1))
  for (const k of [0, 1, 2, 3]) { assert.notEqual(m[k].material, dry[k]); assert.equal(m[k].material.uniforms, dry[k].uniforms, 'the same uniforms, not a copy'); assert.equal(m[k].material.side, THREE.DoubleSide); assert.ok('RAIN' in m[k].material.defines) }
  assert.equal(m[0].material, m[1].material, 'who shared a program still shares one'); assert.equal(m[4].material, other)
  const late = stone('d'); scene.add(new THREE.Mesh(g, late)); for (let i = 0; i < 12; i++) { d.update(0.1, true, 1); await tick() } assert.equal(soak(0), 1, 'a room that comes later dries no other'); assert.ok(late.uniforms.uSoak.value > 0 && late.uniforms.uSoak.value < 1)
  d.update(0, true, 1, true); assert.equal(late.uniforms.uSoak.value, 1, 'at once where nobody looks')
  d.update(0.1, false, 0.5); assert.equal(soak(0), 0.5); assert.notEqual(m[0].material, dry[0], 'as long as it still rains'); d.update(0.1, false, 0); m.slice(0, 4).forEach((x, k) => { assert.equal(x.material, dry[k]); assert.equal(soak(k), 0) })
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
  await d.prime(parts, undefined, rest); assert.deepEqual(told, ['rest', 'b', 'rest', 'c', 'rest', 'rest', 'rest', 'd', 'rest', 'rest'], 'and goes on where it was, with a rest between the two drawings of a stone too')
})

test('the first drop waits for the falling drops alone; what has no program yet is left out of the picture', async () => {
  const m = (n: string, rain = false) => new THREE.Mesh(new THREE.BufferGeometry(), new THREE.RawShaderMaterial({ vertexShader: n, fragmentShader: rain ? `${n}\n#ifdef RAIN\n#endif` : n })), parts = [m('a'), m('b'), m('c'), m('d')], scene = new THREE.Scene(), told: string[] = []; scene.add(m('stone', true))
  const d = new Drenched({ compileAsync: async () => {}, render: () => {}, setRenderTarget: () => {}, getRenderTarget: () => null, getContext: () => ({ flush() {} }) } as never, scene, new THREE.Camera(), new THREE.WebGLRenderTarget(4, 4, { depthTexture: new THREE.DepthTexture(4, 4) }))
  await d.prime(parts, undefined, async (what) => { told.push(`${what} ${d.ready} ${d.full} ${parts.map((p) => p.layers.mask).join('')}`); return true }, 2)
  assert.deepEqual(told, ['0 false false 0000', '0 false false 1000', '1 true false 1100', '1 true false 1110', '2 true true 1111', '2 true true 1111', '2 true true 1111'])
})

test('while nobody asks for rain the stone comes right after the falling drops; once it is asked for, all that falls comes first', async () => {
  const m = (n: string, rain = false) => new THREE.Mesh(new THREE.BufferGeometry(), new THREE.RawShaderMaterial({ vertexShader: n, fragmentShader: rain ? `${n}\n#ifdef RAIN\n#endif` : n }))
  for (const from of [0, 3, 99]) {
    const parts = [m('a'), m('b'), m('c'), m('d')], scene = new THREE.Scene(); scene.add(m('s', true), m('t', true)); let order = '', told = 0
    const d = new Drenched({ compileAsync: async () => {}, render: (s: THREE.Scene) => { const v = ((s.children[0] as THREE.Mesh).material as THREE.RawShaderMaterial).vertexShader; if (!order.includes(v)) order += v }, setRenderTarget: () => {}, getRenderTarget: () => null, getContext: () => ({ flush() {} }) } as never, scene, new THREE.Camera(), new THREE.WebGLRenderTarget(4, 4, { depthTexture: new THREE.DepthTexture(4, 4) }))
    await d.prime(parts, undefined, async () => { told++; return true }, 2, () => told >= from)
    assert.equal(order, from === 0 ? 'abcdst' : from === 99 ? 'abstcd' : 'abcdst', `asked for at ${from}`); assert.ok(d.ready && d.full && parts.every((p) => p.layers.mask === 1))
  }
})

test('on a slow chip what has no map of its light gets wet last, and only in a calm moment', async () => {
  const lit = worded(STONE_FS.replace('#define MAPPED 0', '#define MAPPED 1'), { kinds: 1, cuts: 1, rind: 0, places: 1 }), m = (n: string, fs: string) => new THREE.Mesh(new THREE.BufferGeometry(), new THREE.RawShaderMaterial({ vertexShader: n, fragmentShader: fs, uniforms: {} })), room = m('room', lit), hill = m('hill', STONE_FS), scene = new THREE.Scene(), drawn = [] as string[]; scene.add(hill, room)
  const d = new Drenched({ compileAsync: async () => {}, render: (s: THREE.Scene) => { drawn.push(((s.children[0] as THREE.Mesh).material as THREE.RawShaderMaterial).vertexShader) }, setRenderTarget: () => {}, getRenderTarget: () => null, getContext: () => ({ flush() {} }) } as never, scene, new THREE.Camera(), new THREE.WebGLRenderTarget(4, 4, { depthTexture: new THREE.DepthTexture(4, 4) }))
  let calm = false; d.calm = () => calm; d.slow = true; const wet = (x: THREE.Mesh) => 'RAIN' in ((x.material as THREE.RawShaderMaterial).defines ?? {}), rain = async () => { for (let k = 0; k < 40; k++) { d.update(0.6, true, 1); await new Promise((r) => setTimeout(r, 2)) } }
  let asked = false, waits = 0 /* rain is asked for while the hill is waited for */; await d.prime([], undefined, async () => { asked = ++waits > 3; return true }, 0, () => asked); assert.ok(drawn.length > 0 && !drawn.some((n) => n === 'hill')); assert.ok(d.ready && d.full)
  await rain(); assert.ok(wet(room) && !wet(hill)); calm = true; await rain(); assert.ok(wet(hill) && drawn.includes('hill'))
  d.update(1, false, 0); assert.ok(!wet(hill) && !wet(room)); calm = false; await rain(); assert.ok(wet(hill), 'known now')
})

test('a chip that is quick with new programs gets a wet one for each room in sight, the nearest first; a slow one keeps the two and says so once', async () => {
  const cut = (n: number) => worded(STONE_FS.replace('#define MAPPED 0', '#define MAPPED 1'), { kinds: 1 << n, cuts: 1, rind: 0, places: 1 << n }), g = new THREE.BufferGeometry()
  for (const ms of [0, 130]) {
    const scene = new THREE.Scene(), m = [1, 2, 3].map((n) => new THREE.Mesh(g, new THREE.RawShaderMaterial({ vertexShader: 'v', fragmentShader: cut(n), uniforms: {} }))), dry = m.map((x) => x.material), seen = new Set<string>(), order: number[] = []; scene.add(...m); let until = 0, told = 0
    const gl = { TIMEOUT_EXPIRED: 1, fenceSync: () => ({}), deleteSync() {}, flush() {}, clientWaitSync: () => (performance.now() < until ? 1 : 0) }
    const d = new Drenched({ compileAsync: async () => {}, setRenderTarget: () => {}, getRenderTarget: () => null, getContext: () => gl, render: (s: THREE.Scene) => { const f = ((s.children[0] as THREE.Mesh).material as THREE.RawShaderMaterial).fragmentShader, n = dry.findIndex((x) => x.fragmentShader === f); if (n >= 0 && !order.includes(n)) order.push(n); until = performance.now() + (seen.has(f) ? 0 : ms); if (seen.has(f + 1)) return; seen.add(seen.has(f) ? f + 1 : f) } } as never, scene, new THREE.Camera(), new THREE.WebGLRenderTarget(4, 4, { depthTexture: new THREE.DepthTexture(4, 4) }))
    d.rank = (x) => (x === m[1] ? 0 : x === m[0] ? 1 : 2); d.tell = () => { told++ }; if (ms) seen.clear()
    // a slow chip is often slow only on the first of the two kinds of target
    if (ms) { let n = 0; (d as unknown as { first: () => void }).first = () => { until = performance.now() + (n++ ? 0 : ms) } }
    await d.prime(); assert.equal(d.quick, !ms); assert.equal(told, ms ? 1 : 0)
    for (let i = 0; i < 60; i++) { d.update(0.6, true, 1); await new Promise((r) => setTimeout(r, 10)) }
    assert.deepEqual(order, ms ? [] : [1, 0], 'the room one stands in, then what is in sight, and no other'); for (const k of [0, 1, 2]) { assert.ok('RAIN' in m[k].material.defines); assert.equal(m[k].material.fragmentShader === cut(k + 1), !ms && k < 2) }
    d.update(1, false, 0); assert.deepEqual(m.map((x) => x.material), dry, 'and the dry ones come back')
  }
})

test('once the chip is known every room is first drawn with the program that serves all; it is drawn with once aside', async () => {
  const cut = (n: number) => worded(STONE_FS.replace('#define MAPPED 0', '#define MAPPED 1'), { kinds: 1 << n, cuts: 1, rind: 0, places: 1 << n })
  for (const slow of [false, true]) {
    let drawn = 0; const d = new Drenched({ compileAsync: async () => {}, render: () => { drawn++ }, setRenderTarget: () => {}, getRenderTarget: () => null, getContext: () => ({ flush() {} }) } as never, new THREE.Scene(), new THREE.Camera(), new THREE.WebGLRenderTarget(4, 4, { depthTexture: new THREE.DepthTexture(4, 4) })); d.slow = slow; d.mild = slow ? null : true
    const texts = [1, 2, 3].map((n) => d.told(cut(n))); assert.equal(new Set(texts).size, 1)
    for (const fragmentShader of texts) await d.heard(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.RawShaderMaterial({ vertexShader: 'v', fragmentShader }))); assert.equal(drawn, 2, 'on both targets')
  }
})

test('in dry weather a chip that is quick or a little slow goes over to each room\'s own program, one a call, the nearest first; a very slow one never does', async () => {
  const cut = (n: number) => worded(STONE_FS.replace('#define MAPPED 0', '#define MAPPED 1'), { kinds: 1 << n, cuts: 1, rind: 0, places: 1 << n }), wait = () => new Promise((r) => setTimeout(r, 30))
  for (const ms of [0, 150, 700]) {
    const scene = new THREE.Scene(), d = new Drenched({ compileAsync: async () => {}, render: () => {}, setRenderTarget: () => {}, getRenderTarget: () => null, getContext: () => ({ flush() {} }) } as never, scene, new THREE.Camera(), new THREE.WebGLRenderTarget(4, 4, { depthTexture: new THREE.DepthTexture(4, 4) })); d.slow = ms > 0; d.cost = ms; d.mild = ms ? null : true
    const m = [1, 2, 3].map((n) => { const x = new THREE.RawShaderMaterial({ vertexShader: 'v', fragmentShader: d.told(cut(n)), uniforms: { n: { value: n } } }); x.userData.own = cut(n); return new THREE.Mesh(new THREE.BufferGeometry(), x) }), has = () => m.map((x, i) => x.material.fragmentShader === cut(i + 1)), u = m.map((x) => x.material.uniforms); scene.add(...m)
    d.rank = (x) => (x === m[1] ? 0 : x === m[0] ? 1 : 2)
    d.back(() => false); await wait(); assert.deepEqual(has(), [false, false, false], 'somebody moves')
    d.back(() => true); await wait(); assert.deepEqual(has(), [false, ms < 250, false]); d.back(() => true); await wait(); d.back(() => true); await wait(); assert.deepEqual(has(), [ms < 250, ms < 250, false], 'nobody sees the third')
    assert.deepEqual(m.map((x) => x.material.uniforms), u); const dry = m.map((x) => x.material)
    for (let i = 0; i < 20; i++) { d.update(0.6, true, 1); await new Promise((r) => setTimeout(r, 5)) } for (const x of m) assert.ok('RAIN' in x.material.defines); d.back(() => true); await wait(); d.update(1, false, 0); assert.deepEqual(m.map((x) => x.material), dry)
  }
})

test('who comes in while a wet program is being linked does not have to wait for its first drawing', async () => {
  const scene = new THREE.Scene(); let walks = false, drawn = 0; scene.add(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.RawShaderMaterial({ vertexShader: 'v', fragmentShader: '#ifdef RAIN\n#endif' })))
  const d = new Drenched({ compileAsync: async () => { walks = true }, render: () => { drawn++ }, setRenderTarget: () => {}, getRenderTarget: () => null, getContext: () => ({ flush() {} }) } as never, scene, new THREE.Camera(), new THREE.WebGLRenderTarget(4, 4, { depthTexture: new THREE.DepthTexture(4, 4) }))
  void d.prime([], undefined, async () => { while (walks) await new Promise((r) => setTimeout(r, 5)); return true }); await new Promise((r) => setTimeout(r, 40)); assert.equal(drawn, 0)
  walks = false; await new Promise((r) => setTimeout(r, 60)); assert.ok(drawn >= 2, 'and it is drawn with once rain is asked for')
})

test('a chip of Apple is known as slow with new programs before the first of them, any other shows it by its first drawing', () => {
  const chip = (name: string | null) => late({ getExtension: () => (name === null ? null : { UNMASKED_RENDERER_WEBGL: 1 }), getParameter: () => name } as never)
  for (const n of ['ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)', 'Apple GPU']) assert.ok(chip(n), n)
  for (const n of ['ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Direct3D11 vs_5_0 ps_5_0, D3D11)', 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)', 'Mali-G78', null]) assert.ok(!chip(n), String(n))
})

test('the first room tells by its own program how quick a chip is: a quick one then begins with what serves all and still goes over to each room\'s own, whatever the wet programs take; one that turns out slow has rooms with their own only before the doors open', async () => {
  const cut = (n: number) => worded(STONE_FS.replace('#define MAPPED 0', '#define MAPPED 1'), { kinds: 1 << n, cuts: 1, rind: 0, places: 1 << n }), all = whole(cut(1))
  for (const ms of [0, 160]) {
    let until = 0; const d = new Drenched({ compileAsync: async () => {}, render: () => {}, setRenderTarget: () => {}, getRenderTarget: () => null, getContext: () => ({ flush() {}, SYNC_GPU_COMMANDS_COMPLETE: 1, fenceSync: () => ({}), clientWaitSync: () => (performance.now() < until ? 0 : 1), getSyncParameter: () => (performance.now() < until ? 0 : 1), deleteSync() {}, isContextLost: () => false }) } as never, new THREE.Scene(), new THREE.Camera(), new THREE.WebGLRenderTarget(4, 4, { depthTexture: new THREE.DepthTexture(4, 4) }))
    let n = 0; (d as unknown as { timed: () => Promise<number> }).timed = async () => (n++ ? 5 : ms); assert.equal(d.told(cut(1), true), cut(1)); until = 0
    await d.heard(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.RawShaderMaterial({ vertexShader: 'v', fragmentShader: cut(1) }))); assert.equal(d.mild, !ms); assert.equal(d.slow, !!ms)
    assert.equal(d.told(cut(2), true), ms ? cut(2) : all); assert.equal(d.told(cut(2)), all)
    ;(d as unknown as { timed: () => Promise<number> }).timed = async () => 700; await d.heard(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.RawShaderMaterial({ vertexShader: 'v', fragmentShader: all }))); assert.equal(d.slow, !!ms, 'what serves all does not tell')
  }
})
