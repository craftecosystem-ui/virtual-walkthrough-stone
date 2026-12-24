/**
 * How long a jump by the map takes, room by room, over a line of so many megabits: how long one waits in the lit room for the other one, when its last byte came and when it stood, and how long it was
 * dark, in one piece at the most and in all, on the way and in the ten seconds after. As the page does it (ui/session.ts), with nothing kept from an earlier visit.
 * `fresh`: every room in a visit of its own, the moment one stands in the Cleft; `later`: one visit, a minute after the doors opened, from room to room with ten seconds in each.
 *   npx tsx scripts/look/jumps.mjs <file> [tier] [megabits] [fresh|later] [share k/n]
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { open } from './browser.mjs'
const [file = 'jumps.json', tier = 'low', line = '25', how = 'fresh', share = '1/1'] = process.argv.slice(2), [k, of] = share.split('/').map(Number), rooms = P.ZONES.map((z) => z.id).filter((id) => id !== 'cleft' && P.ZONES.length).filter((_, i) => i % of === k - 1), all = {}
fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true })
const come = () => open(tier, { slow: Number(line), page: true, before: 'performance.setResourceTimingBufferSize(6000)' }); let { page, close } = await come()
const jump = (id) => page.evaluate(async (id) => {
  const { e, get, page: ui } = S, t0 = performance.now(), sec = (t) => +((t - t0) / 1000).toFixed(2), files = () => performance.getEntriesByType('resource').filter((r) => /\/(world|pieces)\//.test(r.name)), mb = (l) => +(l.reduce((n, r) => n + r.encodedBodySize, 0) / 1e6).toFixed(1)
  const had = mb(files()), out = { id, had, wait: 0, bytes: 0, need: 0, dark: 0, longest: 0, landed: 0, frame: 0, silent: false, why: {}, others: [], long: [] }; let asked = [], last = t0, shutAt = 0, need = -1, over = false
  const look = () => { if (over) return; const t = performance.now(), c = get().coming, black = Math.min(e.post.fade, e.post.shut) < 0.04; out.frame = Math.max(out.frame, Math.round(t - last)); if (t - last > 150) out.long.push(`${sec(last)}+${Math.round(t - last)}${black ? ' dark' : ''}`); if (black) { shutAt ||= last; out.longest = Math.max(out.longest, +((t - shutAt) / 1000).toFixed(2)); out.dark += (t - last) / 1000; const z = e.flight || get().zone, sees = e.needed(z), stone = [...e.late.keys()].filter((k) => sees.includes(k)).map((k) => 'stone ' + k), light = [...e.lits.values()].filter((l) => sees.includes(l.id) && (!l.ready || l.asleep)).map((l) => 'light ' + l.id), works = e.hung ? [] : [...e.placed.values()].filter((q) => !q.far && sees.includes(q.slot.zone) && Math.hypot(q.slot.x - e.camera.position.x, q.slot.z - e.camera.position.z) < 45).map((q) => 'work ' + q.piece.id), k = [...stone, ...light, ...works].slice(0, 4).join(', ') || (e.waker.busy ? 'handing over' : e.post.shut < 0.04 ? 'the engine alone' : 'opening'); out.why[k] = +((out.why[k] ?? 0) + (t - last) / 1000).toFixed(2) } else shutAt = 0
    if (e.aimed) { if (!asked.length) asked = e.aimed.files.slice(); const left = e.weight(e.aimed.files); if (need < 0) out.need = +(need = left).toFixed(1); if (left > 0) out.bytes = sec(t) } if (c) { out.wait = sec(t); out.silent ||= c.silent } last = t; requestAnimationFrame(look) }
  ui.visitRoom(id); requestAnimationFrame(look); const there = () => !get().coming && !e.flight && get().zone === id && e.post.fade >= 1 && e.post.shut >= 0.99
  while (!there() && performance.now() - t0 < 240000) await new Promise((r) => setTimeout(r, 50)); out.landed = there() ? sec(performance.now()) : -1; const at = performance.now(); await new Promise((r) => setTimeout(r, 10000)); over = true
  out.dark = +out.dark.toFixed(2); const during = files().filter((r) => r.responseEnd > t0 && r.responseEnd < at), end = during.filter((r) => r.responseEnd - t0 < out.bytes * 1000 + 200).at(-1); out.came = mb(during); out.last = end ? end.name.split('/').slice(-2).join('/') : ''; out.others = during.filter((r) => !asked.some((u) => r.name.endsWith(u))).sort((a, b) => b.encodedBodySize - a.encodedBodySize).slice(0, 25).map((r) => `${r.name.split('/').pop()} ${(r.encodedBodySize / 1e6).toFixed(1)} MB ${sec(r.startTime)} to ${sec(r.responseEnd)} s`); return out }, id)
try {
  if (how === 'later') await new Promise((r) => setTimeout(r, 60000))
  for (const [i, id] of rooms.entries()) { if (i && how === 'fresh') { await close(); ({ page, close } = await come()) }
    const r = (all[id] = await jump(id)); console.log(`${tier} ${how.padEnd(5)} ${id.padEnd(9)} ${String(r.had).padStart(6)} MB before; needs ${String(r.need).padStart(5)} MB; waits ${String(r.wait).padStart(6)} s in the lit room (last byte ${r.bytes} s, ${r.last}); dark ${r.longest} s in one piece, ${r.dark} s in all; there after ${r.landed} s; longest picture ${r.frame} ms; ${r.came} MB came; after the last byte ${(r.wait - r.bytes).toFixed(1)} s of building\n      long pictures: ${r.long.slice(0, 20).join(', ')}\n      dark for: ${Object.entries(r.why).map(([k, v]) => `${k} ${v} s`).join('; ')}\n      came besides: ${r.others.slice(0, 12).join(', ')}`) }
} finally { fs.writeFileSync(file, JSON.stringify(all, null, 1)); await close() }
const slow = Object.values(all).filter((r) => r.longest > 2 || r.landed < 0); if (slow.length) { console.log('DARK over 2 s, or never there: ' + slow.map((r) => r.id).join(', ')); process.exitCode = 1 }
