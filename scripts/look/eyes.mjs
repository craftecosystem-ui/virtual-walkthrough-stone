/**
 * The light of every room at a glance: two looks from where one arrives, by day with the lamps as they are and twice as bright;
 * then by gold and by night. How dark each picture is, and its colour, stands in eyes.json. Last the great fall, from near and from afar.
 *   npx tsx scripts/look/eyes.mjs <out folder> [tier]
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { jpeg, open, stand } from './browser.mjs'
const [out = 'out', tier = 'high'] = process.argv.slice(2), { page, close } = await open(tier), rows = []; fs.mkdirSync(out, { recursive: true })
await page.setViewport({ width: 1120, height: 630, deviceScaleFactor: 1 }); await page.evaluate(() => { S.e.scale = 1; S.e.resize(); S.lamps = 1; const v = S.e.u.uLampCol.value, times = v.multiplyScalar; v.multiplyScalar = (k) => times.call(v, k * S.lamps) }) // the engine sets the flames' strength anew with every hour: what is asked for here goes in there
/** Share of the picture darker than carving can be read in, its middle brightness and its mean colour. */
const weigh = (url) => page.evaluate(async (url) => { const i = new Image(); i.src = url; await i.decode(); const c = new OffscreenCanvas(280, 158), g = c.getContext('2d'); g.drawImage(i, 0, 0, 280, 158); const d = g.getImageData(0, 0, 280, 158).data, l = [], m = [0, 0, 0]; for (let k = 0; k < d.length; k += 4) { l.push(d[k] * 0.21 + d[k + 1] * 0.72 + d[k + 2] * 0.07); for (let a = 0; a < 3; a++) m[a] += d[k + a] } l.sort((a, b) => a - b); return { dark: Math.round((l.filter((v) => v < 22).length / l.length) * 100), middle: Math.round(l[l.length >> 1]), mean: m.map((v) => Math.round((v * 4) / d.length)).join(' ') } }, url)
const take = async (name, hour, at, to) => { const url = await stand(page, hour, at, to); fs.writeFileSync(path.join(out, `eyes-${name}.jpg`), jpeg(url)); rows.push({ name, ...(await weigh(url)) }) }
try {
  for (const q of P.ZONES) for (const t of [0, 120]) { const [x, z, yaw] = q.arrive, y = (q.floor ?? 0) + P.EYE, a = ((yaw + t) * Math.PI) / 180, to = [x + Math.sin(a) * 10, y + 0.6, z - Math.cos(a) * 10]
    for (const k of [1, 2]) { await page.evaluate((k) => { S.lamps = k }, k); await take(`${q.id}-${t}-day${k === 1 ? '' : `-lamps${k}`}`, 'day', [x, y, z], to) }
    await page.evaluate(() => { S.lamps = 1 }); if (!t) for (const h of ['gold', 'night']) await take(`${q.id}-${t}-${h}`, h, [x, y, z], to) }
  const F = P.FALL, zc = P.WELL.zc; for (const [n, at, to] of [['fall-far', [0, 1.7, zc + 30], [0, 12, F.z]], ['fall', [9, 1.7, zc - 10], [0, 16, F.z]], ['fall-foot', [7, 1.7, F.z + 14], [0, 3, F.z + 3]], ['fall-well', [8, P.WELL.water + 2.7, zc - 4], [0, -6, zc - 24]], ['fall-court', [P.COURT_FALLS[0].x + 5, 1.7, P.COURT_FALLS[0].z + 9], [P.COURT_FALLS[0].x, 4, P.COURT_FALLS[0].z]]]) for (const h of ['day', 'gold', 'night']) await take(`${n}-${h}`, h, at, to)
} finally { console.table(rows); fs.writeFileSync(path.join(out, 'eyes.json'), JSON.stringify(rows)); await close() }
