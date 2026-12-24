/**
 * Photographs the interface in every state: home page, door, toolbar and its menus, map, panels, on a desk and on a phone. The museum of
 * clay has the same class names, so the same run against it gives the pictures to compare with.
 *   node scripts/look/ui.mjs http://localhost:3000 out [stone|clay] [desk|phone]
 */
import fs from 'node:fs'
import path from 'node:path'
import pp from 'puppeteer-core'
import { LANGUAGES } from '../../src/stone/i18n/languages.ts'
const [base = 'http://localhost:3000', out = 'out', site = 'stone', only] = process.argv.slice(2), stone = site === 'stone', wrong = []
fs.mkdirSync(out, { recursive: true })
const wait = (ms) => new Promise((k) => setTimeout(k, ms)), say = (ok, what, more = '') => { console.log(ok ? 'ok   ' : 'WRONG', site, what, more); if (!ok) wrong.push(what) }
const win = process.platform === 'win32', b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, protocolTimeout: 240000, args: [...(win ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--ignore-gpu-blocklist'] })
const SIZES = { desk: { width: 1536, height: 864, deviceScaleFactor: 1.25 }, phone: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } }
for (const [size, view] of Object.entries(SIZES)) {
  if (only && only !== size) continue
  const c = await b.createBrowserContext(), errors = [], desk = size === 'desk'
  const page = async (url) => { const p = await c.newPage(); await p.setViewport(view); await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]); p.on('pageerror', (e) => errors.push(e.message.slice(0, 300))); p.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 300)) }); await p.goto(base + url, { waitUntil: 'domcontentloaded', timeout: 90000 }); return p }
  const shot = (p, n) => p.screenshot({ path: path.join(out, `${site}-${size}-${n}.jpg`), type: 'jpeg', quality: 82 })
  const step = async (n, f) => { try { await f() } catch (e) { say(false, `${n} on a ${size}`, e.message.slice(0, 200)) } }
  await step('home', async () => {
    const p = await page('/'); await wait(2500)
    const list = await p.evaluate(() => { const l = document.querySelector('.lp'); return { over: l.scrollWidth - l.clientWidth, parts: [...l.querySelectorAll('main > section, footer')].map((s) => s.className) } }); say(list.over <= 1, `the home page fits a ${size}`, `${list.over} px over`)
    for (let i = 0; i < list.parts.length; i++) {
      const [y, h] = await p.evaluate((i) => { const l = document.querySelector('.lp'), s = l.querySelectorAll('main > section, footer')[i]; const y = s.getBoundingClientRect().top + l.scrollTop; l.scrollTo({ top: y, behavior: 'instant' }); return [y, s.offsetHeight] }, i)
      for (let k = 0; k < Math.min(3, Math.ceil(h / view.height)); k++) { await p.evaluate((y) => document.querySelector('.lp').scrollTo({ top: y, behavior: 'instant' }), y + k * view.height * 0.92); await wait(1100); await shot(p, `home-${String(i).padStart(2, '0')}${'abc'[k]}`) }
    }
    await p.close()
  })
  for (const n of stone ? ['guide', 'credits', 'bazaar', 'privacy', 'nowhere'] : ['guide', 'credits', 'nowhere']) await step(n, async () => { const p = await page('/' + n); await wait(1500); await shot(p, 'page-' + n); await p.close() })
  let p
  await step('the door', async () => {
    p = await page(`/gallery?${stone ? 'hour=day&' : ''}lang=en&noanalytics`); await wait(1500); await shot(p, 'door-loading')
    await p.waitForSelector('.ui-entry__enter', { timeout: 180000 }); await wait(1500); await shot(p, 'door-ready'); await p.click('.ui-entry__enter'); await wait(4500); await shot(p, 'arrival'); await p.close()
  })
  await step('inside', async () => {
    p = await page(`/gallery?${stone ? 'hour=day&noarrival&' : ''}lang=en&noanalytics&autostart`); await p.waitForFunction(() => window.__museum?.store.getState().phase === 'entered', { timeout: 180000, polling: 300 }); await wait(stone ? 3500 : 16000); await shot(p, 'inside')
  })
  // the names on the plan, by the letters as the browser draws them
  const names = async (q, what) => { const bad = await q.evaluate(() => { const out = []; for (const svg of [...document.querySelectorAll('.ui-map__svg, .st-plan')].filter((e) => e.getClientRects().length)) { const f = svg.getBoundingClientRect(), t = [...svg.querySelectorAll('.st-name')].map((e) => [e.textContent, e.getBoundingClientRect()]); t.forEach(([n, a], i) => { if (a.left < f.left || a.right > f.right || a.top < f.top || a.bottom > f.bottom) out.push(n + ' leaves the plan'); for (const [m, b] of t.slice(i + 1)) { const x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (x > 0 && y > Math.min(a.height, b.height) * 0.3) out.push(n + ' on ' + m) } }) } return out }); say(!bad.length, `the names on the plan stand clear (${what})`, bad.join('; ')) }
  const has = (sel) => p.$eval(sel, (e) => !!(e.offsetWidth || e.getClientRects().length)).catch(() => false), tap = async (sel) => { if (!(await has(sel))) return false; await p.$eval(sel, (e) => e.click()); return true }
  const fold = async () => { if (!desk && !(await has('.ui-hud__fold.is-open'))) await tap('.ui-hud__phone-only[aria-expanded]') }
  const esc = async () => { await p.keyboard.press('Escape'); await wait(500) }
  if (p && !p.isClosed()) {
    for (const [n, sel] of [['quality', '.ui-quality__btn'], ['time', '.ui-atmos > .ui-icon-btn'], ['language', '.ui-lang > .ui-icon-btn'], ['account', '.ui-account__chip']]) await step(n, async () => { if (n !== 'account') await fold(); const ok = await tap(sel); await wait(600); if (ok) await shot(p, 'menu-' + n); else console.log('      no', n); if (stone && n !== 'account') say(ok, `the ${n} button is there on a ${size}`); await esc() })
    if (!stone) await step('panel', async () => {
      // clay's own side panel, for comparison: its guest book needs no account
      if (!(await p.$('.ui-account [role=menu], .ui-account .ui-quality__menu, .ui-account__menu'))) { await tap('.ui-account__chip'); await wait(500) }
      await p.evaluate(() => [...document.querySelectorAll('.ui-account button')].find((b) => /Guestbook/.test(b.textContent))?.click()); await wait(1500); say(await has('.ui-drawer'), `the side panel opens on a ${size}`); await shot(p, 'panel'); await tap('.ui-drawer__close'); await wait(500)
    })
    if (!desk) await step('fold', async () => { await fold(); await wait(400); await shot(p, 'menu-more'); await esc() })
    await step('help', async () => { await p.keyboard.press('h'); await wait(900); await shot(p, 'help'); await esc() })
    if (!stone) await step('map', async () => { if (!(await has('.ui-map__card'))) await p.keyboard.press('m'); await wait(700); await shot(p, 'map'); if (desk) await p.keyboard.press('p'); await wait(900); if (desk) await shot(p, 'photo'); await esc() })
  }
  if (stone && p && !p.isClosed()) {
    await step('map', async () => {
      if (!(await has('.ui-map__card'))) await p.keyboard.press('m'); await wait(700); say(await has('.ui-map__card'), `the map opens on a ${size}`); await tap('[data-map=whole]'); await wait(500); await shot(p, 'map-whole'); await tap('[data-map=round]'); await wait(500); say(await has('.st-disc'), `the round map on a ${size}`); await shot(p, 'map-round')
      await tap('[data-map=full]'); await wait(900); await names(p, 'en, full plan'); await shot(p, 'map-full'); await esc(); await tap('[data-map=whole]'); await wait(300)
      const was = await p.evaluate(() => window.__museum.engine.visitor.pos.x); await p.evaluate(() => document.querySelector('.ui-map__zone[data-room=nave]').dispatchEvent(new MouseEvent('click', { bubbles: true }))); await wait(6000); const now = await p.evaluate(() => window.__museum.engine.visitor.pos.x); say(now > 38 && was < 38, `a room on the map takes one there on a ${size}`, `${was.toFixed(0)} to ${now.toFixed(0)}`); await shot(p, 'nave')
    })
    // the side panel: everything in one place, and one walks on beside it
    await step('panel', async () => {
      await tap('[data-panel]'); await wait(700); say(await has('.ui-drawer'), `the side panel opens on a ${size}`); await shot(p, 'panel'); const parts = await p.evaluate(() => [document.querySelectorAll('.st-part').length, document.querySelectorAll('[data-entry^=room-]').length]); say(parts[0] >= 7 && parts[1] >= 10, 'it lists the rooms and the parts', parts.join(', '))
      for (let k = 1; k < 4; k++) { await p.evaluate((k) => { const b = document.querySelector('.ui-drawer__body'); b.scrollTo({ top: k * b.clientHeight * 0.92, behavior: 'instant' }) }, k); await wait(350); await shot(p, 'panel-' + k) }
      await p.evaluate(() => document.querySelector('.ui-drawer [data-rain=true]').click()); await wait(300); say(await p.evaluate(() => document.querySelector('.ui-drawer [data-rain=true]').getAttribute('aria-checked') === 'true'), 'rain can be chosen'); await p.evaluate(() => document.querySelector('.ui-drawer [data-rain=false]').click())
      await p.evaluate(() => document.querySelector('.st-lamp').scrollIntoView({ block: 'center' })); await p.keyboard.press('f'); await wait(300); say(await p.$eval('.st-lamp [role=switch]', (e) => e.getAttribute('aria-checked') === 'true'), 'F takes the lamp in hand'); await shot(p, 'panel-lamp'); await p.keyboard.press('f')
      if (desk) { const z = () => p.evaluate(() => { const v = window.__museum.engine.visitor.pos; return [v.x, v.z] }), a = await z(); await p.keyboard.down('KeyS'); await wait(1500); await p.keyboard.up('KeyS'); const b = await z(); say(Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.3, 'one walks on beside it') }
      await esc(); say(!(await has('.ui-drawer')), 'Escape closes it')
    })
    for (const [n, k] of [['works', 'l'], ['todo', 't'], ['passport', 'k']]) await step(n, async () => { await p.keyboard.press(k); await wait(900); await shot(p, 'sheet-' + n); await esc() })
    await step('photo', async () => { await p.keyboard.press('p'); await wait(900); say(await has('.ui-photo__bar'), `photo mode on a ${size}`); await shot(p, 'photo'); await esc() })
    await step('work', async () => { await p.evaluate(() => window.__museum.engine.openPiece('durga')); await wait(4000); await shot(p, 'work'); await esc(); await wait(900) })
    await step('stations', async () => { for (const [id, x, z, yaw] of [['prompt', 7, 34, 0], ['prompt-making', 58.9, 35.7, 35]]) { await p.evaluate((x, z, yaw) => window.__museum.teleport(x, z, yaw, -8), x, z, yaw); await wait(1800); await shot(p, id) } await p.keyboard.press('Enter'); await wait(4000); await shot(p, 'making'); await esc() })
    await step('games', async () => { for (const id of ['game-atlas', 'game-hunt', 'market-desk']) { const q = await page(`/gallery?hour=day&lang=en&noanalytics&autostart&noarrival#do=${id}`); await q.waitForFunction(() => window.__museum?.store.getState().phase === 'entered', { timeout: 120000, polling: 300 }); await wait(3500); await q.keyboard.press('Enter'); await wait(6000); await shot(q, id)
      if (id === 'game-atlas') say(await q.$eval('.gm-canvas', (c) => { const b = c.getBoundingClientRect(); return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2) === c }), 'the pointer reaches the game')
      if (id === 'game-hunt') { await q.$eval('.he-text .st-go', (e) => e.click()); await wait(2500); const open = await q.$('.ui-drawer .hc'); say(!!open, 'the hunt goes on in the side panel'); await shot(q, 'hunt') }
      await q.close() } })
    await step('film', async () => { const q = await page('/gallery?hour=day&lang=en&noanalytics&autostart&tour'); await q.waitForFunction(() => window.__museum?.store.getState().stage === 'film', { timeout: 120000, polling: 300 }); await wait(13000); await shot(q, 'film'); await q.close() })
    for (const l of LANGUAGES.filter((x) => x.shown && x.id !== 'en').map((x) => x.id)) await step(l, async () => { const q = await page(`/gallery?hour=day&lang=${l}&noanalytics&autostart&noarrival`); await q.waitForFunction(() => window.__museum?.store.getState().phase === 'entered', { timeout: 120000, polling: 300 }); await wait(4000); await shot(q, 'inside-' + l); await names(q, l); await q.keyboard.down('Shift'); await q.keyboard.press('m'); await q.keyboard.up('Shift'); await wait(900); await names(q, l + ', full plan'); await shot(q, 'map-full-' + l); await q.keyboard.press('Escape'); await wait(500); await q.keyboard.press('h'); await wait(900); await shot(q, 'help-' + l); await q.evaluate(() => localStorage.clear()); await q.close() })
    // another picture quality: the museum is loaded again and one stands where one stood
    await step('switching', async () => {
      const q = await page('/gallery?hour=day&lang=en&noanalytics&autostart&noarrival'); await q.waitForFunction(() => window.__museum?.store.getState().phase === 'entered', { timeout: 120000, polling: 300 }); await wait(2500); await q.evaluate(() => window.__museum.teleport(12, 24, 40)); await wait(500)
      const S = () => q.evaluate(() => { const m = window.__museum, v = m?.engine?.visitor.pos; return v ? { x: v.x, z: v.z, tier: m.engine.tier, pinned: m.engine.fixedScale, label: document.querySelector('.ui-quality__label')?.textContent } : null })
      for (const [i, name] of [[1, 'low'], [2, 'medium'], [3, 'high'], [4, 'ultra']]) {
        await q.evaluate(() => { const f = document.querySelector('.ui-hud__fold'); if (f && getComputedStyle(f).display === 'none') document.querySelector('.ui-hud__phone-only[aria-expanded]').click() }); await wait(200); await q.$eval('.ui-quality__btn', (e) => e.click()); await wait(300); await q.evaluate((i) => document.querySelectorAll('.ui-quality:not(.ui-lang):not(.ui-atmos) .ui-quality__opt')[i].click(), i); await wait(700); if (name === 'medium') await shot(q, 'applying')
        await q.waitForFunction((t) => window.__museum?.engine?.tier === t && window.__museum.store.getState().phase === 'entered', { timeout: 120000, polling: 300 }, name === 'ultra' ? 'high' : name); await wait(1200); const s = await S(); say(s && Math.hypot(s.x - 12, s.z - 24) < 0.6 && s.pinned, `${name} quality on a ${size}`, JSON.stringify(s))
      }
      await shot(q, 'ultra'); await q.close()
    })
  }
  say(!errors.length || !stone, `nothing goes wrong on a ${size}`, [...new Set(errors)].slice(0, 5).join(' | ')); await c.close()
}
await b.close(); console.log(wrong.length ? `${wrong.length} wrong` : 'all right'); process.exitCode = wrong.length ? 1 : 0
