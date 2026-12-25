/**
 * How long the graphics chip takes for its first drawing with a new wet program, what a visitor feels of it after asking for rain, and what a room's own cut-down programs save against the two that serve all (drenched.ts). By turns in one browser.
 *   npx tsx scripts/look/firsts.mjs <file> <tier> <room:degrees,...> [turns]
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [file, tier, views, turns = '5'] = process.argv.slice(2), all = {}; let bad = 0
/** Every first drawing's time from the engine's first moment on, for the first programs are made behind the opening page; NaN where a drawing coloured nothing. Over 100 ms counts as slow. */
const HEAR = () => { let S; window.FIRSTS = []; Object.defineProperty(window, 'S', { configurable: true, get: () => S, set: (v) => { S = v; let had; Object.defineProperty(v.e, 'drenched', { configurable: true, get: () => had, set: (d) => { had = d; const timed = d.timed; d.timed = async function (m, kind) { const ms = await timed.call(this, m, kind); window.FIRSTS.push([`${v.ready ? '' : 'before the doors: '}${kind ? 'reflection' : 'picture'} (${m.name || m.parent?.name || 'stone'})`, Math.round(ms * 10) / 10]); return ms } } }) } }) }
for (const v of views.split(',')) {
  const { page, close } = await open(tier, { before: HEAR }), [id, deg] = v.split(':'), z = P.ZONES.find((q) => q.id === id), [x, w] = z.arrive, y = (z.floor ?? 0) + P.EYE, a = (Number(deg) * Math.PI) / 180
  try {
    await stand(page, 'day', [x, y, w], [x + Math.sin(a) * 10, y, w - Math.cos(a) * 10])
    const r = await page.evaluate(async (turns) => {
      const { e, get, set } = window.S, d = e.drenched, g = e.gl.getContext(), px = new Uint8Array(4), mid = (l) => [...l].sort((p, q) => p - q)[l.length >> 1], f = (q) => +q.toFixed(1), rest = (ms) => new Promise((s) => setTimeout(s, ms)), firsts = window.FIRSTS, shared = new Map(), odd = []; e.film.playing = false
      const make = d.make
      d.make = function (l, pause, own) { if (own) for (const m of l) { const dry = this.dry.get(m.material) ?? m.material, t = this.twin.get(dry); if (t && !shared.has(dry)) shared.set(dry, t.wet) } return make.call(this, l, pause, own) }
      const run = async (until, most) => { const l = [], t0 = performance.now(); let was = t0; while (performance.now() - t0 < most && !until()) { await new Promise((s) => requestAnimationFrame(s)); const now = performance.now(), dt = Math.min(0.1, (now - was) / 1000); l.push(f(now - was)); was = now; e.stream(); e.frame(dt) } return l.slice(1).sort((p, q) => q - p) }
      const dry = await run(() => false, 8000); set({ rain: true }); const wet = await run(() => false, 20000)
      let size = -1, since = performance.now(); await run(() => { if (d.owned.size !== size || d.busy) { size = d.owned.size; since = performance.now() } return performance.now() - since > (d.quick ? 12000 : 4000) && e.u.uRain.value > 0.99 }, 240000)
      const out = { quick: d.quick, slow: d.slow, owned: d.owned.size, firsts: firsts.map(([k, ms]) => [k, String(ms)]), dry: dry.slice(0, 5), usual: mid(dry), wet: wet.slice(0, 8) }; if (!get().rain || !(e.u.uRain.value > 0.99)) odd.push('the rain is not there')
      if (d.owned.size) {
        const stones = []; e.scene.traverse((o) => { if (!o.isMesh || !('RAIN' in (o.material.defines ?? {}))) return; const s = shared.get(d.dry.get(o.material)); if (s && s !== o.material) stones.push([o, o.material, s]) }); const still = d.update; d.update = () => false; odd.push(`${stones.length} stones have a program of their own`)
        const one = () => { const t = performance.now(); e.mirrored = null; e.frame(0); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return performance.now() - t }, time = async () => { const l = []; for (let k = 0; k < 9; k++) { const t = one(); if (k > 2) l.push(t); if (k % 3 === 2) await rest(30) } return mid(l) }
        const to = (k) => { for (const s of stones) s[0].material = s[k] }; to(2); await time(); to(1); await time(); const own = [], both = []; for (let k = 0; k < turns; k++) { own.push(await time()); to(2); try { both.push(await time()) } finally { to(1) } } own.push(await time()); d.update = still
        out.ms = [f(mid(own)), f(mid(both))]; out.saves = both.map((q, k) => f(q - (own[k] + own[k + 1]) / 2))
      }
      return { ...out, odd, lost: g.isContextLost() }
    }, Number(turns))
    all[v] = r; fs.writeFileSync(file, JSON.stringify(all)); if (r.lost) bad++
    console.log(`${tier} ${v}: quick ${r.quick}, slow ${r.slow}, ${r.owned} dry programs have a wet one of their own${r.lost ? '; GRAPHICS LOST' : ''}`); for (const q of r.odd) console.log(`  (${q})`)
    console.log(`  first drawings, ms beyond the second (NaN: nothing coloured): ${r.firsts.map(([k, ms]) => `${k} ${ms}`).join(', ')}`); console.log(`  longest pictures, ms: before the rain ${r.dry.join(' ')} (usual ${r.usual}); in the 20 s after it was asked for ${r.wet.join(' ')}`)
    if (r.ms) console.log(`  a picture in full rain: own programs ${r.ms[0]}, those that serve all ${r.ms[1]}; saved turn by turn ${r.saves.join(' ')}`)
  } catch (q) { bad++; console.log(`${tier} ${v}: ${String(q).slice(0, 300)}`) } finally { await close() }
}
process.exitCode = bad ? 1 : 0
