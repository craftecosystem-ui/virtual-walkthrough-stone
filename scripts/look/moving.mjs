/**
 * Whether a picture costs more while time runs than while it stands, and more after a rain than before it: water, reflections drawn anew and all that moves. One place, one browser, by turns.
 *   npx tsx scripts/look/moving.mjs <tier> <room:degrees,...> [turns]
 * The rooms are visited in the order they are named, so that one named twice, or first and last, tells what it costs to come there out of another. STORM=on: also after a storm.
 */
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [tier, views, turns = '4'] = process.argv.slice(2), { page, close } = await open(tier)
try {
  for (const v of views.split(',')) for (const when of ['before any rain', 'after a rain', ...(process.env.STORM ? ['after a storm'] : [])]) {
    const [id, deg] = v.split(':'), z = P.ZONES.find((q) => q.id === id), [x, w] = z.arrive, y = (z.floor ?? 0) + P.EYE, a = (Number(deg) * Math.PI) / 180, there = [[x, y, w], [x + Math.sin(a) * 10, y, w - Math.cos(a) * 10]], calm = () => page.evaluate(async () => { const { e } = window.S; e.film.playing = false; for (let k = 0; k < 900; k++) { e.stream(); e.frame(k < 500 ? 0.1 : 1 / 60); await new Promise((s) => setTimeout(s, 8)); if (k > 560 && !e.busy) break } })
    const storm = (on) => page.evaluate((on) => { const { e, get, set } = window.S; if (!('storm' in get())) return; set({ storm: on }); e.storm.wait = 1e9; if (!on) e.u.uStorm.value.w = 0 }, on)
    if (when !== 'before any rain') { await stand(page, 'day', ...there, 'rain'); if (when === 'after a storm') await storm(true); await calm(); await storm(false) } await stand(page, 'day', ...there); await calm()
    const r = await page.evaluate(async (turns) => {
      const { e } = window.S, g = e.gl.getContext(), px = new Uint8Array(4), mid = (l) => [...l].sort((p, q) => p - q)[l.length >> 1], f = (q) => +q.toFixed(1), got = {}, jobs = {}, step = e.cubeStep, ways = { 'time stands': [0], 'time runs': [1 / 60], 'time runs, no reflection drawn anew': [1 / 60, true] }
      for (let k = 0; k <= turns; k++) for (const [n, [dt, none]] of Object.entries(ways)) {
        if (none) e.cubeStep = () => {}; const l = []; jobs[n] = Math.max(jobs[n] ?? 0, e.cubeJobs.length)
        for (let q = 0; q < 24; q++) { const t = performance.now(); e.mirrored = null; e.frame(dt); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); if (q > 5) l.push(performance.now() - t); if (q % 3 === 2) await new Promise((s) => setTimeout(s, 20)) }
        if (none) { if (Object.hasOwn(e, 'cubeStep')) delete e.cubeStep; if (e.cubeStep !== step) e.cubeStep = step } if (k) (got[n] ??= []).push(mid(l))
      }
      return { ms: Object.fromEntries(Object.entries(got).map(([n, l]) => [n, `${f(mid(l))} (${f(Math.min(...l))} to ${f(Math.max(...l))}), ${jobs[n]} sides of reflections waiting`])), rain: e.u.uRain.value, held: `${e.gl.info.memory.textures} pictures and ${e.gl.info.memory.geometries} shapes on the card, light of ${[...(e.lits?.values() ?? [])].length || e.chunks.length} rooms or pieces`, faces: e.gl.info.render.triangles, calls: e.gl.info.render.calls, wet: (() => { let n = 0; e.scene.traverse((o) => { if ('RAIN' in (o.material?.defines ?? {})) n++ }); return n })() }
    }, Number(turns)); console.log(`${tier} ${v} ${when}: rain ${r.rain}, ${r.wet} stones still with the wet program, ${(r.faces / 1e6).toFixed(2)} million faces in ${r.calls} calls; ${r.held}`); for (const [n, l] of Object.entries(r.ms)) console.log(`  ${n.padEnd(38)} ${l}`)
  }
} finally { await close() }
