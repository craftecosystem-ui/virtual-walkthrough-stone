/**
 * The hollows' shade along edges: the picture as it was (the shade's own coarse points decided what belongs together) beside the picture as it is (the full picture's depth decides).
 *   npx tsx scripts/look/hollows.mjs <out folder> <tier>
 * Says how many points change, the largest patch over 8 of 255, and how many became darker by more than 40: a hair of black along an edge would show there.
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [out = 'hollows', tier = 'medium'] = process.argv.slice(2), { page, close } = await open(tier); fs.mkdirSync(out, { recursive: true })
const of = (id, deg) => { const z = P.ZONES.find((q) => q.id === id), a = (deg * Math.PI) / 180, y = (z.floor ?? 0) + P.EYE, [x, w] = z.arrive; return [`${id}-${deg}`, [x, y, w], [x + Math.sin(a) * 10, y, w - Math.cos(a) * 10]] }
try {
  for (const [name, at, to] of [['body', [100.7, 1.66, -20.07], [110.7, 1.66, -20.07]], of('hall', 0), of('court', 0), of('marble', 90), of('star', 0), of('workshop', 60), of('upper', 0), of('cleft', 358), of('dawn', 0)]) { await stand(page, 'day', at, to)
    const r = await page.evaluate(() => { const { e } = S, g = e.gl.getContext(), X = g.drawingBufferWidth, Y = g.drawingBufferHeight, q = e.post.m, now = q.final, was = now.clone(); e.film.playing = false; was.uniforms = now.uniforms
      const put = (a, b) => { if (!was.fragmentShader.includes(a)) throw new Error('not in the shader: ' + a); was.fragmentShader = was.fragmentShader.replace(a, b) }; put('float far=uZ.x/(texture(uD,v).r*2.-1.+uZ.y),w=0.', 'float far=texture(uA,v).g,w=0.')
      const take = () => { e.mirrored = null; e.frame(0); const p = new Uint8Array(X * Y * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X, Y, g.RGBA, g.UNSIGNED_BYTE, p); return p }, image = (p) => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = X; c.height = Y; const d = x.createImageData(X, Y); for (let y = 0; y < Y; y++) d.data.set(p.subarray((Y - 1 - y) * X * 4, (Y - y) * X * 4), y * X * 4); for (let i = 3; i < d.data.length; i += 4) d.data[i] = 255; x.putImageData(d, 0, 0); return c.toDataURL('image/png') }
      take(); const b = take(); q.final = was; const a = take(); q.final = now; const D = new Uint8Array(X * Y); let over4 = 0, dark = 0, sum = 0; for (let i = 0; i < D.length; i++) { const k = i * 4, d = Math.max(...[0, 1, 2].map((c) => Math.abs(a[k + c] - b[k + c]))); D[i] = d; sum += d; if (d > 4) over4++; if (a[k + 1] - b[k + 1] > 40) dark++ }
      let patch = 0; for (let i = 0; i < D.length; i++) if (D[i] > 8) { const st = [i]; D[i] = 0; let n = 0; while (st.length) { const j = st.pop(), x = j % X; n++; for (const o of [x ? j - 1 : -1, x < X - 1 ? j + 1 : -1, j - X, j + X]) if (o >= 0 && o < D.length && D[o] > 8) { D[o] = 0; st.push(o) } } patch = Math.max(patch, n) }
      return { middle: +(sum / D.length).toFixed(3), over4: +((100 * over4) / D.length).toFixed(3), patch, dark, broken: (e.gl.info.programs ?? []).filter((p) => p.diagnostics && !p.diagnostics.runnable).length, was: image(a), now: image(b) } })
    if (r.broken) throw new Error('a program does not compile'); for (const k of ['was', 'now']) { fs.writeFileSync(path.join(out, `${tier}-${name}-${k}.png`), Buffer.from(r[k].split(',')[1], 'base64')); delete r[k] } console.log(tier, name, JSON.stringify(r)) }
} finally { await close() }
