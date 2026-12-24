/**
 * What it would save to leave rooms out where the table of what is seen from where (sight.ts) says that they cannot show: the time of a picture with everything drawn that lies in the lens, as the
 * museum does it, and without those rooms, by turns at twelve headings from where one arrives; and how many points that loses.
 *   npx tsx scripts/look/rules.mjs <file> <tier> [rooms] [turns]
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open } from './browser.mjs'
const [file = 'rules.json', tier = 'low', some = P.ZONES.map((z) => z.id).join(','), turns = '3'] = process.argv.slice(2), { page, close } = await open(tier), all = {}, mid = (l) => { const s = [...l].sort((a, b) => a - b); return +((s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2).toFixed(1) }
const NAMES = ['everything', 'table']
try {
  await page.evaluate((ids) => { const { e } = S, g = e.gl.getContext(), X = g.drawingBufferWidth, Y = g.drawingBufferHeight, px = new Uint8Array(4); e.sparing = false; e.setHour('day'); e.mix = 0.999; e.visitor.update = () => {}; e.film.update = () => {}; e.film.playing = false; e.scale = 1; e.resize(); e.frame(0.1)
    const show = e.show, less = function (...q) { show.apply(this, q); const l = e.seen(q[0]); for (const c of e.chunks) { const z = c.zone === 'pillars' ? 'hall' : c.zone.replace('+', ''); if (ids.includes(z) && !l.includes(z)) c.mesh.visible = false } for (const t of e.lits.values()) if (!l.includes(t.id)) t.group.visible = t.first.visible = false; for (const p of e.placed.values()) if (!l.includes(p.slot.zone)) p.root.visible = false }
    window.rule = (n) => { e.show = n ? less : show }
    window.time = () => { const t = []; for (let k = 0; k < 7; k++) { const a = performance.now(); e.mirrored = null; e.frame(0); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); if (k > 1) t.push(performance.now() - a) } return t.sort((a, b) => a - b)[2] }
    window.take = () => { e.mirrored = null; e.frame(0); const p = new Uint8Array(X * Y * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X, Y, g.RGBA, g.UNSIGNED_BYTE, p); return p } }, P.ZONES.map((z) => z.id))
  const until = async (every, most) => { for (const t = Date.now(); Date.now() - t < most; ) { const left = await page.evaluate(async (every) => { const { e } = S, t = performance.now(); let left = []; do { e.stream(); e.frame(0); await new Promise((r) => setTimeout(r, 12)); const l = e.lacking(S.get().zone); left = [...(e.busy ? ['busy'] : []), ...(every ? [...e.late.keys(), ...[...e.lits.values()].filter((q) => !q.ready).map((q) => q.id), ...[...e.placed.values()].filter((q) => !q.far).map(() => 'a work')] : l || e.cubeJobs.length ? ['here'] : [])] } while (left.length && performance.now() - t < 3000); return left }, every); if (!left.length) return } throw new Error('it never came to rest') }
  await until(true, 1500000); console.log(tier, 'everything stands')
  for (const id of some.split(',')) { const [x, w] = P.ZONES.find((z) => z.id === id).arrive, y = (P.ZONES.find((z) => z.id === id).floor ?? 0) + P.EYE, rows = []
    for (let k = 0; k < 12; k++) { await page.evaluate((x, y, w, a) => { const { e } = S; rule(0); e.camera.position.set(x, y, w); e.camera.up.set(0, 1, 0); e.camera.lookAt(x + Math.sin(a) * 10, y, w - Math.cos(a) * 10); e.camera.updateMatrixWorld(); e.frame(0) }, x, y, w, (k * Math.PI) / 6); await until(false, 120000)
      rows.push(await page.evaluate((turns) => { const { e } = S, ms = [[], []], million = [], lost = []; let whole; e.frame(1 / 60); for (let n = 0; n < 2; n++) { rule(n); const p = take(); million.push(+(e.stats.triangles / 1e6).toFixed(2)); if (!n) whole = p; let d = 0; for (let i = 0; i < p.length; i += 4) if (Math.max(Math.abs(p[i] - whole[i]), Math.abs(p[i + 1] - whole[i + 1]), Math.abs(p[i + 2] - whole[i + 2])) > 8) d++; lost.push(d) }
        for (let t = 0; t < turns; t++) for (const n of t & 1 ? [1, 0] : [0, 1]) { rule(n); e.frame(0); ms[n].push(time()) } rule(0); return { ms, million, lost } }, Number(turns))) }
    all[id] = rows; for (const [n, name] of NAMES.entries()) { const t = rows.map((r) => mid(r.ms[n])); console.log(`${tier} ${id.padEnd(9)} ${name.padEnd(11)} middle ${String(mid(t)).padStart(6)} ms, worst ${String(Math.max(...t)).padStart(6)}; ${mid(rows.map((r) => r.million[n]))} million faces, most ${Math.max(...rows.map((r) => r.million[n]))}; points lost ${rows.map((r) => r.lost[n]).join(' ')}`) } }
  // what the graphics chip holds when no room is ever put away
  console.log(tier, 'on the chip with every room standing:', JSON.stringify(await page.evaluate(() => ({ geometries: S.e.gl.info.memory.geometries, textures: S.e.gl.info.memory.textures }))))
} finally { fs.writeFileSync(file, JSON.stringify(all)); await close() }
