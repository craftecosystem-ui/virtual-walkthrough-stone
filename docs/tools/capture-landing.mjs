/**
 * Photographs the museum for the landing page, the share image and the app icon.
 *   npx tsx docs/tools/capture-landing.mjs http://localhost:3100 [only,these, or whole groups: rooms, features, panels-a, panels-b, film]
 *   npx tsx docs/tools/capture-landing.mjs <address> film     only the opening film (needs ffmpeg)
 * The `pictures` workflow runs it on GitHub against the live museum. Writes app/landing/captured.json as well.
 * Which pictures, and from where: landing-shots.ts.
 * Set CHROME_PATH if Chrome is somewhere unusual.
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'
import sharp from 'sharp'
import { bn } from '../../src/stone/i18n/bn.ts'
import { en } from '../../src/stone/i18n/en.ts'
import { hi } from '../../src/stone/i18n/hi.ts'
import { PANELS, SHOTS, wide } from './landing-shots.ts'

const base = process.argv[2] ?? 'http://localhost:3100', only = process.argv[3]?.split(','), out = 'public/brand/landing'
const chrome = process.env.CHROME_PATH ?? ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => fs.existsSync(p))
const took = [], asked = (name, group) => { const yes = !only || only.includes(name) || only.includes(group); if (yes) took.push(name); return yes }
/** One picture that cannot be had must not cost the others: it is tried twice, each time for so many minutes, and named at the end if it is still missing. A browser that has hung is ended, and the next picture begins in a new one. */
const LIMIT = Number(process.env.MINUTES ?? 12), tried = async (name, take) => {
  for (let k = 0; k < 2; k++) {
    let bell; try { return await Promise.race([take(), new Promise((_, no) => { bell = setTimeout(() => no(new Error('it took too long')), (page ? LIMIT : LIMIT + 3) * 60000) })]) }
    catch (e) { console.log(name, k ? 'given up:' : 'once more:', String(e).slice(0, 300)); if (String(e).includes('too long') || !browser.connected) { const old = browser; page = null; browser = await launch(); old.process()?.kill('SIGKILL') } }
    finally { clearTimeout(bell) }
  }
}
const began = Date.now(), fresh = (name) => { const f = `${out}/${name === 'film' ? 'hero.mp4' : `${name}.webp`}`; return fs.existsSync(f) && fs.statSync(f).mtimeMs >= began } // an old picture under the same name is not a new one
/** While a room is still being brought in the museum is dark behind its panels: nothing is photographed before it stands whole, with the light come up again. */
const whole = async (q) => { await q.bringToFront(); for (let k = 0; k < 2; k++) { await q.waitForFunction(() => { const m = window.__museum; const e = m.engine, p = e.camera.position; return e.whole && !m.store.getState().bringing && [...e.placed.values()].every((q) => q.far || !e.near(q) || Math.hypot(q.slot.x - p.x, q.slot.z - p.z) >= 95) /* the works at the far end too, which the museum lets come in later */ }, { timeout: 6 * 60000, polling: 500 }).catch(async () => { throw new Error(`the room never came whole: ${await q.evaluate(() => { const { engine: e, store } = window.__museum, z = store.getState().zone; return JSON.stringify({ zone: z, bringing: store.getState().bringing, whole: e.whole, owing: e.rooms?.owing?.(z)?.slice(0, 4), lacking: !!e.lacking?.(z), refined: e.lits?.get(z)?.refined ?? null, works: [...(e.placed?.values() ?? [])].filter((w) => w.slot.zone === z && (!w.far || !w.near)).slice(0, 6).map((w) => `${w.slot.id}${w.far ? '' : ' not at all'}`) }) }).catch(String)}`) }); await new Promise((r) => setTimeout(r, 2500)) } }
/** And the finest points of an opened work: no picture says that something is still loading. */
const LOADING = [en, hi, bn].flatMap((x) => ['work.loading', 'room.coming'].map((k) => (x.text ?? x)[k])), still = (q) => q.evaluate((says) => says.find((t) => document.body.innerText.includes(t)), LOADING)
const finest = async (q) => { await q.waitForFunction((says) => !says.some((t) => document.body.innerText.includes(t)), { timeout: 5 * 60000, polling: 1000 }, LOADING).catch(async () => { throw new Error(`it still says: ${await still(q)}`) }) }
/** A picture that is all but black is a mistake, whatever the log says. */
const seen = async (data, most) => { const { data: d, info } = await sharp(data).resize(160, 100, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true }); let n = 0; for (let k = 0; k < d.length; k += info.channels) if (Math.max(d[k], d[k + 1], d[k + 2]) < 9) n++; const part = n / (160 * 100); if (part > most) throw new Error(`${Math.round(part * 100)} % of it is black`) }
fs.mkdirSync(out, { recursive: true })
let browser, page = null; const launch = () => puppeteer.launch({ executablePath: chrome, headless: true, protocolTimeout: 15 * 60000 /* a runner's Mac draws the largest courts slowly */, args: [...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--ignore-gpu-blocklist'], defaultViewport: { width: 1920, height: 1080 } })
browser = await launch()
const opened = async () => {
  const page = await browser.newPage(); await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]); page.on('pageerror', (e) => console.log('page error', e.message))
  /* with an hour held, or the page goes back to the visitor's own clock every twenty seconds */ await page.goto(`${base}/gallery?autostart&noarrival&shots&hour=day&quality=${process.env.TIER ?? 'medium'}`); await page.waitForFunction(() => window.__museum?.store.getState().phase === 'entered', { timeout: 60000 })
  return page
}
try {
  const save = async (name, data, w, q = 84) => { const b = Buffer.from(data.split(',')[1], 'base64'); await sharp(b).resize({ width: w }).webp({ quality: q }).toFile(`${out}/${name}.webp`); return b }
  for (const { name, w, h, ...cam } of SHOTS) {
    if (!asked(name, name.startsWith('f-') ? 'features' : 'rooms')) continue
    await tried(name, async () => {
    const t = Date.now(); page ??= await opened(); await page.setViewport({ width: w, height: h })
    await page.evaluate(async (cam) => {
      const { engine: e, store, teleport, sky } = window.__museum, [x, z, yaw, pitch, y] = cam.at, a = (yaw * Math.PI) / 180, b = (pitch * Math.PI) / 180, eye = [x, y + (cam.eye ?? 1.65), z]
      store.getState().setTimeOfDay(cam.hour); store.setState({ rain: cam.air === 'rain' || cam.air === 'storm', storm: cam.air === 'storm', torch: cam.air === 'torch' }); await new Promise((r) => setTimeout(r, 600))
      if (cam.sun) { sky(cam.sun); await new Promise((r) => setTimeout(r, 600)) } teleport(x, z, yaw, pitch, y); await new Promise((r) => setTimeout(r, 1500)) // the room is fetched before it is photographed
      e.resize(); e.visitor.update = () => { e.camera.position.set(...eye); e.camera.up.set(0, 1, 0); e.camera.lookAt(eye[0] + Math.sin(a) * Math.cos(b), eye[1] + Math.sin(b), eye[2] - Math.cos(a) * Math.cos(b)); e.camera.fov = e.fov = cam.lens; e.camera.updateProjectionMatrix(); e.camera.updateMatrixWorld() }
    }, cam)
    await whole(page) // every room in sight from there, too: from the look-out one sees into all the galleries round the court, and they come last
    const data = await page.evaluate(async (cam) => {
      const { engine: e, store } = window.__museum, a = (cam.at[2] * Math.PI) / 180
      for (let k = 0; k < 40; k++) e.frame(0.1)
      await e.settle(); for (let k = 0; k < 4; k++) e.frame(0.02); e.frame(0)
      if (cam.air === 'storm') { for (let k = 0; k < 600 && e.u.uStorm.value.x < 1; k++) { e.frame(0.05); if (k % 8 === 7) await new Promise((r) => setTimeout(r)) } if (e.u.uStorm.value.x < 1) throw new Error('the storm has not come up'); e.storm.hold(a + 0.12); for (let k = 0; k < 3; k++) e.frame(0.02) } // one flash, held at its brightest a little beside the middle
      if (store.getState().hour !== cam.hour) throw new Error(`the light is ${store.getState().hour}, not ${cam.hour}`); const got = e.canvas.toDataURL('image/png'); if (cam.air === 'storm') { e.storm.hush(); store.setState({ rain: false, storm: false }) } return got
    }, cam)
    await seen(Buffer.from(data.split(',')[1], 'base64'), 0.8); const raw = await save(name, data, w); console.log(name, Date.now() - t, 'ms')
    if (name === 'hero-gold') { await sharp(raw).resize(1200, 630, { fit: 'cover', position: 'top' }).jpeg({ quality: 86 }).toFile('app/opengraph-image.jpg'); fs.copyFileSync('app/opengraph-image.jpg', 'app/twitter-image.jpg') }
    })
  }
  // with the museum's own panels over the picture
  for (const [name, link, act] of PANELS) {
    if (!asked(name, PANELS.findIndex(([n]) => n === name) % 2 ? 'panels-b' : 'panels-a')) continue
    await tried(name, async () => {
    const q = await browser.newPage(); try {
    await q.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]); await q.setViewport({ width: 1440, height: 900 }); q.on('pageerror', (e) => console.log(name, 'page error', e.message))
    const [a, h = ''] = link.split('#'); await q.goto(`${base}/gallery${a}&autostart&noarrival&nolive&noanalytics&quality=${process.env.TIER ?? 'medium'}${h ? '#' + h : ''}`); await q.waitForFunction(() => window.__museum && ['entered', 'film'].includes(window.__museum.store.getState().phase), { timeout: 90000 })
    await whole(q); await finest(q); await q.setViewport({ width: 1440, height: 900, deviceScaleFactor: wide(name) / 1440 }); await new Promise((r) => setTimeout(r, 500)); await whole(q)
    if (act === 'stop') { await q.waitForFunction((x) => document.body.innerText.toLowerCase().includes(x), { timeout: 4 * 60000, polling: 500 }, 'more about this'); await new Promise((r) => setTimeout(r, 2500)) } // arrived, and told about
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
    else if (act === 'film') { await q.evaluate(() => { setInterval(() => { window.__museum.engine.film.t = 67.4 }, 20) }); await new Promise((r) => setTimeout(r, 2500)); await whole(q); await new Promise((r) => setTimeout(r, 2500)) } // before the tower, while its line is being said
    else if (act === 'lit') await new Promise((r) => setTimeout(r, 6000))
    else if (act) { await q.keyboard.press(`Key${act.toUpperCase()}`); await new Promise((r) => setTimeout(r, 7000)); if (name === 'f-making') { const ok = await q.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /Model with the claw/.test(x.textContent)); b?.click(); return !!b }); if (!ok) console.log('making: no such step'); await new Promise((r) => setTimeout(r, 4500)) } }
    if (!['film', 'stop'].includes(act)) { await whole(q); await finest(q) } if (act === 'views') { await q.mouse.move(500, 300); await q.mouse.move(520, 320); await new Promise((r) => setTimeout(r, 900)) } /* the row of views goes when nothing moves */ const shot = await q.screenshot({ type: 'png' }); await seen(shot, 0.4); { const line = await still(q); if (line) throw new Error(`it still says: ${line}`) }
    await sharp(shot).resize({ width: wide(name) }).webp({ quality: 84 }).toFile(`${out}/${name}.webp`); console.log(name)
    } finally { await q.close().catch(() => {}) }
    })
  }
  if (asked('film')) {
    page ??= await opened() // one day from the look-out, sixteen seconds that begin and end in the evening light of the still picture under it
    const FPS = 24, N = FPS * 16, W = 1600, H = 900, HERO = SHOTS.find((x) => x.name === 'hero-gold'), dir = fs.mkdtempSync('film-'); await page.setViewport({ width: W, height: H })
    await page.evaluate((at, lens) => { const { engine: e, teleport } = window.__museum; teleport(at[0], at[1], at[2], at[3], at[4]); e.resize(); e.film.playing = false; e.visitor.update = () => { const [p, l] = window.at; e.camera.position.set(...p); e.camera.up.set(0, 1, 0); e.camera.lookAt(...l); e.camera.fov = e.fov = lens; e.camera.updateProjectionMatrix(); e.camera.updateMatrixWorld() } }, HERO.at, HERO.lens)
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 2 * Math.PI, el = 16 + 44 * Math.cos(a + 1.548), yaw = ((HERO.at[2] + 1.2 * Math.sin(a)) * Math.PI) / 180, pitch = ((HERO.at[3] + 0.4 * (1 - Math.cos(a))) * Math.PI) / 180 // down through dusk and night, and up again
      const eye = [HERO.at[0] + 0.16 * Math.sin(a), HERO.at[4] + 1.65 + 0.03 * (1 - Math.cos(a)), HERO.at[1]], look = [eye[0] + Math.sin(yaw) * Math.cos(pitch), eye[1] + Math.sin(pitch), eye[2] - Math.cos(yaw) * Math.cos(pitch)]
      const data = await page.evaluate(async (at, el, first, dt) => { const m = window.__museum, e = m.engine; window.at = at; m.sky(el); if (first) { for (let k = 0; k < 30; k++) e.frame(0.1); await e.settle() } e.frame(dt); return e.canvas.toDataURL('image/jpeg', 0.95) }, [eye, look], el, !i, 1 / FPS)
      fs.writeFileSync(`${dir}/${String(i).padStart(4, '0')}.jpg`, Buffer.from(data.split(',')[1], 'base64')); if (i % 48 === 0) console.log('film', i, 'of', N)
    }
    const ff = (...a) => { const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', `${dir}/%04d.jpg`, ...a], { stdio: 'inherit' }); if (r.status !== 0) throw new Error('ffmpeg failed') }
    ff('-c:v', 'libvpx-vp9', '-crf', '45', '-b:v', '0', '-row-mt', '1', '-pix_fmt', 'yuv420p', `${out}/hero.webm`); ff('-c:v', 'libx264', '-crf', '27', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${out}/hero.mp4`)
    spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${out}/hero.mp4`, '-vf', 'fps=0.5,scale=640:-1,tile=2x4', '-frames:v', '1', 'app/film-image.jpg'], { stdio: 'inherit' }) // a sheet to look at, not used by the site
    fs.rmSync(dir, { recursive: true }); console.log('film', (fs.statSync(`${out}/hero.webm`).size / 1e6).toFixed(1), (fs.statSync(`${out}/hero.mp4`).size / 1e6).toFixed(1), 'MB')
  }
} finally { await browser.close() }
for (const name of took) if (!fresh(name)) { console.log('not taken:', name); process.exitCode = 1 }
fs.writeFileSync('app/landing/captured.json', JSON.stringify({ note: 'Written by docs/tools/capture-landing.mjs: the pictures in public/brand/landing/.', files: fs.readdirSync(out).sort() }, null, 1) + '\n')
