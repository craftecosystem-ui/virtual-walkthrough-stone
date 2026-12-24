/**
 * What a visit costs on the line, for each kind of machine, and the four promises about it. Run on the files of a world that is baked and gathered:
 *   npx tsx scripts/world/budget.mjs [--says]        --says only prints, and never fails
 * 1. What has to be here before one may enter is no more than ENTER.
 * 2. No room is waited for at its door by the fastest runner on the shortest way, on lines of 20 and 50 Mbit/s (scripts/look/lead.mjs walks it).
 * 3. A small machine never fetches a file of finest points, and no machine fetches the same points twice.
 * 4. A whole visit stays under VISIT: growth nobody meant is caught.
 * The lists (fetched.mjs) say what the engine asks for; scripts/look/arrive.mjs holds them against what a browser really fetched before the doors opened.
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { walks } from '../look/lead.mjs'
import { ENTER } from '../../src/stone/engine/ahead.ts'
import { KINDS, lists, packed, PUBLIC, sum, twice, visit } from './fetched.mjs'

/** Millions of bytes. ENTER (ahead.ts): as much as the museum of 2026 needed, which came with every work in the first rooms from near by. VISIT: all rooms, for the finest setting; WORKS: the works besides, from afar and from near by. Raised on 24 December 2026 from 388 and 270: the finished stone weighs 533.7 and its works 344.4, mostly fine carving and near copies, and nothing is thinned to save weight. */
const VISIT = 560, WORKS = 360

const says = process.argv.includes('--says'), man = JSON.parse(fs.readFileSync(path.join(PUBLIC, 'world/manifest.json'), 'utf8')), wrong = [], mb = (x) => x.toFixed(1).padStart(7), rows = []
const bare = P.ZONES.filter((z) => !man.rooms?.[z.id] && z.id !== 'rim').map((z) => z.id); if (bare.length) wrong.push(`not lit point by point: ${bare.join(', ')}`)
for (const kind of KINDS) { const l = lists(kind), enter = sum(l.before), whole = visit(l), stay = sum(visit({ ...l, close: [] })), part = (r) => sum(l.before.filter((f) => r.test(f))), late = {}
  if (enter > ENTER) wrong.push(`${kind}: ${enter.toFixed(1)} MB before one may enter, over ${ENTER}`)
  const all = visit({ ...l, close: [] }), rooms = sum(all.filter((f) => !f.startsWith('/pieces/')))
  for (const [n, most, of] of [[rooms, VISIT, 'all rooms'], [stay - rooms, WORKS, 'their works']]) if (n > most) wrong.push(`${kind}: ${n.toFixed(1)} MB for ${of}, over ${most}`)
  wrong.push(...twice(kind, whole, man.rooms ?? {}, (f) => packed(path.join(PUBLIC, 'world', f))).map((w) => `${kind}: ${w}`))
  for (const mbit of [20, 50]) { const w = await walks(l, mbit); late[mbit] = w[0]; if (w[0].dark > 0) wrong.push(`${kind}, ${mbit} Mbit/s: ${w[0].dark.toFixed(1)} s of waiting on the way to ${w[0].goal}, for${w[0].where}`) }
  rows.push({ kind, enter, stay, late }); console.log(`${kind}: before entering ${mb(enter)} MB (stone ${part(/^\/world\/(?!prop-).*\.glb$/).toFixed(1)}, light ${part(/ktx2$/).toFixed(1)}, works ${part(/^\/pieces/).toFixed(1)}, pictures of stone and sky ${part(/webp$/).toFixed(1)}, plants and boulders ${part(/prop-/).toFixed(1)}); all rooms ${mb(rooms)} MB and their works ${mb(stay - rooms)}; the finest copies of all works besides ${mb(sum(whole) - stay)} MB, only of those one walks up to`) }
for (const { kind, late } of rows) for (const mbit of [20, 50]) console.log(`${kind}, ${mbit} Mbit/s: ${late[mbit].dark > 0 ? `longest wait ${late[mbit].dark.toFixed(1)} s, on the way to ${late[mbit].goal}, for${late[mbit].where}` : 'nobody waits at a door'}`)
for (const w of wrong) console.error('WRONG', w); if (wrong.length && !says) process.exitCode = 1
