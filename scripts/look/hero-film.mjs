/**
 * The film behind the first picture of the home page: one evening, eighteen seconds, the eye travelling slowly there and back.
 *   npx tsx scripts/look/hero-film.mjs draw <out> <share> <of>    one machine's share of the pictures, as <number>.png, and two more that belong to the next share
 *   npx tsx scripts/look/hero-film.mjs still <out>                hero-night, and both for phones, from the place where the film begins
 *   npx tsx scripts/look/hero-film.mjs join <folder> <out>        compares the joints point by point and makes hero.webm, hero.mp4, hero-gold.webp, the share cards and pictures to look at (needs ffmpeg)
 * Every picture is one step of time after the one before, however long it takes to draw. Each machine goes through all the steps from the first, so that water, birds and flames are the same on all of them.
 * The path of the eye closes by itself. The rest does not: the film begins a little before its beginning, and its last second and a half goes over into that, and so into its own first picture.
 */
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import sharp from 'sharp'
import { jpeg, open, stand } from './browser.mjs'

/** Where the eye begins, where it is halfway, how far it swings aside on the way; what it looks at, at both ends; the lens, upright. */
export const VIEW = { hour: 'gold', eye: [-17, 12.5, -125.5], half: [-14.5, 7.5, -128.5], aside: [0.6, 0, -0.4], look: [5, 7, -178], lookHalf: [5, 0, -179], lens: 70, tall: { look: [1, 7, -186], lens: 78 } }
const FPS = 30, N = FPS * 18, OVER = FPS * 1.5, ALL = N + OVER, W = 1920, H = 1080, BEFORE = 90, /** the far clouds go so many radians a second round the horizon: a few points of the picture */ DRIFT = 0.0006, name = (i) => `${String(i).padStart(4, '0')}.png`
const eyeAt = (v, i) => { const a = ((((i - OVER) % N) + N) % N / N) * 2 * Math.PI, k = (1 - Math.cos(a)) / 2, mix = (p, q) => p.map((x, j) => x + (q[j] - x) * k); return { eye: mix(v.eye, v.half).map((x, j) => x + v.aside[j] * Math.sin(a)), look: mix(v.look, v.lookHalf) } }
const [mode, out = 'out', share = '0', of = '1'] = process.argv.slice(2)

/** The museum on High, with everything on the whole path loaded; from then on nothing is fetched, changed for a finer copy or put away. */
async function ready(w, h, v) {
  const { page, close } = await open('high'); await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 })
  await page.evaluate(() => { const { e } = window.S; e.resize(); e.sparing = false; e.filmExpo = () => { const p = e.camera.position; return p.y > 14 ? e.expoAt('rim') : e.expoFor(window.S.get().zone, p.z) } })
  await place(page, v.hour, v.eye, v.look, v.lens)
  for (let k = 1; k < 8; k++) { const { eye, look } = eyeAt(v, OVER + Math.round((k / 8) * N)); await place(page, v.hour, eye, look, v.lens) }
  await place(page, v.hour, v.eye, v.look, v.lens); return { page, close }
}
async function place(page, hour, eye, look, lens) {
  await page.evaluate((l) => { const { e } = window.S; e.fov = e.camera.fov = l; e.camera.updateProjectionMatrix() }, lens); const shot = await stand(page, hour, eye, look)
  const without = await page.evaluate(async () => { // every work in sight in its finer copy, or it would change in the middle of the film
    const { e, get } = window.S, lacks = () => [...e.placed.values()].filter((q) => !q.far && e.off(q) < 95 && e.seen(get().zone).includes(q.slot.zone)); e.film.playing = true
    for (let k = 0; k < 4000 && (lacks().length || e.busy || !e.skyward); k++) { e.stream(); e.frame(0); await new Promise((r) => setTimeout(r, 25)) } return lacks().map((q) => q.slot.id) })
  if (without.length) throw new Error(`not here: ${without}`); return shot
}
if (mode === 'draw') {
  fs.mkdirSync(out, { recursive: true }); const from = Math.floor((ALL * share) / of), to = Math.min(ALL, Math.floor((ALL * (+share + 1)) / of) + 2), began = Date.now(), { page, close } = await ready(W, H, VIEW)
  console.log('ready after', Math.round((Date.now() - began) / 1000), 's; pictures', from, 'to', to - 1)
  await page.evaluate(() => { let s = 7; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }; const { e } = window.S; e.film.playing = true; e.u.uTime.value = 60; e.frame(0); window.TURN = e.clouds?.turn.x ?? 0 })
  let t = Date.now(); const says = []
  for (let i = -BEFORE; i < to; i++) {
    const { eye, look } = eyeAt(VIEW, i), keep = i >= from
    const b = await page.evaluate((eye, look, dt, keep, at, drift) => { const { e } = window.S, c = e.camera; c.position.set(...eye); c.up.set(0, 1, 0); c.lookAt(...look); c.updateMatrixWorld(); if (e.clouds) e.clouds.turn.x = window.TURN + at * drift; e.frame(dt); return keep ? e.canvas.toDataURL('image/png').split(',')[1] : '' }, eye, look, 1 / FPS, keep, i / FPS, DRIFT)
    if (keep) fs.writeFileSync(path.join(out, name(i)), Buffer.from(b, 'base64'))
    if (i === from) { console.log('came to its first picture in', Math.round((Date.now() - t) / 1000), 's'); t = Date.now() }
    if (i === from || i === to - 1) says.push(await page.evaluate(() => { const { e, get } = window.S; return { time: +e.u.uTime.value.toFixed(4), expo: +e.expo.toFixed(5), zone: get().zone, canvas: `${e.canvas.width}x${e.canvas.height}`, near: [...e.placed.values()].filter((q) => q.near).length, busy: e.busy } }))
  }
  console.log('each', Math.round((Date.now() - t) / (to - from)), 'ms', JSON.stringify(says)); await close()
}
if (mode === 'still') {
  fs.mkdirSync(out, { recursive: true })
  for (const [n, hour, tall] of [['hero-gold-tall', VIEW.hour, true], ['hero-night-tall', 'night', true], ['hero-night', 'night', false]]) {
    const v = { ...VIEW, hour, ...(tall ? VIEW.tall : {}) }, { page, close } = await ready(tall ? 900 : W, tall ? 1400 : H, { ...v, half: v.eye, aside: [0, 0, 0], lookHalf: v.look })
    await sharp(jpeg(await page.evaluate(() => window.S.e.canvas.width && (window.S.e.frame(0), window.S.e.canvas.toDataURL('image/png'))))).webp({ quality: 86 }).toFile(path.join(out, `${n}.webp`)); console.log(n); await close()
  }
}
if (mode === 'join') {
  const to = share; fs.mkdirSync(to, { recursive: true }); const parts = fs.readdirSync(out).filter((d) => /^pictures-\d+$/.test(d)).sort((a, b) => +a.split('-')[1] - +b.split('-')[1]), all = path.join(out, 'all'); fs.mkdirSync(all, { recursive: true })
  const raw = (f) => sharp(f).removeAlpha().raw().toBuffer(), differ = async (a, b) => { const [p, q] = await Promise.all([raw(a), raw(b)]); let most = 0, sum = 0, far = 0; for (let k = 0; k < p.length; k++) { const d = Math.abs(p[k] - q[k]); sum += d; if (d > most) most = d; if (d > 8) far++ } return { most, mean: +(sum / p.length).toFixed(4), far: `${((100 * far) / p.length).toFixed(3)} %` } }
  for (const d of parts) for (const f of fs.readdirSync(path.join(out, d)).sort()) { const a = path.join(all, f), b = path.join(out, d, f); if (fs.existsSync(a)) console.log('joint', f, JSON.stringify(await differ(a, b))); fs.copyFileSync(b, a) }
  const n = fs.readdirSync(all).length; console.log(n, 'pictures of', ALL); if (n !== ALL) throw new Error('pictures are missing')
  for (const k of [10, 150, 300, 450]) console.log('one step at', k, JSON.stringify(await differ(path.join(all, name(k)), path.join(all, name(k + 1))))) // to set the joints beside
  const first = path.join(all, name(OVER)); await sharp(first).webp({ quality: 86 }).toFile(path.join(to, 'hero-gold.webp')); for (const x of ['opengraph', 'twitter']) await sharp(first).resize(1200, 630, { fit: 'cover', position: 'top' }).jpeg({ quality: 88 }).toFile(path.join(to, `${x}-image.jpg`))
  const ff = (...a) => { const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...a], { stdio: 'inherit' }); if (r.status !== 0) throw new Error('ffmpeg failed') }
  // the colours of the web, said in the file too, or the film would be a shade beside the still
  const told = ['-an', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'], whole = path.join(out, 'whole.mkv'), log = path.join(out, 'log'), rate = process.env.RATE ?? '2950k' /* 6.6 MB */
  ff('-framerate', `${FPS}`, '-start_number', `${OVER}`, '-i', path.join(all, '%04d.png'), '-framerate', `${FPS}`, '-t', `${OVER / FPS}`, '-i', path.join(all, '%04d.png'), '-filter_complex', `[0]format=gbrp,settb=AVTB[a];[1]format=gbrp,settb=AVTB[b];[a][b]xfade=transition=fade:duration=${OVER / FPS}:offset=${(N - OVER) / FPS},scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p`, '-c:v', 'ffv1', ...told, whole)
  const run = (...a) => { const t = Date.now(); ff(...a); return Math.round((Date.now() - t) / 1000) }, ends = (p, f) => (p === '1' ? ['-f', 'null', '/dev/null'] : f)
  // one whole picture at the beginning and none after it, and in the mp4 twice the room for both ends: where a film starts anew the picture gives a small beat, and here that is only at the loop
  for (const p of ['1', '2']) console.log('webm', p, run('-i', whole, '-c:v', 'libvpx-vp9', '-b:v', rate, '-pass', p, '-passlogfile', log, '-row-mt', '1', '-threads', '4', '-tile-columns', '2', '-g', '600', '-quality', 'good', '-cpu-used', p === '1' ? '4' : '1', ...told, ...ends(p, [path.join(to, 'hero.webm')])), 's')
  for (const p of ['1', '2']) console.log('mp4', p, run('-i', whole, '-c:v', 'libx264', '-b:v', rate, '-maxrate', '14000k', '-bufsize', '28000k', '-g', '600', '-x264-params', `zones=0,24,b=2.2/${N - 30},${N - 1},b=2.2`, '-preset', 'slower', '-aq-mode', '3', '-pass', p, '-passlogfile', `${log}4`, ...told, ...ends(p, ['-movflags', '+faststart', path.join(to, 'hero.mp4')])), 's')
  for (const f of ['hero.webm', 'hero.mp4']) {
    const src = path.join(to, f), n = f.replace('.', '-'); ff('-i', src, '-vf', `select='not(mod(n,${N / 12}))',scale=960:-1,tile=3x4:padding=6`, '-frames:v', '1', path.join(to, `${n}-sheet.jpg`)); ff('-i', src, '-frames:v', '1', path.join(to, `${n}-first.png`)); ff('-sseof', '-0.2', '-i', src, '-update', '1', path.join(to, `${n}-last.png`))
    ff('-ss', '9', '-i', src, '-frames:v', '1', path.join(to, `${n}-middle.png`)); console.log(f, (fs.statSync(src).size / 1e6).toFixed(2), 'MB, last to first', JSON.stringify(await differ(path.join(to, `${n}-last.png`), path.join(to, `${n}-first.png`))), 'first to the still', JSON.stringify(await differ(path.join(to, `${n}-first.png`), first)))
  }
}
