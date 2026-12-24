/**
 * Whether a room is complete before anybody can see into it: the fastest runner takes the shortest way from the cleft to every room, looking where they
 * run and needing every room that shows from there and lies ahead (engine.needed), while the files come over a line of so many megabits, in the order the engine asks for them (rooms.ts, ahead.ts). No browser.
 * Then one ordinary walk through several rooms, and jumps by the map: how often the picture is dark, how long and where.
 *   npx tsx scripts/look/lead.mjs [low|medium|high] [megabits,…] [seconds spent before the first step, …]        on the files in public/; LEAD_PACE=3.1: at a walk instead of a run; GOALS=hall,star: only the ways to these; ORDER=before: the order before `missed`
 */
import fs from 'node:fs'
import path from 'node:path'
import { ahead, awaited, DUE, held, levelled, missed, ONWARD, Onward, rings, shown as about, stands, works as shown } from '../../src/stone/engine/ahead.ts'
import { Rooms } from '../../src/stone/engine/rooms.ts'
import * as P from '../../src/stone/world/plan.ts'
import { PIECES } from '../../src/stone/world/collection.ts'
import { lists, PUBLIC, sum, table, weight } from '../world/fetched.mjs'
/** Where the works stand: one is drawn, and waited for, within DUE of the eye (engine.bare). */
const stand = new Map(); for (const p of PIECES) { const s = P.SLOT_BY_ID[p.slot], f = p.model + '.far.glb'; if (s) stand.set(f, [...(stand.get(f) ?? []), [s.x, s.z]]) }
/** Reached by stairs alone, which the plan's doors do not know; what stands there is seen from the Court and is here before the doors open. */
const UP = ['upper', 'rim'], RUN = Number(process.env.LEAD_PACE ?? 5.9), STEP = Number(process.env.LEAD_STEP ?? 0.05), turn = () => new Promise((r) => setImmediate(r))
/** The shortest way over the thresholds, as the crow flies between them: never longer than the real one. */
function ways(from = 'cleft') {
  const L = P.LAYOUT, zone = new Map(L.rooms.map((r) => [r.id, r.zone])), D = L.doors.map((d) => ({ p: d.p, a: d.a, b: d.b })), start = P.ZONES.find((z) => z.id === from).arrive, best = new Map(), open = [{ at: [start[0], start[1]], room: L.rooms.find((r) => r.zone === from).id, len: 0, way: [] }], seen = new Set()
  while (open.length) { open.sort((x, y) => x.len - y.len); const o = open.shift(), k = o.at.join() + o.room; if (seen.has(k)) continue; seen.add(k); const z = zone.get(o.room); if (!best.has(z)) best.set(z, o)
    for (const d of D) for (const [a, b] of [[d.a, d.b], [d.b, d.a]]) if (a === o.room && zone.has(b)) { const l = Math.hypot(d.p[0] - o.at[0], d.p[1] - o.at[1]); open.push({ at: d.p, room: b, len: o.len + l, way: [...o.way, { len: o.len, from: o.at, zone: z }] }) } }
  return best
}
/** The same way, but through the bends of the cleft and not through its rock: there the table knows nothing, and one seemed to wait for all the plan's neighbours. */
function bent(w, goal) {
  let len = 0; const legs = [], last = P.ZONES.find((q) => q.id === goal).arrive; w.legs.forEach((l, i) => { const to = w.legs[i + 1]?.from ?? (w.len > l.len ? last : l.from), pts = [l.from]; if (l.zone === 'cleft') { const n = Math.floor(Math.abs(to[1] - l.from[1]) / 3); for (let k = 1; k < n; k++) { const z = l.from[1] + ((to[1] - l.from[1]) * k) / n; pts.push([P.cleftX(z), z]) } }
    pts.forEach((p, k) => { const q = pts[k + 1] ?? to; legs.push({ ...l, len, from: p }); len += Math.hypot(q[0] - p[0], q[1] - p[1]) }) })
  return { ...w, legs, len }
}
/** Seconds the doors wait on such a line (engine.abreast). */
export const hold = ({ before, first, works }, mbit, sight = table()) => { const b = new Set(before); return held(sum(about(sight, P.ZONES.find((z) => z.id === 'court'), ONWARD, P.SEES).flatMap((z) => [...(first[z] ?? []), ...(works[z] ?? [])]).filter((u) => !b.has(u))), mbit / 8, sum(before)) }
/** Every room's walk over such a line, the one that waits longest first: { goal, len, dark, where }. `files`: of fetched.mjs. */
/** An ordinary visit: in through the door, and on foot from room to room without a stop. */
const STROLL = ['cleft', 'court', 'hall', 'dawn', 'stepwell', 'nave'], WALK = 3.2
function stroll() { let len = 0; const legs = []; for (let k = 1; k < STROLL.length; k++) { const w = ways(STROLL[k - 1]).get(STROLL[k]); if (!w) throw new Error('no way to ' + STROLL[k]); for (const l of [...w.way, { len: w.len, from: w.at, zone: STROLL[k] }]) legs.push({ ...l, len: len + l.len }); len += w.len; const [x, y] = P.ZONES.find((z) => z.id === STROLL[k]).arrive, q = legs.at(-1).from; legs.push({ len, from: q, zone: STROLL[k] }); len += Math.hypot(x - q[0], y - q[1]) } return { legs, len } }
export async function walks(l, mbit, wait, sight = table(), kind = 'run') { const { before, first, works, then } = l; wait ??= hold({ before, first, works }, mbit, sight)
  const box = {}; for (const [k, c] of Object.entries(JSON.parse(fs.readFileSync(path.join(PUBLIC, 'world/manifest.json'), 'utf8')).chunks)) { const z = k === 'pillars' ? 'hall' : k.replace('+', ''), b = (box[z] ??= [1e9, 1e9, -1e9, -1e9]); b[0] = Math.min(b[0], c.lo[0]); b[1] = Math.min(b[1], c.lo[2]); b[2] = Math.max(b[2], c.lo[0] + c.ext); b[3] = Math.max(b[3], c.lo[2] + c.ext) }
  const speed = mbit / 8, W = ways(), out = [], size = new Map([...before, ...[first, works, then].flatMap((m) => Object.values(m)).flat()].map((u) => [u, weight(u)]))
  for (const z of P.ZONES) if (!W.has(z.id) && !UP.includes(z.id)) throw new Error('no way found to ' + z.id)
  // `stroll`: that one visit, whichever way one looks; `jump`: straight from the Court to each room by the map, as soon as the doors are open and one stands there, or later
  const tours = kind === 'stroll' ? [['a walk', stroll()]] : kind === 'jump' ? [0, 15, 30, 60].flatMap((s) => P.ZONES.filter((z) => z.id !== 'cleft' && z.id !== 'court').map((z) => [z.id, { len: 0, after: s, legs: [{ len: 0, from: z.arrive.slice(0, 2), zone: z.id }] }])) : [...W].filter(([g]) => g !== 'cleft').map(([g, w]) => [g, { len: w.len, legs: [...w.way, { len: w.len, from: w.at, zone: g }] }])
  const C = P.ZONES.find((z) => z.id === 'court'), fast = kind === 'stroll' ? WALK : RUN
  for (const [goal, straight] of tours) { const w = bent(straight, kind === 'stroll' ? STROLL.at(-1) : goal); if (process.env.GOALS && !process.env.GOALS.split(',').includes(goal)) continue; const spots = []
    const legs = w.legs, at = (m) => legs.findLast((l) => l.len <= m) ?? legs[0], here = { m: 0 }, step = new Map([...Object.entries(first).map(([z, f]) => [stands(z), f]), ...Object.entries(works).map(([z, f]) => [shown(z), f]), ...Object.entries(then)]), near = (z, s) => { const e = spot().e; if (s === shown(z)) return Math.min(...works[z].flatMap((f) => stand.get(f) ?? []).map(([a, b]) => Math.hypot(a - e[0], b - e[1]))); const q = P.ZONES.find((x) => x.id === z).arrive; return Math.hypot(q[0] - e[0], q[1] - e[1]) }, going = [], had = new Set(before), owing = (l) => l.reduce((n, u) => n + (had.has(u) ? 0 : size.get(u)), 0)
    /** Where they are, and which way they run. */
    let early = w.after !== undefined; const spot = () => { if (early) return { z: 'court', u: [0, -1], e: C.arrive.slice(0, 2) }; const l = at(here.m), z = l.zone, next = legs[legs.indexOf(l) + 1], to = next?.from ?? P.ZONES.find((q) => q.id === z).arrive, len = Math.hypot(to[0] - l.from[0], to[1] - l.from[1]) || 1, u = [(to[0] - l.from[0]) / len, (to[1] - l.from[1]) / len]; return { z, u, e: [l.from[0] + u[0] * (here.m - l.len), l.from[1] + u[1] * (here.m - l.len)] } }
    const floor = () => { const { e, z } = spot(); return z === 'cleft' ? P.groundY(e[0], e[1], 6) : (P.ZONES.find((q) => q.id === z).floor ?? 0) }
    let ringAt = ['']; const ring = () => { const { e, z } = spot(), k = `${z} ${Math.floor(e[0])} ${Math.floor(e[1])}`; if (ringAt[0] !== k) ringAt = [k, rings(sight, ...e, z, P.SEES)]; return ringAt[1] } // as engine.hops
    const needs = new Map(P.ZONES.filter((q) => q.id !== 'cleft').map((q) => [q.id, awaited(sight, q.arrive[0], q.arrive[1], q.id, P.SEES, q.floor ?? 0).flatMap((k) => [stands(k), shown(k)])])), of = (q) => [...(first[q] ?? []), ...(works[q] ?? [])], place = new Map(levelled(needs, (k) => (step.get(k) ?? []).reduce((n, u) => n + (before.includes(u) ? 0 : size.get(u)), 0)).map((k, i) => [k, i]))
    let pull = new AbortController()
    const onward = new Onward(), soon = () => onward.from(sight, ...spot().e, floor())
    const r = new Rooms(1e12, (id) => (process.env.ORDER === 'before' ? undefined : missed(id, spot().z, soon(), near, (s) => owing(step.get(s) ?? []))) ?? ahead(id, ring(), near, (s) => owing(step.get(s) ?? []), process.env.PLACE === 'no' ? undefined : place), (u, signal) => new Promise((ok, no) => { if (had.has(u)) return ok(new ArrayBuffer(1)); const g = { u, left: size.get(u), ok }; going.push(g); signal.addEventListener('abort', () => { const k = going.indexOf(g); if (k >= 0) { going.splice(k, 1); no(new Error('stopped')) } }) }))
    r.set([...step].map(([id, files]) => ({ id, files })));  await r.bring(before); r.follow(3, pull.signal)
    let dark = 0, where = ''; await turn(); for (let t = 0; here.m <= w.len && t < 900; t += STEP) {
      let give = speed * STEP; while (give > 1e-9 && going.length) { const each = give / going.length; give = 0; for (const g of [...going]) { const k = Math.min(each, g.left); g.left -= k; give += each - k; if (g.left <= 1e-9) { going.splice(going.indexOf(g), 1); had.add(g.u); g.ok(new ArrayBuffer(1)) } } await turn(); await turn() }
      if (t < wait) continue
      if (t < wait + (w.after ?? 0)) continue
      if (early) { early = false; const l = awaited(sight, ...w.legs[0].from, goal, P.SEES, P.ZONES.find((q) => q.id === goal)?.floor ?? 0).sort((a, b) => (a === goal ? -1 : b === goal ? 1 : 0)).flatMap(of); r.prefer(l); r.hold(l); pull.abort(); pull = new AbortController(); await turn(); r.follow(3, pull.signal) } // engine.aim
      const { z, u, e } = spot(), round = awaited(sight, ...e, z, P.SEES, floor()), shows = (q) => { const b = box[q]; if (q === z || !b || kind !== 'run') return true; const x = Math.max(b[0], Math.min(b[2], e[0])), y = Math.max(b[1], Math.min(b[3], e[1])); if (Math.hypot(x - e[0], y - e[1]) < 0.5) return true; return [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]], [x, y]].some(([X, Y]) => { const d = [X - e[0], Y - e[1]], n = Math.hypot(...d); return (d[0] * u[0] + d[1] * u[1]) / n > 0.57 }) }
      const short = round.filter(shows).filter((q) => [...(first[q] ?? []), ...(works[q] ?? [])].some((f) => !had.has(f) && !(stand.get(f)?.every(([a, b]) => Math.hypot(a - e[0], b - e[1]) > DUE)))); if (short.length) { dark += STEP; const n = spots.at(-1); if (n && n.m === here.m) n.s += STEP; else spots.push({ m: here.m, s: STEP, z, for: short.join(' ') }); for (const q of short) if (!where.includes(q)) where += ' ' + q } else { if (!w.len) break; here.m += fast * STEP }
    }
    r.stop(); out.push({ goal, len: w.len, dark: dark < STEP / 2 ? 0 : dark, where, after: w.after, spots }) }
  return out.sort((a, b) => b.dark - a.dark)
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const [kind = 'high', lines = '20,50', waits] = process.argv.slice(2), l = lists(kind)
  for (const mbit of lines.split(',').map(Number)) for (const wait of waits?.split(',').map(Number) ?? [hold(l, mbit)]) { console.log(`\n${kind}, ${mbit} Mbit/s, ${wait.toFixed(1)} s before the first step; doors after ${((sum(l.before) * 8) / mbit + wait).toFixed(0)} s`)
    for (const w of await walks(l, mbit, wait)) console.log(`  ${w.goal.padEnd(9)} ${w.len.toFixed(0).padStart(4)} m, ${(w.len / RUN).toFixed(0).padStart(3)} s of running; ${w.dark ? `waits ${w.dark.toFixed(1)} s, at most ${Math.max(...w.spots.map((q) => q.s)).toFixed(1)} in one place (${w.spots.map((q) => `${q.s.toFixed(1)} at ${q.m.toFixed(0)} m`).join(', ')}), for${w.where}` : 'never waits'}`)
    for (const w of await walks(l, mbit, wait, undefined, 'stroll')) { console.log(`  an ordinary walk, ${w.len.toFixed(0)} m, ${(w.len / WALK).toFixed(0)} s: dark ${w.spots.length} times, ${w.dark.toFixed(1)} s`); for (const q of w.spots) console.log(`    ${q.s.toFixed(1)} s after ${q.m.toFixed(0)} m, in ${q.z}, for ${q.for}`) }
    const by = Map.groupBy(await walks(l, mbit, wait, undefined, 'jump'), (w) => w.after); for (const [s, ws] of [...by].sort((a, b) => a[0] - b[0])) console.log(`  by the map, ${s} s after the doors: ${ws.filter((w) => !w.dark).length} of ${ws.length} rooms at once, ${ws.filter((w) => w.dark > 2).length} over 2 s; the longest ${ws.slice(0, 4).map((w) => `${w.goal} ${w.dark.toFixed(1)} s`).join(', ')}`) }
}
