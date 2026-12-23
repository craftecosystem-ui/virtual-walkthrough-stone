/**
 * Contact sheets of pieces where they stand, lit as visitors see them.
 *   npx tsx scripts/look/pieces.mjs <out folder> <id,id,... or room:court> [day|gold|night]
 * A room's works are taken twice: from where one stops before them, and from three times as far.
 */
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { jpeg, open, stand } from './browser.mjs'
import { PIECES } from '../../src/stone/world/collection.ts'
import { EYE, groundY, SLOT_BY_ID } from '../../src/stone/world/plan.ts'
const [out, ids, hour = 'day'] = process.argv.slice(2), W = 480, H = 400, COLS = 4, room = ids.startsWith('room:') && ids.slice(5), list = room ? PIECES.filter((p) => SLOT_BY_ID[p.slot]?.zone === room).flatMap((p) => [[p, 1], [p, 3]]) : ids.split(',').map((id) => PIECES.find((p) => p.id === id)).filter(Boolean).map((p) => [p, 1])
fs.mkdirSync(out, { recursive: true }); const { page, close } = await open('medium'), shots = []
try {
  await page.setViewport({ width: 960, height: 800 })
  for (const [p, far] of list) {
    const s = SLOT_BY_ID[p.slot], a = (s.yaw * Math.PI) / 180, d = Math.max(1.5, p.height * 1.25 + s.r * 0.6) * far, mid = s.y + p.height / 2, y = Math.max(groundY(s.x, s.z, s.y) + 1.2, Math.min(groundY(s.x, s.z, s.y) + EYE, mid + 0.2))
    const img = jpeg(await stand(page, hour, [s.x + Math.sin(a + 0.25) * d, y, s.z - Math.cos(a + 0.25) * d], [s.x, mid, s.z])), { width: w, height: h } = await sharp(img).metadata(), cut = { left: Math.floor(w / 3), top: Math.floor(h / 3), width: Math.floor(w / 3), height: Math.floor(h / 3) }
    shots.push(await sharp(far > 1 ? await sharp(img).extract(cut).toBuffer() : img).resize(W, H, { fit: 'cover' }).composite([{ input: Buffer.from(`<svg width="${W}" height="22"><rect width="100%" height="100%" fill="#000a"/><text x="6" y="16" font-size="14" fill="#fff" font-family="sans-serif">${p.id}${far > 1 ? ', from afar' : ''}</text></svg>`), top: H - 22, left: 0 }]).toBuffer())
  }
} finally { await close() }
for (let k = 0; k * 16 < shots.length; k++) { const part = shots.slice(k * 16, k * 16 + 16), f = path.join(out, `pieces-${k + 1}.jpg`); await sharp({ create: { width: W * COLS, height: H * Math.ceil(part.length / COLS), channels: 3, background: '#111' } }).composite(part.map((input, i) => ({ input, left: (i % COLS) * W, top: Math.floor(i / COLS) * H }))).jpeg({ quality: 84 }).toFile(f); console.log(f) }
