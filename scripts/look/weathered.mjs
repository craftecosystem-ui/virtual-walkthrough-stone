/**
 * What rain and storm cost beside a clear sky, standing in one place, in one browser and by turns.
 *   npx tsx scripts/look/weathered.mjs <file> <tier> <room:degrees[:hour],...> [turns]
 * Each turn times clear, rain and storm; a tree without a storm times the other two. `script` is the page's own share.
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [file, tier, views, turns = '3'] = process.argv.slice(2), { page, close } = await open(tier), all = {}, mid = (l) => [...l].sort((p, q) => p - q)[l.length >> 1]
try {
  const airs = ['', 'rain', ...((await page.evaluate(() => 'storm' in S.get())) ? ['storm'] : [])]
  for (const v of views.split(',')) {
    const [id, deg, hour = 'day'] = v.split(':'), z = P.ZONES.find((q) => q.id === id), [x, w] = z.arrive, y = (z.floor ?? 0) + P.EYE, a = (Number(deg) * Math.PI) / 180, got = Object.fromEntries(airs.map((q) => [q || 'clear', []]))
    for (let k = 0; k <= Number(turns); k++) for (const air of airs) {
      await stand(page, hour, [x, y, w], [x + Math.sin(a) * 10, y, w - Math.cos(a) * 10], air && 'rain')
      await page.evaluate(async (storm) => { const { e, set } = S; if ('storm' in S.get()) { set({ storm }); e.storm.wait = 1e9; /* no flash among what is timed */ if (e.u.uStorm && !S.get().rain) e.u.uStorm.value.w = 0 /* its mist takes a hundred seconds to go */ } e.film.playing = false; for (let k = 0; k < 900; k++) { e.stream(); e.frame(k < 300 ? 0.1 : 1 / 60); await new Promise((s) => setTimeout(s, 8)); if (k > 360 && !e.busy && !e.cubeJobs.length) break } }, air === 'storm') // the storm comes slowly, and the wet programs change over a few at a time
      const t = await page.evaluate(async () => { const { e } = S, g = e.gl.getContext(), px = new Uint8Array(4), l = []; e.film.playing = false
        for (let k = 0; k < 42; k++) { const t = performance.now(); e.mirrored = null; e.frame(1 / 60); const c = performance.now() - t; g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); if (k > 5) l.push([performance.now() - t, c]); if (k % 3 === 2) await new Promise((s) => setTimeout(s, 20)) }
        return { ms: l.map((q) => q[0]), cpu: l.map((q) => q[1]), rain: S.e.u.uRain.value, storm: S.e.u.uStorm?.value?.x ?? 0 } })
      if (air && !(t.rain > 0.95) || air === 'storm' && !(t.storm > 0.999)) throw new Error(`${v}: the ${air} is not there (${t.rain}, ${t.storm})`)
      if (k) got[air || 'clear'].push([mid(t.ms), mid(t.cpu), Math.max(...t.ms)]) // the first turn only makes the programs ready
    }
    const say = (n) => { const l = got[n]; return { ms: +mid(l.map((q) => q[0])).toFixed(1), least: +Math.min(...l.map((q) => q[0])).toFixed(1), most: +Math.max(...l.map((q) => q[0])).toFixed(1), script: +mid(l.map((q) => q[1])).toFixed(1), longest: +Math.max(...l.map((q) => q[2])).toFixed(1) } }
    all[v] = Object.fromEntries(Object.keys(got).map((n) => [n, say(n)])); fs.writeFileSync(file, JSON.stringify(all, null, 1)); for (const [n, r] of Object.entries(all[v])) console.log(tier, v, n.padEnd(6), JSON.stringify(r), n === 'clear' ? '' : `${(r.ms - all[v].clear.ms).toFixed(1)} over clear`)
  }
} finally { await close() }
