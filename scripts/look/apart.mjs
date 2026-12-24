/**
 * What lies over the rooms stands apart: the room's name, the toolbar, the hints, the label of a work, the note of a new seal, the joystick, the jump and the map never lie on one another, in every language, for
 * every room's name, on two phones and a desk, with the hints open and closed.
 *   npx tsx scripts/look/apart.mjs http://localhost:3000 out ["phone" | "phone with an account" | "desk" | "desk with an account"]
 * The museum is entered once on each; then only the language, the window and the room's name change, and the rectangles are compared.
 */
import fs from 'node:fs'
import path from 'node:path'
import pp from 'puppeteer-core'
import { LANGUAGES as EVERY } from '../../src/stone/i18n/languages.ts'
import { load } from '../../src/stone/i18n/core.ts'
import { STATIONS, ZONES } from '../../src/stone/world/plan.ts'
const [base = 'http://localhost:3000', out = 'out', only] = process.argv.slice(2), LANGUAGES = EVERY.filter((l) => !process.env.LANGS || process.env.LANGS.split(',').includes(l.id)) /* LANGS=ta,ur: only these */, win = process.platform === 'win32', wait = (ms) => new Promise((k) => setTimeout(k, ms)); let bad = 0, looked = 0
fs.mkdirSync(out, { recursive: true })
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, protocolTimeout: 900000, args: ['--enable-unsafe-swiftshader', '--mute-audio', '--no-sandbox'] })
const PHONE = { deviceScaleFactor: 2, isMobile: true, hasTouch: true }
// with a server there is a button for the visitor's account over the toolbar; without one there is not
const ALL = [['phone', [[360, 640], [390, 844]], PHONE, false], ['phone with an account', [[360, 640], [390, 844]], PHONE, true], ['desk', [[1366, 768], [1366, 625], [1280, 720]], { deviceScaleFactor: 1 }, false], ['desk with an account', [[1366, 768], [1280, 720]], { deviceScaleFactor: 1 }, true]]
for (const [name, sizes, more, online] of ALL.filter(([n]) => !only || n === only)) {
  const c = await b.createBrowserContext(), p = await c.newPage(); await p.setViewport({ width: sizes[0][0], height: sizes[0][1], ...more }); await p.setRequestInterception(true)
  p.on('request', (r) => (/\/api\/health/.test(r.url()) ? r.respond(online ? { status: 200, contentType: 'application/json', body: '{"ok":true}' } : { status: 503, body: '' }) : r.continue()))
  // the first hints go by themselves after fourteen seconds: not here. And once inside, the rooms behind are not drawn any more: without a graphics chip they would leave no time for anything else
  await p.evaluateOnNewDocument(() => { const later = window.setTimeout.bind(window), raf = window.requestAnimationFrame.bind(window); window.setTimeout = (f, ms, ...a) => (ms === 14000 ? 0 : later(f, ms, ...a)); window.__raf = raf; window.requestAnimationFrame = (f) => (window.__rest ? 0 : raf(f)); const k = setInterval(() => { if (window.__museum?.store.getState().phase === 'entered') { window.__rest = true; clearInterval(k) } }, 100) })
  // every seal is there already, or going from room to room would tell of new ones in between
  await p.evaluateOnNewDocument((ids) => localStorage.setItem('stone.passport.v1', JSON.stringify(Object.fromEntries(ids.map((id) => [id, 1])))), [...ZONES, ...STATIONS].map((q) => q.id))
  await p.goto(`${base}/gallery?quality=low&nolive&noanalytics&autostart&noarrival&lang=en&hour=day`, { waitUntil: 'domcontentloaded', timeout: 180000 })
  await p.waitForFunction(() => window.__museum?.store.getState().phase === 'entered', { timeout: 900000, polling: 500 }); 
  try { await p.waitForFunction(() => document.querySelector('.ui-hint.is-visible') && !document.querySelector('.ui-entry'), { timeout: 180000, polling: 500 }) } catch (e) {
    console.log('WRONG', name, 'the hints do not come', e.message, await p.evaluate(() => JSON.stringify({ phase: window.__museum?.store.getState().stage, rest: window.__rest, zone: window.__museum?.store.getState().zone, wet: window.__museum?.store.getState().wet, prefs: { ...localStorage }, parts: [...document.querySelectorAll('.st > *, .ui-root > *')].map((e) => e.className?.baseVal ?? e.className) }))); await p.screenshot({ path: path.join(out, `apart-${name.replaceAll(' ', '-')}-no-hints.jpg`), type: 'jpeg', quality: 80 }); bad++; await c.close(); continue
  }
  if (online && !(await p.$('.ui-account'))) { bad++; console.log('WRONG', name, 'the account is not there') }
  for (const hints of ['open', 'closed']) {
    if (hints === 'closed') { await p.evaluate(() => document.querySelector('.ui-hint .ui-icon-btn').click()); await wait(900) }
    for (const l of LANGUAGES) {
      await p.evaluate(() => { if (!document.querySelector('.ui-tongues')) document.querySelector('.ui-lang button').click() }); await p.waitForSelector('.ui-tongues', { visible: false })
      await p.evaluate((n) => document.querySelectorAll('.ui-tongues__one')[n].click(), EVERY.indexOf(l)); await p.waitForFunction((t) => document.documentElement.lang === t, { timeout: 60000, polling: 50 }, l.tag); await p.evaluate(() => document.fonts.ready); await wait(150)
      const words = await load(l.id), note = [...ZONES.map((z) => words.room(z.id).name), ...STATIONS.map((s) => words.station(s.id).name)].map((name) => words.t('pass.new', { name })).sort((a, b) => b.length - a.length)[0]
      for (const [w, h] of sizes) {
        await p.setViewport({ width: w, height: h, ...more }); await wait(200)
        const r = await p.evaluate(async (hints, zones, note) => {
          const st = window.__museum.store, turn = () => new Promise((k) => window.__raf(() => window.__raf(k))), P = [['the name', '.st-where'], ['the toolbar', '.ui-hud__actions'], ['the account', '.ui-account__chip'], ['the hints', '.ui-hint.is-visible'], ['the label', '.ui-prompt.is-visible'], ['the note', '.st-newseal p'], ['the joystick', '.ui-joy'], ['the jump', '.st-hop'], ['the map', '.ui-map__card, .ui-map__toggle']]
          const works = st.getState().pieces, long = works.length ? works.reduce((a, q) => (q.title.length > a.title.length ? q : a)).id : null, wrong = new Set(), W = innerWidth, H = innerHeight; let n = 0, worst = [0, '']
          // the longest note of a new seal there is, in every second look; it is written by hand here, for the real one goes after four seconds
          const box = document.querySelector('.st-newseal'), p = document.createElement('p'); p.style.animation = 'none'; p.innerHTML = '<svg class="st-seal"></svg><span></span>'; p.lastChild.textContent = note; if (!box) wrong.add('there is no place for the note')
          for (const z of zones) for (const told of [false, true]) {
            if (told) box?.append(p); else p.remove()
            st.setState({ zone: z, near: long }); await turn(); const labelled = !!document.querySelector('.ui-prompt.is-visible')
            const all = P.map(([n, q]) => { const e = document.querySelector(q); return [n, e && getComputedStyle(e).visibility !== 'hidden' ? e.getBoundingClientRect() : null] }).filter(([, r]) => r?.width); n++
            const tall = document.querySelector('.st-where').offsetHeight; if (tall > worst[0]) worst = [tall, z]
            for (const [i, [a, x]] of all.entries()) {
              if (x.left < -0.5 || x.top < -0.5 || x.right > W + 0.5 || x.bottom > H + 0.5) wrong.add(`${a} leaves the window (${z})`)
              for (const [k, y] of all.slice(i + 1)) { const dx = Math.min(x.right, y.right) - Math.max(x.left, y.left), dy = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top); if (dx > 0.5 && dy > 0.5) wrong.add(`${a} and ${k} by ${Math.round(dx)} x ${Math.round(dy)} (${z}${labelled ? ', with a label' : ''}${told ? ', with a note' : ''})`) }
            }
            for (const [a, x] of all) if (matchMedia('(pointer: coarse)').matches && /hints/.test(a)) { const q = document.querySelector('.ui-hint .ui-icon-btn')?.getBoundingClientRect(); if (q && Math.min(q.width, q.height) < 43.5) wrong.add(`the hints' cross is ${Math.round(q.width)} x ${Math.round(q.height)}`) }
            if (hints === 'open' && !all.some(([a]) => a === 'the hints')) wrong.add('the hints are gone')
          }
          const joy = document.querySelector('.ui-joy')?.getBoundingClientRect(), map = document.querySelector('.ui-map__toggle, .ui-map__card')?.getBoundingClientRect(); if (joy && map && joy.left + joy.width / 2 > W / 2 === map.left + map.width / 2 > W / 2) wrong.add('joystick and map stand on one side')
          st.setState({ zone: worst[1], near: long }); await turn() /* and the picture is taken with the note */; return { wrong: [...wrong], n, worst }
        }, hints, ZONES.map((z) => z.id), note)
        looked += r.n; const what = `${name} ${w}x${h} ${l.id} hints ${hints}`; if (r.wrong.length) { bad++; console.log('WRONG', what, `${r.wrong.length}:`, r.wrong.slice(0, 5).join('; ')) } else console.log('ok   ', what, `${r.n} looks, tallest name ${r.worst.join(' ')}`)
        if (r.wrong.length || ['en', 'hi', 'ta', 'ur'].includes(l.id)) await p.screenshot({ path: path.join(out, `apart-${name.replaceAll(' ', '-')}-${w}x${h}-${l.id}-${hints}.jpg`), type: 'jpeg', quality: 80 }); await p.evaluate(() => document.querySelector('.st-newseal p')?.remove())
      }
    }
  }
  await c.close()
}
await b.close(); console.log(bad ? `WRONG: ${bad} of the cases, ${looked} looks` : `all apart: ${looked} looks`); process.exit(bad ? 1 : 0)
