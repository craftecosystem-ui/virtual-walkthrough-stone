/**
 * Which rooms keep the light they were given in an earlier bake? A room's light is a matter of its own stone, of the stone it can see, and of the light that falls on that stone. So it is kept when
 * all of these are as they were: the mountain's skin, the fingerprint of the room and of every room that can be seen from it, the way of baking and the lamps, and, within one in a hundred, the light at the corners
 * of all those rooms, which is worked out anew for the whole mountain each time. By the last one a change further off is noticed too, when it matters.
 *   npx tsx scripts/world/kept.mjs <manifest of the new corners> <folder with the earlier part-…> '<the plan of light.mjs --plan>'        prints { points, joins, kept }
 */
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import * as P from '../../src/stone/world/plan.ts'

const own = (room) => [room, room === 'hall' ? 'pillars' : room + '+']
/** The chunks of stone a room's light depends on. */
export const around = (room) => new Set([room, ...(P.SEES[room] ?? [])].flatMap(own))
/** One number for how light is worked out: the scripts, the lamps, the suns. */
export const way = () => { const h = createHash('sha1'); for (const f of ['light.mjs', 'rays.mjs', 'charts.mjs', 'pillar.mjs', 'soot.mjs']) h.update(fs.readFileSync(path.join(import.meta.dirname, f), 'utf8').replaceAll('\r\n', '\n')); return h.update(JSON.stringify([P.LAMPS, P.DIYAS, P.SUN_DAY, P.SUN_GOLD, P.NAVE_BEAM, P.WINDOW])).digest('hex').slice(0, 12) }
/** Who lights what: every room alone, the heavy ones in slices, the longest first. most: minutes a machine may take; jobs: no more machines than that, and then the shortest time they can do it in. */
export function split(plan, { most = 75, jobs = 0, least = 1 } = {}) {
  const cut = (most) => plan.map((p) => Math.max(least, Math.ceil(p.own / Math.max(jobs ? 1 : 20, most - p.fixed)))); let limit = most
  if (jobs) { limit = 18; while (limit < 170 && (cut(limit).reduce((a, b) => a + b, 0) > jobs || plan.some((p) => p.fixed + 1 > limit))) limit++ }
  const ofs = cut(limit), parts = plan.map((p, i) => ({ ...p, of: ofs[i] })).sort((a, b) => b.own / b.of + b.fixed - a.own / a.of - a.fixed)
  return { parts, points: parts.flatMap(({ k, of }) => Array.from({ length: of }, (_, q) => ({ room: k, slice: of > 1 ? `${q + 1}/${of}` : '' }))), joins: parts.filter((p) => p.of > 1).map((p) => p.k) }
}
/** Why a room must be lit again; nothing when it need not. `was`: the manifest that came with its light. */
export function stale(room, was, now, made = way()) {
  if (!was?.rooms?.[room] || !was.stone || !was.light) return 'it has no light to keep'
  if (was.made !== made) return 'light is worked out in another way'
  if (JSON.stringify(was.albedo) !== JSON.stringify(now.albedo)) return 'stone is of another shade'
  // the mountain's skin says for every room which looks end in rock and which in the sky: when it is another anywhere, all rooms are lit again
  if (!now.stone.terrain || was.stone.terrain !== now.stone.terrain) return "the mountain's skin has changed"
  for (const k of around(room)) if (was.stone[k] !== now.stone[k]) return `the stone of ${k} has changed`
  for (const k of around(room)) { const a = was.light[k], b = now.light[k]; if (!a && !b) continue; if (!a || !b) return `${k} had no light`; const top = Math.max(...a.map(Math.abs)); for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 0.01 * Math.max(Math.abs(a[i]), 0.02 * top)) return `the light in ${k} has changed, ${a[i]} to ${b[i]}` }
  return ''
}
/** By how much the light at the corners of a room and of each it sees is another than before, the largest first, in per cent. */
export const moved = (room, was, now) => [...around(room)].map((k) => { const a = was.light[k], b = now.light[k]; if (!a || !b) return [k, a || b ? 100 : 0]; const top = Math.max(...a.map(Math.abs)); return [k, Math.max(...a.map((x, i) => (Math.abs(x - b[i]) / Math.max(Math.abs(x), 0.02 * top)) * 100))] }).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, d]) => `${k} ${d.toFixed(1)} %`).join(', ')
/** The rooms lit anew by name while the others keep their light (.github/light-anew); none if there is no such order. */
export const ANEW = () => { const f = path.resolve(import.meta.dirname, '../../.github/light-anew'); return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split(/\s+/).filter(Boolean) : [] }
/** The stone of the museum as it is committed: beside it the kept light has been looked at and released. */
export const STANDS = () => { try { return JSON.parse(execFileSync('git', ['show', 'HEAD:public/world/manifest.json'], { cwd: path.resolve(import.meta.dirname, '../..'), encoding: 'utf8', maxBuffer: 2 ** 28 })).stone ?? {} } catch { return {} } }
/** Chunks of other stone than a room was lit beside, allowed because it keeps its light by that order: those of the rooms lit anew, and those that stand like this in the committed museum already; never its own. */
export const keepsBy = (room, was, now, anew = ANEW(), stands = anew.length ? STANDS() : {}) => (anew.includes(room) || !was || !now ? [] : Object.keys(now).filter((k) => !own(room).includes(k) && was[k] !== now[k] && (anew.flatMap(own).includes(k) || stands[k] === now[k])))
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [file, folder, given, ...only] = process.argv.slice(2), now = JSON.parse(fs.readFileSync(file, 'utf8')), { plan } = JSON.parse(given), kept = []
  for (const { k: room } of plan) { const f = path.join(folder, `part-${room}`, 'manifest.json'), was = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null, why = was ? stale(room, was, now) : 'it was not lit before'
    // only the rooms asked for by name: the others keep theirs, though a neighbour is new, as long as their own stone is the same; what has changed round them is said, to be judged
    if (only.length) { const own_ = own(room).some((k) => was?.stone?.[k] !== now.stone[k]), asked = only.includes(room); if (own_ && !asked) throw new Error(`${room} is of other stone and must be lit too`); console.error(room.padEnd(10), asked ? 'anew: asked for' : 'keeps its light', was ? moved(room, was, now) : ''); if (!asked) kept.push(room); continue }
    console.error(room.padEnd(10), why ? `anew: ${why}` : 'keeps its light'); if (!why) kept.push(room) }
  // the machines are shared out anew among the rooms that are left
  const { points, joins } = split(plan.filter((p) => !kept.includes(p.k)), { jobs: 40 }); console.log(JSON.stringify({ points, joins, kept }))
}
