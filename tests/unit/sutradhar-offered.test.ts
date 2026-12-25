/**
 * What the curators can leave out, put in another order or add (Sutradhar): the lists they choose from are the museum's own, what is
 * left out cannot be reached, and with nothing set every list is the very one the museum was made with.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { afterEach, it } from 'node:test'
import { FEATURE_GROUPS, ROOM_GROUPS } from '../../app/landing/cards'
import { pageWords, relaid, SAID } from '../../app/landing/words'
import { ON_OFFER } from '../../src/stone/aloft/perch'
import { waved } from '../../src/stone/sutradhar/light'
import { WATER_FS } from '../../src/stone/engine/shaders'
import { STARTS } from '../../src/stone/games/inlay/design'
import { choose } from '../../src/stone/games/hunt/pick'
import { ALL, fitting, offerOf } from '../../src/stone/market/offer'
import { CATEGORIES, FINISHES, KINDS, STONES, TALL } from '../../src/stone/market/types'
import { hold, setting, SETTINGS, stand } from '../../src/stone/sutradhar/settings'
import { bazaarAsks, bazaarOpen, frontWords, homeFor, roomsFor, stationsFor, worksFor } from '../../src/stone/sutradhar/pages'
import { arriveAt, closed, hoursOffered, inOpenRooms, inOrder, offered, onDays, roomsShown, stationShown, stationsShown } from '../../src/stone/sutradhar/shown'
import { SEALS, sealsShown, stamp } from '../../src/stone/ui/passport'
import { stopOf, walksOffered } from '../../src/stone/tour/walks'
import { arrival } from '../../src/stone/world/before'
import { PIECES } from '../../src/stone/world/collection'
import { FRAMES } from '../../src/stone/world/frames'
import { MOMENTS } from '../../src/stone/world/moments'
import { STATIONS, ZONES } from '../../src/stone/world/plan'

const row = (key: string, json: unknown, scope = 'museum') => ({ scope, key, json })
const options = (g: keyof typeof SETTINGS, f: string) => ((SETTINGS[g].fields as unknown as Record<string, { options: [string, string][] }>)[f].options.map(([id]) => id))
const ids = (l: readonly { id: string }[]) => l.map((x) => x.id)
afterEach(() => { hold(undefined); stand({ room: undefined, hour: undefined, lang: undefined, quality: undefined, exhibition: undefined }) })

it('offers what the museum has, by its own names', () => {
  const same = (a: readonly string[], b: readonly string[], what: string) => assert.deepEqual([...a].sort(), [...b].sort(), what)
  const of = (kind: string) => ids(STATIONS.filter((s) => s.kind === kind))
  same(options('games', 'order'), of('game'), 'games'); same(options('games', 'makings'), of('making'), 'demonstrations'); same(options('games', 'stamps'), ids(SEALS), 'seals'); same(options('games', 'inlay'), STARTS.map((s) => s.v), 'patterns')
  same(options('games', 'mendFigures'), [...fs.readFileSync('src/stone/games/mend/Mend.tsx', 'utf8').match(/const FIGURES = (.*)/)![1].matchAll(/\['([\w-]+)'/g)].map((m) => m[1]), 'figures')
  same(options('walks', 'views'), ids(ON_OFFER), 'high places'); same(options('walks', 'moments'), ids(MOMENTS), 'moments'); same(options('walks', 'photoPlaces'), ids(FRAMES), 'views')
  same(options('home', 'cards'), ROOM_GROUPS.flat().map((r) => r.replace('*', '')), 'cards of rooms'); same(options('home', 'features'), ids(FEATURE_GROUPS.flat()), 'cards of features'); same(options('rooms', 'order'), ids(ZONES), 'rooms')
  same(options('home', 'tips'), [...fs.readFileSync('src/stone/ui/Threshold.tsx', 'utf8').match(/const TIPS = (.*)/)![1].matchAll(/'(\w+)'/g)].map((m) => m[1]), 'tips')
  same(options('bazaar', 'categories'), ids(CATEGORIES), 'goods'); same(options('bazaar', 'orders'), ids(KINDS), 'orders'); same(options('bazaar', 'stones'), ids(STONES), 'stones'); same(options('bazaar', 'finishes'), ids(FINISHES), 'surfaces')
  const panel = fs.readFileSync('src/stone/ui/Panel.tsx', 'utf8'), from = panel.indexOf('export const ENTRIES'), entries = [...panel.slice(from, panel.indexOf('\n]', from)).matchAll(/^ {2}\{ id: '(\w+)'/gm)].map((m) => m[1])
  same(options('map', 'menu'), entries.filter((e) => !['hunt', 'tour', 'staff', 'help'].includes(e)), 'entries of the panel')
})

it('is the very same museum while nothing is set', () => {
  assert.equal(stationsShown(), STATIONS); assert.equal(sealsShown(), SEALS); assert.equal(onDays(PIECES), PIECES); assert.equal(inOrder(PIECES), PIECES); assert.equal(inOpenRooms(PIECES), PIECES); assert.equal(worksFor(PIECES, []), PIECES); assert.equal(stationsFor(STATIONS, []), STATIONS)
  assert.deepEqual(roomsShown(), ZONES); assert.deepEqual(roomsFor([]), ZONES); for (const z of ZONES) { assert.equal(closed(z.id), false); assert.deepEqual(arriveAt(z.id), arrival(z.id)) }
  assert.equal(waved(WATER_FS), WATER_FS); assert.deepEqual(walksOffered('en'), []); assert.deepEqual(hoursOffered(), ['day', 'gold', 'night'])
  const home = homeFor([], 'en', ROOM_GROUPS, FEATURE_GROUPS); assert.deepEqual(home.rooms.map((g) => g.of), ROOM_GROUPS); assert.deepEqual(home.features.map((g) => g.of), FEATURE_GROUPS)
  assert.deepEqual([home.news, home.picture, home.film, home.watch, home.bazaar, home.sections.length, home.number('access')], [null, '', true, true, true, 7, 5]); assert.ok(bazaarOpen([]) && bazaarAsks([]))
  assert.deepEqual(offerOf({ categories: [], orders: [], stones: [], finishes: [], tallest: setting('bazaar', 'tallest'), asks: true }), ALL); assert.equal(ALL.tallest, TALL.max)
})

it('closes a room with all that is in it, and what lies behind it', () => {
  hold([row('rooms.closed', ['stepwell', 'workshop']), row('rooms.order', ['star', 'hall'])])
  assert.deepEqual(['stepwell', 'cells', 'workshop', 'hall'].map(closed), [true, true, true, false])
  assert.deepEqual(ids(roomsShown()).slice(0, 2), ['star', 'hall']); assert.ok(!ids(roomsShown()).includes('cells')); assert.equal(roomsShown().length, ZONES.length - 3)
  assert.ok(stationsShown().every((s) => s.zone !== 'workshop')); assert.ok(inOpenRooms(PIECES).length < PIECES.length)
  assert.equal(stamp('stepwell'), false)
})
it('closes it for an hour only, where that is said', () => {
  hold([row('rooms.closed', ['hall'], 'museum;hour:night')]); stand({ hour: 'day' }); assert.equal(closed('hall'), false); stand({ hour: 'night' }); assert.equal(closed('hall'), true)
})
it('lets one arrive only where one can stand', () => {
  const [x, z, yaw, , floor] = arrival('hall')
  hold([row('rooms.arrive', [x + 0.2, floor, z], 'room:hall'), row('rooms.turn', 90, 'room:hall'), row('rooms.arrive', [999, 0, 999], 'room:nave')])
  const p = arriveAt('hall'); assert.equal(p[0], x + 0.2); assert.equal(p[2], yaw + 90); assert.deepEqual(arriveAt('nave').slice(0, 3), arrival('nave').slice(0, 3))
})
it('shows works on their days and in the order that is set', () => {
  const [a, b, c] = PIECES, rows = [row('works.from', '2027-02-01', `work:sculptures/${a.id}`), row('works.until', '2027-01-31', `work:sculptures/${b.id}`), row('works.order', -5, `work:sculptures/${c.id}`)]
  const on = (day: string) => new Set(ids(onDays(PIECES, rows, day)))
  assert.deepEqual([on('2027-01-31').has(a.id), on('2027-01-31').has(b.id), on('2027-02-01').has(a.id), on('2027-02-01').has(b.id)], [false, true, true, false])
  assert.equal(inOrder(PIECES, rows)[0].id, c.id)
})
it('offers a walk of the curators once it has a name and a stop', () => {
  hold([row('walks.first', ['hall', 'making-jali', 'nandi']), row('walks.second', ['hall']), row('walks.firstName', 'A short way'), row('walks.firstName', 'एक रास्ता', 'museum;lang:hi')])
  assert.deepEqual(walksOffered('hi'), [{ id: 'first', name: 'एक रास्ता', stops: [{ room: 'hall' }, { station: 'making-jali' }, { work: 'nandi' }] }]); assert.deepEqual(stopOf('star'), { room: 'star' })
})
it('has no button, key or seal for what is not offered', () => {
  hold([row('games.on', false), row('walks.on', false), row('walks.film', false), row('visitors.photo', false), row('visitors.comments', false), row('bazaar.on', false), row('games.passport', false)])
  for (const e of ['eye', 'guide', 'film', 'photo', 'book', 'passport']) assert.equal(offered(e), false, e); assert.ok(offered('works') && offered('todo'))
  assert.ok(stationsShown().every((s) => s.kind === 'making')); assert.equal(stationShown('game-hunt'), false); assert.equal(stamp('hall'), false)
  const rows = [row('walks.film', false), row('rooms.closed', ['hall']), row('bazaar.on', false), row('home.cards', ['nave', 'hall', 'star']), row('home.sections', ['visit', 'about'])]
  const home = homeFor(rows, 'en', ROOM_GROUPS, FEATURE_GROUPS); assert.ok(!ids(home.features.flatMap((g) => g.of)).includes('film')); assert.deepEqual(home.rooms, [{ key: null, of: ['nave', '*star'] }]); assert.deepEqual([home.watch, home.bazaar, home.number('about')], [false, false, 2])
  assert.equal(bazaarAsks(rows), false); assert.ok(!stationsFor(STATIONS, rows).some((s) => s.kind === 'market'))
})
it('puts up a notice from its first day to its last', () => {
  const rows = [row('home.news', 'Open till ten'), row('home.newsFrom', '2027-01-10'), row('home.newsUntil', '2027-01-12')], on = (d: string) => !!homeFor(rows, 'en', [], [], d).news
  assert.deepEqual(['2027-01-09', '2027-01-10', '2027-01-12', '2027-01-13'].map(on), [false, true, true, false])
})
it('lays the curators’ words over the home page and leaves the rest', async () => {
  const w = await pageWords('en'), rows = [row('front.about.title', 'Another title', 'museum;lang:en'), row('front.picture.hall', '/media/a.webp')]
  assert.equal(relaid(w, frontWords([], 'en')), w); const now = relaid(w, frontWords(rows, 'en')); assert.equal(now.about.title, 'Another title'); assert.equal(now.about.lead, w.about.lead); assert.deepEqual(frontWords(rows, 'hi'), {})
  assert.equal(homeFor(rows, 'hi', ROOM_GROUPS, FEATURE_GROUPS).own('hall'), '/media/a.webp'); assert.ok(SAID.length > 100)
})
it('takes no order for what is not offered', () => {
  const o = offerOf({ categories: ['gift'], orders: ['vessel'], stones: ['granite', 'marble'], finishes: [], tallest: 100, asks: true })
  assert.deepEqual([ids(o.categories), ids(o.kinds), ids(o.stones), o.finishes.length], [['gift'], ['vessel'], ['granite', 'marble'], FINISHES.length])
  assert.deepEqual(fitting({ kind: 'figure', stone: 'marble', finish: 'smooth', height: 250, inscription: 'x' }, o), { kind: 'vessel', stone: 'marble', finish: 'smooth', height: 100, inscription: 'x' })
})
it('makes the waves lower, and a hunt longer', () => {
  hold([row('rooms.water', 0)]); assert.ok(waved(WATER_FS).includes('a*=0.0000;vec2 g=vec2(hgt('))
  assert.equal(choose(PIECES, 'x').length, 5); assert.equal(choose(PIECES, 'x', 8).length, 8); assert.deepEqual(choose(PIECES, 'x', 8).slice(0, 5), choose(PIECES, 'x'))
})

it('gives a work and the film their own words in one language, and leaves the others', async () => {
  const { ENGLISH, filmIn, load, relaid: dressed, tongue, wordsOf } = await import('../../src/stone/i18n/core'), hi = await wordsOf('hi'), made = await load('hi')
  const nandi = { id: 'nandi', title: 'Nandi', text: 'A new text in English.', place: '', date: '', material: '' }, other = { ...nandi, id: 'other' }, stops = [{ t: 0, p: [0, 0, 0], l: [0, 0, 1], say: 'One.' }, { t: 5, p: [0, 0, 0], l: [0, 0, 1] }, { t: 9, p: [0, 0, 0], l: [0, 0, 1], id: 'b', say: 'Two.' }] as Parameters<typeof filmIn>[0]
  assert.equal(dressed(hi, [row('walking.speed', 2)], 'hi'), hi)
  const rows = [row('works.text', 'हिन्दी में', 'work:sculptures/nandi;lang:hi'), row('walks.filmLines', { b: 'दो', gone: 'x' }, 'museum;lang:hi')], w = tongue('hi', dressed(hi, rows, 'hi'))
  assert.deepEqual([w.work(nandi).text, w.work(nandi).title, w.work(other).text], ['हिन्दी में', made.work(nandi).title, nandi.text])
  assert.deepEqual([w.reads(nandi.text, nandi), w.reads(nandi.text, other), w.reads(nandi.text)], ['hi', 'en', 'en'])
  assert.deepEqual(filmIn(stops, w).map((k) => k.say), ['One.', undefined, 'दो'])
  const { listingIn } = await import('../../src/stone/market/words'), { forBazaar } = await import('../../src/stone/i18n/page'), bowl = { id: 'bowl', title: 'Bowl', description: 'A bowl.', material: '', size: '', leadTime: '', photos: [] } as unknown as Parameters<typeof listingIn>[1]
  const words = dressed(hi, [row('bazaar.title', 'कटोरा', 'work:listings/bowl;lang:hi'), ...rows], 'hi'), sold = tongue('hi', words)
  assert.deepEqual([listingIn(sold, bowl).title, listingIn(sold, bowl).description, listingIn(w, bowl).title], ['कटोरा', 'A bowl.', 'Bowl'])
  assert.deepEqual(Object.keys(forBazaar({ lang: 'hi', chosen: 'hi', words } as Parameters<typeof forBazaar>[0]).words!.own!), ['listings/bowl'])
  // the goods and their makers: what was not told in English is not told at all
  const full = { ...bowl, material: 'Marble', size: '', leadTime: 'A week', maker: { id: 'm', name: 'Asha' } } as typeof bowl
  const facts = dressed(hi, [row('bazaar.material', 'संगमरमर', 'work:listings/bowl;lang:hi'), row('bazaar.size', '१० सेमी', 'work:listings/bowl;lang:hi'), row('bazaar.time', 'एक सप्ताह', 'work:listings/bowl;lang:hi'), row('makers.spelled', 'आशा', 'work:makers/m;lang:hi'), row('makers.story', 'कहानी', 'work:makers/m;lang:hi'), row('makers.from', 'Agra', 'work:makers/m')], 'hi'), fair = listingIn(tongue('hi', facts), full)
  assert.deepEqual([fair.title, fair.material, fair.size, fair.leadTime, fair.maker], ['Bowl', 'संगमरमर', '', 'एक सप्ताह', { id: 'm', name: 'आशा' }])
  // a name is spelled once for a script, and one of its own goes first
  const spelled = (lang: 'mr' | 'ta' | 'ne' | 'en') => dressed(ENGLISH, [row('makers.spelled', 'आशा', 'work:makers/m;lang:hi'), row('makers.spelled', 'आसा', 'work:makers/m;lang:ne')], lang).own!['makers/m'].spelled
  assert.deepEqual([spelled('mr'), spelled('ne'), spelled('ta'), spelled('en')], ['आशा', 'आसा', '', ''])
  assert.deepEqual([facts.own!['makers/m'].story, facts.own!['makers/m'].from], ['कहानी', ''])
  assert.deepEqual(forBazaar({ lang: 'hi', chosen: 'hi', words: facts } as Parameters<typeof forBazaar>[0]).words!.own!['makers/m'], { spelled: 'आशा' })
  assert.equal(dressed(ENGLISH, rows, 'en').own!.nandi.text, ''); assert.equal(tongue('en', dressed(ENGLISH, rows, 'en')).work(nandi).text, nandi.text)
})

it('keeps a translation at its line of the film, wherever the line stands', async () => {
  const { FILM_STOPS, linesOf, named } = await import('../../src/stone/content/film'), { normalizeFilm } = await import('../../src/stone/content/check'), { cleanRows: taken } = await import('../../src/stone/sutradhar/settings')
  const said = FILM_STOPS.filter((s) => s.say), names = (l: readonly { say?: string; id?: string }[]) => l.filter((s) => s.say).map((s) => s.id)
  assert.deepEqual(names(FILM_STOPS), said.map((_, i) => `${i + 1}`))
  assert.deepEqual(normalizeFilm(FILM_STOPS), FILM_STOPS); assert.deepEqual(names(linesOf(FILM_STOPS)), names(FILM_STOPS))
  // a film kept before there were names
  const old = FILM_STOPS.map(({ id: _, ...s }) => s), nth = old.findIndex((s) => s.say === said[4].say)
  assert.deepEqual(named(old), FILM_STOPS)
  assert.deepEqual(names(named(old.map((s, i) => (i === nth ? { ...s, say: 'Said in other words.' } : s)))), names(FILM_STOPS))
  // a line more, one less, and the same again when it has been kept
  const more = [...old.slice(0, nth), { ...old[nth], say: 'A new line.' }, ...old.slice(nth)], got = named(more), added = got.find((s) => s.say === 'A new line.')!.id!
  assert.deepEqual(names(got).filter((x) => x !== added), names(FILM_STOPS)); assert.ok(!names(FILM_STOPS).includes(added)); assert.deepEqual(named(got), got)
  assert.deepEqual(names(named(old.filter((_, i) => i !== nth))), names(FILM_STOPS).filter((x) => x !== '5'))
  // the same name twice, or one that is none: the first keeps it
  assert.equal(new Set(names(named([...FILM_STOPS, { ...FILM_STOPS[0], t: 999 }]))).size, said.length + 1)
  assert.match(named([{ ...FILM_STOPS[0], id: 'a b', say: 'x' }])[0].id!, /^x\w+$/)
  // a stop that lost its words keeps no name for the next ones
  assert.equal(normalizeFilm(FILM_STOPS.map((s) => (s.id === '2' ? { ...s, say: '' } : s)))[1].id, undefined)
  // what a translator left in English is not a translation
  assert.deepEqual(taken([row('walks.filmLines', { 1: said[0].say, 2: 'दो', 3: ' ' }, 'museum;lang:hi')])![0].json, { 2: 'दो' })
  assert.equal(taken([row('walks.filmLines', ['a'], 'museum;lang:hi')]), undefined)
})
