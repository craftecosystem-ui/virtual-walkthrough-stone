import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { MeshoptDecoder } from 'meshoptimizer'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import * as THREE from 'three'
import { GLINT_GLSL, GLINTS, glints, lookOf } from '../../src/stone/engine/glints'
import { raysWith } from '../../src/stone/engine/photo'
import * as P from '../../src/stone/world/plan'

type V3 = [number, number, number]
type Ball = [number, number, number, number]
// The shader's own words, run here in the card's single precision: every sum, product and root is rounded as it would be there.
const F = Math.fround, dot = (a: V3, b: V3) => F(F(F(a[0] * b[0]) + F(a[1] * b[1])) + F(a[2] * b[2])), cross = (a: V3, b: V3): V3 => [F(F(a[1] * b[2]) - F(b[1] * a[2])), F(F(a[2] * b[0]) - F(b[2] * a[0])), F(F(a[0] * b[1]) - F(b[0] * a[1]))]
const times = (a: V3, k: number): V3 => [F(a[0] * k), F(a[1] * k), F(a[2] * k)], plus = (a: V3, b: V3): V3 => [F(a[0] + b[0]), F(a[1] + b[1]), F(a[2] + b[2])], unit = (a: V3) => times(a, F(1 / F(Math.sqrt(dot(a, a)))))
const root = (v: number) => F(Math.sqrt(v)), TAU = F(6.2831853)
function lobe(Q: V3, d: V3, R: number) { const x = cross(Q, d), e = Math.max(dot(x, x), F(1e-14)), c = dot(Q, d); if (c <= 0 || e >= F(R * R)) return 0; const h = root(F(F(R * R) - e)); return F(F(F(F(F(F(2 * c) * c) - e) * F(Math.log(F(F(h + R) / root(e))))) + F(h * R)) / F(F(TAU * R) * R)) }
function mirrored(g: Ball, p: V3, Q: V3, R: number): { a: V3; s: number } | null { const w: V3 = [F(g[0] - p[0]), F(g[1] - p[1]), F(g[2] - p[2])], q = dot(w, w), s = F(F(g[3] * g[3]) / q); if (s > 0.9) return null; const a = times(w, F(1 / root(q))), x = cross(Q, a), m = F(R + root(s)); return dot(Q, a) > 0 && dot(x, x) < F(m * m) ? { a, s } : null }
function glint(all: Ball[], p: V3, Q: V3, R: number, u: readonly number[], to: boolean, d: V3): [number, V3] {
  const l = all.map((g) => mirrored(g, p, Q, R)).filter((m) => m !== null), n = l.length; if (!n) return [1, d]
  if (to) { const { a, s } = l[Math.min(Math.trunc(F(u[3]! * n)), n - 1)]!, q = F(F(u[1]! * s) / F(1 + root(F(1 - s)))), f = F(TAU * u[0]!), t = unit(cross(a, Math.abs(a[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])); d = unit(plus(times(a, F(1 - q)), times(plus(times(t, F(Math.cos(f))), times(cross(a, t), F(Math.sin(f)))), root(F(q * F(2 - q)))))) }
  const o = lobe(Q, d, R); let b = 0; if (o <= 0) return [0, d]; for (const { a, s } of l) { const x = cross(a, d); if (dot(a, d) > 0 && dot(x, x) <= s) b = F(b + F(F(1 + root(F(1 - s))) / F(TAU * s))) } return [F(2 / F(1 + F(b / F(n * o)))), d]
}
const about = (Q: V3, R: number, u: readonly number[]): V3 => { const z = F(u[1]! * 2 - 1), r = root(Math.max(0, F(1 - F(z * z)))), f = F(TAU * u[0]!); return unit(plus(Q, times([F(r * Math.cos(f)), F(r * Math.sin(f)), z], F(R * root(u[2]!))))) }
let seed = 7; const chance = () => F((seed = (seed * 48271) % 2147483647) / 2147483648)
const Q = unit([10, 3.1, 1.7]), R = F(0.12 * 0.12 * 0.9)
/** A place beside the mirrored way: `along` metres on, `off` metres to the side. */
const beside = (along: number, off: number, r: number): Ball => { const s = unit(cross(Q, [0, 1, 0])); return [...plus(times(Q, along), times(s, off)), r] as Ball }

test('how likely the rays that look about go one way is reckoned as they really go', () => {
  for (const rough of [0.12, 0.25, 0.35]) { const R = F(rough * rough * 0.9), rings = 10, seen = new Float64Array(rings), want = new Float64Array(rings), N = 4e5
    for (let i = 0; i < N; i++) { const d = about(Q, R, [chance(), chance(), chance()]), x = cross(Q, d); seen[Math.min(rings - 1, Math.floor((Math.sqrt(dot(x, x)) / R) * rings))]!++ }
    // the density over every ring, by thin steps: it rises without end towards the middle, but its sum does not
    for (let k = 0; k < rings; k++) for (let j = 0; j < 4000; j++) { const e = ((k + (j + 0.5) / 4000) / rings) * R, side = unit(cross(Q, [0, 1, 0])), d = unit(plus(times(Q, Math.sqrt(1 - e * e)), times(side, e))); want[k]! += (lobe(Q, d, R) * 2 * Math.PI * e * R) / rings / 4000 / Math.sqrt(1 - e * e) }
    assert.ok(Math.abs(want.reduce((a, b) => a + b) - 1) < 0.003, `${rough}: all together ${want.reduce((a, b) => a + b)}`)
    for (let k = 0; k < rings; k++) assert.ok(Math.abs(seen[k]! / N - want[k]!) < 0.004, `${rough}, ring ${k}: ${seen[k]! / N} of them, ${want[k]} reckoned`) }
})

test('rays sent to a mirrored bowl leave the mean as it is and take the grain away', () => {
  const N = 6e5, parts = (v: number) => v - Math.floor(v), step = [0.7548776662, 0.569840291, 0.6180339887, 0.4142135624]
  for (const [name, balls, shines] of [
    ['one at the edge', [beside(14, 0.21, 0.125)], [beside(14, 0.21, 0.09)]], ['one in the middle', [beside(20, 0.03, 0.125)], [beside(20, 0.03, 0.09)]], ['two, one before the other', [beside(9, 0.12, 0.125), beside(16, 0.1, 0.125)], [beside(9, 0.12, 0.09), beside(16, 0.1, 0.09)]],
    ['far off', [beside(48, 0.4, 0.125)], [beside(48, 0.4, 0.09)]], ['a ball with nothing bright in it', [beside(14, 0.1, 0.125)], []], ['wider than what is mirrored', [beside(6, 0.02, 0.2)], [beside(6, 0.02, 0.15)]],
  ] as [string, Ball[], Ball[]][]) {
    const light = (d: V3) => { for (const g of shines) { const x = cross(unit([g[0], g[1], g[2]]), d); if (dot(x, x) < g[3] ** 2 / (g[0] ** 2 + g[1] ** 2 + g[2] ** 2)) return 1.6 } return 0.016 }, tell = (one: (u: number[], k: number) => number) => { let a = 0, b = 0; for (let i = 0; i < N; i++) { const v = one([chance(), chance(), chance(), chance()], i); assert.ok(Number.isFinite(v) && v >= 0); a += v; b += v * v } return { mean: a / N, grain: Math.sqrt(b / N - (a / N) ** 2) } }
    const old = tell((u) => light(about(Q, R, u))), sent = (u: number[], i: number) => { const [k, d] = glint(balls, [0, 0, 0], Q, R, u, i % 2 === 0, about(Q, R, u)); return k ? k * light(d) : 0 }, now = tell(sent), slack = 4 * Math.hypot(old.grain, now.grain) / Math.sqrt(N) + 1e-5
    assert.ok(Math.abs(old.mean - now.mean) < slack, `${name}: the mean was ${old.mean} and is ${now.mean}`); // and as a photograph gathers it: 96 rays for every point, whose chances follow one another as the shader's do
    const points = 300, picture = (one: (u: number[], k: number) => number) => { let a = 0, b = 0; for (let p = 0; p < points; p++) { const h = [chance(), chance(), chance(), chance()]; let v = 0; for (let k = 0; k < 96; k++) v += one(h.map((q, i) => F(parts(q + (k + 74) * step[i]!))), k + p) / 96; a += v; b += v * v } return Math.sqrt(b / points - (a / points) ** 2) }, was = picture((u) => light(about(Q, R, u))), is = picture(sent)
    if (shines.length) assert.ok(/edge/.test(name) ? is < was * 0.6 : /far/.test(name) ? is < was * 0.25 : is < 0.09 * now.mean /* met so often that it was smooth before, and stays so */, `${name}: the grain of the picture was ${was} and is ${is}, the mean ${now.mean}`); else assert.ok(is < 0.001, `${name}: ${is}`)
  }
})

test('a ray that meets no bowl is the one it always was, and nothing is ever counted twice over', () => {
  for (let i = 0; i < 2000; i++) { const u = [chance(), chance(), chance(), chance()], d = about(Q, R, u); assert.deepEqual(glint([beside(14, 1.2, 0.125)], [0, 0, 0], Q, R, u, i % 2 === 0, d), [1, d]); assert.ok(glint([beside(14, 0.1, 0.125)], [0, 0, 0], Q, R, u, i % 2 === 0, d)[0] <= 2) }
  assert.deepEqual(glint([[0.02, 0.01, 0, 0.2]], [0, 0, 0], Q, R, [0.1, 0.5, 0.5, 0.1], true, Q), [1, Q]) // from within a bowl
  const all = raysWith(false); assert.equal(all.split(GLINT_GLSL).length, 2); assert.match(all, /counts=glint\(O,Q,R,u,\(int\(uFrame\)[^;]*%2==0,d\)/); assert.match(all, /min\(c\*counts,vec3\(24\.\)\)/)
})

test('the balls the rays are told of hold the lit bowls of the Nave, and the nearest come first', async () => {
  await MeshoptDecoder.ready; const W = path.resolve('public/world'), man = JSON.parse(fs.readFileSync(path.join(W, 'manifest.json'), 'utf8')), m = man.chunks.nave, doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read(path.join(W, m.file)), A = doc.getRoot().listMeshes()[0]!.listPrimitives()[0]!.getAttribute('POSITION')!, n = A.getCount(), b = new Uint8Array(n * 12)
  MeshoptDecoder.decodeVertexBuffer(b, n, 12, new Uint8Array(fs.readFileSync(path.join(W, m.corners)))); const l = glints(['nave'], [55, 1.66, P.NAVE.zc]), v = [0, 0, 0], left: string[] = []; let lit = 0
  for (let i = 0; i < n; i++) { if (b[i * 12] !== 9 || b[i * 12 + 7]! < 200) continue; A.getElement(i, v); const p = v.map((q, k) => m.lo[k] + q * m.ext); lit++; if (!l.some((g) => Math.hypot(p[0]! - g[0], p[1]! - g[1], p[2]! - g[2]) <= g[3] + 0.002)) left.push(p.map((q) => q.toFixed(2)).join()) }
  assert.ok(lit > 1500, `${lit} bright corners`); assert.ok(left.length < lit * 0.02, `${left.length} of ${lit} bright corners lie outside: ${[...new Set(left)].slice(0, 5).join(' ')}`)
  const far = l.map((g) => new THREE.Vector3(g[0], g[1], g[2]).distanceTo(new THREE.Vector3(55, 1.66, P.NAVE.zc))); far.forEach((d, i) => assert.ok(!i || d >= far[i - 1]! - 1e-6)); assert.equal(l.length, 26 + 12)
  for (const z of P.ZONES) assert.ok(glints([z.id], [0, 0, 0]).length <= GLINTS); assert.ok(glints(P.ZONES.map((z) => z.id), [0, 0, 0]).length === GLINTS)
})

test('with all the rooms one sees from it, no lit bowl of the room one stands in is left out that lies the way one looks', () => {
  const T = Math.tan(Math.PI / 6), A = 16 / 9, off = (g: readonly number[], q: readonly number[]) => Math.hypot(g[0]! - q[0]!, g[2]! - q[2]!)
  const eye = [55, 1.66, -20.07] as const, l = glints(['nave', ...P.SEES.nave], eye, lookOf([1, 0, 0], T, A)) // the photograph in which one of them, 41 m away, stood as a rough speck
  const last = P.lampsIn('nave').filter((q) => q.ledge && Math.abs(q.p[0] - 95.97) < 0.02 && q.p[2] < -24); assert.equal(last.length, 1); assert.ok(l.some((g) => off(g, last[0]!.p) < 1e-6))
  let most = 0
  for (const z of P.ZONES) for (let k = 0; k < 16; k++) for (const down of [0, -0.35]) { const a = (k * Math.PI) / 8, at = [z.arrive[0], (z.floor ?? 0) + P.EYE, z.arrive[1]] as const, c = Math.cos(down), d = [Math.cos(a) * c, Math.sin(down), Math.sin(a) * c] as const, got = glints([z.id, ...P.SEES[z.id]], at, lookOf(d, T, A)); let own = 0
    for (const q of P.lampsIn(z.id)) { if (q.reach || (q.ledge !== undefined && q.power < 3)) continue
      const v = new THREE.Vector3(q.p[0] - at[0], 0, q.p[2] - at[2]), s = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), on = v.dot(new THREE.Vector3(Math.cos(a), 0, Math.sin(a))); if (on <= 0.3 || Math.abs(v.dot(s)) / on > T * A) continue // seen in the picture's breadth
      own += q.hang ? 12 : 1; assert.ok(got.some((g) => off(g, q.p) < (q.hang ? P.CHANDELIER_R + 0.01 : 1e-6)), `${z.id}, looking ${k}: the bowl at ${q.p}`) }
    most = Math.max(most, own) }
  assert.ok(most <= GLINTS, `${most} at once`); assert.equal(lookOf([0, -1, 0], T, A).half, Math.PI); assert.ok(lookOf([1, 0, 0], T, A).half < 1)
})
