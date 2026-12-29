/**
 * What a visit costs on the line, for each kind of machine, and the four promises about it. Run on the files of a world that is baked and gathered:
 *   npx tsx scripts/world/budget.mjs [--says]        --says only prints, and never fails
 * 1. What has to be here before one may enter is no more than ENTER.
 * 2. The waits at doors on the shortest way to every room (scripts/look/lead.mjs walks it) stay within WAIT: the fastest runner's by itself, a walker's with LEAD_PACE=3.1.
 * 3. A small machine never fetches a file of finest points, and no machine fetches the same points twice.
 * 4. A whole visit stays under VISIT: growth nobody meant is caught.
 * The lists (fetched.mjs) say what the engine asks for; scripts/look/arrive.mjs holds them against what a browser really fetched before the doors opened.
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { walks } from '../look/lead.mjs'
import { KINDS, lists, packed, PUBLIC, sum, twice, visit } from './fetched.mjs'

/** Millions of bytes. ENTER: what the live museum was measured at on 29 December 2026 (121.2 on low and medium, 139.2 on high) and three in a hundred more. It was 117 while the doors waited for all of it; since 25 December they wait five seconds at the most, and the rest comes while one walks. VISIT: all rooms, for the finest setting; WORKS: the works besides, from afar and from near by.
 * Set on 24 December 2026, for the rooms carved anew and the finer scans: nothing was thinned, so the limits follow the finished world, which had 534 and 344 on the finest setting (they were 388 and 270 for the museum before).
 * They hold only together with WAIT, which is what a visitor feels. If a new world is above them, find the room that grew; do not raise them. */
const ENTER = { low: 124.8, medium: 124.8, high: 143.4 }, VISIT = 560, WORKS = 360
/** Seconds of waiting at doors, by megabits a second: [in one place, on the whole way]. Nobody who walks ever waits; who runs waits a little on a slow line, in a finished room. At 20 Mbit/s: the 6.2 s measured live on 29 December 2026 and half a second more. */
const WAIT = process.env.LEAD_PACE ? { 20: [0, 0], 50: [0, 0] } : { 20: [6.7, 6.7], 50: [3, 3] }

const says = process.argv.includes('--says'), man = JSON.parse(fs.readFileSync(path.join(PUBLIC, 'world/manifest.json'), 'utf8')), wrong = [], mb = (x) => x.toFixed(1).padStart(7), rows = []
const bare = P.ZONES.filter((z) => !man.rooms?.[z.id] && z.id !== 'rim').map((z) => z.id); if (bare.length) wrong.push(`not lit point by point: ${bare.join(', ')}`)
for (const kind of KINDS) { const l = lists(kind), enter = sum(l.before), whole = visit(l), stay = sum(visit({ ...l, close: [] })), part = (r) => sum(l.before.filter((f) => r.test(f))), late = {}
  if (enter > ENTER[kind]) wrong.push(`${kind}: ${enter.toFixed(1)} MB before one may enter, over ${ENTER[kind]}`)
  const all = visit({ ...l, close: [] }), rooms = sum(all.filter((f) => !f.startsWith('/pieces/')))
  for (const [n, most, of] of [[rooms, VISIT, 'all rooms'], [stay - rooms, WORKS, 'their works']]) if (n > most) wrong.push(`${kind}: ${n.toFixed(1)} MB for ${of}, over ${most}`)
  wrong.push(...twice(kind, whole, man.rooms ?? {}, (f) => packed(path.join(PUBLIC, 'world', f))).map((w) => `${kind}: ${w}`))
  for (const mbit of [20, 50]) { const w = await walks(l, mbit); late[mbit] = w[0]; const [once, way] = WAIT[mbit]; for (const q of w) { const stop = Math.max(0, ...q.spots.map((s) => s.s)); if (q.dark > way || stop > once) wrong.push(`${kind}, ${mbit} Mbit/s: ${q.dark.toFixed(1)} s of waiting on the way to ${q.goal} (at most ${way}), ${stop.toFixed(1)} s in one place (at most ${once}), for${q.where}`) } }
  rows.push({ kind, enter, stay, late }); console.log(`${kind}: before entering ${mb(enter)} MB (stone ${part(/^\/world\/(?!prop-).*\.glb$/).toFixed(1)}, light ${part(/ktx2$/).toFixed(1)}, works ${part(/^\/pieces/).toFixed(1)}, pictures of stone and sky ${part(/webp$/).toFixed(1)}, plants and boulders ${part(/prop-/).toFixed(1)}); all rooms ${mb(rooms)} MB and their works ${mb(stay - rooms)}; the finest copies of all works besides ${mb(sum(whole) - stay)} MB, only of those one walks up to`) }
for (const { kind, late } of rows) for (const mbit of [20, 50]) console.log(`${kind}, ${mbit} Mbit/s: ${late[mbit].dark > 0 ? `longest wait ${late[mbit].dark.toFixed(1)} s, on the way to ${late[mbit].goal}, for${late[mbit].where}` : 'nobody waits at a door'}`)
for (const w of wrong) console.error('WRONG', w); if (wrong.length && !says) process.exitCode = 1
