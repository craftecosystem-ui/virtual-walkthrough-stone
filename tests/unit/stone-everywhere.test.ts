/** Every room can be reached from every other on foot: on the stone as it is baked, once it is (tests/unit/stone.ts), which a release waits for. */
import assert from 'node:assert/strict'
import test from 'node:test'
import { Body, REST } from '../../src/stone/world/body'
import { standing } from '../../src/stone/content/fit'
import { bundledContent } from '../../src/stone/content/seed'
import * as P from '../../src/stone/world/plan'
import { Stroll, Way, type Spot } from '../../src/stone/world/way'
import { CARVED, stone } from './stone'

const c = await stone(); c.posts = [...standing(bundledContent().pieces), ...P.STATIONS.filter((s) => s.kind === 'making').map((s) => ({ x: s.x, z: s.z, r: s.r, y0: -0.2, y1: 2.6 }))]
const way = new Way(c), feet = (z: (typeof P.ZONES)[number]): Spot => ({ x: z.arrive[0], y: z.floor, z: z.arrive[1] }), say = (p: Spot) => [p.x, p.y, p.z].map((v) => v.toFixed(1)).join(',')

test('one can stand where every room is entered', () => {
  assert.deepEqual(P.ZONES.filter((z) => !(Math.abs(way.stand(z.arrive[0], z.arrive[1], z.floor) - z.floor) < 0.4)).map((z) => `${z.id} at ${say(feet(z))}: ${way.stand(z.arrive[0], z.arrive[1], z.floor)}`), [])
})
test('a whole way leads from every room to every other', () => {
  const none: string[] = []; let n = 0; for (const a of P.ZONES) for (const b of P.ZONES) if (a !== b) { n++; const r = way.find(feet(a), feet(b)); if (!r?.whole) none.push(`${a.id} to ${b.id}: ${r ? `only as far as ${say(r.path.at(-1)!)}` : 'none at all'}`) }
  assert.ok(n > 300, String(n)); assert.deepEqual(none, [])
})
test('the body gets there: from the court to every room and back', () => {
  const bad: string[] = [], hub = P.ZONES.find((z) => z.id === 'court')!
  for (const z of P.ZONES) if (z !== hub) for (const [a, b] of [[hub, z], [z, hub]]) {
    const to = feet(b), at = new Body(c); at.place(a.arrive[0], a.floor, a.arrive[1]); const r = way.find({ x: at.p.x, y: at.p.y, z: at.p.z }, to); let end = r?.whole ? 'too long' : 'no whole way'
    if (r?.whole) { const s = new Stroll(r.path, at.p); for (let t = 0; t < 600; t += 1 / 30) { const ask = { ...REST }, is = s.step(at, 1 / 30, ask); if (is === 'there') { end = ''; break } if (is === 'stuck') { end = `stuck at ${say(at.p)}`; break } at.step(1 / 30, ask); if (at.fell || at.lost) { end = `fell at ${say(at.p)}`; break } } }
    if (end || Math.hypot(at.p.x - to.x, at.p.z - to.z) > 0.6 || Math.abs(at.p.y - to.y) > 0.6) bad.push(`${a.id} to ${b.id}: ${end || 'elsewhere, ' + say(at.p)}`)
  }
  assert.deepEqual(bad, [])
})
// deploy.yml runs the tests for main and for whatever wants to become main
test('what is released has been walked on the stone it shows', { skip: process.env.GITHUB_BASE_REF !== 'main' && process.env.GITHUB_REF !== 'refs/heads/main' && 'only on the way to main' }, () => { assert.ok(CARVED, 'the tests still walk on plain volumes: bake public/world from this plan, then set CARVED in tests/unit/stone.ts') })
