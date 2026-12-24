/**
 * Whether the table names every pool that shows (sight.pools, from scripts/world/above.mjs): from places drawn by lot over all floors, half of them where the table's answer changes from one metre to
 * the next, looking anywhere, each picture is drawn with all sheets of water and without those that
 * the table does not name there. Where a point differs one of them shows: then each by itself. The table must name it within three metres (the engine's own question); that very square metre alone is told as well.
 *   npx tsx scripts/look/shows.mjs <out folder> [how many, 300] [seed]
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { table } from '../world/fetched.mjs'
import { open } from './browser.mjs'
const [out = 'out', many = '300', seed = String(Date.now() % 1e9)] = process.argv.slice(2), sight = table(); fs.mkdirSync(out, { recursive: true })
let s = Number(seed); const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const says = (x, y, z, m) => { const l = sight.pools(x, y, z, m); return l && [...l].sort().join() }, at = []; if (!says(0.5, P.EYE, 33.5, 3)) throw new Error('this table says nothing of pools')
for (let tries = 0; at.length < Number(many) && tries < 4e6; tries++) { const x = P.REACH.x0 + rnd() * (P.REACH.x1 - P.REACH.x0), z = P.REACH.z0 + rnd() * (P.REACH.z1 - P.REACH.z0), ys = P.floorsAt(x, z), f = ys[Math.floor(rnd() * ys.length)]; if (f === undefined || !P.walkable(x, z, f)) continue
  const y = f + [P.EYE, P.EYE, 0.6, 1.15, P.EYE + 0.95][Math.floor(rnd() * 5)], here = says(x, y, z, 0.5); if (here === undefined) continue
  if (at.length % 2 && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([i, j]) => { const l = says(x + i, y, z + j, 0.5); return l === undefined || l === here })) continue // beside a change
  // half of the looks go to a pool the table does not name here, the nearest ones first: that is where it could be wrong
  const not = P.POOLS.filter((p) => !here.split(',').includes(p.id)).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)), p = rnd() < 0.7 && not[Math.floor(rnd() ** 2 * Math.min(4, not.length))]; const a = rnd() * 6.2832; at.push({ eye: [x, y, z], to: p ? [p.x + (rnd() - 0.5) * p.half, p.y, p.z + (rnd() - 0.5) * p.half] : [x + Math.cos(a) * 10, y + (rnd() - 0.6) * 8, z + Math.sin(a) * 10] }) }
at.sort((a, b) => a.eye[2] - b.eye[2]); const { page, close } = await open('low'), bad = []; let wet = 0, named = 0; await page.setViewport({ width: 800, height: 450 })
try {
  await page.evaluate(() => { const { e } = S; e.sparing = false; e.setHour('day'); e.mix = 0.999; e.visitor.update = () => {}; e.film.update = () => {}; e.film.playing = false; e.scale = 1; e.resize(); e.frame(0.1); const g = e.gl.getContext(), X = g.drawingBufferWidth, Y = g.drawingBufferHeight
    window.take = () => { e.frame(0); const p = new Uint8Array(X * Y * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X, Y, g.RGBA, g.UNSIGNED_BYTE, p); return p } })
  for (let t = Date.now(); ; ) { const left = await page.evaluate(async () => { const { e } = S, t = performance.now(); let l; do { e.stream(); e.frame(0); await new Promise((r) => setTimeout(r, 12)); e.lacking(S.get().zone); l = [...(e.busy ? ['busy'] : []), ...e.late.keys(), ...[...e.lits.values()].filter((q) => !q.ready).map((q) => q.id), ...[...e.placed.values()].filter((q) => !q.far).map((q) => q.piece?.id ?? 'a work'), ...(e.cubeJobs.length ? ['mirrors'] : [])] } while (l.length && performance.now() - t < 3000); return l }); if (!left.length) break; if (Date.now() - t > 1500000) throw new Error('not every room came: ' + left.join()) }
  for (const [i, v] of at.entries()) {
    const here = [...sight.pools(...v.eye, 0.5)], round = sight.pools(...v.eye, 3); named += round.size; if (here.length) wet++
    const got = await page.evaluate((v, here) => { const { e } = S, c = e.camera; c.position.set(...v.eye); c.up.set(0, 1, 0); c.lookAt(...v.to); c.updateMatrixWorld(); for (let k = 0; k < 4; k++) { e.stream(); e.frame(0) } const l = [], name = (w) => (w.id === 'bowl' ? (w.mesh.position.x < 0 ? 'bowl-w' : 'bowl-e') : w.id), not = e.water.filter((w) => !here.includes(name(w))), with0 = take(), again = take()
      const without = (some) => { for (const w of some) w.mesh.material.visible = false; const p = take(); for (const w of some) w.mesh.material.visible = true; let n = 0; for (let q = 0; q < p.length; q += 4) if (with0[q] === again[q] && with0[q + 1] === again[q + 1] && with0[q + 2] === again[q + 2] && Math.max(Math.abs(p[q] - with0[q]), Math.abs(p[q + 1] - with0[q + 1]), Math.abs(p[q + 2] - with0[q + 2])) > 2) n++; return n }
      if (without(not)) for (const w of not) { const n = without([w]); if (n) l.push([name(w), n]) } return l }, v, here)
    for (const [id, n] of got) { bad.push({ ...v, id, n, near: !round.has(id) }); console.log(`  ${round.has(id) ? 'named only by the places round it' : 'MISSING'}: ${id}, ${n} points, from ${v.eye.map((q) => q.toFixed(2)).join(',')} to ${v.to.map((q) => q.toFixed(2)).join(',')}`) } if (i % 50 === 49) console.log(i + 1, 'of', at.length) }
  const lost = bad.filter((b) => b.near).length, plain = bad.filter((b) => b.near && b.n > 3).length; console.log(`${at.length} views by lot (seed ${seed}): from ${wet} the table names a pool; ${bad.length - lost} times only the places round it named it, ${lost} times nothing within three metres did, ${plain} of them with more than three points; ${(named / at.length).toFixed(1)} pools named a view`); if (plain) process.exitCode = 1
} finally { fs.writeFileSync(path.join(out, 'shows.json'), JSON.stringify(bad)); await close() }
