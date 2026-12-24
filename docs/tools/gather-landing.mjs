/**
 * Puts the parts of a run of the `pictures` workflow together, as they are to be committed, and lays every picture on one sheet to be looked at first.
 *   npx tsx docs/tools/gather-landing.mjs <folder with the parts> <out>
 * Fails when a picture of landing-shots.ts is missing. A picture nobody asks for any more is left out, and so goes when the folder replaces the old one.
 */
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import { PANELS, SHOTS } from './landing-shots.ts'

const [from, to] = process.argv.slice(2), site = path.join(to, 'public/brand/landing'), app = path.join(to, 'app')
fs.mkdirSync(site, { recursive: true }); fs.mkdirSync(path.join(app, 'landing'), { recursive: true })
const want = [...SHOTS.map((s) => `${s.name}.webp`), ...PANELS.map(([n]) => `${n}.webp`), 'hero.webm', 'hero.mp4'], have = want.filter((f) => fs.existsSync(path.join(from, f))), missing = want.filter((f) => !have.includes(f))
for (const f of have) fs.copyFileSync(path.join(from, f), path.join(site, f))
for (const f of ['opengraph-image.jpg', 'twitter-image.jpg']) if (fs.existsSync(path.join(from, f))) fs.copyFileSync(path.join(from, f), path.join(app, f))
fs.writeFileSync(path.join(app, 'landing/captured.json'), JSON.stringify({ note: 'Written by docs/tools/capture-landing.mjs: the pictures in public/brand/landing/.', files: have.sort() }, null, 1) + '\n')
const W = 480, H = 300, N = 5, pics = have.filter((f) => f.endsWith('.webp')), tiles = await Promise.all(pics.map(async (f, i) => {
  const name = Buffer.from(`<svg width="${W}" height="26"><rect width="${W}" height="26" fill="#000a"/><text x="8" y="18" font-family="sans-serif" font-size="15" fill="#fff">${f.replace('.webp', '')}</text></svg>`)
  return { input: await sharp(path.join(site, f)).resize(W, H, { fit: 'contain', background: '#222' }).composite([{ input: name, top: H - 26, left: 0 }]).png().toBuffer(), left: (i % N) * W, top: Math.floor(i / N) * H }
}))
if (pics.length) await sharp({ create: { width: N * W, height: Math.ceil(pics.length / N) * H, channels: 3, background: '#222' } }).composite(tiles).jpeg({ quality: 88 }).toFile(path.join(to, 'sheet.jpg'))
console.log(have.length, 'of', want.length); if (missing.length) { console.log('missing:', missing.join(', ')); process.exitCode = 1 }
