/**
 * Runs to and fro between two rooms ten times, as fast as a visitor can, and tells whether anything was not there when it came into sight, how long the
 * pictures took and what the graphics chip held; then the same once more with nothing ever taken off the chip.
 *   npx tsx scripts/look/fro.mjs <file> <tier> [a-b,c-d …]
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
import { HOOK } from './chip-hook.mjs'
const [file = 'fro.json', tier = 'low', some = 'hall-stepwell,ring-marble,marble-lotus,cleft-hall,nave-quarry,stepwell-star,colossus-dawn,bazaar-ring'] = process.argv.slice(2), L = P.LAYOUT, zone = new Map(L.rooms.map((r) => [r.id, r.zone]))
/** Over the thresholds from one room to another. */
const way = (a, b) => { const at = (z) => P.ZONES.find((q) => q.id === z).arrive, open = [{ p: [at(a)], room: L.rooms.find((r) => r.zone === a).id, len: 0 }], seen = new Set(); while (open.length) { open.sort((x, y) => x.len - y.len); const o = open.shift(); if (zone.get(o.room) === b) return [...o.p, at(b)]; const k = o.p.at(-1).join() + o.room; if (seen.has(k)) continue; seen.add(k); for (const d of L.doors) for (const [x, y] of [[d.a, d.b], [d.b, d.a]]) if (x === o.room && zone.has(y)) open.push({ p: [...o.p, d.p, d.q], room: y, len: o.len + Math.hypot(d.p[0] - o.p.at(-1)[0], d.p[1] - o.p.at(-1)[1]) }) } throw new Error(`no way from ${a} to ${b}`) }
const { page, close } = await open(tier, { before: HOOK }), all = {}
try {
  for (const pair of some.split(',')) for (const sparing of [true, false]) { const [a, b] = pair.split('-'), w = way(a, b), pts = []; let y = P.ZONES.find((q) => q.id === a).floor ?? 0; for (let k = 1; k < w.length; k++) { const n = Math.max(1, Math.round(Math.hypot(w[k][0] - w[k - 1][0], w[k][1] - w[k - 1][1]) / 0.25)); for (let i = 0; i < n; i++) { const x = w[k - 1][0] + ((w[k][0] - w[k - 1][0]) * i) / n, z = w[k - 1][1] + ((w[k][1] - w[k - 1][1]) * i) / n; y = P.groundY(x, z, y); pts.push([x, y + P.EYE, z]) } }
    await stand(page, 'day', pts[0], pts[4]); const r = await page.evaluate(async (pts, sparing) => { const { e } = S, M = window.MEM, mb = () => Math.round((M.tex + M.comp + M.buf + M.rb) / 1e6); e.sparing = sparing; e.film.playing = false; let at = 0, way = 1, turns = 0, last = 0, missing = 0, dark = 0; const ms = [], held = [], what = new Set(), c = e.camera
      let over = false; const start = performance.now(); await new Promise((done) => { e.visitor.update = (dt) => { const now = performance.now(); if (last) ms.push(now - last); last = now; at += way * Math.min(dt, 0.1) * 5.9 * 4; if (at >= pts.length - 1 || at <= 0) { at = Math.max(0, Math.min(pts.length - 1, at)); way = -way; turns++ } const p = pts[Math.round(at)], q = pts[Math.max(0, Math.min(pts.length - 1, Math.round(at) + way * 6))]; c.position.set(...p); e.visitor.pos.set(p[0], p[1] - 1.66, p[2]); c.lookAt(q[0], p[1], q[2] + 1e-4); c.updateMatrixWorld(); const z = S.get().zone
        if (e.lacking(z) || e.bare(z)) { missing++; what.add(z) } if (e.post.shut < 0.5) dark++; if (ms.length % 30 === 0) held.push(mb()); if (turns >= 20 || now - start > 240000) { e.visitor.update = () => {}; over = true; done() } }; const loop = () => { if (over) return; e.frame(); requestAnimationFrame(loop) }; loop() })
      const s = [...ms].sort((a, b) => a - b), q = (k) => +s[Math.floor(k * (s.length - 1))].toFixed(1); return { sparing, turns, pictures: ms.length, missing, dark, where: [...what].join(' '), middle: q(0.5), slow95: q(0.95), slow99: q(0.99), worst: q(1), over50: ms.filter((t) => t > 50).length, held: [Math.min(...held), Math.max(...held)] } }, pts, sparing); (all[pair] ??= []).push(r); console.log(tier, pair.padEnd(16), JSON.stringify(r)) }
} finally { fs.writeFileSync(file, JSON.stringify(all, null, 1)); await close() }
if (Object.values(all).some(([r]) => r.missing || r.dark)) process.exitCode = 1
