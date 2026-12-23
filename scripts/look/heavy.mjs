/**
 * How many triangles are drawn from where one can stand: in every room a few places spread over its floors, looking eight ways round.
 *   npx tsx scripts/look/heavy.mjs <out folder> [tier] [places a room, default 5]
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { jpeg, open, stand } from './browser.mjs'
const [out = 'out', tier = 'high', some = '5'] = process.argv.slice(2), cells = {}, rows = [], LIMIT = 1.1e6; fs.mkdirSync(out, { recursive: true })
for (let x = Math.floor(P.REACH.x0); x <= P.REACH.x1; x += 1) for (let z = Math.floor(P.REACH.z0); z <= P.REACH.z1; z += 1) for (const y of P.floorsAt(x, z)) if (P.walkable(x, z, y)) (cells[P.zoneAt(x, z, y + 1)] ??= []).push([x, y + P.EYE, z])
const { page, close } = await open(tier)
try {
  await page.setViewport({ width: 1536, height: 864, deviceScaleFactor: 1.25 }); await page.evaluate(() => { S.e.scale = 1; S.e.resize() })
  for (const q of P.ZONES) {
    const all = cells[q.id]; if (!all) continue
    // the first where one arrives, each next as far as can be from those before
    const near = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 3, a[2] - b[2]), at = [q.arrive]; at[0] = [q.arrive[0], (q.floor ?? 0) + P.EYE, q.arrive[1]]; while (at.length < +some && at.length < all.length) at.push(all.reduce((m, c) => { const d = Math.min(...at.map((p) => near(p, c))); return d > m[0] ? [d, c] : m }, [-1, null])[1])
    let worst = [0]; for (const p of at) {
      await stand(page, 'day', p, [p[0] + 10, p[1], p[2]])
      const seen = await page.evaluate(async (p) => { const e = S.e, o = []; for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4; e.camera.lookAt(p[0] + 10 * Math.sin(a), p[1], p[2] - 10 * Math.cos(a)); e.camera.updateMatrixWorld(); for (let i = 0; i < 6; i++) { e.stream(); e.frame(1 / 60); await new Promise((r) => setTimeout(r, 4)) } o.push([e.stats.triangles, e.stats.calls, k * 45]) } return o }, p)
      for (const [n, calls, yaw] of seen) if (n > worst[0]) worst = [n, calls, yaw, p]
    }
    rows.push([q.id, ...worst]); const [n, calls, yaw, p] = worst; console.log(n > LIMIT ? 'OVER' : '    ', q.id.padEnd(9), `${(n / 1e6).toFixed(2)} million`, `${calls} calls`, `at ${p.map((v) => v.toFixed(1)).join(', ')} looking ${yaw}`)
    const a = (yaw * Math.PI) / 180; fs.writeFileSync(path.join(out, `heavy-${q.id}-${tier}.jpg`), jpeg(await stand(page, 'day', p, [p[0] + 10 * Math.sin(a), p[1], p[2] - 10 * Math.cos(a)])))
  }
} finally { await close() }
fs.writeFileSync(path.join(out, `heavy-${tier}.json`), JSON.stringify(rows))
