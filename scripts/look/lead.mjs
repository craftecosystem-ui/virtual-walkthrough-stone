/**
 * Whether a room is complete before anybody can see into it: the fastest runner takes the shortest way from the cleft to every room, looking where they
 * run and needing what shows through the doorways ahead (engine.needed), while the files come over a line of so many megabits, in the order the engine asks for them (rooms.ts, ahead.ts). No browser.
 *   npx tsx scripts/look/lead.mjs <what light.mjs --weigh printed> [megabits,…] [seconds spent before the first step]
 */
import fs from 'node:fs'
import path from 'node:path'
import { ahead, stands } from '../../src/stone/engine/ahead.ts'
import { Rooms } from '../../src/stone/engine/rooms.ts'
import { PIECES } from '../../src/stone/world/collection.ts'
import * as P from '../../src/stone/world/plan.ts'
const [weighed, lines = '20,50', waits = '0'] = process.argv.slice(2), RUN = 5.9, STEP = 0.05, HOST = 0.52, FIRST = P.SEES.cleft, size = new Map(), first = {}, then = {}, put = (m, z, f, n) => { size.set(f, n); (m[z] ??= []).push(f) }
for (const l of fs.readFileSync(weighed, 'utf8').split('\n')) { const m = /^(\w+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+\d+ x/.exec(l); if (!m) continue; const [, z, top, small, stone] = m; put(first, z, z + ' stone', stone * HOST); put(first, z, z + ' light', +small); put(then, z, z + ' fine light', +top) }
if (!Object.keys(first).length) throw new Error('no room in ' + weighed)
const file = (f) => { const p = path.join('public', f); return fs.existsSync(p) ? fs.statSync(p).size / 1e6 : 0 }
for (const p of PIECES) { const z = P.SLOT_BY_ID[p.slot]?.zone; if (z) { put(first, z, p.model + '.far', file(p.model + '.far.glb')); put(then, z, p.model, file(p.model + '.glb')) } }
const sum = (l) => l.reduce((n, f) => n + size.get(f), 0), before = [...FIRST.flatMap((z) => first[z] ?? []), 'cleft fine light']
console.log(`rooms' files before the doors open ${sum(before).toFixed(1)} MB (stone ${sum(before.filter((f) => / stone/.test(f))).toFixed(1)}, light ${sum(before.filter((f) => /light/.test(f))).toFixed(1)}, works ${sum(before.filter((f) => /far$/.test(f))).toFixed(1)}); all that makes the other rooms stand ${(sum(Object.values(first).flat()) - sum(before)).toFixed(1)} MB; the rest ${sum(Object.values(then).flat()).toFixed(0)} MB`)
/** The shortest way over the thresholds, as the crow flies between them: never longer than the real one. */
function ways() {
  const L = P.LAYOUT, zone = new Map(L.rooms.map((r) => [r.id, r.zone])), D = L.doors.map((d) => ({ p: d.p, a: d.a, b: d.b })), start = P.ZONES.find((z) => z.id === 'cleft').arrive, best = new Map(), open = [{ at: [start[0], start[1]], room: L.rooms.find((r) => r.zone === 'cleft').id, len: 0, way: [] }], seen = new Set()
  while (open.length) { open.sort((x, y) => x.len - y.len); const o = open.shift(), k = o.at.join() + o.room; if (seen.has(k)) continue; seen.add(k); const z = zone.get(o.room); if (!best.has(z)) best.set(z, o)
    for (const d of D) for (const [a, b] of [[d.a, d.b], [d.b, d.a]]) if (a === o.room && zone.has(b)) { const l = Math.hypot(d.p[0] - o.at[0], d.p[1] - o.at[1]); open.push({ at: d.p, room: b, len: o.len + l, way: [...o.way, { len: o.len, from: o.at, zone: z }] }) } }
  return best
}
const W = ways(), turn = () => new Promise((r) => setImmediate(r)); for (const z of P.ZONES) if (!W.has(z.id)) console.log('no way found to', z.id)
for (const wait of waits.split(',').map(Number)) for (const mbit of lines.split(',').map(Number)) { const speed = mbit / 8; let worst = 0; console.log(`\n${mbit} Mbit/s, ${wait} s before the first step; doors after ${(sum(before) / speed).toFixed(0)} s of rooms' files`)
  for (const [goal, w] of W) { if (goal === 'cleft') continue
    const legs = [...w.way, { len: w.len, from: w.at, zone: goal }], at = (m) => legs.findLast((l) => l.len <= m) ?? legs[0], here = { m: 0 }, near = (z) => { const e = at(here.m).from, q = P.ZONES.find((x) => x.id === z).arrive; return Math.hypot(q[0] - e[0], q[1] - e[1]) }, going = [], had = new Set(before)
    const r = new Rooms(1e12, (id) => ahead(id, at(here.m).zone, P.SEES, near), (u) => new Promise((ok) => (had.has(u) ? ok(new ArrayBuffer(1)) : going.push({ u, left: size.get(u), ok }))))
    r.set([...Object.entries(first).map(([z, f]) => ({ id: stands(z), files: f })), ...Object.entries(then).map(([z, f]) => ({ id: z, files: f }))]); await r.bring(before); r.follow()
    let dark = 0, where = ''; await turn(); for (let t = 0; here.m <= w.len && t < 900; t += STEP) {
      let give = speed * STEP; while (give > 1e-9 && going.length) { const each = give / going.length; give = 0; for (const g of [...going]) { const k = Math.min(each, g.left); g.left -= k; give += each - k; if (g.left <= 1e-9) { going.splice(going.indexOf(g), 1); had.add(g.u); g.ok(new ArrayBuffer(1)) } } await turn(); await turn() }
      if (t < wait) continue
      const z = at(here.m).zone, l = at(here.m), next = legs[legs.indexOf(l) + 1], to = next?.from ?? P.ZONES.find((q) => q.id === z).arrive, len = Math.hypot(to[0] - l.from[0], to[1] - l.from[1]) || 1, u = [(to[0] - l.from[0]) / len, (to[1] - l.from[1]) / len], e = [l.from[0] + u[0] * (here.m - l.len), l.from[1] + u[1] * (here.m - l.len)]
      const shows = (q) => { const b = P.OPENINGS[z]?.[q]; if (!b || q === z) return true; const x = Math.max(b[0], Math.min(b[3], e[0])), y = Math.max(b[2], Math.min(b[5], e[1])); if (Math.hypot(x - e[0], y - e[1]) < 0.5) return true; return [[b[0], b[2]], [b[3], b[2]], [b[0], b[5]], [b[3], b[5]], [x, y]].some(([X, Y]) => { const d = [X - e[0], Y - e[1]], n = Math.hypot(...d); return (d[0] * u[0] + d[1] * u[1]) / n > 0.57 }) }
      const short = P.SEES[z].filter(shows).flatMap((q) => first[q] ?? []).filter((f) => !had.has(f)); if (short.length) { dark += STEP; for (const f of short) { const q = Object.keys(first).find((k) => first[k].includes(f)); if (!where.includes(q)) where += " " + q } } else here.m += RUN * STEP
    }
    r.stop(); worst = Math.max(worst, dark); console.log(`  ${goal.padEnd(9)} ${w.len.toFixed(0).padStart(4)} m, ${(w.len / RUN).toFixed(0).padStart(3)} s of running; ${dark < STEP ? 'never waits' : `waits ${dark.toFixed(1)} s, for${where}`}`) }
  console.log('  longest wait', worst.toFixed(1), 's') }
