/**
 * Whether it matters where things come to lie on the graphics card: one view in several fresh browsers, and in each of them the picture's targets, the stone's shapes, or both are made anew, again and again, with nothing else changed. If the time jumps then, the cause of dear openings is their place.
 *   npx tsx scripts/look/lying.mjs <file> <tier> <room:degrees> [browsers] [times anew]
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [file, tier, view, browsers = '5', again = '4'] = process.argv.slice(2), [id, deg] = view.split(':'), z = P.ZONES.find((q) => q.id === id), [x, w] = z.arrive, y = (z.floor ?? 0) + P.EYE, a = (Number(deg) * Math.PI) / 180, all = []; let bad = 0
for (let k = 1; k <= Number(browsers); k++) {
  const { page, close } = await open(tier)
  try {
    await stand(page, 'day', [x, y, w], [x + Math.sin(a) * 10, y, w - Math.cos(a) * 10])
    const r = await page.evaluate(async (again) => {
      const { e } = window.S, g = e.gl.getContext(), px = new Uint8Array(4), mid = (l) => [...l].sort((p, q) => p - q)[l.length >> 1], rest = (ms) => new Promise((s) => setTimeout(s, ms)), out = {}; e.film.playing = false
      for (let i = 0; i < 1200; i++) { e.stream(); e.frame(0); await rest(12); if (i > 120 && !e.busy && !e.waker?.busy && !e.cubeJobs.length) break }
      const one = () => { const t = performance.now(); e.mirrored = null; e.frame(0); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return performance.now() - t }, time = async () => { for (let i = 0; i < 4; i++) one(); const l = []; for (let i = 0; i < 12; i++) { l.push(one()); if (i % 3 === 2) await rest(30) } return +mid(l).toFixed(1) }
      const targets = () => { const p = e.post, l = [p.scene, p.ao, ...(p.mips ?? []), ...(p.ups ?? []), e.mirror, e.wet?.behind].filter(Boolean); for (const t of l) { t.dispose(); t.depthTexture?.dispose() } }, shapes = () => { const l = new Set(); for (const c of e.chunks) if (!c.asleep) c.mesh.traverse((o) => { if (o.geometry) l.add(o.geometry) }); for (const q of l) q.dispose() }
      out['as it opened'] = [await time(), await time()]
      const ways = { 'targets anew': () => targets(), 'shapes anew': () => shapes(), 'both, the targets made first': () => { targets(); shapes(); for (const t of [e.post.scene, e.mirror, e.wet?.behind]) if (t) e.gl.initRenderTarget(t) } }
      for (const [n, f] of Object.entries(ways)) { out[n] = []; for (let i = 0; i < again; i++) { g.finish(); f(); g.finish(); await rest(200); out[n].push(await time()) } }
      return { out, faces: e.gl.info.render.triangles, shapes: e.gl.info.memory.geometries, pictures: e.gl.info.memory.textures, lost: g.isContextLost() }
    }, Number(again))
    all.push(r); if (r.lost) bad++; fs.writeFileSync(file, JSON.stringify(all)); console.log(`${tier} ${view}, browser ${k}: ${(r.faces / 1e6).toFixed(2)} million faces, ${r.shapes} shapes and ${r.pictures} pictures on the card${r.lost ? '; GRAPHICS LOST' : ''}`); for (const [n, l] of Object.entries(r.out)) console.log(`  ${n.padEnd(30)} ${l.join('  ')} ms`)
  } catch (x) { bad++; console.log(`${tier} ${view}, browser ${k}: ${String(x).slice(0, 300)}`) } finally { await close() }
}
process.exitCode = bad ? 1 : 0
