import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import * as THREE from 'three'
import { buildTree, gather, lent, numbers, rayWords, raysWith, told } from '../../src/stone/engine/photo'
import { Pieces } from '../../src/stone/engine/pieces'
import { STONE_FS } from '../../src/stone/engine/shaders'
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

test('a photograph begins with small pieces, grows by the time they take and makes them smaller at once where they take too long; no piece of a steady card is far over a tenth of a second', () => {
  for (const [w, h] of [[1440, 810], [3840, 2160]] as const) for (const look of [20, 300, 3000, 20000]) for (const what of ['rays 0', 'shade', 'facts']) { // milliseconds for the whole picture
    const p = new Pieces(w, h), long: number[] = []; assert.ok(p.size(what) <= 16)
    for (let k = 0; k < 6; k++) { for (let y = 0; y < h; ) { const s = p.size(what), th = Math.min(s, h - y), tw = what.startsWith('rays') && th < h ? s * 2 : w, took: number[] = []; for (let x = 0; x < w; x += tw) took.push((look * th * Math.min(tw, w - x)) / (w * h)); long.push(...took); y += th; p.add(what, k, took) } p.settle(k) }
    const most = Math.max(...long); assert.ok(most < 150, `${w}, ${look}, ${what}: ${Math.round(most)} ms`); assert.ok(!p.hopeless); if (look === 20) assert.equal(p.size(what), h, 'a quick card gets it in one go')
  }
})
test('a card for which even the smallest piece is far too much is told so, and a single long wait is not', () => {
  for (const what of ['rays 0', 'shade']) { const p = new Pieces(1440, 810); p.size(what); p.add(what, 0, [1500]); p.add(what, 0, [20]); assert.ok(!p.hopeless); for (let k = 0; k < 6; k++) p.add(what, 0, [2000]); assert.ok(p.hopeless) }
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

test('a corner keeps which stone it is beside its lamplight', () => {
  for (let stone = 0; stone < 14; stone++) for (const lamp of [0, 0.2, 0.7, 1, 3]) { const [a] = new Float32Array([told(stone, lamp)]); assert.equal(Math.floor(a! + 0.25), stone); assert.ok(Math.abs(2 * (a! % 1) - Math.min(1, lamp)) < 1e-5) }
})

test('a carved pillar takes the light of the plain one in its place: of its own side, between the corners below and above', () => {
  const feet = [[0, 0], [10, 0]] as const, at: [number, number, number][] = [], lit: number[][] = []
  for (const [k, [x, z]] of feet.entries()) for (const [s, [dx, dz]] of ([[1, 0.2], [-1, 0.2]] as const).entries()) for (const y of [0, 4]) { at.push([x + dx, y, z + dz]); lit.push([k + 1, s, y, told(1, y / 4)]) }
  const light = lent(at.length, (i) => at[i]!, (i, out) => lit[i]!.forEach((v, c) => { out[c] = v }), feet), out = [0, 0, 0, 0]
  light(1, 10.8, 1, 0.16, out); assert.deepEqual(out, [2, 0, 1, told(1, 0.25)]); light(0, -0.8, 9, 0.16, out); assert.deepEqual(out, [1, 1, 4, told(1, 1)]); light(0, -0.8, -3, 0.16, out); assert.equal(out[2], 0)
  light(0, 0, 2, -1, out); assert.deepEqual([out[0], out[2]], [1, 2], 'a side without corners of its own takes the whole pillar')
})

test('the lamps light what a photograph mirrors, not what arrives; hollows shade their light in a photograph alone, by the walk’s own measure and in grey', () => {
  const rays = raysWith(false), [, smooth] = rayWords(false); assert.equal(rays.split('uLampCol,.46').length, 2); assert.ok(/if\(uKind==1\)\{float w=/.test(rays)); assert.ok(rays.includes('uKind==0?dusk(G.xyz,gN,V,u.z):1.'));
  const walk = fs.readFileSync('src/stone/engine/post.ts', 'utf8'); assert.ok(walk.includes('R=.55') && rays.includes('.55*uTall')); for (const same of ['1.-s*.115,0.,1.),1.35)', '/(d2+.02)', '2.39996', '-.012']) assert.ok(walk.includes(same) && rays.includes(same), same)
  assert.ok(smooth!.fragmentShader.includes('s+=texelFetch(uT,q,0)*w'))
  const seen = (photo: boolean) => { const on = [true]; return STONE_FS.split('\n').filter((l) => { if (/^#if/.test(l)) on.push(on.at(-1)! && (l === '#if PHOTO' ? photo : true)); else if (/^#else/.test(l)) { on.pop(); on.push(on.at(-1)!) } else if (/^#endif/.test(l)) on.pop(); else return on.at(-1); return false }).join('\n') }
  assert.ok(!seen(false).includes('rtE') && seen(true).includes('#define HOLLOW *rtE.a')); assert.equal(STONE_FS.split(' HOLLOW;').length, 2)
})

test('what stone mirrors has the colour it has beside the mirror; the light that arrives is reckoned as ever', () => {
  const rays = raysWith(false); assert.ok(rays.includes('if(uKind==1){c=r.rgb/A;A=worn(A,m);c=A*mix(vec3(dot(c,EYES)),c,.62);}else{c=mix(vec3(dot(r.rgb,LUMA)),r.rgb,.62);A=mix(vec3(dot(A,LUMA)),A,.62);}'))
  // the walk greys these stones and no others, and by as much; the bounced light in every room
  for (const [walk, ray] of [['if(!sheets&&IS(0))A=mix(vec3(dot(A,vec3(.3,.55,.15))),A,.68)', 'm==0?mix(vec3(dot(A,EYES)),A,.68)'], ['A=min(mix(vec3(dot(A,vec3(.3,.55,.15))),A,.38)*vec3(1.02,1.,.965)', 'm==3||m==8?mix(vec3(dot(A,EYES)),A,.38)*vec3(1.02,1.,.965)'], ['T=mix(vec3(dot(T,vec3(.3,.55,.15))),T,.62)', 'c=A*mix(vec3(dot(c,EYES)),c,.62)']] as const) { assert.ok(STONE_FS.includes(walk), walk); assert.ok(rays.includes(ray), ray) }
  assert.ok(rays.includes('EYES=vec3(.3,.55,.15)'))
  // a lamp-lit sandstone wall of the Nave, as the walking view shows it straight on: 1.90 : 0.79 : 0.40 after the room's white; greyed it came out as 1.58 : 0.86 : 0.69 in the floor
  const A = [0.2944, 0.1365, 0.0821], flame = [3.036, 1.936, 1.034], white = [0.88, 1, 1.3], g = flame[0]! * 0.3 + flame[1]! * 0.55 + flame[2]! * 0.15, lit = A.map((a, k) => a * (g + (flame[k]! - g) * 0.46) * white[k]!), l = lit[0]! * 0.2126 + lit[1]! * 0.7152 + lit[2]! * 0.0722
  ;[1.9, 0.79, 0.4].forEach((want, k) => assert.ok(Math.abs(lit[k]! / l - want) < 0.12, `${lit[k]! / l} for ${want}`))
})
