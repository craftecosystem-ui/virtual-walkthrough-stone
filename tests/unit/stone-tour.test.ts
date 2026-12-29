/** The guided tour: every stop is somewhere one can stand, and the visitor's own legs get from each to the next. */
import assert from 'node:assert/strict'
import test from 'node:test'
import { ENGLISH, tongue } from '../../src/stone/i18n/core'
import { Lead, lengthOf } from '../../src/stone/tour/lead'
import { placeOf, placesFor, STOPS, staying, wordsAt } from '../../src/stone/tour/stops'
import { Body, REST } from '../../src/stone/world/body'
import { stone } from './stone'
import { PIECES } from '../../src/stone/world/collection'
import * as P from '../../src/stone/world/plan'
import { Stroll, Way, type Spot } from '../../src/stone/world/way'

const obs = P.SLOTS.map((s) => ({ x: s.x, z: s.z, r: s.r * 1.15 })), places = placesFor(PIECES, obs)
test('every stop has a place to stand, in the room it speaks of, and every room is on the tour', () => {
  assert.equal(places.length, STOPS.length)
  for (const p of places) { assert.ok(P.walkable(p.pose[0], p.pose[1], p.pose[4], obs), JSON.stringify(p.stop)); assert.equal(P.zoneAt(p.pose[0], p.pose[1], p.pose[4]), p.zone, JSON.stringify(p.stop)) }
  assert.deepEqual(new Set(places.map((p) => p.zone)), new Set(P.ZONES.map((z) => z.id)))
})
test('a work put away is passed over; the words are the museum’s own', () => {
  const held = PIECES.map((p) => (p.id === 'nandi' ? { ...p, held: true } : p)); assert.equal(placeOf({ work: 'nandi' }, held, obs), null); assert.equal(placeOf({ work: 'gone' }, PIECES, obs), null)
  assert.equal(placesFor(held, obs).length, STOPS.length - 1)
  const w = tongue('en', ENGLISH); for (const p of places) { const q = wordsAt(p, PIECES, w); assert.ok(q.title && q.text, JSON.stringify(p.stop)); assert.ok(staying(q.text) >= 9) }
})
test('on foot from stop to stop, dry, without a corner cut into the stone', async () => {
  const c = await stone()
  c.posts = [...P.SLOTS.map((s) => ({ x: s.x, z: s.z, r: s.r * 1.15, y0: P.groundY(s.x, s.z, s.y) - 0.2, y1: s.y + 2 })), ...P.STATIONS.filter((s) => s.kind === 'making').map((s) => ({ x: s.x, z: s.z, r: s.r, y0: -0.2, y1: 2.6 }))]
  const way = new Way(c), at = (p: (typeof places)[number]): Spot => ({ x: p.pose[0], y: p.pose[4], z: p.pose[1] }), bad: string[] = [], log: string[] = []; let foot = 0
  for (let k = 1; k < places.length; k++) {
    const a = places[k - 1], b = places[k], name = `${JSON.stringify(a.stop)} to ${JSON.stringify(b.stop)}`; if (b.zone === 'rim') continue // up a stair no foot can climb: the tour cuts
    const body = new Body(c); body.place(at(a).x, at(a).y, at(a).z); const r = way.find(body.p, at(b)); if (!r?.whole) { log.push(`${name}: no way`); continue }
    const lead = new Lead(way, r.path); let t = 0, on = 0, walk: Stroll | null = null, ask = 0
    for (; t < 150; t += 1 / 30) {
      if (Math.hypot(body.p.x - lead.end.x, body.p.z - lead.end.z) < 0.3) break
      if (t >= ask) { ask = t + 0.12; walk = new Stroll([lead.next(body.p)], body.p, on) }
      const q = { ...REST }; walk!.step(body, 1 / 30, q); on = walk!.time; body.step(1 / 30, q); if (body.wet !== 'dry' || body.fell || body.lost) { bad.push(name + ' fell'); break }
    }
    if (t >= 150) bad.push(`${name}: never there, at ${body.p.x.toFixed(1)}, ${body.p.z.toFixed(1)}`); else foot++
    log.push(`${name}: ${lengthOf(at(a), r.path).toFixed(0)} m, ${t.toFixed(0)} s`)
  }
  console.log(log.join('\n')); assert.deepEqual(bad, []); assert.ok(foot >= places.length - 5, `only ${foot} on foot`)
})
test('in another order too the way is found from stop to stop', async () => {
  const c = await stone(), way = new Way(c), at = (p: (typeof places)[number]): Spot => ({ x: p.pose[0], y: p.pose[4], z: p.pose[1] }), list = [...places].reverse().filter((p) => p.zone !== 'rim'), none: string[] = []
  // where there is none the tour sets the visitor down at the stop, as in its own order
  for (let k = 1; k < list.length; k++) if (!way.find(at(list[k - 1]), at(list[k]))?.whole) none.push(`${JSON.stringify(list[k - 1].stop)} to ${JSON.stringify(list[k].stop)}`)
  console.log(none.join('\n')); assert.ok(none.length <= 4, none.join(', '))
})
