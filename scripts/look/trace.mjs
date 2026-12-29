/**
 * What a visitor's eye meets, frame by frame: how bright the finished canvas is at the moment the browser shows it, against everything that
 * could change it. Finds blinks that no single picture shows. The museum runs as it does for a visitor: nothing is pinned.
 *   node scripts/look/trace.mjs https://carved-mountain.vercel.app out [tier]
 */
import fs from 'node:fs'
import path from 'node:path'
import pp from 'puppeteer-core'
const [base = 'https://carved-mountain.vercel.app', out = 'out', tier = 'medium'] = process.argv.slice(2), wrong = []
fs.mkdirSync(out, { recursive: true }); const say = (ok, what, more = '') => { console.log(ok ? 'ok   ' : 'WRONG', what, more); if (!ok) wrong.push(what) }
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', headless: true, protocolTimeout: 600000, args: ['--enable-gpu', '--ignore-gpu-blocklist'], defaultViewport: { width: 1536, height: 864, deviceScaleFactor: 1.25 } }), p = await b.newPage()
try {
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]); await p.goto(`${base}/gallery?autostart&noarrival&nolive&noanalytics&lang=en&hour=day&quality=${tier}`)
  await p.waitForFunction(() => window.__museum?.store.getState().phase === 'entered', { timeout: 150000 }); await new Promise((r) => setTimeout(r, 3000)); const open = () => p.waitForFunction(() => { const e = window.__museum.engine; return e.post.shut === 1 && !e.busy && !e.late.size && [...e.lits.values()].every((l) => l.ready) && e.hung }, { timeout: 180000, polling: 200 }) // every room stands
  await p.evaluate(() => {
    const e = window.__museum.engine, g = e.gl.getContext(), was = e.frame.bind(e), px = new Uint8Array(4); window.log = []
    const lum = () => { g.bindFramebuffer(g.FRAMEBUFFER, null); let s = 0; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { g.readPixels(((i + 0.5) / 6) * g.drawingBufferWidth, ((j + 0.5) / 4) * g.drawingBufferHeight, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); s += (px[0] + px[1] + px[2]) / 3 } return +(s / 24).toFixed(1) }
    let last = 0
    e.fixedScale = false // a tier named in the address pins the size of the picture; a visitor's is not
    e.frame = (step) => { if (e.held && step === undefined) return was(step); const t = performance.now(); was(step); const l = lum(), c = e.camera.position; window.log.push({ t: +t.toFixed(0), gap: +(t - last).toFixed(1), l, cpu: +e.stats.ms.toFixed(1), scale: +e.stats.scale.toFixed(2), now: +e.scale.toFixed(2), fade: +e.post.fade.toFixed(2), expo: +e.expo.toFixed(2), zone: window.__museum.store.getState().zone, air: e.film.aerial, at: +e.film.t.toFixed(2), y: +c.y.toFixed(1), z: +c.z.toFixed(1), hour: window.__museum.store.getState().hour }); last = t }
  })
  const take = () => p.evaluate(() => { const a = window.log; window.log = []; return a }), dips = (a) => a.filter((q, i) => i > 2 && i < a.length - 3 && q.fade > 0.99 && a[i - 1].fade > 0.99 && q.l < 0.55 * Math.min(a[i - 1].l, Math.max(a[i + 1].l, a[i + 2].l)))
  // 1. the tower, looked at while the picture finds its size
  await p.evaluate(() => { window.__museum.teleport(9, 30, -22, 12); window.log = [] }); const asked = Date.now(); await p.waitForFunction(() => window.__museum.engine.post.shut === 1, { timeout: 90000, polling: 50 }); console.log('      a jump 3 s after entering opens on the Court after', ((Date.now() - asked) / 1000).toFixed(1), 's'); await open(); await take(); await new Promise((r) => setTimeout(r, 25000)); let a = await take(); fs.writeFileSync(path.join(out, 'tower.json'), JSON.stringify(a))
  const gaps = a.map((q) => q.gap).sort((x, y) => x - y); console.log('      tower:', a.length, 'frames; gap middle', gaps[gaps.length >> 1], 'ms, worst tenth', gaps[Math.floor(gaps.length * 0.9)], 'ms; cpu middle', a.map((q) => q.cpu).sort((x, y) => x - y)[a.length >> 1], 'ms; sizes', [...new Set(a.map((q) => q.now))].join(' '))
  let d = dips(a); say(a.some((q) => q.l > 30), 'the tower stands in the light', String(a.at(-1)?.l)); say(!d.length, 'the picture never blinks before the tower', d.slice(0, 6).map((q) => JSON.stringify(q)).join('\n        ')); await p.screenshot({ path: path.join(out, 'tower.jpg'), type: 'jpeg', quality: 92 })
  // 2. the same view as a weak laptop shows it, and at full size
  for (const k of [0.8, 1]) { await p.evaluate((k) => { const e = window.__museum.engine; e.fixedScale = true; e.scale = k; e.resize() }, k); await new Promise((r) => setTimeout(r, 1500)); await p.screenshot({ path: path.join(out, `tower-${tier}-${k}.jpg`), type: 'jpeg', quality: 92 }) }
  // how much of a still picture changes by itself from one frame to the next, and as the head turns by a hair
  const crawl = await p.evaluate(async () => { const e = window.__museum.engine, g = e.gl.getContext(), W = g.drawingBufferWidth, H = g.drawingBufferHeight, w = Math.min(900, W >> 1), h = Math.min(700, H >> 1), grab = () => { e.frame(1 / 60); const a = new Uint8Array(w * h * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels((W - w) >> 1, (H - h) >> 1, w, h, g.RGBA, g.UNSIGNED_BYTE, a); return a }, diff = (a, b) => { let n = 0, s = 0; for (let i = 0; i < a.length; i += 4) { const d = Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); s += d; if (d > 45) n++ } return [+((n / (w * h)) * 100).toFixed(2), +(s / (w * h) / 3).toFixed(2)] }
    e.held = true; for (let k = 0; k < 20; k++) e.frame(1 / 60); const a = grab(), b = grab(), v = e.visitor, y = v.yaw; const still = diff(a, b); let turn = [0, 0]; for (let k = 0; k < 8; k++) { const c = grab(); v.yaw = y + 0.0002 * (k + 1); const d = diff(c, grab()); turn = [turn[0] + d[0] / 8, turn[1] + d[1] / 8] } v.yaw = y; e.held = false; e.fixedScale = false; return { still, turn: turn.map((q) => +q.toFixed(2)) } })
  console.log('      crawl (percent of pixels that jump, mean change of 255): still', crawl.still.join(' '), '; turning by a hair', crawl.turn.join(' ')); await take()
  // 3. the film, in even steps of a twentieth of a second so that a slow machine sees the same film; in pieces, because at High it takes longer than one call may last
  await p.evaluate(() => { const e = window.__museum.engine; e.held = true; e.film.hours = true; e.film.play(0, 300); window.log = [] }); a = []
  for (let more = true, n = 0; more && n < 16; n++) { more = await p.evaluate(async () => { const e = window.__museum.engine; for (let k = 0; e.film.playing && k < 400; k++) { e.frame(0.05); if (k % 12 === 0) await new Promise((r) => requestAnimationFrame(r)) } return e.film.playing }); a.push(...await take()) }
  await p.evaluate(() => { window.__museum.engine.held = false })
  fs.writeFileSync(path.join(out, 'film.json'), JSON.stringify(a)); d = dips(a); say(!d.length, 'no single dark frame in the film', d.slice(0, 6).map((q) => JSON.stringify(q)).join('\n        '))
  // slow blackouts: the picture dark for a while with nothing asking for it
  const runs = []; let from = -1; a.forEach((q, i) => { const dark = q.l < 16 && q.fade > 0.99; if (dark && from < 0) from = i; if (!dark && from >= 0) { if (i - from > 6) runs.push([a[from].at, a[i].at, a[from].zone, a[from].hour, Math.min(...a.slice(from, i).map((x) => x.l))]); from = -1 } })
  say(!runs.length, 'the film is never dark for a while', runs.map((r) => r.join(' ')).join('\n        ')); for (let i = 0; i < a.length; i += 40) { const q = a[i]; console.log('      ', q.at, 'light', q.l, 'expo', q.expo, q.zone, q.air ? 'air' : '', q.hour, 'y', q.y) }
} finally { await b.close() }
console.log(wrong.length, 'wrong'); process.exitCode = wrong.length ? 1 : 0
