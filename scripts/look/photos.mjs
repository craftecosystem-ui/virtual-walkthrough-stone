/**
 * Photographs beside the Moon Court's pool, one after another, with the whole mirror or only what the water can read of it: how long each takes, and in which step the browser loses its graphics, if it does.
 *   npx tsx scripts/look/photos.mjs <tier> <whole|shut,…>
 */
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [tier = 'high', order = 'shut,shut,shut'] = process.argv.slice(2), { page, close } = await open(tier)
try {
  const p = P.POOLS.find((q) => q.id === 'moon'), z = P.ZONES.find((q) => q.id === 'moon'), at = [z.arrive[0], (z.floor ?? 0) + P.EYE, z.arrive[1]]; await stand(page, 'day', at, [p.x, p.y, p.z + 0.01]); await page.evaluate(() => { S.e.film.playing = false })
  for (const [i, how] of order.split(',').entries()) { const r = await page.evaluate(async (shut) => { const { e } = S, g = e.gl.getContext(), t = performance.now(); let k = 0; e.shut = shut; e.mirrored = null; e.frame(0); e.frame(0); const lost = g.isContextLost(), on = !!e.mirrored; let error = null; try { await e.photograph({ samples: 2, onProgress: (v) => { k = v } }) } catch (x) { error = x.message } return { lost, on, error, k, s: Math.round((performance.now() - t) / 1000), laps: { ...e.laps }, made: e.gl.info.memory } }, how === 'shut')
    console.log(`${tier} photograph ${i + 1}, ${how}: ${r.error ? `FAILED (${r.error}) at ${Math.round(100 * r.k)} %` : 'done'} after ${r.s} s${r.lost ? ', graphics lost before it began' : ''}; mirrored: ${r.on}; steps ${JSON.stringify(r.laps)}; ${JSON.stringify(r.made)}`); if (r.error) { process.exitCode = 1; break } }
} finally { await close() }
