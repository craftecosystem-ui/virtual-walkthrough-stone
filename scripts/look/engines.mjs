/**
 * The live pages and the museum in the engines of Chrome, Safari and Firefox, on a desk and on a phone. Playwright brings the engines; it is
 * installed for the run only and is no part of the project.
 *   npm i --no-save playwright && npx playwright install webkit && node scripts/look/engines.mjs webkit https://… out
 */
import fs from 'node:fs'
import path from 'node:path'
import * as pw from 'playwright'
const [engine = 'webkit', base = 'https://carved-mountain.vercel.app', out = 'out'] = process.argv.slice(2), wrong = []
fs.mkdirSync(out, { recursive: true })
const say = (ok, what, more = '') => { console.log(ok ? 'ok   ' : 'WRONG', engine, what, more); if (!ok) wrong.push(what) }
const b = await pw[engine].launch(engine === 'firefox' ? { firefoxUserPrefs: { 'webgl.force-enabled': true } } : engine === 'chromium' ? { channel: 'chrome' } : {})
const phone = engine === 'firefox' ? null : pw.devices[engine === 'webkit' ? 'iPhone 15' : 'Pixel 7']
for (const [size, options] of [['desk', { viewport: { width: 1360, height: 850 } }], ...(phone ? [['phone', phone]] : [])]) {
  const c = await b.newContext({ ...options, reducedMotion: 'no-preference', locale: 'en-GB' })
  for (const [n, url] of [['home', '/'], ['bazaar', '/bazaar'], ['credits', '/credits'], ['privacy', '/privacy']]) {
    const p = await c.newPage(), errors = []; p.on('pageerror', (e) => errors.push(e.message.slice(0, 200)))
    try {
      await p.goto(base + url, { waitUntil: 'load', timeout: 60000 }); // the home page scrolls in a box of its own
      await p.evaluate(() => { window.box = [document.scrollingElement, ...document.querySelectorAll('div,main')].find((q) => q.scrollHeight > q.clientHeight + 200 && (q === document.scrollingElement || /auto|scroll/.test(getComputedStyle(q).overflowY))) ?? document.scrollingElement })
      const [h, v] = await p.evaluate(() => [window.box.scrollHeight, innerHeight]); let k = 0
      for (let y = 0; y < h; y += v * 0.9) { await p.evaluate((y) => { window.box.scrollTop = y }, y); await p.waitForTimeout(n === 'home' ? 900 : 120); if (n === 'home') await p.screenshot({ path: path.join(out, `${engine}-${size}-home-${String(k++).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 70 }) }
      await p.evaluate(() => { window.box.scrollTop = 0 }); await p.waitForTimeout(400)
      const wide = await p.evaluate(() => Math.max(document.documentElement.scrollWidth - innerWidth, window.box.scrollWidth - window.box.clientWidth)), dead = await p.evaluate(() => [...document.images].filter((i) => i.complete && !i.naturalWidth && i.getAttribute('src')).map((i) => i.src).slice(0, 4))
      say(!errors.length && wide <= 1 && !dead.length, `${n} on a ${size}`, [...errors, wide > 1 ? `${wide} px too wide` : '', ...dead].filter(Boolean).join('; ')); await p.screenshot({ path: path.join(out, `${engine}-${size}-${n}.jpg`), type: 'jpeg', quality: 78 })
    } catch (e) { say(false, `${n} on a ${size}`, e.message.slice(0, 200)) }
    await p.close()
  }
  const p = await c.newPage(), errors = []; p.on('pageerror', (e) => { if (!/^ResizeObserver loop/.test(e.message)) errors.push(e.message.slice(0, 300)) }) /* that one only says that a box is measured again in the next picture */; p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)) })
  // what is still on its way, for when it does not open
  await p.addInitScript(() => { const f = window.fetch, on = (window.waiting = new Map()); let n = 0; window.fetch = (...a) => { const k = n++, u = String(a[0]?.url ?? a[0]); on.set(k, u); const r = f(...a); r.then((x) => { on.set(k, `${u} ${x.status}, body`); const bodies = ['arrayBuffer', 'json', 'blob', 'text']; for (const b of bodies) { const was = x[b].bind(x); x[b] = () => was().finally(() => on.delete(k)) } }, (e) => on.set(k, `${u} failed: ${e}`)); return r } })
  p.on('requestfailed', (r) => console.log('      failed:', r.url().slice(-90), r.failure()?.errorText))
  try {
    await p.goto(base + '/gallery?hour=day&lang=en&nolive&noanalytics', { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(1200); await p.screenshot({ path: path.join(out, `${engine}-${size}-loading.jpg`), type: 'jpeg', quality: 80 })
    await p.waitForFunction(() => window.__museum?.store.getState().stage === 'ready', null, { timeout: 120000, polling: 300 }); await p.waitForTimeout(1500); await p.screenshot({ path: path.join(out, `${engine}-${size}-door.jpg`), type: 'jpeg', quality: 80 })
    say(!errors.length, `nothing goes wrong while it loads, on a ${size}`, errors.slice(0, 3).join(' | '))
    // the strip that says how to move stands for some seconds only, and not while the page is hidden: it is held so from its first moment until it is measured, however slow the machine
    await p.addInitScript(() => { const k = setInterval(() => { if (document.querySelector('.ui-hint.is-visible')) { window.held = true; clearInterval(k) } }, 100); Object.defineProperty(document, 'hidden', { configurable: true, get: () => !!window.held }) })
    p.on('framenavigated', (f) => { if (f === p.mainFrame()) errors.length = 0 }) // leaving cuts the first visit's downloads short: that is not a fault of the second
    await p.goto(base + '/gallery?hour=day&lang=en&nolive&noanalytics&autostart&noarrival', { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__museum?.store.getState().phase === 'entered', null, { timeout: 120000, polling: 300 })
    // measured in every width the map is open in
    const strip = await p.waitForSelector('.ui-hint.is-visible', { timeout: 60000 }).catch(() => null), under = []; const was = p.viewportSize()
    for (const width of size === 'desk' ? [700, 1024, 1280, 1500, 1800] : [was.width]) {
      if (size === 'desk') { await p.setViewportSize({ width, height: 720 }); await p.waitForTimeout(250); if (width > 900) await p.waitForSelector('.ui-map__card', { timeout: 3000 }).catch(() => null) } // the map opens again when it next draws itself
      under.push(await p.evaluate(() => { const box = (q) => { const r = document.querySelector(q)?.getBoundingClientRect(); return r?.width ? r : null }, a = box('.ui-hint.is-visible'), b = box('.ui-map__card'); return `${innerWidth}: ` + (!a ? 'no strip' : a.left < 0 || a.right > innerWidth ? 'out of the window' : !b ? 'no map' : a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom ? 'under the map' : 'free') }))
      if (width === 1024) await p.screenshot({ path: path.join(out, `${engine}-${size}-strip.jpg`), type: 'jpeg', quality: 82 })
    }
    await p.evaluate(() => { window.held = false }); await p.setViewportSize(was); say(!!strip && under.every((u) => (parseInt(u) > 900 ? /free$/ : /free$|no map$/).test(u)), `the strip about moving stands free of the map, on a ${size}`, under.join('; ')); await p.waitForTimeout(1500)
    const z = await p.evaluate(() => window.__museum.engine.visitor.pos.z); await p.keyboard.down('KeyW'); await p.waitForTimeout(1500); await p.keyboard.up('KeyW'); const far = await p.evaluate((z) => Math.abs(window.__museum.engine.visitor.pos.z - z), z)
    say(far > 0.8, `the museum opens and one can walk, on a ${size}`, far.toFixed(1) + ' m'); await p.screenshot({ path: path.join(out, `${engine}-${size}-inside.jpg`), type: 'jpeg', quality: 82 })
    await p.evaluate(() => window.__museum.engine.openPiece('durga')); await p.waitForTimeout(4000); await p.screenshot({ path: path.join(out, `${engine}-${size}-work.jpg`), type: 'jpeg', quality: 82 })
    if (size === 'desk') { // beside the open list of works; the strip has gone by now and is put back, if it is on the page at all
      await p.keyboard.press('Escape'); await p.waitForTimeout(1500); await p.keyboard.press('KeyL'); const list = await p.waitForSelector('.ui-drawer', { timeout: 5000 }).catch(() => null), shown = []
      for (const width of [1024, 1280, 1500]) { await p.setViewportSize({ width, height: 720 }); await p.waitForTimeout(300); if (await p.evaluate(() => { const e = document.querySelector('.ui-hint'); e?.classList.add('is-visible'); return !!e && getComputedStyle(e).visibility !== 'hidden' })) shown.push(width) }
      say(!!list && !shown.length, 'the strip about moving waits while the list of works is open', list ? shown.join(', ') : 'the list did not open'); await p.screenshot({ path: path.join(out, `${engine}-${size}-list.jpg`), type: 'jpeg', quality: 82 })
    }
    // a change of weather draws every room's reflections anew: asked for beside the workshop's demonstrations, which must not read what is being drawn
    const again = await p.evaluate(async () => {
      const e = window.__museum.engine, gl = e.gl.getContext(), until = async (f, s) => { for (const t = performance.now(); performance.now() - t < s * 1000; ) { if (f()) return true; await new Promise((r) => setTimeout(r, 100)) } return false }
      e.teleport(44.6, 27.3, (125 * Math.PI) / 180, 0, 0); if (!(await until(() => e.live.size, 60))) return 'no demonstration came'
      if (!(await until(() => !e.late.size && [...e.lits.values()].every((l) => l.ready), 180))) return 'not every room stands' // each that comes begins all reflections anew
      if (!(await until(() => !e.cubeJobs.length, 60))) return 'the first reflections do not come to an end'
      while (gl.getError()); e.stale = performance.now(); if (!(await until(() => !e.stale && !e.cubeJobs.length, 60))) return 'not drawn anew'
      const g = gl.getError(); return g ? 'error ' + g : 'fine' })
    say(again === 'fine', `the reflections are drawn anew without fault, on a ${size}`, again)
    say(!errors.length, `nothing goes wrong inside, on a ${size}`, errors.slice(0, 3).join(' | '))
  } catch (e) {
    const about = p.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), d = g?.getExtension('WEBGL_debug_renderer_info'); return { gpu: g ? String(g.getParameter(d ? d.UNMASKED_RENDERER_WEBGL : g.RENDERER)) : 'none', said: document.querySelector('.ui-entry')?.textContent, waiting: [...window.waiting.values()].filter((u) => !/body$/.test(u)).slice(0, 8), worker: !!navigator.serviceWorker?.controller } })
    console.log('      about:', JSON.stringify(await Promise.race([about, new Promise((r) => setTimeout(() => r('the page does not answer: its main thread is busy'), 15000))]).catch((x) => x.message)))
    say(false, `the museum on a ${size}`, e.message.slice(0, 300)); await p.screenshot({ path: path.join(out, `${engine}-${size}-stuck.jpg`), type: 'jpeg', quality: 80 }).catch(() => {}) }
  if (errors.length) console.log('      errors:', [...new Set(errors)].slice(0, 6).join(' | ')); await c.close()
}
await b.close(); console.log(wrong.length, 'wrong'); process.exit(wrong.length ? 1 : 0)
