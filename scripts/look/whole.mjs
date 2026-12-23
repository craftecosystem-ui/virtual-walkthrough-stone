/**
 * After a whole bake: the mountain from the air on every side, close above each opening in its roof, the water's mirror with the hall in it, and the carving within reach.
 *   node scripts/look/whole.mjs <out folder> [tier]
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { eye, PERCHES } from '../../src/stone/aloft/perch.ts'
import { jpeg, open, stand } from './browser.mjs'
import { VIEWS } from './views-room.mjs'
const [out = 'out', tier = 'high'] = process.argv.slice(2), { page, close } = await open(tier); fs.mkdirSync(out, { recursive: true })
const m = PERCHES.find((p) => p.id === 'mountain'), over = (x, z, y, dx = 28, up = 42, dz = 30) => [[x + dx, y + up, z + dz], [x, y, z]], { HALL: H, MARBLE: M, STAR: S, FRIEZE: F, SIDE } = P
const SEEN = {
  ...Object.fromEntries([320, 50, 140, 230].map((yaw) => [`air-${yaw}`, ['day', eye(m, { yaw, down: m.down, far: m.far[1] }), m.mid]])), 'air-steep': ['day', eye(m, { yaw: 320, down: 75, far: m.far[1] }), m.mid],
  'over-hall': ['day', ...over(0, -72, H.h, 26, 46, 34)], 'over-dome': ['day', ...over(M.domeX, M.zc, M.h + 8)], 'over-gallery': ['day', ...over((M.x0 + M.x1) / 2, M.zc, M.h)], 'over-star': ['day', ...over(S.x, S.zc, S.h + S.rise)], 'over-frieze': ['day', ...over((F.x0 + F.x1) / 2, F.zc, F.h)],
  'over-east': ['day', ...over(SIDE.sky[0], SIDE.zc, 10)], 'over-west': ['day', ...over(-SIDE.sky[0], SIDE.zc, 10, -28)],
  'mirror-moat': ['day', [12.8, 1.7, 13], [2, 0, -46]], 'mirror-moat-low': ['night', [12.6, 0.9, -2], [2, 0.6, -46]], 'mirror-well': ['day', [0, -11.5, -158], [0, -4, -106]],
  'under-star': ['day', [S.x + 6, 1.7, S.zc + 6], [S.x - 2, S.h + S.rise, S.zc - 2]], 'under-dome': ['day', [M.domeX + 7, 1.7, M.zc + 4], [M.domeX - 2, 15, M.zc]], 'under-slot': ['day', [M.x0 - 8, 1.7, M.zc + 2], [M.x1, 9, M.zc]],
  petals: ['day', [4.75, 1.65, -60.6], [3.9, 1.62, -58.4]], 'petals-up': ['day', ...VIEWS.up], foot: ['day', ...VIEWS.foot], corner: ['day', ...VIEWS.corner], 'corner-night': ['night', ...VIEWS.corner],
}
await page.setViewport({ width: 1536, height: 864, deviceScaleFactor: 1.25 }); await page.evaluate(() => { S.e.scale = 1; S.e.resize() })
try { for (const [n, [hour, at, to]] of Object.entries(SEEN)) { fs.writeFileSync(path.join(out, `${n}-${tier}.jpg`), jpeg(await stand(page, hour, at, to))); console.log(n, JSON.stringify(await page.evaluate(() => ({ mirror: S.e.water.some((w) => w.u.uMirrorOn.value > 0), pillars: S.e.lit.group.children.reduce((a, c) => a + (c.visible ? c.geometry.instanceCount : 0), 0) })))) } } finally { await close() }
