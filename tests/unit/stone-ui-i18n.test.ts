import assert from 'node:assert/strict'
import { test } from 'node:test'
import { FILM_STOPS } from '../../src/stone/content/film'
import { bn } from '../../src/stone/i18n/bn'
import { ENGLISH, fill, filmIn, load, tongue, type Words } from '../../src/stone/i18n/core'
import { en } from '../../src/stone/i18n/en'
import { hi } from '../../src/stone/i18n/hi'
import { STATIONS, ZONES } from '../../src/stone/world/plan'

const holes = (s: string) => [...s.matchAll(/\{\w+\}|\[[^\]]+\]/g)].map((m) => m[0]).sort().join()
const script = { hi: /[\u0900-\u097F]/, bn: /[\u0980-\u09FF]/ }
for (const [id, w] of Object.entries({ hi, bn }) as ['hi' | 'bn', Words][]) {
  test(`${id}: every key is there, with the same blanks and keys`, () => {
    assert.deepEqual(Object.keys(w.text).sort(), Object.keys(en).sort())
    for (const [k, s] of Object.entries(en)) { const v = w.text[k as keyof typeof en]; assert.ok(v.trim(), k); assert.equal(holes(v), holes(s), k); if (/[a-z]{2}/i.test(s.replace(/\{\w+\}|\[[^\]]+\]/g, ''))) assert.match(v, script[id], k) }
  })
  test(`${id}: every room, station and line of the film`, () => {
    for (const z of ZONES) for (const v of Object.values(w.rooms[z.id])) assert.match(v, script[id], z.id)
    assert.equal(Object.keys(w.rooms).length, ZONES.length)
    assert.deepEqual(Object.keys(w.stations).sort(), STATIONS.map((s) => s.id).sort())
    for (const s of Object.values(w.stations)) { assert.match(s.name, script[id]); assert.match(s.line, script[id]) }
    const said = FILM_STOPS.flatMap((s) => (s.say ? [s.say] : [])); for (const s of said) assert.match(w.film[s] ?? '', script[id], s)
    assert.equal(Object.keys(w.film).length, new Set(said).size, 'no line for a caption that is gone')
  })
  test(`${id}: no long dash, no letters of the other script`, () => { const all = JSON.stringify(w); assert.doesNotMatch(all, /[—–]/); assert.doesNotMatch(all.replace(/।/g, ''), script[id === 'hi' ? 'bn' : 'hi']) })
}
test('blanks are filled; a line a curator changed stays as written', async () => {
  assert.equal(fill('{n} of {all}', { n: 3, all: 21 }, 'en'), '3 of 21'); assert.equal(fill('{x}', {}, 'en'), '{x}')
  const w = await load('hi'); assert.equal(w.say('A new line.'), 'A new line.'); assert.equal(filmIn(FILM_STOPS, w).length, FILM_STOPS.length); assert.equal(filmIn(FILM_STOPS, w)[0].t, FILM_STOPS[0].t)
  assert.equal(tongue('en', ENGLISH).room('court').name, ZONES.find((z) => z.id === 'court')!.name)
})
