/**
 * Contact sheets of pieces where they stand, lit as visitors see them.
 *   node scripts/look/pieces.mjs <out folder> <id,id,...> [day|gold|night]
 */
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { jpeg, open, stand } from './browser.mjs'
import { PIECES } from '../../src/stone/world/collection.ts'
import { EYE, groundY, SLOT_BY_ID } from '../../src/stone/world/plan.ts'
const [out, ids, hour = 'day'] = process.argv.slice(2), W = 480, H = 400, COLS = 4, list = ids.split(',').map((id) => PIECES.find((p) => p.id === id)).filter(Boolean)
fs.mkdirSync(out, { recursive: true }); const { page, close } = await open('medium'), shots = []
try {
  await page.setViewport({ width: 960, height: 800 })
  for (const p of list) {
    const s = SLOT_BY_ID[p.slot], a = (s.yaw * Math.PI) / 180, d = Math.max(1.5, p.height * 1.25 + s.r * 0.6), mid = s.y + p.height / 2, y = Math.max(groundY(s.x, s.z) + 1.2, Math.min(groundY(s.x, s.z) + EYE, mid + 0.2))
    shots.push(await sharp(jpeg(await stand(page, hour, [s.x + Math.sin(a + 0.25) * d, y, s.z - Math.cos(a + 0.25) * d], [s.x, mid, s.z]))).resize(W, H, { fit: 'cover' }).composite([{ input: Buffer.from(`<svg width="${W}" height="22"><rect width="100%" height="100%" fill="#000a"/><text x="6" y="16" font-size="14" fill="#fff" font-family="sans-serif">${p.id}</text></svg>`), top: H - 22, left: 0 }]).toBuffer())
  }
} finally { await close() }
for (let k = 0; k * 16 < shots.length; k++) { const part = shots.slice(k * 16, k * 16 + 16), f = path.join(out, `pieces-${k + 1}.jpg`); await sharp({ create: { width: W * COLS, height: H * Math.ceil(part.length / COLS), channels: 3, background: '#111' } }).composite(part.map((input, i) => ({ input, left: (i % COLS) * W, top: Math.floor(i / COLS) * H }))).jpeg({ quality: 84 }).toFile(f); console.log(f) }
