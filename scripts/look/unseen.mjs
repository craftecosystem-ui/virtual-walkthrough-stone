/**
 * Whether anything a visitor can see is left out because the plan's own list (P.SEES, P.OPENINGS) does not name the room: from places drawn by lot over all floors, the stairs and the
 * rails besides, looking anywhere, standing, stooping or at the top of a jump. Every picture is compared with the one in which every room of the museum is drawn.
 *   npx tsx scripts/look/unseen.mjs <out folder> <tier> [how many] [seed]
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { jpeg, open } from './browser.mjs'
const [out = 'out', tier = 'low', many = '1200', seed = '20261224'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true })
let s = Number(seed); const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const kinds = { anywhere: 0.55, rail: 0.2, stair: 0.15, 'look-out': 0.1 }, at = []
for (const [kind, part] of Object.entries(kinds)) for (let n = Math.round(Number(many) * part), tries = 0; n > 0 && tries < 4e6; tries++) {
  const { x0, x1, z0, z1 } = P.REACH, L = P.LOOKOUT, high = kind === 'look-out', x = high ? P.RIM.x0 + rnd() * (P.RIM.x1 - P.RIM.x0) : x0 + rnd() * (x1 - x0), z = high ? L.z + rnd() * (P.RIM.z1 - L.z) : z0 + rnd() * (z1 - z0), ys = P.floorsAt(x, z), y = ys[Math.floor(rnd() * ys.length)]
  if (y === undefined || !P.walkable(x, z, y) || (high && y < P.RIM.y - 1)) continue
  const near = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => [x + Math.sin((k * Math.PI) / 4) * 0.6, z + Math.cos((k * Math.PI) / 4) * 0.6])
  if (kind === 'rail' && !(near.some(([u, w]) => !P.walkable(u, w, y)) && y > 2)) continue
  if (kind === 'stair' && !near.some(([u, w]) => { const g = P.groundY(u, w, y); return Math.abs(g - y) > 0.12 && Math.abs(g - y) < 1 })) continue
  const h = rnd(), up = h < 0.6 ? P.EYE : h < 0.8 ? 1.15 + rnd() * 0.5 : P.EYE + rnd() * 0.95; at.push({ kind, x, y: y + up, z, zone: P.zoneIn(x, y + up, z), up, turn: rnd() * 360, pitch: (rnd() - 0.5) * 80 }); n-- }
at.sort((a, b) => (a.zone < b.zone ? -1 : a.zone > b.zone ? 1 : a.x - b.x)); const { page, close } = await open(tier), bad = []
try {
  await page.evaluate((ids) => { const { e } = S; window.ZONES = ids; e.sparing = false; e.setHour('day'); e.mix = 0.999; e.visitor.update = () => {}; e.film.update = () => {}; e.film.playing = false; e.scale = 1; e.resize(); e.frame(0.1)
    const g = e.gl.getContext(), X = g.drawingBufferWidth, Y = g.drawingBufferHeight, one = new Uint8Array(4); window.take = (n = X * Y * 4) => { e.mirrored = null; e.frame(0); const p = n > 4 ? new Uint8Array(n) : one; if (n > 4) { g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X, Y, g.RGBA, g.UNSIGNED_BYTE, p) } else g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, p); return p }
    window.shot = (p) => { const c = document.createElement('canvas'); c.width = X; c.height = Y; const x = c.getContext('2d'), m = x.createImageData(X, Y); for (let j = 0; j < Y; j++) m.data.set(p.subarray((Y - 1 - j) * X * 4, (Y - j) * X * 4), j * X * 4); for (let i = 3; i < m.data.length; i += 4) m.data[i] = 255; x.putImageData(m, 0, 0); return c.toDataURL('image/jpeg', 0.92) } }, P.ZONES.map((z) => z.id))
  await page.evaluate(async () => { const { e } = S; for (let k = 0; k < 40000; k++) { e.stream(); if (k % 20 === 0) e.frame(0); if (!e.busy && !e.late.size && [...e.lits.values()].every((l) => l.ready) && [...e.placed.values()].every((q) => q.far)) break; await new Promise((r) => setTimeout(r, 12)) } if (e.late.size) throw new Error('rooms are missing: ' + [...e.late.keys()].join()) }) // every room stands before anything is compared
  for (const [i, v] of at.entries()) { const got = await page.evaluate(async (v) => { const { e } = S, a = (v.turn * Math.PI) / 180, b = (v.pitch * Math.PI) / 180, c = e.camera; c.position.set(v.x, v.y, v.z); c.up.set(0, 1, 0); c.lookAt(v.x + Math.sin(a) * Math.cos(b) * 10, v.y + Math.sin(b) * 10, v.z - Math.cos(a) * Math.cos(b) * 10); c.updateMatrixWorld()
      for (let k = 0; k < 6000; k++) { e.stream(); e.frame(0); if (k > 2 && !e.busy && !e.cubeJobs.length && !e.lacking(S.get().zone)) break; await new Promise((r) => setTimeout(r, 12)) } e.frame(1 / 60); e.frame(0)
      const on = take(), list = e.sighted, narrow = e.narrow, sky = e.chunks.filter((q) => q.zone === 'terrain'), show = e.show; e.sighted = () => ZONES; e.narrow = false; e.show = function (...q) { show.apply(this, q); for (const t of sky) t.mesh.visible = true }; take(); const off = take(), again = take(); e.sighted = list; e.narrow = narrow; e.show = show; take(); let lost = 0, most = 0, own = 0; for (let p = 0; p < on.length; p += 4) { let d = 0, q = 0; for (let k = 0; k < 3; k++) { d = Math.max(d, Math.abs(on[p + k] - off[p + k])); q = Math.max(q, Math.abs(again[p + k] - off[p + k])) } if (q > 0) own++; else { if (d > 8) lost++; if (d > most) most = d } }
      return { zone: S.get().zone, lost, most, own, pics: lost > 0 ? [shot(on), shot(off)] : null } }, v)
    if (got.lost) bad.push({ ...v, ...got }); if (i % 200 === 199) console.log(tier, i + 1, 'of', at.length, 'views;', bad.length, 'differ') }
  bad.sort((a, b) => b.lost - a.lost); console.log(tier, `${at.length} views by lot (seed ${seed}); something lost by more than 8 of 255: ${bad.length}; by more than 12 points: ${bad.filter((b) => b.lost > 12).length}`)
  for (const [i, b] of bad.entries()) { if (i < 12) b.pics.forEach((p, k) => fs.writeFileSync(path.join(out, `unseen-${tier}-${i}${k ? '-all' : ''}.jpg`), jpeg(p))); if (i < 60) console.log('  LOST', b.kind, b.zone, [b.x, b.y, b.z].map((n) => n.toFixed(2)).join(','), 'turned', b.turn.toFixed(0), 'pitch', b.pitch.toFixed(0), `${b.lost} points, most ${b.most} (${b.own} of their own)`) }
  if (bad.length) process.exitCode = 1
} finally { fs.writeFileSync(path.join(out, `unseen-${tier}.json`), JSON.stringify({ bad: bad.map(({ pics, ...b }) => b)})); await close() }
