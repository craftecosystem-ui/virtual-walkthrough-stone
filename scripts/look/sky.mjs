/**
 * The time dial, travel by the plan and the three collections, played against a running production build with a real mouse.
 *   node scripts/look/sky.mjs [http://localhost:3210] [folder for pictures]
 */
import fs from 'node:fs'
import path from 'node:path'
import pp from 'puppeteer-core'
const [base = 'http://localhost:3210', out] = process.argv.slice(2), win = process.platform === 'win32'; if (out) fs.mkdirSync(out, { recursive: true })
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, args: [...(win ? ['--use-angle=d3d11'] : []), '--window-size=1280,760'], defaultViewport: { width: 1280, height: 720 } })
const p = await b.newPage(), wrong = [], say = (ok, what, more = '') => { console.log(ok ? 'ok   ' : 'WRONG', what, more); if (!ok) wrong.push(what) }, wait = (ms) => new Promise((k) => setTimeout(k, ms)), shot = async (n) => { if (out) await p.screenshot({ path: path.join(out, n + '.jpg'), type: 'jpeg', quality: 82 }) }
const S = () => p.evaluate(() => { const m = window.__museum, e = m.engine, v = e.visitor, s = m.store.getState(); return { hour: s.hour, zone: s.zone, w: e.u.uW.value.toArray(), x: v.pos.x, z: v.pos.z, y: e.camera.position.y, flight: e.flight, clear: window.__clear, open: s.open, text: document.querySelector('.ui-daydial__time')?.textContent } })
/** Slow machines take longer: wait for the thing itself, holding keys meanwhile, and give back what is seen last. */
const till = async (ok, ms, keys = []) => { const end = Date.now() + ms; for (const k of keys) await p.keyboard.down(k); let q = await S(); while (!ok(q) && Date.now() < end) { await new Promise((r) => setTimeout(r, 80)); q = await S() } for (const k of keys) await p.keyboard.up(k); return q }
p.on('pageerror', (e) => { console.log('page error', e.message.slice(0, 300)); wrong.push('page error') })
try {
  await p.emulateTimezone('Asia/Kolkata'); await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]); await p.goto(base + '/gallery?autostart&noarrival', { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__museum?.store.getState().phase === 'entered' && window.__museum.engine.visitor.body, { timeout: 180000 }); await wait(700); await p.click('.ui-atmos > .ui-icon-btn'); await wait(400)
  let a = await S(); const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })), hh = now.getHours() + now.getMinutes() / 60, t = a.text.split(':').map(Number)
  say(Math.abs(t[0] + t[1] / 60 - hh) < 0.05, 'the museum keeps the visitor’s clock', `${a.text}, ${a.hour}`); await shot('0-now'); await p.waitForFunction(() => { const e = window.__museum.engine; return !e.busy && !e.late.size && [...e.lits.values()].every((l) => l.ready) && e.hung }, { timeout: 180000, polling: 200 })
  await p.evaluate(() => window.__museum.teleport(14, 24, -30, 8)); const box = await (await p.$('.ui-daydial__svg')).boundingBox(), at = (h) => [box.x + ((12 + (h / 24) * 224) / 248) * box.width, box.y + box.height * 0.6]
  let last = null; for (const h of [5.5, 6.25, 7, 9, 13, 16, 17, 17.6, 18.25, 20]) { await p.mouse.click(...at(h)); await wait(450); a = await S(); await shot('sky-' + String(h).replace('.', '_')); console.log('     ', a.text, a.hour, a.w.map((x) => x.toFixed(2)).join(' ')); last = a }
  say(last.hour === 'night', 'the sun sets when it is dragged down'); await p.evaluate(() => [...document.querySelectorAll('.ui-atmos__chips button')][0].click()); a = await till((q) => q.hour === 'day' && q.w[0] === 1, 20000); say(a.hour === 'day' && a.w[0] === 1, 'Day is the finished daylight')
  await p.keyboard.press('Escape'); await p.keyboard.down('Shift'); await p.keyboard.press('m'); await p.keyboard.up('Shift'); await wait(500); await shot('plan')
  // it flies only if every work on the way through the air is up, else it is a cut: which of the two was due is what the museum itself found
  await p.evaluate(() => { const e = window.__museum.engine, was = e.clear.bind(e); e.clear = (...a) => (window.__clear = was(...a)) }); await p.evaluate(() => [...document.querySelectorAll('.st-room')].find((q) => /Descent/.test(q.textContent)).click()); a = await till((q) => q.y > 50 || (q.clear === false && q.zone === 'stepwell'), 90000) /* it leaves when the room it goes to stands */; say(a.clear ? a.flight === 'stepwell' && a.y > 50 : a.clear === false && a.zone === 'stepwell', a.clear ? 'the plan lifts one over the mountain' : 'a work on the way is not up yet: the plan cuts to the room', a.y.toFixed(0) + ' m'); await shot('fly-1'); await wait(900); await shot('fly-2')
  await p.waitForFunction(() => !window.__museum.engine.flight, { timeout: 40000 }); await wait(500); a = await S(); say(a.zone === 'stepwell' && a.y < 6, 'and sets one down there'); await shot('landed')
  await p.keyboard.press('l'); await wait(500); await p.evaluate(() => [...document.querySelectorAll('.st-seg button')][1].click()); await wait(200); const n = await p.evaluate(() => document.querySelectorAll('.st-work').length); say(n === 15, 'the workshop’s own collection has fifteen', String(n)); await shot('works')
  await p.evaluate(() => [...document.querySelectorAll('.st-work')].find((q) => /Owl/.test(q.textContent)).click()); await wait(1000); await p.keyboard.press('x'); await wait(2600); a = await S(); say(a.open === 'owl' && !a.flight, 'a key ends the flight and the work opens'); await shot('owl')
  await p.keyboard.press('Escape'); await wait(900); await p.evaluate(() => window.__museum.teleport(-45.1, 28.4, 233, 2)); await wait(3500); await shot('bazaar')
} finally { await b.close() }
console.log(wrong.length ? `${wrong.length} wrong` : 'all right'); process.exitCode = wrong.length ? 1 : 0
