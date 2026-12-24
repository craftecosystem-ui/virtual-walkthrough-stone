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
  senenmut: [[-61.87, 1.7, 0.03], [-57.96, 1.75, -1.43], 'day'], senenmutfar: [[-61.44, 1.7, 4.33], [-56.53, 1.75, -3.4], 'day'], amenhotep: [[-61.87, 1.7, 0.03], [-66.34, 2.4, -0.88], 'day'], falsedoor: [[-59.95, 1.7, 11.79], [-64.71, 2.6, 11.81], 'day'],
  templewall: [[-19.3, 1.7, -81.5], [-25.7, 2.1, -83], 'day'],
  bayonrelief: [[73.7, 1.7, -17.37], [72.15, 1.3, -13.37], 'day'],
  ardhanarishvara: [[-20.9, 1.7, -63.5], [-25.7, 1.6, -65], 'day'],
  lamassu: [[-28.3, 1.7, -30.8], [-32.5, 1.5, -32.3], 'day'],
  opussectile: [[-61.61, 1.7, -10.93], [-57.8, 1.7, -8.99], 'day'],
  achillessarcophagus: [[-50.84, 1.7, -40.18], [-54.33, 0.9, -37.68], 'day'],
  riderswide: [[-51.74, 2.2, -46.78], [-57.74, 0.9, -44.28], 'day'], riders: [[-53.74, 1.7, -43.28], [-57.74, 1.1, -44.28], 'day'], octavia: [[-58.85, 1.7, -23.51], [-61.32, 1.55, -25.6], 'day'], tribute: [[-61.5, 1.7, -11.89], [-65.31, 1.9, -13.59], 'day'], marble: [[-59.8, 1.7, 12.37], [-66.93, 2.6, -13.67], 'day'],
} : /real/.test(process.env.GITHUB_REF_NAME ?? '') ? {
  hall: [[0, 1.7, -57], [0, 3, -90], 'day'], marble: [[-59.8, 1.7, 12.37], [-66.93, 2.6, -13.67], 'day'], marblefloor: [[-60.97, 1.7, 7.28], [-60.04, 0, 4.06], 'day'], marblework: [[-61.22, 1.7, 5.81], [-57.84, 1.6, 4.76], 'day'], nave: [[55, 1.7, -20.07], [82, 4, -20.07], 'day'], navewall: [[64, 1.7, -24.07], [68, 2.4, -27.47], 'day'], court: [[14, 1.7, 30], [0, 9, -4], 'day'], cloister: [[-22, 1.7, 25], [-32, 3, 8], 'day'], star: [[-44, 1.7, -140.5], [-58, 4.5, -140.5], 'day'], gallery: [[40, 1.7, -140.5], [60, 3, -140.5], 'day'], hallnight: [[6, 1.7, -68], [0, 3, -80], 'night'],
} : /pieces/.test(process.env.GITHUB_REF_NAME ?? '') ? {
  sol: [[-53, 1.7, -143.5], [-49, 2.2, -149.6], 'day'], beam: [[-60, 1.7, -135], [-50, 5, -147], 'day'], chamber: [[-43.6, 1.7, -140.5], [-56, 2.4, -140.5], 'day'], chamber2: [[-54, 1.7, -132], [-54, 2, -146], 'day'], chamber3: [[-60, 1.7, -137], [-46, 1.9, -146], 'night'], centre: [[-51, 1.7, -138], [-54, 1.6, -140.5], 'day'], hallof: [[41, 1.7, -138.5], [56, 1.8, -140.8], 'day'], base: [[47, 1.7, -138.4], [50, 1.4, -140.5], 'day'], mapclose: [[-19.53, 2.2, 38.2], [-20.13, 3.6, 42], 'day'],
} : WEATHER ? {
  rainbeam: [[-60, 1.7, -135], [-50, 5, -147], 'day', 'rain'], raincourt: [[9.5, 1.7, 31.5], [2, 8.5, 8], 'day', 'rain'], rainfloor: [[-14, 1.7, 14], [-10, 0, 6], 'day', 'rain'], rainwell: [[0, 3, -144], [0, 6, -184], 'day', 'rain'], rainnight: [[9.5, 1.7, 31.5], [2, 8.5, 8], 'night', 'rain'], rainunder: [[-36.31, 1.7, 25.05], [-16.31, 4, 9.05], 'day', 'rain'], raindry: [[0, 1.7, -50.5], [2, 4, -84.5], 'day', 'rain'], rainhigh: [[0, 22, 10], [-34, 36, -30], 'day', 'rain'],
  lampoff: [[3, 1.7, 7], [2.4, 2.2, 3.6], 'night'], lampon: [[3, 1.7, 7], [2.4, 2.2, 3.6], 'night', 'torch'], lamphall: [[5, 1.7, -72], [12, 2.4, -76], 'night', 'torch'], lampcloister: [[-22, 1.7, 25], [-32, 3, 8], 'night', 'torch'], lampday: [[2.75, 1.7, 7.5], [3, 5, 4], 'day', 'torch'],
} : WING ? {
  mapwall: [[-14.5, 1.7, 29], [-15.6, 3.6, 40], 'day'], maplate: [[-17.4, 1.7, 33], [-17.4, 3.7, 40], 'gold'], partners: [[-10.7, 1.7, 36], [-10.7, 3.4, 40], 'night'], gallery: [[40, 1.7, -140.5], [60, 3, -140.5], 'day'], panel: [[50, 1.7, -143], [52, 3.8, -147.5], 'day'], panels: [[60, 1.7, -137], [68, 3.8, -147.5], 'day'], south: [[62, 1.7, -143], [57, 3.8, -133.5], 'gold'],
  colossus: [[93, 1.7, -140.5], [113, 8.5, -140.5], 'gold'], colossusday: [[96, 1.7, -135], [113, 9, -141], 'day'], face: [[102, 9, -140.5], [114, 13.5, -140.5], 'gold'], court: [[107, 1.7, -130], [90, 6, -146], 'day'],
  star: [[-44, 1.7, -140.5], [-58, 4.5, -140.5], 'day'], dome: [[-52, 1.7, -135], [-54.2, 13, -142], 'day'], starnight: [[-46, 1.7, -136], [-60, 5, -144], 'night'], close: [[51, 1.7, -145.3], [50.6, 3.6, -147.5], 'day'], well: [[14, 1.7, -124], [32, 4, -142], 'day'], above: [[70, 34, -80], [106, 8, -126], 'gold'], cloister: [[-22, 1.7, 25], [-32, 3, 8], 'day'],
} : {
  tower: [[9.5, 1.7, 31.5], [2, 8.5, 8], 'day'], near: [[2.75, 1.7, 7.5], [3, 5, 4], 'day'], tiers: [[8, 3, 20], [0, 17, -4], 'day'], wall: [[-14, 1.7, 12], [-34, 14, -8], 'day'], cloister: [[-22, 1.7, 25], [-32, 3, 8], 'day'],
  shaft: [[1.2, 1.7, -65], [3, 3.6, -68], 'day'], door: [[0, 1.7, 14], [0, 4.6, 5], 'day'],
  evening: [[7, 1.7, 30.5], [2, 8.5, 8], 'gold'], night: [[9.5, 1.7, 31.5], [2, 8.5, 8], 'night'], domes: [[0, 22, 10], [-34, 36, -30], 'day'], hall: [[0, 1.7, -50.5], [2, 4, -84.5], 'day'],
  ring: [[-13.6, 1.7, 40.47], [-23.16, 1.87, 37.54], 'day'], upper: [[-40.37, 9.9, 21.22], [-44.11, 9.9, 11.95], 'day'], upperbay: [[-43.85, 9.9, 15.52], [-36.42, 9.73, 8.83], 'day'], upperlord: [[-5.78, 9.9, 39.92], [-11.37, 10.95, 48.21], 'day'],
  bridge: [[0, 9.9, -40], [0, 10.25, -30], 'day'], rimfloor: [[30.4, 44.7, 42.6], [23.71, 43.29, 50.03], 'day'],
  lookout: [[13.1, 44.65, 35.94], [6.76, 37.16, 18.51], 'day'], lookoutgold: [[13.1, 44.65, 35.94], [6.76, 37.16, 18.51], 'gold'],
  stairup: [[21.05, 3.02, -36.27], [20.57, 3.27, -38.2], 'day'], stairdown: [[-21.15, 7.84, -37.87], [-23.59, 6.29, -38.13], 'day'], stairslit: [[22.8, 5.19, -36], [20.29, 5.98, -36.32], 'day'], stairrim: [[25.83, 21.22, 42.27], [26.77, 21.56, 44.33], 'day'], stairhigh: [[12.07, 35.88, 47.59], [12.42, 36.25, 49.84], 'day'], stairnight: [[12.07, 35.88, 47.59], [12.42, 36.25, 49.84], 'night'], stairopen: [[26.35, 41.02, 42.94], [25.75, 41.66, 45.13], 'day'], stairfoot: [[26.39, 1.7, -43.49], [23.33, 0.6, -38.92], 'day'], courtslit: [[22.06, 1.7, -27.7], [22.06, 6, -33.7], 'day'],
  rimnorth: [[24, 44.7, 41.5], [8, 40, -120], 'day'], rimeast: [[33, 44.7, 50], [75, 24, 40], 'day'], rimsouth: [[14, 44.7, 57.2], [6, 30, 88], 'day'], rimwest: [[9.8, 44.7, 46], [-14, 33, 56], 'day'], rimhill: [[60, 20, 118], [22, 34, 60], 'day'], air: [[78, 72, 92], [0, 14, -30], 'day'], airgold: [[-70, 60, 70], [10, 14, -40], 'gold'], airnorth: [[70, 62, -70], [0, 20, -170], 'day'], cliff: [[8, 1.7, -118], [2, 27, -185], 'day'], cleftwall: [[-7.3, 5.3, 92], [-3.2, 4.9, 87], 'day'], cleftfloor: [[0.93, 3.65, 76], [3.4, 1.7, 70.5], 'day'], rimboard: [[26.9, 44.7, 37.6], [25.15, 44, 40.42], 'day'], sanctum: [[0.5, 1.7, -1], [0, 3, -7], 'day'], sanctumover: [[0.9, 1.7, -2.6], [-0.2, 6.6, -4.6], 'day'], sanctumside: [[1.7, 1.7, -2.4], [-3.6, 2.6, -4.2], 'day'], sanctumway: [[0.4, 1.7, 4.2], [-0.4, 2.2, -2], 'day'], courtfloor: [[-14, 1.7, 14], [-8, 0, 8], 'day'], sanctumfigure: [[0, 1.7, -3], [0, 2.15, -5.9], 'day'], sanctumsill: [[0.2, 1.7, 5.9], [0, 0, 2.6], 'day'], sanctumout: [[-1.7, 1.7, -6.9], [0.5, 2.3, 0], 'day'], courtstones: [[-17, 1.7, 20], [-15, 0, 22.4], 'day'], courtlong: [[24, 1.7, 18], [-12, 0.4, 21], 'day'], upperwall: [[-43.95, 9.9, -15.78], [-48.6, 9.6, -13.4], 'day'], wellfloor: [[0, 1.7, -117], [0, 0, -124], 'day'],
  sanctumstair: [[0.15, 1.7, -7.95], [-0.75, 1.75, -10.2], 'day'], sanctumcreeper: [[2.65, 1.7, -2.05], [3.6, 2.0, -1.8], 'day'], sanctumsouth: [[1.9, 1.7, -1.7], [2.27, 2.8, -0.4], 'day'], sanctumlotus: [[-0.1, 1.7, 3.75], [-1.3, 2.15, 3.31], 'day'], sanctumlotuses: [[0.1, 1.7, 3.75], [1.3, 2.15, 3.31], 'day'], sanctumhalo: [[0.35, 1.7, -3.2], [0, 3.55, -7.6], 'day'], sanctumwest: [[0.55, 1.7, 2.1], [-1.3, 2.25, 0.95], 'day'], sanctumeast: [[-0.55, 1.7, 2.1], [1.3, 2.25, 0.95], 'day'], sanctumlord: [[1.2, 1.7, -3.0], [3.6, 2.4, -4.3], 'day'],
  ringends: [[10.03, 1.7, -47.46], [4.68, 2.4, -52.58], 'day'], ringstair: [[23.65, 1.7, -44.15], [22.57, 3.2, -38.23], 'day'], ringportal: [[40.23, 1.7, -26.3], [37.46, 2.3, -20.68], 'day'], anteends: [[47.4, 1.7, -114.6], [46.04, 2.3, -111.2], 'day'], hollow: [[3.2, 7.66, 129], [6.2, 7.6, 125], 'day'],
  sanctumlords: [[-1.2, 1.7, -3.2], [-3.6, 2.4, -4.1], 'day'],
  first: [[3.2, 7.66, 129], [2.33, 10.3, 104], 'day'], lip: [[0.8, 7.75, 127.8], [-1.9, 7.45, 122.9], 'day'], mouth: [[-1.33, 7.13, 112], [-6.3, 7.9, 100], 'day'],
  inlay: [[-66.25, 1.5, -20.1], [-66.57, 1.49, -20.18], 'day'], inlayfar: [[-56.9, 1.7, -17.9], [-66.56, 2.2, -20.2], 'day'], inlaystep: [[-56.89, 1.7, -17.95], [-66.55, 2.2, -20.25], 'day'], // the coloured stones from a hand's length, and from ten metres in two steps: they must lie still
  market: [[-44.64, 1.7, 27.26], [-65.53, 4.5, 41.89], 'day'], cloth: [[-51.95, 1.7, 31.64], [-51.61, 5, 38.24], 'day'], clothunder: [[-49.15, 1.7, 30.41], [-50.42, 5.2, 35.58], 'day'], marketend: [[-49.85, 1.7, 30.29], [-41.74, 2.4, 27.05], 'day'], shop: [[-49.95, 1.7, 35.37], [-46.85, 2, 39.79], 'day'], marblelong: [[-59.8, 1.7, 12.37], [-66.93, 2.6, -13.67], 'day'], marbledoor: [[-60.4, 1.7, 14], [-55, 2, 22.5], 'day'], bazaardoor: [[-69.6, 1.7, 12], [-62, 1.4, 10], 'day'] }
fs.mkdirSync(out, { recursive: true })
for (const [tier, scale] of [['medium', 1], ['high', 1]].filter(([t]) => !TIER || t === TIER)) {
  const { page, close } = await open(tier)
  try {
    await page.setViewport(process.env.WIDE ? { width: 1280, height: 720, deviceScaleFactor: 2 } : { width: 1536, height: 864, deviceScaleFactor: 1.25 }) // WIDE: 2560 across, for the home page
    for (const [name, [eye, look, hour, air]] of Object.entries(VIEWS).filter(([k]) => !process.env.ONLY || process.env.ONLY.split(',').includes(k))) { await page.evaluate((s) => { S.e.scale = s; S.e.resize() }, scale); fs.writeFileSync(path.join(out, `${name}-${tier}.jpg`), jpeg(await stand(page, hour, eye, look, air))); if (process.env.TWICE) { await new Promise((ok) => setTimeout(ok, 900)); fs.writeFileSync(path.join(out, `${name}-${tier}-later.jpg`), jpeg(await stand(page, hour, eye, look, air))) } /* the same a moment later: what differs between the two moves by itself */ console.log(name, tier) }
  } finally { await close() }
}
