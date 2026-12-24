/**
 * The pictures drawn once onto a room's chart (src/stone/engine/charted.ts) against the sum at every point, in one browser: how far a picture differs, how long the drawing takes, and what it weighs.
 *   npx tsx scripts/look/charted.mjs <folder> <tier> [x,y,z,X,Y,Z:hour[:rain] …]
 */
import fs from 'node:fs'
import path from 'node:path'
import { jpeg, open, stand } from './browser.mjs'
const [out = 'out', tier = 'medium', ...views] = process.argv.slice(2), { page, close } = await open(tier); fs.mkdirSync(out, { recursive: true }); let bad = 0
try {
  for (const v of views) {
    const [at, hour, air = ''] = v.split(':'), n = at.split(',').map(Number), name = v.replaceAll(':', '-'), kept = await stand(page, hour, n.slice(0, 3), n.slice(3), air)
    const r = await page.evaluate(() => { const { e } = S, g = e.gl.getContext(), X = g.drawingBufferWidth, Y = g.drawingBufferHeight, take = () => { e.mirrored = null; e.frame(0); const p = new Uint8Array(X * Y * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X, Y, g.RGBA, g.UNSIGNED_BYTE, p); return p }
      const made = (window.made ??= new Map()), swaps = []; const add = (o) => o.traverse((m) => { const f = m.isMesh && m.material.fragmentShader; if (f?.includes('#define MAPPED 1') && f.includes('textureLod(uRained,vLit,0.).r')) swaps.push(m) }); for (const c of e.chunks) add(c.mesh); for (const l of e.lits.values()) add(l.group)
      take(); const a = take(), a2 = take(), was = swaps.map((m) => m.material); for (const m of swaps) { const o = m.material; let x = made.get(o); if (!x) { x = o.clone(); x.uniforms = o.uniforms; x.fragmentShader = o.fragmentShader.replace('textureLod(uRained,vLit,0.).r', 'rained(w,n)'); made.set(o, x) } m.material = x } take(); const b = take(), pic = e.canvas.toDataURL('image/jpeg', 0.9); swaps.forEach((m, i) => (m.material = was[i]))
      const N = X * Y, d = new Uint8Array(N), hist = new Array(256).fill(0); let sum = 0, own = 0; for (let i = 0; i < N; i++) { const j = i * 4, q = (p, r) => Math.max(Math.abs(p[j] - r[j]), Math.abs(p[j + 1] - r[j + 1]), Math.abs(p[j + 2] - r[j + 2])); if (q(a, a2)) { own++; continue } d[i] = q(a, b); hist[d[i]]++; sum += d[i] }
      let most = 0, where = 0, patches = 0; const seen = new Uint8Array(N); for (let i = 0; i < N; i++) { if (d[i] <= 8 || seen[i]) continue; let k = 0; const st = [i]; seen[i] = 1; while (st.length) { const c = st.pop(); k++; const cx = c % X; for (const t of [cx ? c - 1 : -1, cx < X - 1 ? c + 1 : -1, c - X, c + X]) if (t >= 0 && t < N && d[t] > 8 && !seen[t]) { seen[t] = 1; st.push(t) } } if (k > 20) patches++; if (k > most) { most = k; where = i } }
      const within = hist.slice(0, 5).reduce((x, y) => x + y, 0) / (N - own); return { pic, middle: +(sum / (N - own)).toFixed(3), within: +(within * 100).toFixed(3), greatest: hist.findLastIndex((q) => q > 0), patch: most, patches, where: [where % X, Y - 1 - ((where / X) | 0)], swapped: swaps.length, own } })
    const { pic, ...said } = r, ok = said.swapped > 0 && said.middle < 1 && said.within >= 99.9 && said.patch <= 20; if (!ok) bad++; fs.writeFileSync(path.join(out, `${name}-chart.jpg`), jpeg(kept)); fs.writeFileSync(path.join(out, `${name}-sum.jpg`), jpeg(pic)); console.log(ok ? 'SAME' : 'DIFFERS', tier, v, JSON.stringify(said)) }
  const cost = await page.evaluate(async () => { const { e } = S, g = e.gl.getContext(), one = new Uint8Array(4), l = {}; for (const c of e.lits.values()) { if (!c.rain) continue; const done = () => { g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, one) }, t = []; let was; done(); await c.rain.draw(e.gl, async () => { done(); const now = performance.now(); if (was) t.push(+(now - was).toFixed(1)); was = performance.now() }, () => false); done(); t.push(+(performance.now() - was).toFixed(1)); l[c.id] = { chart: c.chart, MB: +(c.rain.bytes / 1e6).toFixed(1), ms: t } } return l })
  for (const [k, c] of Object.entries(cost)) console.log('DRAWN', tier, k, `${c.chart.join(' x ')}, ${c.MB} MB, greatest ${Math.max(...c.ms)} ms a picture, ${c.ms.length} pictures, ${c.ms.reduce((a, b) => a + b, 0).toFixed(0)} ms`, c.ms.join(' '))
} finally { await close() }
if (bad) { console.log(bad, 'views differ'); process.exitCode = 1 }
