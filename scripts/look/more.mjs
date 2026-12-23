/**
 * What came over from the older museums, tried as a visitor would: the guided tour on foot, the close look with its measure, framed views and
 * the works in Hindi and Bengali. Made to run without a graphics card, on the lightest picture setting, so only what happens is judged.
 *   node scripts/look/more.mjs http://localhost:3000 out [tour,close,photo,words,trail]
 */
import fs from 'node:fs'
import path from 'node:path'
import pp from 'puppeteer-core'
const [base = 'http://localhost:3000', out = 'out', only] = process.argv.slice(2), wrong = [], win = process.platform === 'win32', T0 = Date.now()
fs.mkdirSync(out, { recursive: true })
const wait = (ms) => new Promise((k) => setTimeout(k, ms)), say = (ok, what, more = '') => { console.log(`${((Date.now() - T0) / 1000).toFixed(0).padStart(4)} s`, ok ? 'ok   ' : 'WRONG', what, more); if (!ok) wrong.push(what) }
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, protocolTimeout: 600000, args: ['--enable-unsafe-swiftshader', '--mute-audio', '--no-sandbox'] })
/** A page inside the museum. */
async function visit(link, { still = false, phone = false } = {}) {
  const c = await b.createBrowserContext(), p = await c.newPage(); p.errors = []
  await p.setViewport(phone ? { width: 390, height: 844, isMobile: true, hasTouch: true } : { width: 1024, height: 640 })
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: still ? 'reduce' : 'no-preference' }])
  p.on('pageerror', (e) => p.errors.push(e.message.slice(0, 300))); p.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) p.errors.push(m.text().slice(0, 300)) })
  await p.goto(`${base}/gallery?quality=low&nolive&noanalytics&autostart&noarrival&${link}`, { waitUntil: 'domcontentloaded', timeout: 120000 })
  await p.waitForFunction(() => window.__museum?.store.getState().phase === 'entered', { timeout: 420000, polling: 500 })
  p.shot = async (name) => { await p.screenshot({ path: path.join(out, `more-${name}.jpg`), type: 'jpeg', quality: 82 }) }
  p.words = (sel) => p.$eval(sel, (n) => n.textContent.trim()).catch(() => '')
  p.press = async (label) => p.evaluate((label) => { const n = [...document.querySelectorAll('button')].find((q) => (q.getAttribute('aria-label') ?? q.textContent).trim() === label && q.getClientRects().length); n?.click(); return !!n }, label)
  p.until = (f, ms, ...a) => p.waitForFunction(f, { timeout: ms, polling: 250 }, ...a).then(() => true, () => false)
  p.at = () => p.evaluate(() => { const v = window.__museum.engine.visitor.pos; return [v.x, v.z].map((q) => +q.toFixed(2)) })
  p.end = async (name) => { say(!p.errors.length, `${name}: nothing broke`, p.errors.slice(0, 3).join(' | ')); await c.close() }
  return p
}
const look = (p, stage, ms) => p.until((s) => document.querySelector('.st-guide')?.dataset.stage === s, ms, stage)
const PARTS = {
  async tour() {
    const p = await visit('guided=2&lang=en'); say(await look(p, 'look', 60000), 'the tour starts', await p.words('.ui-tour__title')); await wait(1500); await p.shot('tour-stop')
    const a = await p.at(); say(await p.press('Next stop'), 'next is there'); await wait(600); say((await p.$eval('.st-guide', (n) => n.dataset.stage)) === 'walk', 'it walks on'); await p.shot('tour-walk')
    say(await look(p, 'look', 240000), 'and gets there on foot', await p.words('.ui-tour__title')); const d = await p.at(); say(Math.hypot(d[0] - a[0], d[1] - a[1]) > 8, 'somewhere else', `${a} to ${d}`)
    await wait(4000); const n = await p.evaluate(() => { const m = window.__museum.engine, q = m.stood('nandi').slot, v = m.visitor, d = Math.hypot(q.x - v.pos.x, q.z - v.pos.z); return [d, ((q.x - v.pos.x) * Math.sin(v.yaw) - (q.z - v.pos.z) * Math.cos(v.yaw)) / d] }); say(n[0] < 6 && n[1] > 0.95, 'before Nandi, turned to it', n.map((v) => v.toFixed(2)).join(', '))
    await p.keyboard.press('Space'); await wait(400); say((await p.$eval('.st-guide', (n) => n.dataset.held)) === 'asked', 'space pauses'); await p.keyboard.press('Space'); await wait(400); say(!(await p.$eval('.st-guide', (n) => n.dataset.held)), 'and goes on')
    await p.keyboard.down('KeyS'); await wait(3500); await p.keyboard.up('KeyS'); await wait(500); say((await p.$eval('.st-guide', (n) => n.dataset.held)) === 'strayed', 'a step of one’s own pauses it'); await p.shot('tour-strayed')
    await p.press('Go on'); await wait(500); say(await look(p, 'look', 120000), 'and it leads back')
    say(await p.press('More about this'), 'more about this'); say(await p.until(() => window.__museum.store.getState().open === 'nandi', 30000), 'opens the work'); await p.keyboard.press('Escape'); say(await p.until(() => !!document.querySelector('.st-guide'), 30000), 'and the card is back afterwards')
    await p.keyboard.press(']'); await wait(400); await p.keyboard.press(']'); say(await look(p, 'look', 60000), 'pressed twice it is there at once', await p.words('.ui-tour__title'))
    await p.keyboard.press('Escape'); await wait(400); say(!(await p.$('.st-guide')), 'Esc ends it'); await p.end('tour')
    const l = await visit('guided=25&lang=hi', { still: true }); say(await look(l, 'look', 60000), 'in Hindi, with motion reduced', await l.words('.ui-tour__title')); await l.press('अगला पड़ाव'); say(await l.until(() => document.querySelector('.st-guide')?.dataset.stage === 'look' && window.__museum.store.getState().zone === 'rim', 90000), 'the last stop is on the terrace'); await l.shot('tour-rim-hi'); await l.press('अगला पड़ाव'); await wait(500); say((await l.$eval('.st-guide', (n) => n.dataset.stage)) === 'done', 'and there it ends'); await l.shot('tour-end-hi'); await l.end('tour, still')
    const f = await visit('guided=5&lang=bn', { phone: true }); say(await look(f, 'look', 60000), 'on a phone', await f.words('.ui-tour__title')); await wait(1500); await f.shot('tour-phone-bn'); await f.end('tour, phone')
  },
}
for (const [name, run] of Object.entries(PARTS)) { if (only && !only.split(',').includes(name)) continue; try { await run() } catch (e) { say(false, `${name} stopped`, e.message.slice(0, 300)) } }
await b.close(); if (wrong.length) { console.log(`WRONG: ${wrong.length}\n${wrong.join('\n')}`); process.exit(1) }
