/**
 * Whose scans the walls are carved from -> src/stone/world/carving.json, for the credits page: every work with its title, author, licence and link, the pieces taken from it, and the
 * rooms where they are found. Read from the stone itself: a piece counts where a wall really carries it.
 *   npx tsx scripts/world/carving.mjs            after a room has been carved anew
 */
import fs from 'node:fs'
import path from 'node:path'
import { build } from './geometry.mjs'
import { plainOnes } from './stones.mjs'

const here = import.meta.dirname, WHERE = JSON.parse(fs.readFileSync(path.join(here, 'data/scans/where.json'), 'utf8')), SOURCES = JSON.parse(fs.readFileSync(path.join(here, '../../src/stone/world/sources.json'), 'utf8'))
const FROM = Object.fromEntries([...fs.readFileSync(path.join(here, 'scans.py'), 'utf8').matchAll(/'([\w-]+)': \('([\w-]+)', \d/g)].map((m) => [m[1], m[2]])), out = {}
for (const [zone, c] of Object.entries(build(plainOnes()))) {
  if (!c?.map) continue; const room = { terrain: 'rim', pillars: 'hall' }[zone] ?? zone, O = c.map.orn, seen = new Set()
  for (let t = 0; t < c.i.length; t += 3) { const v = c.i[t]; if (v >= c.map.of.length) continue; const k = O[v * 4 + 2]; if (k < 8) continue; let u = 0, w = 0; for (const e of [0, 1, 2]) { u += O[c.i[t + e] * 4] / 3; w += O[c.i[t + e] * 4 + 1] / 3 } u -= Math.floor(u); for (const [name, [s, u0, v0, u1, v1]] of Object.entries(WHERE)) if (s === k && u >= u0 && u <= u1 && w >= v0 && w <= v1) seen.add(name) }
  for (const name of seen) { const work = FROM[name], s = SOURCES[work]; if (!s) throw new Error(`no source for ${work}`); if (!/^CC(0| BY 4\.0)/.test(s.license)) throw new Error(`${work}: ${s.license}`); const o = (out[work] ??= { title: s.title, author: s.author, license: s.license, url: s.url, pieces: [], rooms: [] }); if (!o.pieces.includes(name)) o.pieces.push(name); if (!o.rooms.includes(room)) o.rooms.push(room) }
}
// sheets 20 and up (cuts.py) are entered by hand in data/cuts.json, their rooms named in brackets
const CUTS = path.join(here, 'data/cuts.json'), NAMED = { Bazaar: 'bazaar', 'White Gallery': 'marble', Nave: 'nave', Workshop: 'workshop', Cleft: 'cleft', Court: 'court', Ambulatory: 'ring', 'Upper Walk': 'upper', 'Hall of Pillars': 'hall', Descent: 'stepwell' }
if (fs.existsSync(CUTS)) for (const s of JSON.parse(fs.readFileSync(CUTS, 'utf8')).scans) for (const [sheet, said] of Object.entries(s.sheets)) {
  if (!/^CC(0| BY 4\.0)/.test(s.licence)) throw new Error(`${s.piece}: ${s.licence}`)
  const rooms = [...said.matchAll(/\(([^)]*)\)/g)].flatMap((m) => m[1].split(/,\s*/)).map((n) => NAMED[n]).filter(Boolean); if (!rooms.length) continue
  const o = (out[s.piece] ??= { title: s.title, author: s.scan, license: s.licence, url: s.source, pieces: [], rooms: [] }); o.pieces.push(`sheet ${sheet}`); for (const r of rooms) if (!o.rooms.includes(r)) o.rooms.push(r)
}
// a figure cut free by itself, on no sheet (kit/dancer.mjs)
for (const [name, work, room] of [['dancer', 'column-base', 'workshop']]) { const s = SOURCES[work], o = (out[work] ??= { title: s.title, author: s.author, license: s.license, url: s.url, pieces: [], rooms: [] }); o.pieces.push(name); if (!o.rooms.includes(room)) o.rooms.push(room) }
const sorted = Object.fromEntries(Object.keys(out).sort().map((k) => [k, { ...out[k], pieces: out[k].pieces.sort(), rooms: out[k].rooms.sort() }]))
fs.writeFileSync(path.join(here, '../../src/stone/world/carving.json'), JSON.stringify(sorted, null, 1) + '\n'); for (const [k, o] of Object.entries(sorted)) console.log(k, o.license, o.pieces.join(), '|', o.rooms.join())
