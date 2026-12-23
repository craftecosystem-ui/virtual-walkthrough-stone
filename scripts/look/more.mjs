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
async function visit(link, { still = false, phone = false, quality = 'low' } = {}) {
  const c = await b.createBrowserContext(), p = await c.newPage(); p.errors = []
  await p.setViewport(phone ? { width: 390, height: 844, isMobile: true, hasTouch: true } : { width: 1024, height: 640 })
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: still ? 'reduce' : 'no-preference' }])
  p.on('pageerror', (e) => p.errors.push(e.message.slice(0, 300))); p.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) p.errors.push(m.text().slice(0, 300)) })
  await p.goto(`${base}/gallery?quality=${quality}&nolive&noanalytics&autostart&noarrival&${link}`, { waitUntil: 'domcontentloaded', timeout: 120000 })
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
  // the page scrolls smoothly and its pictures load as they come near, so one goes to each card and waits
  async home() {
    const p = await b.newPage(); for (const [w, h, n] of [[1280, 900, 'home'], [390, 844, 'home-phone']]) {
      await p.setViewport({ width: w, height: h }); await p.goto(`${base}/`, { waitUntil: 'load' }); await p.waitForSelector('.lp-feature')
      const bad = await p.evaluate(async () => { const none = []; for (const f of document.querySelectorAll('.lp-feature')) { f.scrollIntoView({ block: 'center', behavior: 'instant' }); const t = Date.now(), got = () => [...f.querySelectorAll('img')].every((i) => i.naturalWidth) && f.querySelector('img'); while (!got() && Date.now() - t < 15000) await new Promise((r) => setTimeout(r, 100)); if (!got()) none.push(f.querySelector('h3')?.textContent) } return none })
      say(!bad.length, `${n}: every card has its picture`, bad.join(', '))
      for (const t of ['Be shown round', 'A closer look', 'Twelve views to stand in']) { await p.evaluate((t) => [...document.querySelectorAll('.lp-feature')].find((f) => f.querySelector('h3').textContent === t).scrollIntoView({ block: 'center', behavior: 'instant' }), t); await wait(1500); await p.screenshot({ path: `${out}/more-${n}-${t.split(' ')[1]}.jpg`, type: 'jpeg', quality: 80 }) }
    } await p.close()
  },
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
  async close() {
    const open = async (p, id) => { await p.evaluate((id) => { location.hash = `object=${id}` }, id); return p.until((id) => window.__museum.store.getState().open === id, 90000, id) }
    const p = await visit('lang=en#object=marcus-aurelius'); say(await p.until(() => window.__museum.store.getState().open === 'marcus-aurelius', 60000), 'a work opens'); await wait(4000); await p.shot('close-0')
    await p.keyboard.press('KeyC'); say(await p.until(() => !!document.querySelector('.st-closer'), 20000), 'C looks closely'); await wait(6000); await p.shot('close-1')
    const read = () => p.evaluate(() => { const r = document.querySelector('.st-closer__rule > div'); return { cm: r?.textContent, px: r ? r.getBoundingClientRect().width : 0, z: parseFloat(document.querySelector('.st-closer__times').textContent), seen: r ? getComputedStyle(r).visibility : '' } })
    // the measure against the camera itself: two points of the stone a known length apart
    const check = async (what) => { const r = await read(), len = parseFloat(r.cm) * (/mm/.test(r.cm) ? 0.1 : /\bm$/.test(r.cm) ? 100 : 1); const px = await p.evaluate((len) => { const e = window.__museum.engine, c = e.camera, q = e.stood(window.__museum.store.getState().open), k = q.piece.height / q.piece.real, m = c.matrixWorld.elements, P = c.projectionMatrix.elements, dist = Math.hypot(c.position.x - q.slot.x, c.position.y - q.slot.y - q.piece.height / 2, c.position.z - q.slot.z); return [(P[0] * innerWidth * 0.5 * len * 0.01 * k) / dist, dist, q.radius, m.length] }, len); say(r.seen !== 'hidden' && r.px > 10 && r.px / px[0] > 0.98 && r.px / px[0] < 1 + (px[2] * 1.6) / Math.max(0.2, px[1] - px[2]), `the measure ${what}`, `${r.cm} is ${r.px.toFixed(0)} px; at the work's middle it would be ${px[0].toFixed(0)}, ${r.z} times`) }
    await check('is true')
    const z = (await read()).z; for (let k = 0; k < 3; k++) { await p.keyboard.press('+'); await wait(200) } await wait(5000); say((await read()).z > z * 2.5, 'nearer', `${z} to ${(await read()).z}`); await check('is true close to'); await p.shot('close-2')
    await p.keyboard.press('ArrowRight'); await p.keyboard.press('KeyF'); await p.mouse.move(150, 320); await wait(6000); await p.shot('close-3-lamp'); await p.keyboard.press('KeyF')
    await p.mouse.move(700, 300); await p.mouse.wheel({ deltaY: -400 }); await wait(4000); say((await read()).z > z * 3, 'the wheel goes nearer'); await p.mouse.down(); await p.mouse.move(500, 380, { steps: 4 }); await p.mouse.up(); await wait(4000); await p.shot('close-4')
    await p.keyboard.press('Escape'); await wait(1500); say(!(await p.$('.st-closer')) && (await p.evaluate(() => window.__museum.store.getState().open)) === 'marcus-aurelius', 'Esc goes back to the work'); await p.shot('close-5-back')
    say(await open(p, 'nandi').then(() => true), 'another'); say(await open(p, 'lamassu'), 'one of unknown size'); await wait(2000); say(await p.press('Look closely'), 'the button'); await wait(4000); say(/not recorded/.test(await p.words('.st-closer__rule')), 'no measure where the size is not known'); await p.shot('close-6-unknown'); await p.end('close look')
    const f = await visit('lang=hi#object=marcus-aurelius', { phone: true }); await wait(3000); say(await f.press('पास से देखें'), 'on a phone'); await wait(6000); await f.shot('close-phone-hi'); await f.end('close look, phone')
  },
  async photo() {
    const p = await visit('lang=en#zone=hall'), hour = () => p.evaluate(() => { const s = window.__museum.store.getState(); return [s.hour, s.rain, s.torch, s.zone].join() }); await wait(3000); const was = (await hour()).split(',').slice(0, 3).join()
    await p.keyboard.press('KeyP'); say(await p.until(() => !!document.querySelector('.st-frames'), 20000), 'photo mode offers views', String(await p.$$eval('.st-frames button', (l) => l.length))); await p.shot('photo-0')
    for (const [name, want] of [['Rain in the court', 'day,true,false,court'], ['Among the pillars', 'day,false,false,hall'], ['By lamplight', 'night,false,true,hall']]) { await p.press(name); const ok = await p.until((w) => { const s = window.__museum.store.getState(); return [s.hour, s.rain, s.torch, s.zone].join() === w && window.__museum.engine.post.fade === 1 }, 120000, want); say(ok, name, await hour()); await wait(5000); await p.shot(`photo-${name.split(' ').pop()}`) }
    await p.evaluate(() => { const c = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) { window.taken = this.download; void fetch(this.href).then((r) => r.blob()).then((b) => new Promise((k) => { const f = new FileReader(); f.onload = () => k(f.result); f.readAsDataURL(b) })).then((d) => { window.picture = d }) } else c.call(this) } })
    await p.keyboard.press('Enter'); say(await p.until(() => !!window.picture, 60000), 'the picture is saved', await p.evaluate(() => window.taken)); const d = await p.evaluate(() => window.picture ?? ''); if (d) fs.writeFileSync(path.join(out, 'more-photo-saved.jpg'), Buffer.from(d.split(',')[1], 'base64'))
    await p.keyboard.press(']'); await wait(3000); await p.keyboard.press('Escape'); await wait(4000); const now = (await hour()).split(',').slice(0, 3).join(); say(now === was, 'one’s own light comes back', `${was} / ${now}`); await p.end('photo')
  },
  // the light traced live needs the middle picture setting
  async live() {
    const p = await visit('lang=en#zone=marble', { quality: 'medium' }); await wait(6000); await p.keyboard.press('KeyP'); await wait(1500); await p.shot('live-0'); await p.keyboard.press('KeyR'); say(await p.until(() => !!document.querySelector('.st-tracing'), 5000), 'R begins')
    const k = () => p.evaluate(() => document.querySelector('.st-tracing progress')?.value ?? (/traced/.test(document.querySelector('.st-tracing')?.textContent ?? '') ? 1 : 0))
    say(await p.until(() => document.querySelector('.st-tracing progress')?.value > 0.15, 240000), 'it clears while one stands still', String(await k())); await p.shot('live-1'); say(await p.until(() => /is traced/.test(document.querySelector('.st-tracing')?.textContent ?? ''), 420000), 'and is done'); await wait(700); await p.shot('live-2')
    const a = await p.at(); await p.mouse.move(400, 250); await p.mouse.down(); await p.mouse.move(520, 250, { steps: 5 }); await p.mouse.up(); await wait(600); say((await k()) < 1, 'a look round lets it go', String(await k())); await p.shot('live-3'); await p.keyboard.press('KeyR'); await wait(1500); say(!(await p.$('.st-tracing')), 'R ends it'); await p.keyboard.press('Escape'); await wait(1200)
    await p.keyboard.down('KeyW'); await wait(1500); await p.keyboard.up('KeyW'); const d = await p.at(); say(Math.hypot(a[0] - d[0], a[1] - d[1]) > 1, 'and one walks on as before', `${a} to ${d}`); await p.end('live light')
  },
  async words() {
    for (const [l, title, find] of [['hi', 'नंदी', 'नंदी'], ['bn', 'নন্দী', 'নন্দী']]) {
      const p = await visit(`lang=${l}#object=nandi`); say(await p.until(() => window.__museum.store.getState().open === 'nandi', 60000), `${l}: a work opens`); await wait(5000); say((await p.words('#st-piece-title')) === title, `${l}: its title`, await p.words('#st-piece-title')); say((await p.$eval('.ui-info__text', (n) => n.lang)) === l, `${l}: its text`, (await p.words('.ui-info__text')).slice(0, 60)); await p.shot(`words-${l}`)
      await p.keyboard.press('Escape'); await wait(2500); await p.keyboard.press('KeyL'); await wait(1500); if (await p.$('#st-q')) { for (const [q, what] of [[find, 'by its own name'], ['Nandi', 'by its English name']]) { await p.$eval('#st-q', (n) => { n.focus(); n.select() }); await p.keyboard.type(q); await wait(700); say((await p.$$eval('.st-work .ui-favs__title', (n) => n.map((k) => k.textContent))).includes(title), `${l}: found ${what}`) } await p.shot(`words-list-${l}`) } else say(false, `${l}: the list of works`)
      await p.end(`words, ${l}`)
    }
  },
  async options() {
    const p = await visit('lang=en#zone=court'), S = () => p.evaluate(() => { const m = window.__museum, c = m.engine.camera.position, v = m.engine.visitor.pos; return { up: c.y, x: v.x, z: v.z, zone: m.store.getState().zone, seals: Object.keys(JSON.parse(localStorage.getItem('stone.passport.v1') ?? '{}')) } }); await wait(3000); const was = await S()
    await p.keyboard.press('KeyU'); say(await p.until(() => window.__museum.engine.camera.position.y > 50 && window.__museum.engine.post.fade === 1, 60000), 'U lifts one up', JSON.stringify(await S())); await wait(6000); await p.shot('aloft-tower')
    await p.mouse.move(500, 300); await p.mouse.down(); await p.mouse.move(800, 260, { steps: 6 }); await p.mouse.up(); await p.mouse.wheel({ deltaY: -600 }); await wait(2500); await p.shot('aloft-turned'); say((await S()).up >= 53, 'never into the rock', (await S()).up.toFixed(1))
    for (const [n, f] of [['Over the pool', 'well'], ['The whole mountain', 'mountain']]) { await p.press(n); await wait(9000); await p.shot(`aloft-${f}`) } await p.press('Set me down'); await wait(3000); const now = await S(); say(Math.hypot(now.x - was.x, now.z - was.z) < 0.5 && now.up < 5 && now.zone === 'court', 'set down where one stood', JSON.stringify(now))
    await p.keyboard.press('KeyH'); await wait(1500); await p.evaluate(() => { const r = [...document.querySelectorAll('.ui-a11y__row, .ui-a11y__list li')].find((q) => /Sounds in words/.test(q.textContent)); r?.scrollIntoView({ block: 'center' }); r?.querySelector('button, input')?.click() }); await wait(600); await p.shot('help-heard'); await p.keyboard.press('Escape'); await wait(500)
    await p.evaluate(() => window.__museum.teleport(0, -108, 0)); say(await p.until(() => /waterfall/.test(document.querySelector('.st-heard')?.textContent ?? ''), 20000), 'the waterfall in words', await p.words('.st-heard')); await p.shot('heard')
    await p.evaluate(() => document.querySelector('.ui-hud [data-panel]').click()); await wait(1200); say(await p.evaluate(() => { const b = document.querySelector('[data-entry="trail"]'); b?.click(); return !!b }), 'the trail is in the side panel'); await wait(900)
    say(await p.press('Start the trail'), 'it starts'); await wait(700); await p.shot('trail'); await p.evaluate(() => { location.hash = 'object=lamassu' }); say(await p.until(() => /Found! 1 of 8/.test(document.querySelector('.st-toast')?.textContent ?? ''), 60000), 'the right work finds one', await p.words('.st-toast')); await p.shot('trail-found'); await p.end('options')
    const q = await visit('lang=hi#zone=court', { phone: true }); await wait(2500); await q.keyboard.press('KeyU'); say(await q.until(() => window.__museum.engine.camera.position.y > 50 && window.__museum.engine.post.fade === 1, 60000), 'lifted on a phone'); await wait(5000); await q.shot('aloft-phone-hi'); await q.press('नीचे उतारें'); await wait(2500); say(await q.evaluate(() => window.__museum.engine.camera.position.y < 5), 'and set down'); await q.shot('phone-down-hi'); await q.end('options, phone')
  },
}
for (const [name, run] of Object.entries(PARTS)) { if (only && !only.split(',').includes(name)) continue; try { await run() } catch (e) { say(false, `${name} stopped`, e.message.slice(0, 300)) } }
await b.close(); if (wrong.length) { console.log(`WRONG: ${wrong.length}\n${wrong.join('\n')}`); process.exit(1) }
