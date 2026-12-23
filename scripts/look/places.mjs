/**
 * What light by the point, the walls drawn first and works left out behind stone cost or save in every room, by turns on one machine.
 *   npx tsx scripts/look/places.mjs <out folder> <tier> [rooms]
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [out = 'out', tier = 'medium', some] = process.argv.slice(2), { page, close } = await open(tier), report = {}; fs.mkdirSync(out, { recursive: true })
try {
  await page.setViewport({ width: 1536, height: 864, deviceScaleFactor: 1.25 }); await page.evaluate(() => { S.e.scale = 1; S.e.resize() })
  await page.evaluate(() => {
    const e = S.e, g = e.gl.getContext(), px = new Uint8Array(4), plain = new Map()
    const walls = () => e.chunks.flatMap((c) => c.mesh.children), W = (window.W = { off: null })
    // the same stone in the light of its corners, as it was before
    const old = (m) => { if (!/#define MAPPED 1/.test(m.fragmentShader)) return null; if (!plain.has(m)) { const x = m.clone(); x.uniforms = m.uniforms; for (const k of ['vertexShader', 'fragmentShader']) x[k] = m[k].replace('#define MAPPED 1', '#define MAPPED 0').replace('#define SHEETS 1', '#define SHEETS 0'); plain.set(m, x) } return plain.get(m) }
    const first = (v) => { for (const l of e.lits.values()) { if (v) delete l.show; else { const show = l.show; l.show = function (...a) { show.apply(this, a); this.first.visible = false } } } }
    const word = { corners: () => { const back = []; for (const m of walls()) { const x = old(m.material); if (x) { back.push([m, m.material]); m.material = x } } first(false); return () => { for (const [m, x] of back) m.material = x; first(true) } }, notFirst: () => { first(false); return () => first(true) }, allFine: () => { e.coarse = false; return () => (e.coarse = true) }, allWorks: () => { e.hidden.off = true; return () => (e.hidden.off = false) } }
    // the same steps with everything drawn and with the hidden left out, point by point
    W.walk = () => { const c = e.camera, p0 = c.position.clone(), q0 = c.quaternion.clone(), up = c.up.clone(), d = c.getWorldDirection(p0.clone()), X = g.drawingBufferWidth, Y = g.drawingBufferHeight; d.y = 0; d.normalize(); const steps = () => { const all = []; for (let k = 0; k < 24; k++) { c.position.copy(p0).addScaledVector(d, k * 0.12); c.quaternion.copy(q0).premultiply(q0.clone().setFromAxisAngle(up, 0.03 * k)); c.updateMatrixWorld(); e.frame(0); if (k % 3) continue; const a = new Uint8Array(X * Y * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X, Y, g.RGBA, g.UNSIGNED_BYTE, a); all.push(a) } return all }
      const go = (off) => { e.hidden.off = off; const x = steps(); e.hidden.off = false; return x }; go(false); const a = go(false), b = go(true), z = go(true), far = (a, b) => { let some = 0, most = 0; a.forEach((x, k) => { for (let i = 0; i < x.length; i++) { const m = Math.abs(x[i] - b[k][i]); if (m) some++; if (m > most) most = m } }); return [some, most] }; c.position.copy(p0); c.quaternion.copy(q0); c.updateMatrixWorld(); return { hidden: far(a, b), twice: far(b, z) } }
    W.use = (n) => { W.off?.(); W.off = word[n]?.() ?? null }
    W.time = (n) => { const t = []; let left = 0; for (let k = 0; k < n + 2; k++) { const a = performance.now(); e.frame(1 / 60); left = Math.max(left, e.hidden.count); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); if (k > 1) t.push(performance.now() - a) } t.sort((a, b) => a - b); return [t[t.length >> 1], left] }
  })
  for (const z of P.ZONES) { if (some && !some.split(',').includes(z.id)) continue
    for (const turn of [0, 120]) { const [x, zz, yaw] = z.arrive, a = ((yaw + turn) * Math.PI) / 180, y = (z.floor ?? 0) + P.EYE; await stand(page, 'day', [x, y, zz], [x + Math.sin(a) * 10, y + 0.6, zz - Math.cos(a) * 10])
      const all = ['base', 'corners', 'notFirst', 'allWorks', 'allFine'], t = Object.fromEntries(all.map((k) => [k, []])); let left = 0; for (const n of all) await page.evaluate((n) => { W.use(n); for (let k = 0; k < 4; k++) S.e.frame(1 / 60); W.use('base') }, n)
      for (let r = 0; r < 8; r++) for (const n of all.slice(1)) { const [a, b, k] = await page.evaluate((n, r) => { const go = (n) => { W.use(n); const x = W.time(5); W.use('base'); return x }, two = r & 1 ? [go(n), go('base')].reverse() : [go('base'), go(n)]; return [two[0][0], two[1][0], two[0][1]] }, n, r); left = Math.max(left, k); t.base.push(a); t[n].push(b - a) }
      const mid = (q) => +q.sort((x, w) => x - w)[q.length >> 1].toFixed(2), R = (report[`${z.id} ${turn}`] = { ...Object.fromEntries(all.map((k) => [k, mid(t[k])])), worksLeftOut: left, walk: await page.evaluate(() => W.walk()) }); console.log(tier, z.id, turn, JSON.stringify(R)) } }
} finally { fs.writeFileSync(path.join(out, `places-${tier}.json`), JSON.stringify(report, null, 1)); await close() }
