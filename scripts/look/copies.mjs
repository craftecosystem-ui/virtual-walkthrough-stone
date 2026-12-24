/**
 * One copy of the picture for all the water in it (Water.once), against a copy for each that lies over another: how many copies, what is saved, and whether one sees it.
 * From where one arrives in each room, and from places round every pool, near and far, looking across it; the same ripple in both pictures, and a third picture to tell what differs by itself.
 *   npx tsx scripts/look/copies.mjs <out folder> <tier> [turns]
 * Ends with 1 if in any view more than 12 points differ by more than 8 of 255.
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { jpeg, open, stand } from './browser.mjs'
const [out = 'copies', tier = 'low', turns = '9'] = process.argv.slice(2), at = []; fs.mkdirSync(out, { recursive: true })
for (const z of P.ZONES) { const [x, w] = z.arrive, y = (z.floor ?? 0) + P.EYE; for (let k = 0; k < 6; k++) at.push({ id: `${z.id} ${k * 60}`, p: [x, y, w], l: [x + Math.sin((k * Math.PI) / 3) * 10, y, w - Math.cos((k * Math.PI) / 3) * 10] }) }
for (const q of P.POOLS) for (const far of [1.04, 1.5, 2.4]) for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4, x = q.x + Math.sin(a) * (q.half * far + 0.4), z = q.z - Math.cos(a) * (q.half * far + 0.4), y = P.floorsAt(x, z).filter((v) => v > q.y - 0.5 && v < q.y + 6 && P.walkable(x, z, v))[0]; if (y !== undefined) at.push({ id: `${q.id} ${far} ${k * 45}`, p: [x, y + P.EYE, z], l: [q.x, q.y, q.z] }) }
const { page, close } = await open(tier), all = []; let bad = 0
try {
  await page.evaluate(() => { const { e } = S, g = e.gl.getContext(), X = g.drawingBufferWidth, Y = g.drawingBufferHeight, one = new Uint8Array(4), blit = g.blitFramebuffer; let n = 0; g.blitFramebuffer = function (...a) { n++; return blit.apply(this, a) }
    const frame = (on) => { e.wet.once = on; e.mirrored = null; e.frame(0) }, done = () => { g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, one) }, count = (on) => { n = 0; frame(on); return n }
    const take = (on) => { frame(on); const p = new Uint8Array(X * Y * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X, Y, g.RGBA, g.UNSIGNED_BYTE, p); return p }, time = (on) => { frame(on); done(); const t = []; for (let k = 0; k < 3; k++) { const a = performance.now(); frame(on); done(); t.push(performance.now() - a) } return t.sort((a, b) => a - b)[1] }
    const shot = (p) => { const c = document.createElement('canvas'); c.width = X; c.height = Y; const x = c.getContext('2d'), m = x.createImageData(X, Y); for (let j = 0; j < Y; j++) m.data.set(p.subarray((Y - 1 - j) * X * 4, (Y - j) * X * 4), j * X * 4); for (let i = 3; i < m.data.length; i += 4) m.data[i] = 255; x.putImageData(m, 0, 0); return c.toDataURL('image/jpeg', 0.92) }
    window.go = async (turns) => { const many = count(false), few = count(true); if (many === few) return { many, few }; const was = take(false), now = take(true), again = take(false); let seen = 0, most = 0, own = 0
      for (let i = 0; i < was.length; i += 4) { let d = 0, q = 0; for (let k = 0; k < 3; k++) { d = Math.max(d, Math.abs(now[i + k] - was[i + k])); q = Math.max(q, Math.abs(again[i + k] - was[i + k])) } if (q > 2) own++; else { if (d > 8) seen++; if (d > most) most = d } }
      const l = [], ms = []; for (let r = 0; r < turns; r++) { const a = time(false), t = time(true), b = time(false); ms.push(a); l.push((a + b) / 2 - t); await new Promise((k) => setTimeout(k)) } const q = (v, k) => +[...v].sort((a, b) => a - b)[Math.floor(k * (v.length - 1))].toFixed(2)
      return { many, few, seen, most, own, ms: q(ms, 0.5), saves: [q(l, 0.25), q(l, 0.5), q(l, 0.75)], pics: seen > 12 ? [shot(was), shot(now)] : null } } })
  for (const v of at) { await stand(page, 'day', v.p, v.l); const { pics, ...r } = await page.evaluate((n) => { S.e.film.playing = false; return go(n) }, Number(turns)); all.push({ ...v, ...r }); if (r.many === r.few) continue
    if (r.seen > 12) { bad++; pics.forEach((p, k) => fs.writeFileSync(path.join(out, `${tier}-${v.id.replaceAll(' ', '-')}${k ? '-once' : ''}.jpg`), jpeg(p))) }
    console.log(`${tier} ${v.id.padEnd(20)} copies ${r.many} -> ${r.few}; ${r.ms} ms, saves ${r.saves.join(' / ')}; ${r.seen} points differ, by ${r.most} at most (${r.own} by themselves)${r.seen > 12 ? '  SEEN' : ''}`) }
  console.log(`${tier}: ${at.length} views, ${all.filter((r) => r.many !== r.few).length} with fewer copies, ${bad} in which one could see it`); if (bad) process.exitCode = 1
} finally { fs.writeFileSync(path.join(out, `copies-${tier}.json`), JSON.stringify(all, null, 1)); await close() }
