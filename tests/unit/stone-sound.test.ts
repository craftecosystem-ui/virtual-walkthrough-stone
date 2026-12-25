import { captionAt, FILM_STOPS } from '../../src/stone/content/film'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { COURT_FALLS, EYE, groundY, RIM, mountainY, LAMPS, PILLARS, ZONES, FALL, COURT, HALL, zoneAt, zoneUnder } from '../../src/stone/world/plan'
import { BANDS, hear, images, roomAt, rooms, trace, way, decay, AIR, ABSORB, type RoomId } from '../../src/stone/sound/rooms'
import { NARRATION, Narrator } from '../../src/stone/sound/narration'
import { Soundscape } from '../../src/stone/sound'
import { CRICKETS, cricketsAt, singing, swell } from '../../src/stone/sound/crickets'
import { ofRoom } from '../../src/stone/sound/captions'
import { after, aside, blown, driven, falls, FAR, filled, GUTTERS, nearing, over, through } from '../../src/stone/sound/storm'
import { CLAPS, Deck, reach, RECORDINGS } from '../../src/stone/sound/weather'

const all = await Promise.all(rooms().map(async (r) => ({ r, a: await trace(r) }))), mid = (id: RoomId) => all.find((q) => q.r.id === id)!.a.t60[2]

test('every room of the plan has an answer, and all are finite', () => {
  for (const z of ZONES) assert.ok(all.some((q) => q.r.id === z.id), z.id)
  for (const { r, a } of all) { if (r.id === 'rim') { assert.equal(a.late.flatMap((b) => [...b]).reduce((s, v) => s + v, 0), 0); continue } assert.equal(a.t60.length, BANDS.length); for (const t of a.t60) assert.ok(t > 0.05 && t < 15, `${r.id} ${a.t60}`); for (const b of a.late) for (const v of b) assert.ok(Number.isFinite(v) && v >= 0) }
})
test('closed rooms ring longer than open ones, and high notes die first in the long rooms', () => {
  for (const shut of ['nave', 'rotunda', 'marble', 'hall'] as const) for (const open of ['court', 'cleft', 'stepwell'] as const) assert.ok(mid(shut) > mid(open), `${shut} ${mid(shut)} / ${open} ${mid(open)}`)
  const n = all.find((q) => q.r.id === 'nave')!.a.t60; assert.ok(n[5] < n[2])
})
test('the traced decay of a plain closed box agrees with Eyring', async () => {
  const S: [number, number, number] = [12, 8, 10], V = 960, A = 2 * (96 + 120 + 80)
  const f = { skin: 'rough' as const, open: 0 }, t = (await trace({ id: 'hall', size: S, faces: Array(6).fill(f), rough: 0.6, clutter: 0, carved: 1 })).t60
  BANDS.forEach((_, b) => { const e = (0.161 * V) / (-A * Math.log(1 - ABSORB.rough[b]) + 4 * V * AIR[b]); assert.ok(Math.abs(t[b] / e - 1) < 0.15, `${BANDS[b]} Hz: ${t[b]} against ${e}`) })
})
test('decay reads a known slope', () => { const e = Float32Array.from({ length: 400 }, (_, i) => 10 ** (-6 * (i * 0.01) / 2)); assert.ok(Math.abs(decay(e) - 2) < 0.02) })
test('first reflections arrive after the direct sound and get weaker', () => { for (const r of rooms()) { const e = images(r); assert.ok(e.length > 0); for (const q of e) assert.ok(q.t > 0 && q.gain[2] < 1) } })
test('there is a way between any two rooms', () => { const ids = rooms().map((r) => r.id); for (const a of ids) for (const b of ids) assert.ok(way(a, b)) })
test('the fall grows as the visitor walks north to it, and loses its high notes behind walls', () => {
  const src: [number, number, number] = [0, 2, FALL.z + 8], at = (x: number, z: number) => { const h = hear([x, 1.66, z], roomAt(zoneAt(x, z, 0), x, z), src, 'stepwell')!; return { dry: -20 * Math.log10(h.dist) - h.low, h } }
  let last = -Infinity; for (const z of [120, 60, 44, 30, 20, -30, -44, -50, -70, -95, -110, -126]) { const q = at(z > 0 ? 0.01 : 1, z).dry; assert.ok(q > last - 0.2, `z ${z}: ${q} after ${last}`); last = q }
  const side = at(24, -60).h, axis = at(0, -95).h; assert.ok(side.high - side.low > axis.high - axis.low + 6)
  assert.ok(at(90, -4).dry < at(0, -60).dry - 6)
})
test('from the rim the falls are heard over the edge, and the closed rooms are not', () => {
  const x = (RIM.x0 + RIM.x1) / 2, y = RIM.y + 1.66, room = roomAt(zoneUnder(x, 50, y), x, 50, y); assert.equal(room, 'rim'); assert.ok(mountainY(x, 50) > 30)
  const f = COURT_FALLS[0], thin = hear([x, y, 50], room, [f.x, 0.9, f.z], 'court')!, great = hear([x, y, 50], room, [0, 2, FALL.z + 8], 'stepwell')!, lip = hear([x, y, 43], room, [f.x, 0.9, f.z], 'court')!
  assert.ok(thin && great && great.dist > thin.dist && thin.dist > 80); assert.ok(great.high > great.low); assert.ok(lip.high <= thin.high)
  assert.equal(hear([x, y, 50], room, [60, 2, -4], 'nave'), null)
})
test('no jump in loudness across a doorway', () => {
  const src: [number, number, number] = [0, 2, FALL.z + 8]; const L = (z: number) => { const h = hear([0, 1.66, z], roomAt(zoneAt(0, z, 0), 0, z), src, 'stepwell')!; return -20 * Math.log10(h.dist) - h.low }
  for (const z of [HALL.z1 - 1, -COURT.z - 1]) assert.ok(Math.abs(L(z + 0.05) - L(z - 0.05)) < 2.5, `z ${z}: ${L(z + 0.05)} ${L(z - 0.05)}`)
})
test('lamps burn in rooms that exist', () => { for (const l of LAMPS) assert.ok(all.some((q) => q.r.id === roomAt(zoneUnder(l.p[0], l.p[2], l.p[1]), l.p[0], l.p[2]))) })

const SKY = ['cleft', 'rim', 'court', 'stepwell', 'colossus', 'quarry', 'lotus', 'dawn', 'moon'] as const
const there = (id: string, hour: 'day' | 'gold' | 'night') => { const z = ZONES.find((q) => q.id === id)!; return cricketsAt([z.arrive[0], groundY(z.arrive[0], z.arrive[1], z.floor) + EYE, z.arrive[1]], z.id, hour) }
test('by night crickets sing in every place with the sky over it, more softly indoors, a few at dusk and none by day', () => {
  for (const id of SKY) { assert.ok(CRICKETS.filter((q) => q.room === id).length >= 2, id); assert.ok(there(id, 'night') > there(id, 'gold') + 1.5 && there(id, 'gold') > -Infinity, id); assert.equal(there(id, 'day'), -Infinity) }
  // what opens on a place hears less of it, and the innermost rooms next to nothing
  for (const [id, by, less] of [['ring', 'court', 4], ['upper', 'court', 10], ['nave', 'court', 10], ['sanctum', 'court', 18], ['cells', 'stepwell', 15], ['ante', 'colossus', 10], ['hall', 'court', 18]] as const) assert.ok(there(id, 'night') < there(by, 'night') - less, `${id} ${there(id, 'night')} / ${by} ${there(by, 'night')}`)
  for (const id of SKY) { assert.ok(ofRoom(id, 'night', false).includes('crickets'), id); for (const h of ['day', 'gold'] as const) assert.ok(!ofRoom(id, h, false).includes('crickets')); assert.ok(!ofRoom(id, 'night', true).includes('crickets')) }
  for (const id of ['ring', 'upper', 'nave'] as const) assert.ok(ofRoom(id, 'night', false).includes('crickets'), id)
  for (const id of ['sanctum', 'cells', 'ante', 'hall'] as const) assert.ok(!ofRoom(id, 'night', false).includes('crickets'), id)
})
test('no two crickets of a place keep step, and none ever sings evenly', () => {
  for (const id of SKY) { const l = CRICKETS.filter((q) => q.room === id); assert.equal(new Set(l.map((q) => q.rate)).size, l.length, id); assert.ok(l.every((q) => q.rate > 0.9 && q.rate < 1.1)); assert.equal(l.filter((q) => singing(q, 'gold') > 0).length, 1, id) }
  CRICKETS.forEach((q, k) => { const v = Array.from({ length: 1800 }, (_, i) => swell(k, i / 5)); assert.ok(Math.min(...v) > 0.05 && Math.max(...v) <= 1 && Math.max(...v) / Math.min(...v) > 3, q.id) })
})

test('thunder comes after its flash as sound does, softer from afar, and lower and softer through rock', () => {
  assert.ok(Math.abs(after(343) - 1) < 1e-9 && after(2700) > 7.5 && after(2700) < 8.5)
  let last = Infinity; for (const d of [340, 700, 1300, 2000, 2700]) { const a = over(d, 0.8); assert.ok(a < last && a >= 6, `${d}: ${a}`); last = a }
  assert.ok(over(500, 0.8) >= 15 && over(1400, 0.8) >= 10 && aside(0, 15) < 0.5 && aside(-1, 15) === 1 && aside(2, 15) < 0.42 && aside(5, 15) < 0.85 && aside(16, 15) > 0.99)
  for (const id of SKY) { const [part, hertz] = through(id); assert.ok(part >= 1 && part <= 1.3 && hertz === 16000, id) } // nothing held back; a little more where the walls throw it back
  for (const { id } of ZONES) if (!SKY.includes(id as (typeof SKY)[number])) { const [part, hertz] = through(id); assert.ok(part <= 1.25 && part >= 0.15 && hertz < 3000, id) }
  assert.ok(through('sanctum')[1] < through('hall')[1] && through('hall')[1] < through('ring')[1])
})
test('every recorded clap is heard before one comes again, never the same twice running, each at its own distance', () => {
  assert.deepEqual([500, 1400, 2700].map(reach), ['near', 'middle', 'far']); assert.equal(CLAPS.length, 13)
  for (const r of ['near', 'middle', 'far'] as const) {
    const d = new Deck(), all = CLAPS.filter((c) => c.startsWith(r)); let before: string | null = null
    for (let round = 0; round < 40; round++) { const got = all.map(() => d.next(r)!); if (!round) assert.deepEqual([...got].sort(), [...all].sort()); for (const c of got) { assert.notEqual(c, before); assert.ok(c.startsWith(r)); before = c } }
    const one = new Deck(); assert.equal(one.next(r, (c) => c === all[1]), all[1]); assert.equal(one.next(r, (c) => c === all[1]), all[1]); assert.equal(one.next(r, () => false), null) // while only one has come
  }
})
test('every recording of the weather is there, free to use, and says whose it is', () => {
  for (const [n, q] of Object.entries(RECORDINGS)) { const f = path.join(import.meta.dirname, '../../public/sound/storm', n + '.mp3'); assert.ok(fs.existsSync(f), n); assert.equal(createHash('sha1').update(fs.readFileSync(f)).digest('hex').slice(0, 8), q.v, n); assert.ok(q.by && q.title && /^https:/.test(q.url) && ['CC0', 'Public domain'].includes(q.licence), n); assert.ok(q.loud < -10 && q.loud > -30, n) }
})
test('chosen rain is heard from afar before its first drop, and only grows from there', () => {
  assert.equal(nearing(0, false), 0); assert.equal(nearing(0, true), FAR); let was = 0; for (let r = 0; r <= 1; r += 0.05) { const k = nearing(r, true); assert.ok(k >= was && k >= r); was = k }
  assert.equal(nearing(1, true), 1); assert.equal(nearing(0.1, false), 0.1)
})
test('rain is heard by what it falls on: water where there is water, and from within only under a roof', () => {
  for (const { id } of ZONES) { const [water, leaves, within] = falls(id), open = SKY.includes(id as (typeof SKY)[number]); assert.equal(within > 0, !open, id); if (!open && id !== 'ring' && id !== 'upper') assert.equal(water + leaves, 0, id) }
  assert.ok(falls('stepwell')[0] > falls('court')[0] && falls('lotus')[0] > falls('quarry')[0] && falls('sanctum')[2] < falls('hall')[2])
  for (const q of GUTTERS) assert.equal(zoneUnder(q.at[0], q.at[2], 1), q.room, q.id)
  let f = 0; for (let t = 0; t < 30; t++) f = filled(f, 1, 1, 1); assert.ok(f > 0.95); const wet = f; f = filled(f, 0, 0, 5); assert.ok(f > wet * 0.6); for (let t = 0; t < 90; t++) f = filled(f, 0, 0, 1); assert.ok(f < 0.02)
  assert.equal(driven(0, 1), 1); assert.equal(blown(0, 1), 1); assert.ok(blown(1, 1) > 2 * blown(1, 0) - 0.6)
})

const keys = FILM_STOPS
test('captions do not overlap, fit the film, and leave time to read or speak them', () => {
  const end = keys.at(-1)!.t; NARRATION.forEach((l, i) => { assert.ok(l.end <= (NARRATION[i + 1]?.t ?? end)); const words = l.say.split(/\s+/).length; assert.ok((l.end - l.t) * 2.8 >= words, `${l.say}: ${words} words in ${l.end - l.t}s`) })
  assert.equal(captionAt(NARRATION, 24), ''); assert.equal(captionAt(NARRATION, NARRATION[3].t), NARRATION[3].say)
})
test('each line is spoken in the room it describes', () => {
  const zone = (t: number) => { let i = 0; while (i < keys.length - 2 && keys[i + 1].t <= t) i++; const a = keys[i], b = keys[i + 1], u = (t - a.t) / (b.t - a.t); const p = a.p.map((v, k) => v + (b.p[k] - v) * u); return zoneUnder(p[0], p[2], p[1]) }
  for (const [word, z] of [['cleft', 'cleft'], ['Durga', 'sanctum'], ['ribs', 'court'], ['west window', 'nave'], ['Sixty-four', 'hall'], ['openwork', 'hall'], ['steps down', 'stepwell'], ['Workshop', 'workshop'], ['Gallery of Reliefs', 'frieze'], ['fifteen metres', 'colossus'], ['Twenty-one places', 'stepwell']] as const) { const l = NARRATION.find((q) => q.say.includes(word))!; assert.ok(l, word); assert.ok([zone(l.t), zone(l.end - 0.1)].includes(z), `${word}: ${zone(l.t)}`) }
  assert.equal(PILLARS.length, 64); assert.equal(ZONES.filter((z) => z.id !== 'rim').length, 20) // the rim is a terrace, not a room
})
test('without Web Audio or speech everything is a harmless no-op', async () => {
  const s = new Soundscape(); s.update({ x: 0, y: 1.6, z: 30, yaw: 0, zone: 'court', hour: 'day', speed: 2, dt: 0.016 }); await s.start(); s.cue('lamp-on'); s.setVolume(NaN); s.duck(true); s.mute(); s.mute(false); s.dispose(); await s.start(); assert.equal(s.running, false)
  const n = new Narrator(); assert.equal(n.enabled, false); n.setEnabled(true); assert.equal(n.enabled, false); assert.equal(n.update(NARRATION[0].t), NARRATION[0].say)
})
