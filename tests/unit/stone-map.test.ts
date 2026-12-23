import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bn } from '../../src/stone/i18n/bn'
import { en } from '../../src/stone/i18n/en'
import { hi } from '../../src/stone/i18n/hi'
import { ENGLISH, tongue } from '../../src/stone/i18n/core'
import { drawPlan, FLOORS, namesOn, ROOMS, roomsOver, sheetAt, sheetOf, VIEW } from '../../src/stone/ui/plan2d'
import { meet, placeNames } from '../../src/stone/ui/planNames'
import { ZONES, type ZoneId } from '../../src/stone/world/plan'

test('every zone of the plan is on the map, inside its frame', () => {
  assert.deepEqual(ZONES.map((z) => z.id).filter((id) => ![...ROOMS, ...FLOORS.flatMap(roomsOver)].some((r) => r.id === id)), []); assert.deepEqual(FLOORS, ['ground', 'upper', 'rim'])
  for (const q of ZONES) { assert.equal(sheetAt(q.arrive[0], q.arrive[1], q.floor), sheetOf(q.id), q.id); assert.ok(`map.floor.${sheetOf(q.id)}` in en, q.id) }
  const [x, z, w, h] = VIEW.split(' ').map(Number)
  for (const q of ZONES) assert.ok(q.arrive[0] > x && q.arrive[0] < x + w && q.arrive[1] > z && q.arrive[1] < z + h, q.id)
})
test('rooms of any shape draw themselves with their doors, and a level over others gets a drawing of its own', () => {
  const all = drawPlan({
    rooms: [
      { id: 'hall', zone: 'hall', shape: { k: 'box', x0: 38, x1: 86, z0: -7, z1: 7 } }, { id: 'round', zone: 'star', shape: { k: 'circle', c: [0, 0], r: 12 } }, { id: 'niche', zone: 'star', shape: { k: 'circle', c: [0, 0], r: 3 }, within: 'round' },
      { id: 'walk', zone: 'court', shape: { k: 'ring', c: [0, 0], r0: 20, r1: 26 } }, { id: 'over', zone: 'rim', level: 'up', y: 8, shape: { k: 'ring', c: [0, 0], r0: 20, r1: 26 } }, { id: 'hill', zone: 'nave', level: 'hill', y: 20, shape: { k: 'box', x0: 100, x1: 110, z0: 0, z1: 9 } },
    ],
    doors: [{ a: 'round', b: 'walk', p: [0, 12], q: [0, 20], w: 4 }, { a: 'walk', b: 'hall', p: [26, 0], q: [38, 0], w: 3, seen: false }],
  })
  assert.deepEqual(all.map((r) => [r.id, r.sheet]), [['hall', 'ground'], ['star', 'ground'], ['court', 'ground'], ['rim', 'up'], ['nave', 'ground']])
  assert.equal(all[0].d, 'M38 -7H86V7H38Z'); assert.equal(all[1].d, 'M-12 0a12 12 0 1 0 24 0a12 12 0 1 0 -24 0Z', 'the niche is part of it')
  assert.match(all[2].d, /^M-26 0a26 26 0 1 0 .*M-20 0a20 20 0 1 1 .*M-2 12H2V20H-2Z$/, 'a hole in its middle, and the door that leads to it')
})
test('the name of a round gallery follows its wall, the right way up, clear of the others', () => {
  const arc = { c: [0, 0] as const, r: 46, wide: 6, a0: 0, a1: 360 }, box = { x0: -49, x1: 49, z0: -49, z1: 49 }, frame = { x0: -80, x1: 80, z0: -80, z1: 80 }
  const [first, ring] = placeNames([{ id: 'court', name: 'In the way', at: [0, 46] }, { id: 'rim', name: 'The Ambulatory', box, arc }], 5, frame)
  assert.ok(ring.curve && ring.parts!.every((p) => !meet(p, first.box)))
  for (const [a0, a1] of [[20, 90], [100, 260]]) { const [n] = placeNames([{ id: 'rim', name: 'Gallery', box, arc: { ...arc, a0, a1 } }], 5, frame), [x0, x1] = [n.curve!.slice(1).split(' ')[0], n.curve!.split(' ').at(-2)!].map(Number); assert.ok(x0 < x1, 'read from left to right') }
  assert.equal(placeNames([{ id: 'rim', name: 'Too long for so small a room', box, arc: { ...arc, a0: 0, a1: 20 } }], 5, frame)[0].curve, undefined)
})
test('no two names on the plan touch and none leaves its frame, in every language', () => {
  const [x, z, w, h] = VIEW.split(' ').map(Number), wrong: string[] = []
  for (const [lang, words] of [['en', ENGLISH], ['hi', hi], ['bn', bn]] as const) {
    const v = tongue(lang, words)
    for (const [kind, size, name] of [['whole', 8.6, (id: ZoneId) => v.t(`map.short.${id}` as never)], ['full', 5.4, (id: ZoneId) => v.room(id).name]] as const) {
      for (const sheet of FLOORS) {
        const all = namesOn(size, name, sheet); assert.equal(all.length, ZONES.filter((q) => sheetOf(q.id) === sheet).length)
        all.forEach((a, i) => { if (a.box.x0 < x || a.box.x1 > x + w || a.box.z0 < z || a.box.z1 > z + h) wrong.push(`${lang} ${kind}: ${a.id} leaves the frame`); for (const b of all.slice(i + 1)) if (meet(a.box, b.box)) wrong.push(`${lang} ${kind}: ${a.id} on ${b.id}`) })
      }
    }
  }
  assert.deepEqual(wrong, [])
})
