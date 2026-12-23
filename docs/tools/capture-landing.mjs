/**
 * Photographs the museum for the landing page, the share image and the app icon.
 *   node docs/tools/capture-landing.mjs http://localhost:3100 [only,these]
 *   node docs/tools/capture-landing.mjs <address> film     only the opening film (needs ffmpeg)
 * The `pictures` workflow runs it on GitHub against the live museum. Writes app/landing/captured.json as well.
 * Set CHROME_PATH if Chrome is somewhere unusual.
 */
import { spawnSync } from 'node:child_process'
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
  ['hall', 'day', { eye: [0, 1.9, -59], look: [0, 4.2, -88] }, 1600, 900], ['nave', 'gold', { eye: [56, 2, -20.07], look: [102, 5.4, -20.07] }, 1600, 900],
  ['marble', 'day', { eye: [-57.4, 1.9, 9.4], look: [-68, 4.2, -30] }, 1600, 900], ['stepwell', 'day', { eye: [7, 2.2, -125], look: [-1, 10, -186] }, 1600, 900],
  ['sanctum', 'day', { eye: [0, 1.75, 1.9], look: [0, 1.7, -3] }, 1600, 900], ['rim', 'gold', { eye: [14, 47.2, 41.5], look: [-4, 12, -34] }, 1600, 900],
  ['frieze', 'day', { eye: [41, 1.9, -141.6], look: [60, 3.4, -139] }, 1600, 900], ['colossus', 'gold', { eye: [92, 2, -144], look: [113, 8.6, -140] }, 1600, 900], ['star', 'day', { eye: [-60, 1.7, -135], look: [-50, 5, -147] }, 1600, 900],
  ['f-rain', 'day', { eye: [9, 1.7, 33], look: [2, 8.5, 8], air: 'rain' }, 1600, 1000], ['f-lamp', 'night', { eye: [5, 1.7, -72], look: [12, 2.4, -76], air: 'torch' }, 1600, 1000], ['f-india', 'day', { eye: [-14.5, 1.7, 29], look: [-15.6, 3.6, 40] }, 1600, 1000],
  ['f-photo', 'gold', { eye: [-7, 0.6, 24.5], look: [6, 9, -10] }, 1600, 1000],
  ['workshop', 'day', { eye: [42.5, 2, 21.5], look: [66, 2.2, 15.5] }, 1600, 900], ['bazaar', 'day', { eye: [-42.5, 2, 21], look: [-70, 2.6, 17.5] }, 1600, 900],
]
fs.mkdirSync(out, { recursive: true })
const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: [...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--ignore-gpu-blocklist'], defaultViewport: { width: 1920, height: 1080 } })
try {
  const page = await browser.newPage(); await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]); page.on('pageerror', (e) => console.log('page error', e.message))
  await page.goto(`${base}/gallery?autostart&noarrival&shots&quality=${process.env.TIER ?? 'medium'}`); await page.waitForFunction(() => window.__museum?.store.getState().phase === 'entered', { timeout: 60000 })
  const save = async (name, data, w, q = 84) => { const b = Buffer.from(data.split(',')[1], 'base64'); await sharp(b).resize({ width: w }).webp({ quality: q }).toFile(`${out}/${name}.webp`); return b }
  for (const [name, hour, cam, w, h] of SHOTS) {
    if (only && !only.includes(name)) continue
    await page.setViewport({ width: w, height: h }); const t = Date.now()
    const data = await page.evaluate(async (hour, cam) => {
      const { engine: e, store } = window.__museum; store.getState().setTimeOfDay(hour); store.setState({ rain: cam.air === 'rain', torch: cam.air === 'torch' }); await new Promise((r) => setTimeout(r, 600)); e.visitor.update = () => { e.camera.position.set(...cam.eye); e.camera.up.set(0, 1, 0); e.camera.lookAt(...cam.look); e.camera.updateMatrixWorld() }
      e.resize(); for (let k = 0; k < 40; k++) e.frame(0.1)
      await e.settle(); for (let k = 0; k < 4; k++) e.frame(0.02); e.frame(0); return e.canvas.toDataURL('image/png')
    }, hour, cam)
    const raw = await save(name, data, w); console.log(name, Date.now() - t, 'ms')
    if (name === 'hero-day') { await sharp(raw).resize(1200, 630, { fit: 'cover', position: 'top' }).jpeg({ quality: 86 }).toFile('app/opengraph-image.jpg'); fs.copyFileSync('app/opengraph-image.jpg', 'app/twitter-image.jpg') }
  }
  // with the museum's own panels over the picture
  const UI = [['f-walk', '?at=9,33,-22,6&hour=gold&lang=en'], ['f-piece', '?hour=day&lang=en#object=marcus-aurelius', 'lit'], ['f-hindi', '?hour=day&lang=hi#object=durga'], ['f-making', '?hour=day&lang=en#do=making-figure', 'e'], ['f-game', '?hour=day&lang=en#do=game-inlay', 'inlay'], ['f-passport', '?hour=day&lang=en#zone=court', 'k'], ['f-swim', '?hour=day&lang=en#zone=stepwell', 'swim'], ['f-film', '?hour=day&lang=en&tour', 'film'],
    ['f-guide', '?hour=day&lang=en&guided=3', 'stop'], ['f-closer', '?hour=day&lang=en#object=cosmic-buddha', 'closer'], ['f-views', '?hour=day&lang=en#zone=court', 'views'], ['f-aloft', '?hour=gold&lang=en#zone=court', 'aloft'], ['f-trail', '?hour=day&lang=en#object=lamassu', 'trail']]
  for (const [name, link, act] of UI) {
    if (only && !only.includes(name)) continue
    const q = await browser.newPage(); await q.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]); await q.setViewport({ width: 1440, height: 900 }); q.on('pageerror', (e) => console.log(name, 'page error', e.message))
    const [a, h = ''] = link.split('#'); await q.goto(`${base}/gallery${a}&autostart&noarrival&nolive&noanalytics&quality=${process.env.TIER ?? 'medium'}${h ? '#' + h : ''}`); await q.waitForFunction(() => window.__museum && ['entered', 'film'].includes(window.__museum.store.getState().phase), { timeout: 90000 })
    await new Promise((r) => setTimeout(r, 6000))
    if (act === 'stop') await new Promise((r) => setTimeout(r, 5000))
    else if (act === 'closer') { await q.keyboard.press('KeyC'); await new Promise((r) => setTimeout(r, 9000)); for (let k = 0; k < 2; k++) { await q.keyboard.press('+'); await new Promise((r) => setTimeout(r, 400)) } await new Promise((r) => setTimeout(r, 4000)) }
    else if (act === 'aloft') { await q.keyboard.press('KeyU'); await new Promise((r) => setTimeout(r, 16000)) }
    else if (act === 'trail') { await q.keyboard.press('Escape'); await new Promise((r) => setTimeout(r, 2500)); await q.keyboard.press('KeyH'); await new Promise((r) => setTimeout(r, 1200)); for (const x of ['Find the animals', 'Start the trail']) { await q.evaluate((x) => [...document.querySelectorAll('button')].find((k) => k.textContent.trim() === x)?.click(), x); await new Promise((r) => setTimeout(r, 1800)) } await new Promise((r) => setTimeout(r, 3000)) }
    else if (act === 'views') { await q.keyboard.press('KeyP'); await new Promise((r) => setTimeout(r, 1500)); await q.evaluate(() => [...document.querySelectorAll('.st-frames button')].find((x) => x.textContent === 'The tower at evening')?.click()); await new Promise((r) => setTimeout(r, 8000)); await q.mouse.move(500, 300); await q.mouse.move(520, 320); await new Promise((r) => setTimeout(r, 700)) }
    else if (act === 'swim') { await q.evaluate(() => window.__museum.teleport(6, -144, 340, 8, -12.4)); await new Promise((r) => setTimeout(r, 1500)); await q.keyboard.down('KeyW'); await new Promise((r) => setTimeout(r, 1500)); await q.keyboard.up('KeyW') }
    else if (act === 'inlay') {
      await q.keyboard.press('KeyE'); await new Promise((r) => setTimeout(r, 7000))
      const pick = (t) => q.evaluate((t) => { const b = [...document.querySelectorAll('.gm button')].find((x) => x.textContent.trim() === t); if (b) b.click(); else console.log('no button', t); return !!b }, t)
      // a flower: three rings of pieces, each set eight times round by the table itself
      for (const [cut, stone, turn, from, to] of [['Petal', 'Carnelian', 0, 45, 170], ['Leaf', 'Jade', 22.5, 90, 215], ['Tulip', 'Lapis', 0, 185, 285], ['Drop', 'Turquoise', 22.5, 225, 290], ['Round', 'Yellow marble', 0, 14, 40]]) {
        const ok = (await pick(cut)) && (await pick(stone)); if (!ok) console.log('inlay:', cut, stone, 'not found')
        const a = (turn * Math.PI) / 180, mid = await q.$eval('.gm-canvas', (c) => { const b = c.getBoundingClientRect(); return [(b.x + document.querySelector('.gm-bench').getBoundingClientRect().left) / 2, b.y + b.height / 2, b.height / 800] }), at = (d) => [mid[0] + Math.sin(a) * d * mid[2], mid[1] - Math.cos(a) * d * mid[2]]; await q.mouse.move(...at(from)); await q.mouse.down(); await q.mouse.move(...at((from + to) / 2), { steps: 4 }); await q.mouse.move(...at(to), { steps: 4 }); await q.mouse.up(); await new Promise((r) => setTimeout(r, 1200))
      }
    }
    else if (act === 'film') await new Promise((r) => setTimeout(r, 9000))
    else if (act === 'lit') await new Promise((r) => setTimeout(r, 6000))
    else if (act) { await q.keyboard.press(`Key${act.toUpperCase()}`); await new Promise((r) => setTimeout(r, 7000)); if (name === 'f-making') { const ok = await q.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /Model with the claw/.test(x.textContent)); b?.click(); return !!b }); if (!ok) console.log('making: no such step'); await new Promise((r) => setTimeout(r, 4500)) } }
    await sharp(await q.screenshot({ type: 'png' })).resize({ width: 1440 }).webp({ quality: 84 }).toFile(`${out}/${name}.webp`); console.log(name); await q.close()
  }
  if (!only || only.includes('film')) {
    // one day over the court, sixteen seconds that end where they began
    const FPS = 24, N = FPS * 16, W = 1600, H = 900, dir = fs.mkdtempSync('film-'); await page.setViewport({ width: W, height: H })
    await page.evaluate(() => { const { engine: e } = window.__museum; e.resize(); e.film.playing = false; e.visitor.update = () => { const [p, l] = window.at; e.camera.position.set(...p); e.camera.up.set(0, 1, 0); e.camera.lookAt(...l); e.camera.updateMatrixWorld() } })
    for (let i = 0; i < N; i++) {
      const u = i / N, a = u * 2 * Math.PI, el = 22 + 38 * Math.cos(a) - 6 * (1 - Math.cos(a)), eye = [-15 + 5 * Math.sin(a), 3.2 - 1.4 * Math.cos(a), 34 - 1.5 * Math.sin(a / 2) ** 2 * 3], look = [3 + 1.5 * Math.sin(a), 12.5, -6]
      const data = await page.evaluate(async (at, el, first, dt) => { const m = window.__museum, e = m.engine; window.at = at; m.sky(el); if (first) { for (let k = 0; k < 30; k++) e.frame(0.1); await e.settle() } e.frame(dt); return e.canvas.toDataURL('image/jpeg', 0.95) }, [eye, look], el, !i, 1 / FPS)
      fs.writeFileSync(`${dir}/${String(i).padStart(4, '0')}.jpg`, Buffer.from(data.split(',')[1], 'base64')); if (i % 48 === 0) console.log('film', i, 'of', N)
    }
    const ff = (...a) => { const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}/%04d.jpg`, ...a], { stdio: 'inherit' }); if (r.status !== 0) throw new Error('ffmpeg failed') }
    ff('-c:v', 'libvpx-vp9', '-crf', '45', '-b:v', '0', '-row-mt', '1', '-pix_fmt', 'yuv420p', `${out}/hero.webm`); ff('-c:v', 'libx264', '-crf', '27', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${out}/hero.mp4`)
    spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${out}/hero.mp4`, '-vf', 'fps=0.5,scale=640:-1,tile=2x4', '-frames:v', '1', 'app/film-image.jpg'], { stdio: 'inherit' }) // a sheet to look at, not used by the site
    fs.rmSync(dir, { recursive: true }); console.log('film', (fs.statSync(`${out}/hero.webm`).size / 1e6).toFixed(1), (fs.statSync(`${out}/hero.mp4`).size / 1e6).toFixed(1), 'MB')
  }
} finally { await browser.close() }
fs.writeFileSync('app/landing/captured.json', JSON.stringify({ note: 'Written by docs/tools/capture-landing.mjs: the pictures in public/brand/landing/.', files: fs.readdirSync(out).sort() }, null, 1) + '\n')
