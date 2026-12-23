/**
 * The same views at two strengths of machine, for judging how real the stone looks.
 *   npx tsx scripts/look/views.mjs <out folder>
 */
import fs from 'node:fs'
import path from 'node:path'
import { jpeg, open, stand } from './browser.mjs'
const out = process.argv[2] ?? 'out', VIEWS = {
  tower: [[9, 1.7, 33], [2, 8.5, 8], 'day'], near: [[5, 1.7, 9], [3, 5, 4], 'day'], tiers: [[8, 3, 20], [0, 17, -4], 'day'], wall: [[-14, 1.7, 12], [-34, 14, -8], 'day'], cloister: [[-22, 1.7, 26], [-32, 3, 8], 'day'],
  shaft: [[1.2, 1.7, -55], [3, 3.6, -58], 'day'], door: [[0, 1.7, 14], [0, 4.6, 5], 'day'],
  evening: [[9, 1.7, 33], [2, 8.5, 8], 'gold'], night: [[9, 1.7, 33], [2, 8.5, 8], 'night'], domes: [[0, 22, 10], [-34, 36, -30], 'day'], hall: [[0, 1.7, -46], [2, 4, -80], 'day'] }
fs.mkdirSync(out, { recursive: true })
for (const [tier, scale] of [['medium', 0.6], ['high', 1]]) {
  const { page, close } = await open(tier)
  try {
    await page.setViewport({ width: 1536, height: 864, deviceScaleFactor: 1.25 })
    for (const [name, [eye, look, hour]] of Object.entries(VIEWS)) { await page.evaluate((s) => { S.e.scale = s; S.e.resize() }, scale); fs.writeFileSync(path.join(out, `${name}-${tier}.jpg`), jpeg(await stand(page, hour, eye, look))); console.log(name, tier) }
  } finally { await close() }
}
