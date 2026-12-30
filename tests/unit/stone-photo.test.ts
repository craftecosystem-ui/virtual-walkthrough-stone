import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { buildTree, gather, numbers, raysWith } from '../../src/stone/engine/photo'
import { Pieces } from '../../src/stone/engine/pieces'
import { grow } from '../../src/stone/engine/tree'

test('corners read straight from their lists are what three.js reads', () => {
  for (const [list, normalized] of [[new Int16Array([-32768, 5, 32767, 77, -9, 1, 0, 3]), true], [new Uint8Array([0, 255, 7, 128, 4, 9, 1, 3]), true], [new Int8Array([-128, 127, 7, 1, 4, 9, 1, 3]), true], [new Uint16Array([65535, 1, 7, 8, 4, 9, 1, 3]), true], [new Uint8Array([0, 255, 7, 128, 4, 9, 1, 3]), false], [new Float32Array([0.1, 2, 7, 1, 4, 9, 1, 3]), false]] as const) {
    const own = new THREE.BufferAttribute(list, 4, normalized), woven = new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(list, 4), 3, 1, normalized)
    for (const i of [0, 1]) { assert.equal(numbers(own, 2)(i), own.getZ(i)); assert.equal(numbers(own, 3)(i), own.getW(i)); assert.equal(numbers(woven, 0)(i), woven.getX(i)); assert.equal(numbers(woven, 2)(i), woven.getZ(i)) }
  }
})

test('the walls come together where they stand, the count goes up, and every way to grow the tree holds every face', async () => {
  const g = new THREE.SphereGeometry(1, 24, 16), m = new THREE.Matrix4().makeTranslation(3, 4, 5).multiply(new THREE.Matrix4().makeRotationY(0.7)).scale(new THREE.Vector3(2, 3, 4)), P = g.getAttribute('position'), parts = [0, 1].map(() => ({ geometry: g, matrix: m, radiance: (i: number, out: number[]) => { out[0] = i; out[1] = out[2] = 0; out[3] = 13 } }))
  const w = await gather(parts), v = new THREE.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); for (const [k, x] of v.toArray().entries()) assert.ok(Math.abs(w.pos[(P.count + i) * 3 + k]! - x) < 1e-5); assert.equal(w.rad[(P.count + i) * 4], i) }
  assert.equal(w.idx.length, g.index!.count * 2); assert.equal(w.idx[g.index!.count], g.index!.getX(0) + P.count)
  const faces = (l: ArrayLike<number>, n: number) => { const all: string[] = []; for (let i = 0; i < w.idx.length / 3; i++) all.push([l[i * n], l[i * n + 1], l[i * n + 2]].sort((a, b) => a! - b!).join()); return all.sort() }, want = faces(w.idx.slice(), 3)
  for (const way of ['middle', 'mean', 'dearest'] as const) { const said: number[] = [], t = grow(w.pos.slice(), w.idx.slice(), w.rad.slice(), way, (k) => said.push(k)), x = t.index.data as Uint32Array; assert.deepEqual(faces(x, Math.round((x.length / t.index.w / t.index.h))), want); assert.ok(said.length > 1 && said.every((k, i) => k >= 0 && k <= 1 && (!i || k >= said[i - 1]!))) }
})

test('the pieces of a photograph stay few and short, on a quick card and a slow one, though now and then one waits for something else', () => {
  const w = 1440, h = 810; let seed = 1; const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (const look of [300, 3000]) for (const what of ['rays 0', 'shade']) for (const low of [true, false]) {
    const p = new Pieces(w, h), rounds: { n: number; ms: number; longest: number }[] = []
    for (let k = 0; k < 12; k++) {
      const r = { n: 0, ms: 0, longest: 0 }
      for (let y = 0; y < h; ) { const s = p.size(what), th = Math.min(s, h - y), tw = what === 'shade' || th === h ? w : s * 2; const took: number[] = []
        for (let x = 0; x < w; x += tw) { const dear = (low ? y < h / 3 : y > (h * 2) / 3) ? 0.1 : 1.45 /* sky and stone */, work = (look * dear * th * Math.min(tw, w - x)) / (w * h), other = chance() < 0.02 ? 900 : chance() * 5; r.n++; r.ms += work + other + 5; r.longest = Math.max(r.longest, work); took.push(work + other) }
        y += th; p.add(what, k, took) }
      p.settle(k); rounds.push(r)
    }
    for (const [i, r] of rounds.slice(1).entries()) assert.ok(r.longest < 400, `round ${i + 1}, ${low}, all ${rounds.map((q) => `${q.n}:${Math.round(q.longest)}`).join(" ")}, ${what}, ${look}: a piece of ${Math.round(r.longest)} ms`)
    const late = rounds.slice(4), n = late.reduce((a, r) => a + r.n, 0) / late.length; assert.ok(n < 20 + look / 15, `${what}, ${look}: ${n} pieces a round`)
  }
})

test('of a wall of which only some faces are wanted, only their corners come along', async () => {
  const g = new THREE.SphereGeometry(1, 12, 8), I = g.index!.array, some = [I.slice(30, 60), I.slice(0, 9)], P = g.getAttribute('position'), radiance = (i: number, out: number[]) => { out[0] = i; out[1] = out[2] = 0; out[3] = 1 }
  const w = await gather([{ geometry: g, matrix: new THREE.Matrix4(), radiance }, { geometry: g, faces: some, matrix: new THREE.Matrix4(), radiance }]), want = [...I, ...some[0]!, ...some[1]!]
  assert.equal(w.idx.length, want.length); assert.equal(w.pos.length / 3, P.count + new Set([...some[0]!, ...some[1]!]).size)
  want.forEach((c, k) => { assert.equal(w.rad[w.idx[k]! * 4], c); assert.equal(w.pos[w.idx[k]! * 3 + 1], P.getY(c)) })
})

test('what stone mirrors in a photograph has the clouds over the Rim, the light that arrives has not; without them the rays are what they were', () => {
  const on = raysWith(true), off = raysWith(false); for (const p of [on, off]) { const code = p.replace(/\/\*[^]*?\*\//g, '').replace(/\/\/.*$/gm, ''), told = new Set([...code.matchAll(/uniform (?:highp )?\w+ ([^;]+);/g)].flatMap((m) => m[1]!.split(',').map((n) => n.trim().replace(/\[.*/, '')))); assert.deepEqual([...new Set(code.match(/\bu[A-Z]\w*\b(?!\()/g))].filter((n) => !told.has(n)), [], 'whatever the program asks for it also names') } assert.ok(on.includes('c=uKind==1?skyOver(')); assert.ok(!off.includes('uClouds') && off.includes('c=skyAt(vec3(d.x,abs(d.y),d.z),lod)'))
  for (const s of ['uClouds', 'uTurn', 'uFar', 'uAcross', 'uUpward', 'uFore']) assert.equal(on.split(new RegExp(`uniform \\w+ ${s};`)).length, 2)
})

test('a helper whose part never comes up is not waited for: the page grows the tree itself', { timeout: 20000 }, async () => {
  const before = globalThis.Worker
  class Lame { onmessage: ((e: MessageEvent) => void) | null = null; onerror = null; postMessage(m: unknown, over: Transferable[]) { structuredClone(m, { transfer: over }); setTimeout(() => this.onmessage?.({ data: { k: 'lost', why: 'no window', lost: 'no window' } } as MessageEvent), 1) } terminate() {} }
  globalThis.Worker = Lame as unknown as typeof Worker
  try {
    const laps: string[] = [], said: number[] = []
    const t = await buildTree([{ geometry: new THREE.BoxGeometry(2, 2, 2), matrix: new THREE.Matrix4(), radiance: (_i: number, out: number[]) => out.fill(0.5) }] as Parameters<typeof buildTree>[0], [], undefined, (what) => laps.push(what), 'middle', (k) => said.push(k))
    assert.equal(t.triangles, 12); assert.ok(laps.includes('tree, here')); assert.ok(said.every(Number.isFinite)); t.dispose()
  } finally { globalThis.Worker = before }
})
