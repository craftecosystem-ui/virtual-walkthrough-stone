import assert from 'node:assert/strict'
import test from 'node:test'
import { GALLERY, IN_NAVE, PATH } from '../../src/stone/engine/shaders'
import * as P from '../../src/stone/world/plan'

/** The shader's own words, reckoned here: what is said of one room's light by its place must not reach into another. */
const help = { vec2: (a: number, b: number) => [a, b], length: (v: number[]) => Math.hypot(...v), step: (a: number, x: number) => (x < a ? 0 : 1), max: Math.max, abs: Math.abs, smoothstep: (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) } }
const reckon = (words: string) => { const f = new Function('w', ...Object.keys(help), `return +(${words})`); return (x: number, y: number, z: number) => f({ x, y, z }, ...Object.values(help)) as number }

for (const [name, words, room, whole] of [['the White Gallery', GALLERY, 'marble', 0.95], ['the Nave', IN_NAVE, 'nave', 0.95]] as const) test(`what the shader says of the light in ${name} holds on its floors, and on those of no other room`, () => {
  const inside = reckon(words), wrong: string[] = []; let own = 0, held = 0
  for (let x = P.REACH.x0; x < P.REACH.x1; x += 0.5) for (let z = P.REACH.z0; z < P.REACH.z1; z += 0.5) for (const y of P.floorsAt(x, z)) { if (!P.walkable(x, z, y)) continue
    const id = P.zoneIn(x, y + P.EYE, z), k = Math.max(inside(x, y + 0.02, z), inside(x, y + P.EYE, z)); if (id === room) { own++; if (k > 0.5) held++ } else if (k > 0.05) wrong.push(`${id} ${x},${y.toFixed(1)},${z}: ${k.toFixed(2)}`) }
  assert.ok(own > 500 && held > own * whole, `${held} of ${own}`)
  assert.deepEqual(wrong.slice(0, 12), [], `${wrong.length} places in other rooms`)
})
test('only the slabs of the way in are as red as its rock: none in the Bazaar, the Workshop or any other room away from it', () => {
  const red = reckon(PATH.replace('M==4&&', '').replaceAll('vW', 'w')), wrong: string[] = []; let own = 0, held = 0
  for (let x = P.REACH.x0; x < P.REACH.x1; x += 0.5) for (let z = 40; z < P.REACH.z1; z += 0.5) for (const y of P.floorsAt(x, z)) { if (!P.walkable(x, z, y)) continue; const id = P.zoneIn(x, y + P.EYE, z), k = red(x, y, z); if (id === 'cleft') { own++; held += k } else if (k && Math.abs(x) > 12 /* nearer it are its own sill and the foot of a stair in the rock */) wrong.push(`${id} ${x},${y.toFixed(1)},${z}`) }
  assert.deepEqual(wrong.slice(0, 12), [], `${wrong.length} places in other rooms`); assert.ok(own > 500 && held > own * 0.95, `${held} of ${own}`)
})
