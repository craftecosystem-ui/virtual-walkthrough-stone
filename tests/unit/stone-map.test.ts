import assert from 'node:assert/strict'
import { test } from 'node:test'
import { en } from '../../src/stone/i18n/en'
import { LANGS, load } from '../../src/stone/i18n/core'
import { drawPlan, fewNamesOn, FLOORS, namesOn, ROOMS, roomsOver, sheetAt, sheetOf, VIEW, wallsOn } from '../../src/stone/ui/plan2d'
import { LEAD, meet, placeNames, widthOf } from '../../src/stone/ui/planNames'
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
test('no two names on the plan touch and none leaves its frame, in every language', async () => {
  const [x, z, w, h] = VIEW.split(' ').map(Number), wrong: string[] = []
  for (const { id: lang } of LANGS) {
    const v = await load(lang)
    for (const [kind, size, name] of [['whole', 8.6, (id: ZoneId) => v.t(`map.short.${id}` as never)], ['full', 5.4, (id: ZoneId) => v.room(id).name]] as const) {
      for (const sheet of FLOORS) {
        const all = namesOn(size, name, sheet); assert.equal(all.length, ZONES.filter((q) => sheetOf(q.id) === sheet).length)
        all.forEach((a, i) => { if (a.box.x0 < x || a.box.x1 > x + w || a.box.z0 < z || a.box.z1 > z + h) wrong.push(`${lang} ${kind}: ${a.id} leaves the frame`); for (const b of all.slice(i + 1)) if (meet(a.box, b.box)) wrong.push(`${lang} ${kind}: ${a.id} on ${b.id}`) })
      }
    }
  }
  assert.deepEqual(wrong, [])
})
const toEdge = (rings: readonly (readonly (readonly [number, number])[])[], x: number, z: number) => Math.min(...rings.flatMap((q) => q.map((a, i) => { const b = q[(i + 1) % q.length], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) })))
test('on the small map a name lies on no other and across no wall, stands nearer to its own room than to any other, and only few stay out', async () => {
  const wrong: string[] = []
  for (const { id: lang } of LANGS) { const v = await load(lang); for (const size of [8.6, 4.6]) for (const sheet of FLOORS) {
    const all = fewNamesOn(size, (id) => v.t(`map.short.${id}` as never), sheet), here = wallsOn(sheet), few = ZONES.filter((q) => sheetOf(q.id) === sheet && !all.some((n) => n.id === q.id)).map((q) => q.id)
    // a script with broad letters has fewer places; three of nineteen stay out in English, all of them small or narrow rooms
    if (few.length > (lang === 'en' ? (size > 8 && sheet === 'ground' ? 3 : 0) : size > 8 ? 6 : 2)) wrong.push(`${lang} ${size}: ${few} stay out`)
    all.forEach((a, i) => {
      for (const b of all.slice(i + 1)) if ((a.parts ?? [a.box]).some((p) => (b.parts ?? [b.box]).some((q) => meet(p, q)))) wrong.push(`${lang} ${size}: ${a.id} on ${b.id}`)
      if (a.curve) return
      // the letters themselves, looked at every metre: all of them in their own room, or all out on the rock
      const lies = new Set<string>(); let own = Infinity, other = Infinity
      a.lines.forEach((l, k) => { const w = widthOf(l, size) / 2, z = a.box.z0 + (k + 0.5) * LEAD * size; for (let x = a.x - w + 0.5; x <= a.x + w - 0.5; x++) for (const dz of [-0.35, 0, 0.35]) { const on = here.filter((r) => r.out.holds(x, z + dz * size)).map((r) => r.id); lies.add(on.includes(a.id) ? 'own' : on.length ? on[0] : 'rock'); if (!on.length) for (const r of here.filter(({ out: { box: o } }) => x > o.x0 - 20 && x < o.x1 + 20 && z > o.z0 - 20 && z < o.z1 + 20)) { const d = toEdge(r.out.rings(), x, z + dz * size); if (r.id === a.id) own = Math.min(own, d); else other = Math.min(other, d) } } })
      if (lies.size > 1 || !(lies.has('own') || lies.has('rock'))) wrong.push(`${lang} ${size}: ${a.id} lies on ${[...lies]}`); else if (lies.has('rock') && own > other + 1.5) wrong.push(`${lang} ${size}: ${a.id} is ${own.toFixed(1)} m from its own room and ${other.toFixed(1)} m from another`)
    })
  } }
  assert.deepEqual(wrong, [])
})
