/**
 * The carved panels of the Gallery of Reliefs leave the graphics chip when it is far and are back before it shows: the same picture before and after, and on a walk no picture in which the gallery shows without them.
 *   npx tsx scripts/look/panels.mjs <file> <tier> [walk]
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [file = 'panels.json', tier = 'medium', only = ''] = process.argv.slice(2), { page, close } = await open(tier), all = {}, at = (id) => { const z = P.ZONES.find((q) => q.id === id), [x, w] = z.arrive, y = (z.floor ?? 0) + 1.65; return [[x, y, w], [x, y, w - 10]] }; let bad = false
try {
  if (!only) { await stand(page, 'day', ...at('frieze')); all.same = await page.evaluate(async () => {
    const { e } = S, g = e.gl.getContext(), rest = (ms) => new Promise((r) => setTimeout(r, ms)); e.film.playing = false; for (let k = 0; k < 4000; k++) { e.stream(); e.frame(0); if (k > 300 && !e.busy && e.carved && !e.cubeJobs.length) break; await rest(12) }
    const shot = () => { for (let k = 0; k < 2; k++) { e.mirrored = null; e.frame(0) } const d = new Uint8Array(g.drawingBufferWidth * g.drawingBufferHeight * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, g.drawingBufferWidth, g.drawingBufferHeight, g.RGBA, g.UNSIGNED_BYTE, d); return d }, differ = (p, q) => { let m = 0, most = 0; for (let i = 0; i < p.length; i++) { const k = Math.abs(p[i] - q[i]); if (k) m++; if (k > most) most = k } return [m, most] }
    const one = shot(), again = shot(), about = e.about, wide = [e.u.uPanel.value.image.width]; e.about = { ...about, stone: new Set(), stay: new Set() }; e.bared(); wide.push(e.u.uPanel.value.image.width); const bare = shot(); e.about = about; e.bared(); for (let k = 0; k < 2000 && !e.carved; k++) await rest(10); wide.push(e.u.uPanel.value.image.width); const back = shot()
    return { wide, 'the same twice': differ(one, again), 'without the panels': differ(one, bare), 'with them back': differ(one, back), wrong: g.getError(), lost: g.isContextLost() } })
    const q = all.same, base = q['the same twice']; bad = q.lost || !!q.wrong || q.wide.join() !== `${q.wide[0]},4,${q.wide[0]}` || q.wide[0] < 100 || q['without the panels'][0] < 1000 || q['with them back'][0] > base[0] * 2 + 40 || q['with them back'][1] > Math.max(4, base[1]) }
  await stand(page, 'day', ...at('court')); all.walk = await page.evaluate(async (at) => {
    const { e, get } = S, { x: X, z: Z, y: Y, from, to } = e.sight.laid(), near = ([x, y, z]) => { let b = 0, d = 1e9; for (let k = 0; k < X.length; k++) { const q = Math.hypot(X[k] + 0.5 - x, Z[k] + 0.5 - z) + 2 * Math.abs(Y[k] - y + 1.65); if (q < d) { d = q; b = k } } return b }, way = []
    for (let i = 0; i + 1 < at.length; i++) { const s = near(at[i]), t = near(at[i + 1]), back = new Int32Array(X.length).fill(-1), row = [t]; back[t] = t; for (let k = 0; k < row.length && back[s] < 0; k++) for (let n = from[row[k]]; n < from[row[k] + 1]; n++) if (back[to[n]] < 0) { back[to[n]] = row[k]; row.push(to[n]) } if (back[s] < 0) return { gap: i }; for (let k = s; k !== t; k = back[k]) way.push(k) }
    let t = performance.now(), went = 0, pictures = 0, without = 0, comes = 0, was = e.carved; const spots = new Set(); for (;;) { await new Promise((s) => setTimeout(s)); const now = performance.now(); went += Math.min(0.1, (now - t) / 1000) * 6; t = now; const i = Math.floor(went); if (i + 1 >= way.length) break; const a = way[i], c = way[Math.min(way.length - 1, i + 6)]; e.camera.position.set(X[a] + 0.5, Y[a] + 1.65, Z[a] + 0.5); e.camera.lookAt(X[c] + 0.501, Y[a] + 1.65, Z[c] + 0.5); e.camera.updateMatrixWorld(); e.stream(); e.frame(1 / 60); pictures++; if (e.carved !== was) { was = e.carved; comes++ } if (!e.carved && e.sight.around(X[a] + 0.5, Z[a] + 0.5, 1)?.has('frieze')) { without++; spots.add(`${i} m in ${get().zone}`) } }
    return { metres: way.length, pictures, 'came and went': comes, 'shown without its panels': without, spots: [...spots].slice(0, 12) } }, ['court', 'stepwell', 'frieze', 'ante', 'dawn', 'court'].map((id) => at(id)[0])); bad ||= !!all.walk['shown without its panels'] || all.walk.gap !== undefined
  console.log(tier, JSON.stringify(all, null, 1))
} finally { fs.writeFileSync(file, JSON.stringify(all)); await close() }
if (bad) process.exitCode = 1
