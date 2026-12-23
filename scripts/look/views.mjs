/**
 * The same views at two strengths of machine, for judging how real the stone looks.
 *   npx tsx scripts/look/views.mjs <out folder>
 */
import fs from 'node:fs'
import path from 'node:path'
import { jpeg, open, stand } from './browser.mjs'
const WEATHER = /weather/.test(process.env.GITHUB_REF_NAME ?? ''), TIER = process.env.TIER
const WING = process.argv.includes('--wing') || /wing/.test(process.env.GITHUB_REF_NAME ?? '')
const out = process.argv[2] ?? 'out', VIEWS = /sharp/.test(process.env.GITHUB_REF_NAME ?? '') ? { // works of the White Gallery from where one stops before them, and from farther off
  senenmut: [[-59.8, 1.7, -5.9], [-61, 1.75, -9.9], 'day'], senenmutfar: [[-54, 1.7, -4], [-61, 1.75, -9.9], 'day'], amenhotep: [[-59.8, 1.7, -2.5], [-61, 2.4, 1.9], 'day'], falsedoor: [[-43.8, 1.7, -2.7], [-45, 2.6, 1.9], 'day'],
  templewall: [[-19.3, 1.7, -71.5], [-25.7, 2.1, -73.0], 'day'],
  bayonrelief: [[61.7, 1.7, -1.3], [60.150000000000006, 1.3, 2.7], 'day'],
  ardhanarishvara: [[-20.9, 1.7, -53.5], [-25.7, 1.6, -55.0], 'day'],
  lamassu: [[-28.3, 1.7, -30.8], [-32.5, 1.5, -32.3], 'day'],
  opussectile: [[-74.5, 1.7, -5.9], [-73, 1.7, -9.9], 'day'],
  achillessarcophagus: [[-110.1, 1.7, 0.1], [-113.58861149080836, 0.9, 2.6], 'day'],
  riderswide: [[-111, 2.2, -6.5], [-117, 0.9, -4], 'day'], riders: [[-113, 1.7, -3], [-117, 1.1, -4], 'day'], octavia: [[-91.8, 1.7, -1.1], [-93, 1.55, 1.9], 'day'], tribute: [[-75.8, 1.7, -2.1], [-77, 1.9, 1.9], 'day'], marble: [[-43, 1.7, -4], [-70, 2.6, -4], 'day'],
} : VIEWS = /real/.test(process.env.GITHUB_REF_NAME ?? '') ? {
  hall: [[0, 1.7, -47], [0, 3, -80], 'day'], marble: [[-43, 1.7, -4], [-70, 2.6, -4], 'day'], marblefloor: [[-50, 1.7, -4], [-53, 0, -5.5], 'day'], marblework: [[-52, 1.7, -7.5], [-52.5, 1.6, -11], 'day'], nave: [[43, 1.7, -4], [70, 4, -4], 'day'], navewall: [[52, 1.7, -8], [56, 2.4, -11.4], 'day'], court: [[14, 1.7, 30], [0, 9, -4], 'day'], cloister: [[-22, 1.7, 26], [-32, 3, 8], 'day'], star: [[-44, 1.7, -124.5], [-58, 4.5, -124.5], 'day'], gallery: [[40, 1.7, -124.5], [60, 3, -124.5], 'day'], hallnight: [[6, 1.7, -58], [0, 3, -70], 'night'],
} : /pieces/.test(process.env.GITHUB_REF_NAME ?? '') ? {
  sol: [[-53, 1.7, -127.5], [-49, 2.2, -133.6], 'day'], beam: [[-60, 1.7, -119], [-50, 5, -131], 'day'], chamber: [[-43.6, 1.7, -124.5], [-56, 2.4, -124.5], 'day'], chamber2: [[-54, 1.7, -116], [-54, 2, -130], 'day'], chamber3: [[-60, 1.7, -121], [-46, 1.9, -130], 'night'], centre: [[-51, 1.7, -122], [-54, 1.6, -124.5], 'day'], hallof: [[41, 1.7, -122.5], [56, 1.8, -124.8], 'day'], base: [[47, 1.7, -122.4], [50, 1.4, -124.5], 'day'], mapclose: [[-18.6, 2.2, 36.2], [-19.2, 3.6, 40], 'day'],
} : WEATHER ? {
  rainbeam: [[-60, 1.7, -119], [-50, 5, -131], 'day', 'rain'], raincourt: [[9, 1.7, 33], [2, 8.5, 8], 'day', 'rain'], rainfloor: [[-14, 1.7, 14], [-10, 0, 6], 'day', 'rain'], rainwell: [[0, 3, -128], [0, 6, -168], 'day', 'rain'], rainnight: [[9, 1.7, 33], [2, 8.5, 8], 'night', 'rain'], rainunder: [[-30, 1.7, 20], [-10, 4, 4], 'day', 'rain'], raindry: [[0, 1.7, -46], [2, 4, -80], 'day', 'rain'], rainhigh: [[0, 22, 10], [-34, 36, -30], 'day', 'rain'],
  lampoff: [[3, 1.7, 7], [2.4, 2.2, 3.6], 'night'], lampon: [[3, 1.7, 7], [2.4, 2.2, 3.6], 'night', 'torch'], lamphall: [[5, 1.7, -62], [12, 2.4, -66], 'night', 'torch'], lampcloister: [[-22, 1.7, 26], [-32, 3, 8], 'night', 'torch'], lampday: [[5, 1.7, 9], [3, 5, 4], 'day', 'torch'],
} : WING ? {
  mapwall: [[-14.5, 1.7, 29], [-15.6, 3.6, 40], 'day'], maplate: [[-17.4, 1.7, 33], [-17.4, 3.7, 40], 'gold'], partners: [[-10.7, 1.7, 36], [-10.7, 3.4, 40], 'night'], gallery: [[40, 1.7, -124.5], [60, 3, -124.5], 'day'], panel: [[50, 1.7, -127], [52, 3.8, -131.5], 'day'], panels: [[60, 1.7, -121], [68, 3.8, -131.5], 'day'], south: [[62, 1.7, -127], [57, 3.8, -117.5], 'gold'],
  colossus: [[93, 1.7, -124.5], [113, 8.5, -124.5], 'gold'], colossusday: [[96, 1.7, -119], [113, 9, -125], 'day'], face: [[102, 9, -124.5], [114, 13.5, -124.5], 'gold'], court: [[107, 1.7, -114], [90, 6, -130], 'day'],
  star: [[-44, 1.7, -124.5], [-58, 4.5, -124.5], 'day'], dome: [[-52, 1.7, -119], [-54.2, 13, -126], 'day'], starnight: [[-46, 1.7, -120], [-60, 5, -128], 'night'], close: [[51, 1.7, -129.3], [50.6, 3.6, -131.5], 'day'], well: [[14, 1.7, -108], [32, 4, -126], 'day'], above: [[70, 34, -80], [106, 8, -126], 'gold'], cloister: [[-22, 1.7, 26], [-32, 3, 8], 'day'],
} : {
  tower: [[9, 1.7, 33], [2, 8.5, 8], 'day'], near: [[5, 1.7, 9], [3, 5, 4], 'day'], tiers: [[8, 3, 20], [0, 17, -4], 'day'], wall: [[-14, 1.7, 12], [-34, 14, -8], 'day'], cloister: [[-22, 1.7, 26], [-32, 3, 8], 'day'],
  shaft: [[1.2, 1.7, -55], [3, 3.6, -58], 'day'], door: [[0, 1.7, 14], [0, 4.6, 5], 'day'],
  evening: [[9, 1.7, 33], [2, 8.5, 8], 'gold'], night: [[9, 1.7, 33], [2, 8.5, 8], 'night'], domes: [[0, 22, 10], [-34, 36, -30], 'day'], hall: [[0, 1.7, -46], [2, 4, -80], 'day'] }
fs.mkdirSync(out, { recursive: true })
for (const [tier, scale] of [['medium', 1], ['high', 1]].filter(([t]) => !TIER || t === TIER)) {
  const { page, close } = await open(tier)
  try {
    await page.setViewport({ width: 1536, height: 864, deviceScaleFactor: 1.25 })
    for (const [name, [eye, look, hour, air]] of Object.entries(VIEWS)) { await page.evaluate((s) => { S.e.scale = s; S.e.resize() }, scale); fs.writeFileSync(path.join(out, `${name}-${tier}.jpg`), jpeg(await stand(page, hour, eye, look, air))); console.log(name, tier) }
  } finally { await close() }
}
