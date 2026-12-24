/** The home page: a card and a picture for every room and feature, and every word of it in three languages. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { FEATURE_GROUPS, ROOM_GROUPS, UNTIL } from '../../app/landing/cards'
import { WORDS } from '../../app/landing/words'
import { PANELS, SHOTS } from '../../docs/tools/landing-shots'
import { groundY, NAVE, ZONES, zoneIn } from '../../src/stone/world/plan'

const cards = FEATURE_GROUPS.flat(), taken = new Set([...SHOTS.map((s) => s.name), ...PANELS.map(([n]) => n)])
test('every room of the plan has its card, once', () => {
  assert.deepEqual(ROOM_GROUPS.flat().map((z) => z.replace('*', '')).sort(), ZONES.map((z) => z.id).sort())
  for (const g of ROOM_GROUPS) assert.equal(g.reduce((s, z) => s + (z[0] === '*' ? 2 : 1), 0) % 4, 0, `a row is left open: ${g.join(', ')}`)
  for (const g of FEATURE_GROUPS) assert.equal(g.reduce((s, f) => s + (f.large ? 3 : 2), 0) % 6, 0, `a row is left open: ${g.map((f) => f.id).join(', ')}`)
})
test('every feature written about is shown, once', () => { assert.deepEqual(cards.map((c) => c.id).sort(), Object.keys(WORDS.en.features).sort()) })
test('the capture tool takes every picture the page asks for, and no picture twice', () => {
  const asked = [...ZONES.map((z) => z.id), ...cards.flatMap((c) => [c.image, ...(c.pair ? [c.pair.image] : [])]), 'hero-gold', 'hero-gold-tall', 'f-walk', 'f-hindi', ...Object.keys(UNTIL)]
  assert.deepEqual(asked.filter((n) => !taken.has(n)), []); assert.deepEqual([...taken].filter((n) => !asked.includes(n) && !n.startsWith('hero-')), []); assert.equal(taken.size, SHOTS.length + PANELS.length)
  const yml = fs.readFileSync('.github/workflows/pictures.yml', 'utf8'); for (const g of ['rooms', 'features', 'panels-a', 'panels-b', 'film']) assert.ok(yml.includes(g), `the run of all pictures leaves out ${g}`)
})
test('each picture is taken from a place one can stand, in the room it shows', () => {
  for (const { name, at: [x, z, , , y] } of SHOTS) { assert.ok(Math.abs(groundY(x, z, y) - y) < 0.6, `${name}: ${x.toFixed(1)}, ${z.toFixed(1)} is ${groundY(x, z, y)}, not ${y}`); if (name !== 'cells' /* their doors, from the walk */ && ZONES.some((q) => q.id === name)) assert.equal(zoneIn(x, y, z), name, name) }
})
test('nothing is left unsaid in Hindi or Bengali, and each is written in its own letters', () => {
  const flat = (o: unknown, at = ''): [string, string][] => (typeof o === 'string' ? [[at, o]] : Object.entries(o as object).flatMap(([k, v]) => flat(v, `${at}.${k}`)))
  const en = new Map(flat(WORDS.en)), holes = (s: string) => (s.match(/\{\w+\}/g) ?? []).join()
  for (const [l, letters] of [['hi', /[\u0900-\u097f]/], ['bn', /[\u0980-\u09ff]/]] as const) { const got = new Map(flat(WORDS[l])); for (const [k, v] of en) { const s = got.get(k); assert.ok(s && letters.test(s), `${l}${k}`); assert.equal(holes(s), holes(v), `${l}${k}`) } assert.ok(WORDS[l].access.draft) }
})
test('what the page says of the museum is so', () => {
  assert.equal(Math.round(2 * NAVE.windowR), 7) // a window seven metres wide
  assert.ok(!/danger|fear|deadly|perilous|risk/i.test(JSON.stringify(WORDS.en)))
})
