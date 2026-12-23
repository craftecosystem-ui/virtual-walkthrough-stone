/** Writes into docs/ARCHITECTURE.md where each of today's stands, and the work on it, goes:  npx tsx scripts/architecture/places.mjs */
import fs from 'node:fs'
import path from 'node:path'
import { PIECES } from '../../src/stone/world/collection.ts'
import { TWIN } from '../../src/stone/world/twins.ts'
import * as P from '../../src/stone/world/plan.ts'
import * as D from './design.mjs'
const file = path.join(import.meta.dirname, '../../docs/ARCHITECTURE.md'), n = (q) => `${q.x.toFixed(1)}, ${q.z.toFixed(1)}`.replace(/-0\.0/g, '0.0'), next = Object.fromEntries(D.PLACES.map((q) => [q.id, q]))
const on = (id) => { const own = PIECES.filter((p) => p.slot === id), two = PIECES.filter((p) => TWIN[p.id] === id && p.slot !== id); return [...own.map((p) => p.title), ...(own.length ? [] : two.map((p) => p.title + ' (its second place)'))].join('; ') || 'kept free' }
const rows = P.SLOTS.map((s) => `| ${s.id} | ${on(s.id)} | ${n(s)} | ${n(next[s.id])} |`), st = P.STATIONS.map((s) => `| ${s.id} | ${s.name} | ${n(s)} | ${n(D.STATIONS.find((q) => q.id === s.id))} |`)
const text = fs.readFileSync(file, 'utf8'), block = `<!-- places -->\n| Stand | Work | Today: x, z | Proposed: x, z |\n|---|---|---|---|\n${[...rows, ...st].join('\n')}\n<!-- /places -->`
fs.writeFileSync(file, text.replace(/<!-- places -->[\s\S]*<!-- \/places -->/, () => block)); console.log(rows.length, 'stands,', st.length, 'stations,', rows.filter((r) => r.includes('kept free')).length, 'free,', PIECES.length, 'works,', PIECES.filter((p) => !P.SLOT_BY_ID[p.slot]).length, 'without a stand')
