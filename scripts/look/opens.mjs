/**
 * The built site really draws: the museum opens at one quality, every room is entered and looked at to four sides, and it fails on a shader
 * that does not compile, on any error in the console or on the page, and on a room that comes out black. Unit tests see none of this: the
 * stone was once missing on every branch while all of them were green. Wants a machine with a graphics chip.
 *   node scripts/look/opens.mjs http://localhost:3000 out low|medium|high [/models/]
 * At the end every room is loaded to its last file, and what was asked for under a folder one wants to know about is listed.
 */
import fs from 'node:fs'
import path from 'node:path'
import pp from 'puppeteer-core'
import { door } from './door.mjs'
import { brokenPrograms } from './programs.mjs'
const [base = 'http://localhost:3000', out = 'out', tier = 'medium', folder = '/models/'] = process.argv.slice(2), win = process.platform === 'win32', wrong = [], errors = []
/** Of 255: darker than this is black; and the share of a room, all four sides together, that may be. */
const BLACK = 5, SHARE = Number(process.env.SHARE ?? 0.5)
fs.mkdirSync(out, { recursive: true })
const gate = await door(base), say = (ok, what, more = '') => { console.log(ok ? 'ok   ' : 'WRONG', what, more); if (!ok) wrong.push(what) }
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, protocolTimeout: 600000, args: ['--mute-audio', '--no-sandbox', '--ignore-gpu-blocklist', '--use-angle=' + (process.platform === 'darwin' ? 'metal' : win ? 'd3d11' : 'default')] })
try {
  const p = await b.newPage(), missing = new Set(); await p.setViewport({ width: 960, height: 600 })
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)))
  // what is not there is listed by its name; the console only says that something was not there
  p.on('console', (m) => { const t = m.text(); if ((m.type() === 'error' && !/Failed to load resource/.test(t)) || /INVALID_|not valid|\[stone\]/.test(t)) errors.push(t.slice(0, 300)) }); p.on('response', (r) => { if (r.status() >= 400) missing.add(`${r.status()} ${new URL(r.url()).pathname}`) })
  await p.goto(`${gate.site}/gallery?quality=${tier}&nolive&noanalytics&autostart&noarrival&lang=en`, { waitUntil: 'domcontentloaded' })
  const open = await p.waitForFunction(() => window.__museum?.store.getState().phase === 'entered', { timeout: 420000, polling: 500 }).then(() => true, () => false); say(open, `the museum opens, ${tier}`)
  if (open) {
    const rooms = await p.evaluate(() => { window.__museum.engine.setHour('day'); return [...new Set([...window.__museum.engine.placed.values()].map((q) => q.slot.zone))] }); say(rooms.length > 0, 'there are rooms', rooms.length)
    for (const z of rooms) {
      gate.where = z
      await p.evaluate((z) => window.__museum.engine.visitor.goTo(z), z); await new Promise((r) => setTimeout(r, 1500))
      const rest = await p.waitForFunction(() => !window.__museum.engine.busy && window.__museum.engine.post.fade >= 1, { timeout: 90000, polling: 250 }).then(() => true, () => false)
      const r = await p.evaluate(async (BLACK) => {
        const e = window.__museum.engine, v = e.visitor, was = v.yaw, c = document.createElement('canvas'), shots = []; c.width = 160; c.height = 100; const g = c.getContext('2d', { willReadFrequently: true }); let dark = 0, all = 0, light = 0
        for (let k = 0; k < 4; k++) {
          v.yaw = was + (k * Math.PI) / 2; for (let i = 0; i < 25; i++) await new Promise((r) => requestAnimationFrame(r))
          e.frame(0); g.drawImage(e.canvas, 0, 0, 160, 100); const d = g.getImageData(0, 0, 160, 100).data; for (let i = 0; i < d.length; i += 4) { const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; all++; light += l; if (l < BLACK) dark++ }
          shots.push(c.toDataURL('image/jpeg', 0.8))
        }
        v.yaw = was; return { dark: dark / all, light: light / all, shots }
      }, BLACK)
      r.shots.forEach((s, k) => fs.writeFileSync(path.join(out, `opens-${tier}-${z}-${k}.jpg`), Buffer.from(s.split(',')[1], 'base64')))
      say(r.dark < SHARE, `${z} is not black`, `${(r.dark * 100).toFixed(0)} % black, light ${r.light.toFixed(0)} of 255${rest ? '' : ', still busy after 90 s'}`)
    }
    say(await p.waitForFunction(() => window.__museum.engine.rooms.left === 0 && !window.__museum.engine.busy, { timeout: 300000, polling: 500 }).then(() => true, () => false), 'every room is here to its last file', await p.evaluate(() => `${window.__museum.engine.rooms.left} left`))
    const g = await brokenPrograms(p); say(g.n > 0 && !g.bad.length, `every shader compiles, ${tier}`, `${g.n} programs ${g.bad.join(' | ')}`)
  }
  say(!errors.length, 'no error in the console', [...new Set(errors)].slice(0, 6).join(' | ')); if (missing.size) console.log('not there:', [...missing].slice(0, 20).join(', '))
  const mine = gate.asked.filter((a) => a[2].startsWith(folder)); console.log(`${gate.asked.length} requests, ${new Set(gate.asked.map((a) => a[2])).size} files; under ${folder}: ${mine.length}`); for (const m of new Set(mine.map(([w, s, u]) => `${s} ${u} from ${w}`))) console.log('  ', m)
} finally { await b.close(); gate.close() }
console.log(wrong.length ? `\nWRONG: ${wrong.join('; ')}` : '\nall well'); process.exit(wrong.length ? 1 : 0)
