/** What curators can set for the guided tour, for what is heard in it, and for what stays in sight of a cropped picture. With nothing set all of it is as it was made. */
import assert from 'node:assert/strict'
import { afterEach, it } from 'node:test'
import { ENGLISH, tongue } from '../../src/stone/i18n/core'
import { focusIn, focusOf, focusRows, placedIn } from '../../src/stone/sutradhar/focus'
import { cleanRows, hold, LINES, REACH, setting, settingIn, stand, wrong } from '../../src/stone/sutradhar/settings'
import { closed, spokenWork } from '../../src/stone/sutradhar/shown'
import { stopId } from '../../src/stone/tour/route'
import { mainStops, placesFor, recordingAt, stayAt, STOPS, wordsAt, type Place } from '../../src/stone/tour/stops'
import { stopOf } from '../../src/stone/tour/walks'
import { readOut } from '../../src/stone/ui/voice'
import { PIECES } from '../../src/stone/world/collection'
import { SLOTS, STATION_BY_ID, ZONES } from '../../src/stone/world/plan'

const row = (key: string, json: unknown, scope = 'museum') => ({ scope, key, json })
const obs = SLOTS.map((s) => ({ x: s.x, z: s.z, r: s.r * 1.15 })), ids = STOPS.map(stopId)
const placeAt = (id: string, places: readonly Place[] = placesFor(PIECES, obs)) => places.find((p) => stopId(p.stop) === id)!
const en = tongue('en', ENGLISH)
afterEach(() => { hold(undefined); stand({ room: undefined, hour: undefined, lang: undefined, quality: undefined, exhibition: undefined }) })

it('has a line for every stop of the tour, by the names of the museum', () => {
  assert.equal(new Set(ids).size, ids.length, 'a stop is known by its id alone')
  const main = LINES.get('walks.main')!; assert.ok(main.kind === 'list' && main.least === 2)
  const name = (id: string) => ZONES.find((z) => z.id === id)?.name ?? STATION_BY_ID[id]?.name ?? PIECES.find((p) => p.id === id)!.title
  assert.deepEqual(main.kind === 'list' && main.options, ids.map((id) => [id, name(id)]))
  for (const id of ids) {
    assert.equal(LINES.get(`walks.stay.${id}`)?.kind, 'number', id); assert.equal(LINES.get(`walks.voice.${id}`)?.kind, 'sound', id); assert.deepEqual(REACH[`walks.voice.${id}`], ['lang'])
    // the words of a room and of a work have a line already
    assert.equal(LINES.has(`walks.words.${id}`), id in STATION_BY_ID, id)
  }
  assert.equal([...LINES.keys()].filter((k) => /^walks\.(stay|voice)\./.test(k)).length, ids.length * 2)
})
it('is the tour and the pictures as made when nothing is set', () => {
  assert.equal(mainStops(), STOPS)
  for (const p of placesFor(PIECES, obs)) { assert.equal(stayAt(p), 0); assert.equal(recordingAt(p, 'hi'), '') }
  assert.equal(setting('pictures', 'focus'), null); assert.equal(settingIn([], 'pictures', 'focus', {}), null)
  assert.equal(focusOf('/media/a/pot-1a2b3c4d.webp'), undefined); assert.deepEqual(placedIn([], '/media/a/pot-1a2b3c4d.webp'), {})
  // something else is set: still nothing of these
  hold([row('walking.speed', 2)]); assert.equal(mainStops(), STOPS); assert.equal(focusOf('/media/a/pot-1a2b3c4d.webp'), undefined)
  for (const p of placesFor(PIECES, obs)) { assert.equal(stayAt(p), 0); assert.equal(recordingAt(p, 'en'), '') }
})
it('refuses what is out of its limits', () => {
  const bad = (key: string, v: unknown) => assert.notEqual(wrong(LINES.get(key)!, v), null, `${key} ${JSON.stringify(v)}`), good = (key: string, v: unknown) => assert.equal(wrong(LINES.get(key)!, v), null, `${key} ${JSON.stringify(v)}`)
  for (const v of [['hall'], ['hall', 'hall'], ['hall', 'nowhere'], 'hall']) bad('walks.main', v); for (const v of [[], ['hall', 'court'], [...ids].reverse()]) good('walks.main', v)
  for (const v of [-1, 1, 4.9, 121, '9', NaN]) bad('walks.stay.hall', v); for (const v of [0, 5, 120]) good('walks.stay.hall', v)
  for (const v of ['//elsewhere/a.mp3', 'http://a/b.mp3', 1]) bad('walks.voice.hall', v); good('walks.voice.hall', '/media/a.mp3')
  for (const v of [[0.5], [0.5, 0.5, 0.5], [-0.1, 0], [0, 1.001], [0.1234, 0.5], ['0', 0], [NaN, 0], '50% 50%', {}]) bad('pictures.focus', v); for (const v of [[0, 1], [0.375, 0.2]]) good('pictures.focus', v)
  const at = 'work:files/pot-1a2b3c4d.webp'
  assert.deepEqual(cleanRows([row('pictures.focus', [0.5, 0.2], at), row('pictures.focus', [0.5, 0.2]), row('pictures.focus', [0.5, 0.2], `${at};lang:hi`), row('walks.main', ['hall', 'court'], 'museum;lang:hi'), row('walks.stay.nowhere', 9)]), [row('pictures.focus', [0.5, 0.2], at)])
})
it('knows a picture by the name it is kept by, wherever it is shown', () => {
  const rows = [row('pictures.focus', [0.37, 0.2], 'work:files/pot-1a2b3c4d.webp'), row('pictures.focus', [0.07, 0.125], 'work:files/other.webp'), row('walking.speed', 2)]
  for (const url of ['/media/artworks/pot-1a2b3c4d.webp', 'https://cdn.example.org/stone/pot-1a2b3c4d.webp?v=2#x', 'pot-1a2b3c4d.webp']) assert.equal(focusIn(rows, url), '37% 20%', url)
  assert.equal(focusIn(rows, '/media/other.webp'), '7% 12.5%'); for (const url of ['/media/pot.webp', '/media/', '', null, undefined]) assert.equal(focusIn(rows, url), undefined)
  assert.deepEqual(placedIn(rows, '/media/pot-1a2b3c4d.webp'), { style: { objectPosition: '37% 20%' } }); assert.equal(focusRows(rows).length, 2)
  hold(rows); assert.equal(focusOf('/media/pot-1a2b3c4d.webp'), '37% 20%')
})
it('leads the tour in the curators’ order, without what they left out and without closed rooms', () => {
  hold([row('walks.main', ['nandi', 'workshop', 'making-figure', 'elephant', 'hall']), row('rooms.closed', ['workshop'])])
  assert.deepEqual(mainStops().map(stopId), ['nandi', 'workshop', 'making-figure', 'elephant', 'hall']); assert.ok(closed('workshop'))
  const l = placesFor(PIECES, obs, mainStops()); assert.deepEqual(l.map((p) => stopId(p.stop)), ['nandi', 'elephant', 'hall']); assert.equal(l[1].zone, 'bazaar', 'the stand of the work that the tour means')
  hold([row('walks.main', [...ids].reverse())]); const back = placesFor(PIECES, obs, mainStops()); assert.deepEqual(back.map((p) => stopId(p.stop)), [...ids].reverse())
})
it('stays, tells and speaks at a stop as is set, and only in the museum’s own tour', () => {
  hold([row('walks.stay.hall', 60), row('walks.voice.hall', '/media/tour-hi.mp3', 'museum;lang:hi'), row('walks.voice.nandi', '/media/tour-en.mp3'), row('walks.voice.making-figure', '/media/figure-hi.mp3', 'museum;lang:hi'), row('walks.words.making-figure', 'Another line.'), row('rooms.spoken', '/media/room-hi.mp3', 'room:hall;lang:hi'), row('rooms.spoken', '/media/room-ta.mp3', 'room:hall;lang:ta'), row('works.spoken', '/media/nandi-hi.mp3', 'work:sculptures/nandi;lang:hi')])
  const [hall, nandi, figure, court] = ['hall', 'nandi', 'making-figure', 'court'].map((id) => placeAt(id))
  assert.deepEqual([stayAt(hall), stayAt(court)], [60, 0])
  assert.deepEqual(['hi', 'ta', 'bn', 'en'].map((l) => recordingAt(hall, l)), ['/media/tour-hi.mp3', '/media/room-ta.mp3', '', ''])
  assert.deepEqual(['hi', 'en', 'ta'].map((l) => recordingAt(nandi, l)), ['/media/nandi-hi.mp3', '/media/tour-en.mp3', ''], 'without a language it is the English one')
  assert.deepEqual(['hi', 'en'].map((l) => recordingAt(figure, l)), ['/media/figure-hi.mp3', ''])
  assert.equal(wordsAt(figure, PIECES, en).text, 'Another line.'); assert.equal(wordsAt(figure, PIECES, tongue('hi', ENGLISH)).text, STATION_BY_ID['making-figure'].line); assert.equal(wordsAt(court, PIECES, en).text, ENGLISH.rooms.court.about)
  // the same room in another walk of the curators
  const [other] = placesFor(PIECES, obs, [stopOf('hall')]); assert.deepEqual([stayAt(other), recordingAt(other, 'hi')], [0, '/media/room-hi.mp3'])
})
it('plays the recording of a work in exactly the visitor’s language', () => {
  hold([row('works.spoken', '/media/n-en.mp3', 'work:sculptures/nandi'), row('works.spoken', '/media/n-hi.mp3', 'work:sculptures/nandi;lang:hi')])
  const nandi = placeAt('nandi')
  for (const [l, is] of [['en', '/media/n-en.mp3'], ['hi', '/media/n-hi.mp3'], ['mr', ''], ['ta', '']] as const) { assert.equal(spokenWork('nandi', l), is, l); assert.equal(recordingAt(nandi, l), is, l) }
  assert.equal(spokenWork('durga', 'hi'), '')
})
it('lets the device speak the words where there is no recording, or it does not come', async () => {
  const g = globalThis as Record<string, unknown>, names = ['Audio', 'speechSynthesis', 'SpeechSynthesisUtterance'], was = names.map((n) => Object.getOwnPropertyDescriptor(g, n)), said: string[] = [], played: string[] = []; let comes = false
  const put = (n: string, value: unknown) => Object.defineProperty(g, n, { value, configurable: true, writable: true })
  put('Audio', class { volume = 1; onended?: () => void; onerror?: () => void; constructor(readonly src: string) {} play() { played.push(this.src); return comes ? Promise.resolve() : Promise.reject(new Error('gone')) } pause() {} })
  put('SpeechSynthesisUtterance', class { constructor(readonly text: string) {} }); put('speechSynthesis', { getVoices: () => [], cancel() {}, speak: (u: { text: string }) => said.push(u.text) })
  try {
    const rest = () => new Promise((r) => setImmediate(r))
    readOut('', 'The words.', 'en', () => {})?.(); assert.deepEqual([said, played], [['The words.'], []])
    readOut('/media/a.mp3', 'The words again.', 'en', () => {}); await rest(); assert.deepEqual([said, played], [['The words.', 'The words again.'], ['/media/a.mp3']])
    comes = true; readOut('/media/b.mp3', 'Not said.', 'en', () => {}); await rest(); assert.deepEqual([said.length, played.at(-1)], [2, '/media/b.mp3'])
  } finally { names.forEach((n, i) => { const d = was[i]; if (d) Object.defineProperty(g, n, d); else delete g[n] }) }
})
