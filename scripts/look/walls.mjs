/**
 * Where what is left out behind walls (sight.mjs) changes the picture: the picture with it, without it, and where the two differ.
 *   npx tsx scripts/look/walls.mjs <out folder> <tier> x,y,z,turned ...
 */
import fs from 'node:fs'
import path from 'node:path'
import { jpeg, open } from './browser.mjs'
const [out = 'out', tier = 'low', ...at] = process.argv.slice(2), { page, close } = await open(tier); fs.mkdirSync(out, { recursive: true }); await page.setViewport({ width: 960, height: 540, deviceScaleFactor: 1 })
try { for (const v of at) { const got = await page.evaluate(async (x, y, z, turn) => {
  const { e } = S; e.scale = 1; e.resize(); e.setHour('day'); e.mix = 0.999; e.visitor.update = () => {}; e.film.update = () => {}; const a = (turn * Math.PI) / 180; e.camera.position.set(x, y, z); e.camera.up.set(0, 1, 0); e.camera.lookAt(x + Math.sin(a) * 10, y, z - Math.cos(a) * 10); e.camera.updateMatrixWorld(); e.frame(0.1)
  for (let k = 0; k < 6000; k++) { e.stream(); if (k % 20 === 19) e.frame(0); await new Promise((r) => setTimeout(r, 40)); if (k > 25 && !e.busy && !e.lacking(S.get().zone)) break } for (let k = 0; k < 3; k++) e.frame(1 / 60)
  const g = e.gl.getContext(), X = g.drawingBufferWidth, Y = g.drawingBufferHeight, take = () => { e.mirrored = null; e.frame(0); const p = new Uint8Array(X * Y * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X, Y, g.RGBA, g.UNSIGNED_BYTE, p); return p }
  // each reason alone: the rooms, the patches, and whether two pictures of the same are the same
  const s = e.sight, may = s.may, patches = s.patches, pics = {}; pics.on = take(); pics.again = take(); s.patches = () => undefined; pics.rooms = take(); s.patches = patches; s.may = () => () => true; pics.patches = take(); s.may = may; e.walls = false; pics.off = take(); e.walls = true
  const d = pics.off, by = {}, shot = (p, q) => { const c = document.createElement('canvas'); c.width = X; c.height = Y; const x = c.getContext('2d'), m = x.createImageData(X, Y); for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { const a = ((Y - 1 - j) * X + i) * 4, b = (j * X + i) * 4; for (let k = 0; k < 3; k++) m.data[b + k] = q ? Math.min(255, Math.abs(p[a + k] - q[a + k]) * 20) : p[a + k]; m.data[b + 3] = 255 } x.putImageData(m, 0, 0); return c.toDataURL('image/jpeg', 0.9) }
  for (const [n, p] of Object.entries(pics)) { const h = [0, 0, 0]; let most = 0; for (let i = 0; i < p.length; i += 4) { const v = Math.abs(p[i] - d[i]) + Math.abs(p[i + 1] - d[i + 1]) + Math.abs(p[i + 2] - d[i + 2]); most = Math.max(most, v); if (v > 3) h[0]++; if (v > 12) h[1]++; if (v > 48) h[2]++ } by[n] = `${h.join('/')} most ${most}` }
  return { zone: S.get().zone, by, on: shot(pics.on), off: shot(d), diff: shot(pics.on, d) } }, ...v.split(',').map(Number))
  console.log(v, got.zone, JSON.stringify(got.by)); for (const k of ['on', 'off', 'diff']) fs.writeFileSync(path.join(out, `walls-${tier}-${v}-${k}.jpg`), jpeg(got[k])) } } finally { await close() }
