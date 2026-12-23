/** Sounds in words, the family trail, the places in the air, the curators' list and the exhibitions: what can be judged without a browser. */
import assert from 'node:assert/strict'
import test from 'node:test'
import { eye, held, LOWEST, MOUNTAIN_IS_WHOLE, ON_OFFER, PERCHES, perchFor } from '../../src/stone/aloft/perch'
import { en } from '../../src/stone/i18n/en'
import { added, HEARD, ofMoment, ofRoom } from '../../src/stone/sound/captions'
import { isStaff, lacking, studioLink, viewLink } from '../../src/stone/staff/needs'
import { readExhibitions } from '../../src/stone/content/exhibitions'
import { BEASTS, present, restore } from '../../src/stone/trail/beasts'
import { PIECES } from '../../src/stone/world/collection'
import { ZONES } from '../../src/stone/world/plan'

test('sounds: every room has one, rain only under the sky, steps are not named', () => {
  for (const z of ZONES) for (const h of ['day', 'gold', 'night'] as const) for (const r of [true, false]) { const l = ofRoom(z.id, h, r); assert.ok(l.length > 0 && l.length < 3); for (const w of l) assert.ok(HEARD.includes(w)) }
  assert.deepEqual(ofRoom('court', 'night', false), ['threads', 'crickets']); assert.ok(ofRoom('court', 'day', true).includes('rain')); assert.ok(!ofRoom('hall', 'day', true).includes('rain'))
  assert.equal(ofMoment({ k: 'step', surface: 'stone', speed: 2, depth: 0, foot: 0 }), null); assert.equal(ofMoment({ k: 'land', surface: 'stone', speed: 9, depth: 0 }), 'land'); assert.equal(ofMoment({ k: 'land', surface: 'stone', speed: 4, depth: 0 }), null)
  for (const w of HEARD) assert.ok(`heard.${w}` in en, w)
})
test('sounds: at most three lines, none twice, old ones gone', () => {
  let l = added([], 'wind', 0); l = added(l, 'birds', 10); l = added(l, 'wind', 20); assert.deepEqual(l.map((q) => q.what), ['birds', 'wind']); l = added(added(l, 'splash', 30), 'under', 40); assert.deepEqual(l.map((q) => q.what), ['wind', 'splash', 'under']); assert.deepEqual(added(l, 'rain', 9000).map((q) => q.what), ['rain'])
})
test('trail: every animal is a work on view with a clue; one put away is left out; spoiled storage is no harm', () => {
  assert.deepEqual(present(PIECES), [...BEASTS]); for (const b of BEASTS) assert.ok(`trail.${b}` in en, b)
  assert.ok(!present(PIECES.map((p) => (p.id === 'nandi' ? { ...p, held: true } : p))).includes('nandi'))
  assert.deepEqual(restore('{"on":true,"found":["nandi","nandi","nobody",3]}'), { on: true, found: ['nandi'], last: null }); assert.deepEqual(restore('{'), { on: false, found: [], last: null }); assert.deepEqual(restore(null).found, [])
})
test('air: the eye is always clear of the cliffs, whatever is asked', () => {
  for (const p of PERCHES) for (const yaw of [-700, 0, 90, 355]) for (const down of [-40, 0, 45, 120]) for (const far of [0, 60, 1000]) { const a = held(p, { yaw, down, far }), e = eye(p, a); assert.ok(e[1] >= LOWEST - 0.01, `${p.id} ${down} ${far}: ${e[1]}`); assert.ok(a.down <= 82 && a.far <= p.far[2]) }
  for (const z of ZONES) assert.ok(PERCHES.some((p) => p.id === perchFor(z.id))); assert.equal(perchFor('stepwell'), 'well')
  assert.deepEqual(ON_OFFER.map((p) => p.id), MOUNTAIN_IS_WHOLE ? ['tower', 'well', 'mountain'] : ['tower', 'well']); for (const z of ZONES) assert.ok(ON_OFFER.some((p) => p.id === perchFor(z.id)))
})
test('curators: who they are, what a label lacks, and the links', () => {
  assert.ok(isStaff('curator') && isStaff('master') && !isStaff('visitor') && !isStaff(undefined))
  const nandi = PIECES.find((p) => p.id === 'nandi')!; assert.deepEqual(lacking(nandi), []); assert.deepEqual(lacking({ ...nandi, text: '', real: undefined }), ['text', 'real']); assert.ok(!lacking(PIECES.find((p) => p.id === 'durga')!).includes('real'))
  assert.equal(studioLink('a b'), '/admin#/stone/pieces/a%20b'); assert.equal(viewLink('https://x', '/gallery', [1.234, -5, 90, 0, 0], 'gold'), 'https://x/gallery?at=1.2,-5,90,0,0&hour=gold')
})
test('exhibitions: only named ones inside the gallery', () => { assert.deepEqual(readExhibitions([{ id: '1', title: 'A', subtitle: '', path: '/gallery' }, { id: '2', title: 'B', path: '//evil' }, { title: '', path: '/gallery/x' }, null]).map((e) => e.id), ['1']); assert.deepEqual(readExhibitions({}), []) })
