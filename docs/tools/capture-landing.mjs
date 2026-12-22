/**
 * Photographs the museum for the landing page, the share image and the app icon.
 *   node docs/tools/capture-landing.mjs http://localhost:3100 [only,these]
 * Needs a running production build. Set CHROME_PATH if Chrome is somewhere unusual. About a minute.
 */
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'
import sharp from 'sharp'

const base = process.argv[2] ?? 'http://localhost:3100', only = process.argv[3]?.split(','), out = 'public/brand/landing'
const chrome = process.env.CHROME_PATH ?? ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => fs.existsSync(p))
// name, hour, [x, z, yaw, pitch] or a free camera { eye, look }, width, height
const HERO = { eye: [-15, 2.0, 35], look: [4, 12.5, -6] }, TALL = { eye: [-9, 2.0, 37], look: [1, 14.5, -5] }
const SHOTS = [
  ...['day', 'gold', 'night'].flatMap((h) => [[`hero-${h}`, h, HERO, 1920, 1080], [`hero-${h}-tall`, h, TALL, 900, 1400]]),
  ['cleft', 'day', { eye: [4.72, 2.72, 66], look: [0.72, 7.01, 46] }, 1600, 900], ['court', 'gold', { eye: [22, 2.2, 30], look: [-3, 11, -8] }, 1600, 900],
  ['hall', 'day', { eye: [0, 1.9, -49], look: [0, 4.2, -78] }, 1600, 900], ['nave', 'gold', { eye: [44, 2, -4], look: [90, 5.4, -4] }, 1600, 900],
  ['marble', 'day', { eye: [-46, 1.9, -4], look: [-100, 4.6, -4] }, 1600, 900], ['stepwell', 'day', { eye: [7, 2.2, -109], look: [-1, 10, -170] }, 1600, 900],
  ['workshop', 'day', { eye: [42.5, 2, 21.5], look: [66, 2.2, 15.5] }, 1600, 900], ['bazaar', 'day', { eye: [-42.5, 2, 21], look: [-70, 2.6, 17.5] }, 1600, 900],
]
fs.mkdirSync(out, { recursive: true })
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'], defaultViewport: { width: 1920, height: 1080 } })
try {
  const page = await browser.newPage(); page.on('pageerror', (e) => console.log('page error', e.message))
  await page.goto(`${base}/gallery?autostart&noarrival&shots&quality=${process.env.TIER ?? 'medium'}`); await page.waitForFunction(() => window.__museum?.store.getState().phase === 'entered', { timeout: 60000 })
  const save = async (name, data, w, q = 84) => { const b = Buffer.from(data.split(',')[1], 'base64'); await sharp(b).resize({ width: w }).webp({ quality: q }).toFile(`${out}/${name}.webp`); return b }
  for (const [name, hour, cam, w, h] of SHOTS) {
    if (only && !only.includes(name)) continue
    await page.setViewport({ width: w, height: h }); const t = Date.now()
    const data = await page.evaluate(async (hour, cam) => {
      const { engine: e, store } = window.__museum; store.getState().setTimeOfDay(hour); e.visitor.update = () => { e.camera.position.set(...cam.eye); e.camera.up.set(0, 1, 0); e.camera.lookAt(...cam.look); e.camera.updateMatrixWorld() }
      e.resize(); for (let k = 0; k < 40; k++) e.frame(0.1)
      await e.settle(); for (let k = 0; k < 4; k++) e.frame(0.02); e.frame(0); return e.canvas.toDataURL('image/png')
    }, hour, cam)
    const raw = await save(name, data, w); console.log(name, Date.now() - t, 'ms')
    if (name === 'hero-day') { await sharp(raw).resize(1200, 630, { fit: 'cover', position: 'top' }).jpeg({ quality: 86 }).toFile('app/opengraph-image.jpg'); fs.copyFileSync('app/opengraph-image.jpg', 'app/twitter-image.jpg') }
  }
  if (!only || only.includes('lamp')) {
    await page.setViewport({ width: 1100, height: 1100 })
    for (let i = 0; i < 9; i++) {
      const data = await page.evaluate(async (i) => { const { engine: e } = window.__museum; e.resize(); if (!i) { e.openPiece('durga'); e.zoom(0.92); await new Promise((r) => setTimeout(r, 2500)) } e.lamp(-0.95 + (1.9 * i) / 8, 0.12); for (let k = 0; k < 30; k++) e.frame(0.1); e.frame(0); return e.canvas.toDataURL('image/png') }, i)
      await save(`lamp-${i}`, data, 1100, 80)
    }
    console.log('lamp')
  }
} finally { await browser.close() }
