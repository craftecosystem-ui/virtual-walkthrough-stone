/**
 * Whether a visitor ever sees an empty stand. As the page does it, over a line of so many megabits and with nothing kept from before: a jump by the map into a room, then a walk to the next one. After every picture shown
 * with open eyes, the works that lie in it are asked for their bodies: when one is set down, all in that room as far as works are drawn; on the way, all within the metres that a walker is held for.
 *   npx tsx scripts/look/empty.mjs [tier] [megabits] [share k/n]       ROOMS=nave,marble: only these
 * Ends with 1 if a stand was empty.
 */
import * as P from '../../src/stone/world/plan.ts'
import { DUE, SIGHT } from '../../src/stone/engine/ahead.ts'
import { open } from './browser.mjs'
const [tier = 'low', line = '25', share = '1/1'] = process.argv.slice(2), [k, of] = share.split('/').map(Number), rooms = P.ZONES.filter((z) => z.id !== 'cleft' && z.id !== 'rim' && (!process.env.ROOMS || process.env.ROOMS.split(',').includes(z.id))).filter((_, i) => i % of === k - 1), bad = []
for (const z of rooms) {
  const { page, close } = await open(tier, { slow: Number(line), page: true }), next = P.ZONES.find((q) => q.id !== z.id && q.id !== 'cleft' && q.id !== 'rim' && P.SEES[z.id].includes(q.id)) ?? P.ZONES[1]
  try {
    const r = await page.evaluate(async (id, to, DUE, SIGHT) => {
      const { e, get, page: ui } = S, wait = (ms) => new Promise((r) => setTimeout(r, ms)), out = { landed: 0, pictures: 0, checked: 0, far: 0, held: 0, walked: 0, there: false, lacks: {} }; let first = false, on = false
      const from = performance.now(); while ((e.post.fade < 1 || e.post.shut < 0.99 || e.flight) && performance.now() - from < 90000) await wait(50)
      const was = e.frame, at = e.camera.position.clone()
      e.frame = function (...a) { was.apply(this, a); const s = get(); if (!on || s.phase !== 'walk' || e.flight || e.aimed || e.post.fade < 0.99 || e.post.shut < 0.99) return
        const p = e.camera.position, zone = s.zone, sees = e.waitsFor(zone), now = performance.now(); out.pictures++; out.walked += Math.min(2, Math.hypot(p.x - at.x, p.z - at.z)); at.copy(p); if (s.bringing) out.held++
        e.camera.updateMatrixWorld(); for (const q of e.placed.values()) { const d = Math.hypot(q.slot.x - p.x, q.slot.z - p.z); if (d > SIGHT || !sees.includes(q.slot.zone)) continue; const v = p.clone().set(q.slot.x, q.slot.y + 0.9, q.slot.z).project(e.camera); if (v.z > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1) continue; out.checked++
          if (q.far || q.near || q.full || now - q.lost < 15000) continue; if (d < DUE || (first && q.slot.zone === zone)) { const k = `${q.piece.id} ${d.toFixed(0)} m ${first ? 'when set down' : 'on the way'}`; out.lacks[k] = (out.lacks[k] ?? 0) + 1 } else out.far++ } first = false }
      const t0 = performance.now(); ui.visitRoom(id); while (!(e.flight || e.aimed || get().coming) && performance.now() - t0 < 3000) await wait(5); first = on = true
      while (!(get().zone === id && !get().coming && !e.flight && !e.aimed && e.post.fade >= 1 && e.post.shut >= 0.99) && performance.now() - t0 < 240000) await wait(20); out.landed = get().zone === id ? +((performance.now() - t0) / 1000).toFixed(1) : -1
      for (let i = 0; i < 24; i++) { e.visitor.look(Math.PI / 12, 0); await wait(120) } // once round
      e.visitor.set({ to }); const t1 = performance.now(); await wait(500); while (e.visitor.going && performance.now() - t1 < 90000) await wait(100); const p = e.visitor.pos; out.there = Math.hypot(p.x - to.x, p.z - to.z) < 3; out.walked = +out.walked.toFixed(0); e.frame = was; return out }, z.id, { x: next.arrive[0], y: next.floor ?? 0, z: next.arrive[1] }, DUE, SIGHT)
    const l = Object.entries(r.lacks), ok = r.landed >= 0 && r.pictures > 30 && r.checked > 0 && !l.length; if (!ok) bad.push(z.id)
    console.log(`${ok ? 'ok   ' : 'WRONG'} ${tier} ${z.id.padEnd(9)} there after ${r.landed} s, then ${r.walked} m to ${next.id}${r.there ? '' : ' (not all the way)'}: ${r.pictures} pictures, ${r.checked} works in them, ${r.held} pictures held before a room; ${r.far} times one beyond ${DUE} m still to come${l.length ? '; EMPTY ' + l.map(([n, c]) => `${n} in ${c} pictures`).join(', ') : ''}`)
  } finally { await close() }
}
console.log(bad.length ? `${bad.length} wrong: ${bad.join(', ')}` : 'no empty stand'); process.exitCode = bad.length ? 1 : 0
