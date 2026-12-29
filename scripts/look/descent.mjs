/**
 * The stairs of the Descent from the same places, in the evening, by night and by day, with what each picture costs. The places are written out, not reckoned from the plan, so that two states of the stone can be laid side by side.
 *   npx tsx scripts/look/descent.mjs <out folder> [tier] [name,name] [hour,hour]
 */
import fs from 'node:fs'
import path from 'node:path'
import { jpeg, open, stand } from './browser.mjs'
const [out = 'out', tier = 'medium', only, hours = 'gold,night,day'] = process.argv.slice(2)
export const PLACES = {
  above: [[0.02, 40, -153.4], [0, -15, -154]], over: [[13, 22, -124], [0, -10, -158]],
  south: [[0, 2.2, -122.6], [0, -9, -160]], west: [[-31.6, 2.4, -154], [0, -9, -154]], northeast: [[22.3, 2.4, -176.3], [0, -9, -154]],
  tier2: [[17.84, -4.3, -148.77], [24.2, -4.9, -153]], tier3: [[14.87, -7.3, -149.9], [20.67, -8, -153.3]], tier2back: [[24.4, -4.3, -153.6], [18.6, -4.9, -147.4]],
  inner: [[10, -1.2, -150], [19.5, -4.6, -146]], point: [[16, -1.2, -154], [25.5, -5, -154]], lower: [[5, -8.6, -154], [17, -13, -152]],
  top: [[30.3, 1.7, -153.1], [26.04, -1.6, -150.9]], foot: [[24.06, -1.3, -150.2], [28.9, -0.6, -153.6]],
  maintop: [[0, 1.7, -121.6], [0, -7, -136]], mainfoot: [[0, -11.6, -143.4], [0, -4, -128]], beside: [[0.4, -1.7, -129.2], [4.1, -1.3, -127.5]], besidelow: [[4.6, -7.3, -143], [8.2, -7.6, -139]], stream: [[9, -4.3, -170.5], [0, -7.6, -178.5]],
}
fs.mkdirSync(out, { recursive: true }); const { page, close } = await open(tier), sums = {}
try {
  for (const hour of hours.split(',')) for (const [name, [eye, look]] of Object.entries(PLACES)) {
    if (only && !only.split(',').includes(name)) continue
    fs.writeFileSync(path.join(out, `${name}-${tier}-${hour}.jpg`), jpeg(await stand(page, hour, eye, look)))
    const s = await page.evaluate(() => { const { e } = window.S, g = e.gl.getContext(), b = new Uint8Array(4), ms = []; for (let k = 0; k < 24; k++) { const t = performance.now(); e.frame(0.016); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, b); ms.push(performance.now() - t) } ms.sort((p, q) => p - q); return { calls: e.stats.calls, triangles: e.stats.triangles, ms: +ms[12].toFixed(1) } })
    sums[`${name}-${hour}`] = s; console.log(name.padEnd(10), hour.padEnd(6), JSON.stringify(s))
  }
} finally { fs.writeFileSync(path.join(out, `cost-${tier}.json`), JSON.stringify(sums, null, 1)); await close() }
