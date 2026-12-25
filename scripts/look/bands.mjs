/**
 * Whether light that goes to the chip in pieces is the light that went up in one, and sun maps without colours the same as with them, point for point in one browser; and on a walk the most that goes up in one picture, and the rooms that had to be put back at once because somebody looked into them already.
 *   npx tsx scripts/look/bands.mjs <file> <tier> <room:degrees,...> <room,room,... walked through>
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const COUNT = (soft) => {
  const G = WebGL2RenderingContext.prototype, C = (window.SENT = { packed: 0, plain: 0, lists: 0 }), wrap = (n, k, f) => { const was = G[n]; G[n] = function (...a) { C[k] += f(a) ?? 0; return was.apply(this, a) } }, big = (a) => a.findLast((q) => ArrayBuffer.isView(q))?.byteLength
  for (const n of ['compressedTexSubImage3D', 'compressedTexSubImage2D', 'compressedTexImage2D']) wrap(n, 'packed', big); for (const n of ['texSubImage3D', 'texSubImage2D', 'texImage2D']) wrap(n, 'plain', (a) => big(a) ?? (a.at(-1)?.width ? a.at(-1).width * a.at(-1).height * 4 : 0)); for (const n of ['bufferData', 'bufferSubData']) wrap(n, 'lists', big)
  if (soft) { for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'blitFramebuffer']) G[n] = () => {}; const ext = G.getExtension; G.getExtension = function (n) { const x = ext.call(this, n); if (n === 'WEBGL_multi_draw' && x) { x.multiDrawElementsWEBGL = () => {}; x.multiDrawArraysWEBGL = () => {} } return x } }
}
const [file = 'bands.json', tier = 'medium', views = '', walk = ''] = process.argv.slice(2), soft = !!process.env.SOFT, { page, close } = await open(tier, { before: `(${COUNT})(${soft})` }), all = { views: {} }; let bad = false
try {
  for (const v of views.split(',').filter(Boolean)) for (const hour of ['day', 'gold']) {
    const [id, deg = '0'] = v.split(':'), z = P.ZONES.find((q) => q.id === id), [x, w] = z.arrive, y = (z.floor ?? 0) + 1.65, a = (Number(deg) * Math.PI) / 180; await stand(page, hour, [x, y, w], [x + Math.sin(a) * 10, y, w - Math.cos(a) * 10])
    const r = await page.evaluate(async (id) => {
      const { e } = S, gl = e.gl, g = gl.getContext(), rest = () => new Promise((s) => setTimeout(s, 12)), shot = () => { let d; for (let k = 0; k < 2; k++) { e.mirrored = null; e.frame(0); const w = g.drawingBufferWidth, h = g.drawingBufferHeight; d = new Uint8Array(w * h * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, d) } return d }, differ = (p, q) => { let n = 0, most = 0; for (let i = 0; i < p.length; i++) { const k = Math.abs(p[i] - q[i]); if (k) n++; if (k > most) most = k } return [n, most] }
      e.film.playing = false; for (let k = 0; k < 3000; k++) { e.stream(); e.frame(0); if (k > 200 && !e.busy) break; await rest() } while (g.getError());
      const l = e.lits.get(id), put = async (whole) => { l.rest(); if (!l.asleep) return false; if (whole) { l.base.source.dataReady = true; l.base.needsUpdate = true; gl.initTexture(l.base); l.asleep = false } else { let n = 0; while (l.rouse(gl)) { n++; await rest() } pictures = n + 1 } return true }; let pictures = 0
      if (!(await put(true))) return { none: true }; const one = shot(), again = shot(); await put(false); const pieces = shot(); await put(false); l.rest(); l.rouse(gl); l.wake(gl); const hurried = shot()
      const was = e.plain; e.plain = () => {}; e.sunMaps(); const coloured = shot(); delete e.plain; if (Object.hasOwn(e, 'plain')) e.plain = was; e.sunMaps(); const plain = shot()
      return { pictures, 'the same twice': differ(one, again), 'in pieces': differ(one, pieces), 'in pieces and then at once': differ(one, hurried), 'sun maps without colours': differ(coloured, plain), painted: one.reduce((n, q, i) => n + (i % 4 !== 3 && q > 8 ? 1 : 0), 0) / (one.length * 0.75), wrong: g.getError(), lost: g.isContextLost() }
    }, id)
    all.views[`${v} ${hour}`] = r; const base = r['the same twice']; if (r.none || r.wrong || r.lost || !(r.painted > 0.05) || ['in pieces', 'in pieces and then at once', 'sun maps without colours'].some((k) => r[k][0] > base[0] * 2 + 20 || r[k][1] > Math.max(2, base[1]))) bad = true; console.log(tier, v, hour, JSON.stringify(r))
  }
  if (walk) {
    const at = walk.split(',').map((id) => P.ZONES.find((q) => q.id === id)).map((z) => [...z.arrive, z.floor ?? 0]); await stand(page, 'day', [at[0][0], at[0][2] + 1.65, at[0][1]], [at[1][0], at[1][2] + 1.65, at[1][1]])
    all.walk = await page.evaluate(async (at, soft) => {
      const { e, get } = S, { x: X, z: Z, y: Y, from, to } = e.sight.laid(), near = ([x, z, y]) => { let b = 0, d = 1e9; for (let k = 0; k < X.length; k++) { const q = Math.hypot(X[k] + 0.5 - x, Z[k] + 0.5 - z) + 2 * Math.abs(Y[k] - y); if (q < d) { d = q; b = k } } return b }, path = []
      for (let i = 0; i + 1 < at.length; i++) { const s = near(at[i]), t = near(at[i + 1]), back = new Int32Array(X.length).fill(-1), row = [t]; back[t] = t; for (let k = 0; k < row.length && back[s] < 0; k++) for (let n = from[row[k]]; n < from[row[k] + 1]; n++) if (back[to[n]] < 0) { back[to[n]] = row[k]; row.push(to[n]) } if (back[s] < 0) { path.push(null); continue } for (let k = s; k !== t; k = back[k]) path.push(k) }
      const gaps = path.filter((q) => q === null).length, way = path.filter((q) => q !== null), rows = [], forced = [], turns = {}; e.film.playing = false; for (const l of e.lits.values()) { const w = l.wake; l.wake = function (gl) { if (this.asleep) forced.push([this.id, get().zone]); return w.call(this, gl) }; let was = l.asleep; Object.defineProperty(l, 'asleep', { get: () => was, set: (v) => { if (v !== was) (turns[l.id] ??= [0, 0])[v ? 0 : 1]++; was = v } }) }
      let t = performance.now(), went = 0; const pace = 1.6; for (let k = 0; k < 60000; k++) { await new Promise((s) => setTimeout(s, soft ? 10 : 0)); const now = performance.now(); went += Math.min(0.1, (now - t) / 1000) * pace; t = now; const i = Math.floor(went); if (i + 1 >= way.length) break; const f = went - i, a = way[i], b = way[i + 1], x = X[a] + 0.5 + (X[b] - X[a]) * f, z = Z[a] + 0.5 + (Z[b] - Z[a]) * f, y = Y[a] + (Y[b] - Y[a]) * f + 1.65, c = way[Math.min(way.length - 1, i + 6)]
        e.camera.position.set(x, y, z); e.camera.lookAt(X[c] + 0.5 + 1e-3, y, Z[c] + 0.5); e.camera.updateMatrixWorld(); Object.assign(SENT, { packed: 0, plain: 0, lists: 0 }); const s = performance.now(); e.stream(); e.frame(1 / 60); rows.push([SENT.packed, SENT.plain, SENT.lists, performance.now() - s, i, get().zone]) }
      const top = (c) => [...rows].sort((p, q) => q[c] - p[c]).slice(0, 5).map((q) => `${(q[c] / (c === 3 ? 1 : 1e6)).toFixed(1)} at ${q[4]} m in ${q[5]}`); return { metres: way.length, gaps, pictures: rows.length, 'most packed, MB': top(0), 'most plain, MB': top(1), 'most lists, MB': top(2), 'longest, ms': top(3), forced, turns }
    }, at, soft).catch((x) => ({ error: String(x) }))
    console.log(JSON.stringify(all.walk, null, 1)); if (all.walk.error || all.walk.gaps || !(all.walk.pictures > 100)) bad = true
  }
} finally { fs.writeFileSync(file, JSON.stringify(all)); await close() }
if (bad) process.exitCode = 1
