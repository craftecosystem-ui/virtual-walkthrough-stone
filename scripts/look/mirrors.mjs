/**
 * For every room and twelve directions, somebody standing still: is a pool mirrored, does leaving its mirror out change a point, and is any point told apart from the picture that always has its mirror?
 *   npx tsx scripts/look/mirrors.mjs <folder> <tier> [part/of]
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand, jpeg } from './browser.mjs'
const [out = 'out', tier = 'medium', some = '1/1'] = process.argv.slice(2), [part, of] = some.split('/').map(Number)
fs.mkdirSync(out, { recursive: true }); const { page, close } = await open(tier); let wrong = 0, idle = 0, spared = 0, views = 0
try {
  for (const z of P.ZONES.filter((_, i) => i % of === part - 1)) { const [x, w] = z.arrive, y = (z.floor ?? 0) + P.EYE; await stand(page, 'day', [x, y, w], [x, y, w - 10])
    for (let k = 0; k < 12; k++) {
      const r = await page.evaluate(async (x, y, z, k) => { const { e } = S, g = e.gl.getContext(), X = g.drawingBufferWidth, H = g.drawingBufferHeight, a = (k * Math.PI) / 6; e.film.playing = false; e.camera.position.set(x, y, z); e.camera.up.set(0, 1, 0); e.camera.lookAt(x + Math.sin(a) * 10, y, z - Math.cos(a) * 10); e.camera.updateMatrixWorld()
        const wait = () => new Promise((r) => setTimeout(r, 40)), take = () => { e.mirrored = null; e.frame(0); const p = new Uint8Array(X * H * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X, H, g.RGBA, g.UNSIGNED_BYTE, p); return p }, on = () => e.water.filter((w) => w.u.uMirrorOn.value > 0.5).map((w) => w.id).join()
        for (let q = 0; q < 600; q++) { e.stream(); e.frame(0); if (q > 5 && !e.busy && !e.lacking?.(S.get().zone)) break; await wait() }
        const t = performance.now(); for (let q = 0; q < 12 || performance.now() - t < 900; q++) { e.frame(0); await wait() }
        const now = take(), got = on(), url = e.canvas.toDataURL('image/jpeg', 0.92); e.shy = false; const was = take(), would = on(), urlWas = e.canvas.toDataURL('image/jpeg', 0.92), off = e.reflect; e.reflect = function () { this.mirrored = null; for (const w of this.water) w.u.uMirrorOn.value = 0 }; const bare = take(); e.reflect = off; const again = take(); e.shy = true
        const count = (p, too) => { let n = 0, most = 0; for (let i = 0; i < p.length; i += 4) { let d = 0, s = 0, k = 0; for (let c = 0; c < 3; c++) { d = Math.max(d, Math.abs(p[i + c] - was[i + c])); s = Math.max(s, Math.abs(again[i + c] - was[i + c])); if (too) k = Math.max(k, Math.abs(too[i + c] - was[i + c])) } if (too) d = Math.min(d, k); if (d > 2 && !s) { n++; most = Math.max(most, d) } } return [n, most] }
        const m = count(now, bare); /* a work or a stone may grow finer meanwhile: only what the mirror itself changes counts */ return { got, would, miss: m, matters: count(bare)[0], url: m[0] ? url : null, urlWas: m[0] ? urlWas : null } }, x, y, w, k)
      views++; if (!r.would) continue
      if (!r.got) spared++; if (r.got && !r.matters) idle++
      if (r.miss[0]) { wrong++; fs.writeFileSync(`${out}/${tier}-${z.id}-${k * 30}-now.jpg`, jpeg(r.url)); fs.writeFileSync(`${out}/${tier}-${z.id}-${k * 30}-always.jpg`, jpeg(r.urlWas)) }
      console.log(`${tier} ${z.id} ${k * 30}: would mirror ${r.would}, mirrors ${r.got || 'nothing'}; its mirror changes ${r.matters} points${r.got && !r.matters ? ' (drawn for nothing)' : ''}${r.miss[0] ? `; MISSED ${r.miss[0]} points by ${r.miss[1]}` : ''}`) } }
  console.log(`${tier}: ${views} views, ${spared} spared a mirror, ${idle} mirrored for nothing, ${wrong} missed`); if (wrong) process.exitCode = 1
} finally { await close() }
