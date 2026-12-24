/**
 * Finds single bright points in a picture (brighter than both neighbours to the sides or above and below by far) and what they are made of: the same picture is drawn again without the sun, the sky,
 * the lamps, with a loud colour behind everything, and without the smoothing of edges.
 *   npx tsx scripts/look/spark.mjs <out folder> [tier] [room@degrees:hour …]
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { jpeg, open, stand } from './browser.mjs'
const [out = 'out', tier = 'medium', ...want] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true }); const { page, close } = await open(tier)
try {
  for (const w of want.length ? want : ['cleft@358:night']) { const [, id, deg, hour] = /^([a-z]+)@(-?\d+):(\w+)$/.exec(w), z = P.ZONES.find((q) => q.id === id), a = (deg * Math.PI) / 180, [x, d] = z.arrive, y = (z.floor ?? 0) + P.EYE
    fs.writeFileSync(path.join(out, `${id}-${hour}.jpg`), jpeg(await stand(page, hour, [x, y, d], [x + Math.sin(a) * 10, y, d - Math.cos(a) * 10])))
    const r = await page.evaluate(() => { const { e } = S, u = e.u, run = e.post.run, half = (h) => { const s = h & 32768 ? -1 : 1, x = (h >> 10) & 31, m = h & 1023; return x === 31 ? 1e9 : x ? s * 2 ** (x - 15) * (1 + m / 1024) : (s * m) / 16777216 }
      const shot = (rt = e.post.scene) => { e.post.run = () => {}; try { e.frame(0) } finally { e.post.run = run } const W = rt.width, H = rt.height, px = new Uint16Array(W * H * 4); e.gl.readRenderTargetPixels(rt, 0, 0, W, H, px); const l = new Float32Array(W * H); for (let i = 0; i < l.length; i++) l[i] = 0.3 * half(px[i * 4]) + 0.55 * half(px[i * 4 + 1]) + 0.15 * half(px[i * 4 + 2]); return { l, W, H, px } }
      const a = shot(), { W, H } = a, spots = []; for (let y = 2; y < H * 0.62; y++) for (let x = 2; x < W - 2; x++) { const i = y * W + x, v = a.l[i], n = [a.l[i - 2], a.l[i + 2], a.l[i - 2 * W], a.l[i + 2 * W]], m = Math.max(...n); if (v > 2.5 * m && v * e.expo > 0.02) spots.push(i) }
      const mean = (s) => { let t = 0; for (const i of spots) t += s.l[i]; return +((t / (spots.length || 1)) * e.expo).toFixed(4) }, said = { spots: spots.length, expo: +e.expo.toFixed(1), whole: mean(a), at: spots.filter((_, k) => k % Math.ceil(spots.length / 6) === 0).map((i) => [i % W, H - 1 - Math.floor(i / W), ...[0, 1, 2].map((c) => +(half(a.px[i * 4 + c]) * e.expo).toFixed(3))]) }
      const not = (name, v) => { const was = v.clone(); v.multiplyScalar(0); said['without ' + name] = mean(shot()); v.copy(was) }
      not('sun', u.uSunCol.value); not('sky', u.uSky.value); not('lamps', u.uLampCol.value); not('photograph of the sky', u.uSkyK.value)
      const set = e.gl.setClearColor; e.gl.setClearColor = function () { return set.call(this, 0xffffff, 1) }; said['white behind'] = mean(shot()); e.gl.setClearColor = set
      const own = e.post.scene.clone(); own.samples = 0; const was = e.post.scene; e.post.scene = own; const s = shot(own); e.post.scene = was; let n = 0; for (let y = 2; y < H * 0.62; y++) for (let x = 2; x < W - 2; x++) { const i = y * W + x, m = Math.max(s.l[i - 2], s.l[i + 2], s.l[i - 2 * W], s.l[i + 2 * W]); if (s.l[i] > 2.5 * m && s.l[i] * e.expo > 0.02) n++ } said['spots without smoothing'] = n; return said })
    console.log(w, JSON.stringify(r)) }
} finally { await close() }
