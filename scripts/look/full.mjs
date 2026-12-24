/**
 * Whether every stand holds its work: goes by the map into one room after another over a line of so many megabits, and counts, as soon as one stands there with open eyes and every second after,
 * the works of that room that are up, all of them and those before the eye. Then what stands empty at the end, and why. The museum's own order of loading, with nothing kept from an earlier visit.
 * `anew`: every room in a visit of its own, by the map the moment the doors open, when next to nothing is here yet: the worst that can happen to anybody.
 *   npx tsx scripts/look/full.mjs <file> [tier] [megabits] [seconds in a room at most] [anew]
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open } from './browser.mjs'
const [file = 'full.json', tier = 'high', line = '25', most = '60', how = ''] = process.argv.slice(2), all = {}, come = () => open(tier, { slow: Number(line) }); let { page, close } = await come()
console.log(`the table of what is seen: ${await page.evaluate(() => (S.e.sight ? 'here' : 'MISSING, so every room waits for all the others'))}`)
try {
  for (const [i, z] of P.ZONES.entries()) { if (i && how === 'anew') { await close(); ({ page, close } = await come()) }
    all[z.id] = await page.evaluate(async (id, most, STATIONS) => { const { e, get } = S, wait = (ms) => new Promise((r) => setTimeout(r, ms)), t0 = performance.now(), sec = () => +((performance.now() - t0) / 1000).toFixed(1)
      e.film.playing = false; e.visitor.goTo(id); let over = false; const loop = () => { if (over) return; e.frame(); requestAnimationFrame(loop) }; loop(); await wait(200)
      while ((e.flight || get().zone !== id || e.post.shut < 0.9) && sec() < 120) await wait(50); const open = sec(), c = e.camera, F = e.frustum.clone(), up = (q) => !!q.far && (!e.rising || !e.rising.has?.(q)), mine = [...e.placed.values()].filter((q) => q.slot.zone === id), makers = STATIONS.filter((s) => s.zone === id && e.makers[s.id])
      const v = c.position.clone(), seen = (q) => { F.setFromProjectionMatrix(e.seenP.multiplyMatrices(c.projectionMatrix, e.vp2.copy(c.matrixWorld).invert())); return F.containsPoint(v.set(q.slot.x, q.slot.y + 0.5, q.slot.z)) }
      const now = () => ({ s: +(sec() - open).toFixed(1), up: mine.filter(up).length, before: mine.filter((q) => seen(q)).length, filled: mine.filter((q) => seen(q) && up(q)).length, making: makers.filter((s) => e.live.has(s.id)).length }), said = [now()]
      while (sec() - open < most) { const n = said.at(-1); if (n.up === mine.length && n.making === makers.length) break; await wait(250); const m = now(); if (m.up !== n.up || m.filled !== n.filled || m.making !== n.making) said.push(m) }
      over = true; await wait(50); return { dark: open, works: mine.length, makers: makers.length, first: said[0], last: said.at(-1), empty: mine.filter((q) => !up(q)).map((q) => `${q.slot.id} ${Math.hypot(q.slot.x - c.position.x, q.slot.z - c.position.z).toFixed(0)} m${q.lost > 0 ? ' LOST' : ''}`), steps: said } }, z.id, Number(most), P.STATIONS.map(({ id, zone }) => ({ id, zone })))
    const r = all[z.id]; console.log(`${z.id.padEnd(9)} eyes closed ${String(r.dark).padStart(5)} s; before the eye ${r.first.filled} of ${r.first.before} at once, ${r.last.filled} of ${r.last.before} after ${r.last.s} s; in the room ${r.first.up}, then ${r.last.up} of ${r.works}; at work ${r.last.making} of ${r.makers}${r.empty.length ? '; EMPTY: ' + r.empty.join(', ') : ''}`) }
} finally { fs.writeFileSync(file, JSON.stringify(all, null, 1)); await close() }
if (Object.values(all).some((r) => r.empty.length)) process.exitCode = 1
