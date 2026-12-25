/**
 * Whether a photograph handed to the graphics card in pieces is the same, to the last point, as one drawn as before with each kind of work in one piece; and how long the longest piece keeps the card busy in both.
 *   npx tsx scripts/look/cut.mjs <out folder> <low|medium|high> [rooms|lasting]
 * `rooms`: beside the pools, in the nave by lamplight, in the rain and in the workshop. `lasting`: ten photographs one after another in pieces only; none may be lost.
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [out = 'cut', tier = 'medium', what = 'rooms'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true })
const eye = (id) => { const z = P.ZONES.find((q) => q.id === id); return [z.arrive[0], (z.floor ?? 0) + P.EYE, z.arrive[1]] }, pool = (id) => { const p = P.POOLS.find((q) => q.id === id); return [p.x, p.y, p.z + 0.01] }, on = (at, d) => [at[0] + Math.sin(d) * 10, at[1] - 1, at[2] - Math.cos(d) * 10]
const VIEWS = [['moon', 'day', eye('moon'), pool('moon'), ''], ['court', 'gold', eye('court'), pool('moat'), ''], ['court-rain', 'day', eye('court'), pool('moat'), 'rain'], ['stepwell', 'day', eye('stepwell'), pool('pool'), ''], ['hall-night', 'night', eye('hall'), on(eye('hall'), 0), ''], ['workshop', 'day', eye('workshop'), on(eye('workshop'), 1), '']].filter(([n]) => what === 'rooms' || n === 'moon')
let bad = 0, page, close
const begin = async () => { ({ page, close } = await open(tier)); await page.evaluate(() => { window.keep = {}
  window.shoot = async (asOne, name) => { const { e } = S, t = performance.now(); e.asOne = asOne; let r = { ok: true }; try { const b = await createImageBitmap(await e.photograph({ samples: 3 })), c = new OffscreenCanvas(b.width, b.height), x = c.getContext('2d'); x.drawImage(b, 0, 0); keep[name] = x.getImageData(0, 0, b.width, b.height) } catch (v) { r = { ok: false, why: v.message } } e.asOne = false; return { ...r, s: Math.round((performance.now() - t) / 100) / 10, piece: { ...e.piece }, laps: { ...e.laps } } }
  window.apart = (a, b) => { const p = keep[a].data, q = keep[b].data; let n = 0, most = 0, lit = 0; for (let i = 0; i < p.length; i += 4) { const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); if (d) n++; most = Math.max(most, d); if (p[i] + p[i + 1] + p[i + 2] > 12) lit++ } return { n, most, lit: lit / (p.length / 4) } } }) }
const tell = (name, how, r) => { console.log(`${tier} ${name}, ${how}: ${r.ok ? 'done' : `LOST (${r.why}) over ${r.piece.what}, round ${r.piece.round}, ${r.piece.rows} rows`} in ${r.s} s; longest piece ${r.piece.longest} ms (${r.piece.over}); ${JSON.stringify(r.laps)}`) }
try { await begin()
  for (const [name, hour, at, to, air] of VIEWS) { await stand(page, hour, at, to, air); await page.evaluate(() => { S.e.film.playing = false; S.e.frame(0) })
    if (what === 'lasting') { for (let k = 1; k <= 10; k++) { const r = await page.evaluate((n) => shoot(false, n), 'a'); tell(`${name} ${k}`, 'in pieces', r); if (!r.ok) { bad++; break } } continue }
    const a = await page.evaluate(() => shoot(false, 'pieces')); tell(name, 'in pieces', a); if (!a.ok) { bad++; await close(); await begin(); continue }
    const b = await page.evaluate(() => shoot(true, 'one')); tell(name, 'each in one', b); if (!b.ok) { console.log('  the old way is lost here, so there is nothing to compare'); await close(); await begin(); continue }
    const c = await page.evaluate(() => shoot(true, 'again')); if (!c.ok) { tell(name, 'each in one again', c); await close(); await begin(); continue }
    const d = await page.evaluate(() => [apart('pieces', 'one'), apart('one', 'again')]), wrong = d[0].n > 0 && d[1].n === 0 || d[0].lit < 0.02; if (wrong) bad++
    console.log(`${wrong ? 'FAULT ' : ''}${tier} ${name}: ${d[0].n} points differ, ${d[0].most} at most; the old way against itself ${d[1].n} by ${d[1].most}; lit ${Math.round(100 * d[0].lit)} %`)
    if (d[0].n) for (const n of ['pieces', 'one']) fs.writeFileSync(path.join(out, `${tier}-${name}-${n}.png`), Buffer.from(await page.evaluate(async (n) => { const k = keep[n], c = new OffscreenCanvas(k.width, k.height); c.getContext('2d').putImageData(k, 0, 0); const b = new Uint8Array(await (await c.convertToBlob()).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s) }, n), 'base64')) }
} finally { await close() }
console.log(`${tier}: ${bad} faults`); if (bad) process.exitCode = 1
