/**
 * Room by room: what is brought before the doors open, that the rest follows by itself, and that a jump on a slow line stays dark until its
 * room is whole. The finest points of the hall's light and carving are among what follows, and a jump into the hall waits for them.   node scripts/look/rooms.mjs http://localhost:3000 out
 */
import fs from 'node:fs'
import path from 'node:path'
import pp from 'puppeteer-core'
const [base = 'http://localhost:3000', out = 'out'] = process.argv.slice(2), wrong = [], win = process.platform === 'win32'
fs.mkdirSync(out, { recursive: true })
const wait = (ms) => new Promise((k) => setTimeout(k, ms)), say = (ok, what, more = '') => { console.log(ok ? 'ok   ' : 'WRONG', what, more); if (!ok) wrong.push(what) }
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, protocolTimeout: 180000, args: ['--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio', '--window-size=1280,720'] })
for (const [slow, room] of [[false, 'star'], [true, 'star'], [true, 'hall']]) {
  const c = await b.createBrowserContext(), p = await c.newPage(); await p.setViewport({ width: 1280, height: 720 }); p.on('pageerror', (e) => say(false, 'no error on the page', e.message))
  const got = new Map(), net = await p.createCDPSession(), ids = new Map(); await net.send('Network.enable')
  net.on('Network.responseReceived', (e) => ids.set(e.requestId, e.response.url)); net.on('Network.loadingFinished', (e) => { const u = ids.get(e.requestId); if (u) got.set(u, (got.get(u) ?? 0) + e.encodedDataLength) })
  const mb = (f = () => true) => +([...got].filter(([u]) => f(u)).reduce((n, [, s]) => n + s, 0) / 1e6).toFixed(1), works = (u) => u.includes('/pieces/') && u.endsWith('.glb')
  if (slow) await net.send('Network.emulateNetworkConditions', { offline: false, latency: 60, downloadThroughput: 5e6, uploadThroughput: 1e6 })
  const t0 = Date.now(); await p.goto(base + '/gallery?quality=medium', { waitUntil: 'domcontentloaded' })
  // the moment the doors stop waiting for files: what comes from here on follows by itself
  await p.waitForFunction(() => { const r = window.__museum?.engine?.rooms; if (!r) return false; const f = r.follow; r.follow = function (...a) { window.__coming ??= this.coming; return f.apply(this, a) }; return true }, { timeout: 60000, polling: 10 })
  await p.waitForFunction(() => window.__museum?.store.getState().progress >= 1, { timeout: 170000, polling: 100 })
  const name = `${slow ? 'slow' : 'fast'} line, to the ${room}:`, first = mb()
  console.log('     ', name, 'doors open after', ((Date.now() - t0) / 1000).toFixed(1), 's;', first, 'MB in all,', mb(works), 'MB of works')
  console.log('      steps, s:', await p.evaluate(() => performance.getEntriesByType('mark').filter((m) => m.name.startsWith('stone:')).map((m) => m.name.slice(6) + ' ' + (m.startTime / 1000).toFixed(1)).join(' | ')))
  const coming = await p.evaluate(() => window.__coming ?? []), left = await p.evaluate(() => window.__museum.engine.rooms.left); say(!slow || left > 0, `${name} the doors open before every room is here`, left + ' files to come')
  const lit = await p.evaluate(() => { const e = window.__museum.engine; return { mine: e.lits.get('hall')?.fine ?? [], coming: e.rooms.coming } }), later = lit.mine.filter((u) => coming.includes(u))
  if (slow) { say(lit.mine.length > 0, `${name} the hall has light and carving of its own to come`); say(later.length === lit.mine.length, `${name} they are among the files to come when the doors stop waiting`, `${later.map((u) => u.split('/').pop()).join(' ')}; here by the time the first works stand: ${lit.mine.filter((u) => !lit.coming.includes(u)).length}`) }
  await p.evaluate(() => { const e = window.__museum.engine, r = (window.__dark = []); let was = 1, shut = 0; const f = () => { const s = window.__museum.store.getState(); const now = performance.now(); if (e.post.fade <= 0 && was > 0) shut = now; if (!e.flight && e.post.fade > 0 && was <= 0) r.push([s.zone, e.whole, Math.round(now - shut), !!e.lits.get('hall')?.refined]); was = e.post.fade; requestAnimationFrame(f) }; f() })
  // the last room of the walk, straight from the door
  await p.evaluate((u) => history.replaceState(null, '', u), `/gallery?quality=medium&room=${room}`); const j = Date.now()
  await p.evaluate(() => [...document.querySelectorAll('button')].find((k) => k.offsetParent && /enter|step in/i.test(k.textContent))?.click())
  if (slow) { await wait(2200); await p.screenshot({ path: path.join(out, `rooms-waiting-${room}.jpg`), type: 'jpeg', quality: 85 }) }
  await p.waitForFunction(() => window.__museum.store.getState().phase === 'entered' && window.__dark.length > 0 && window.__museum.engine.post.fade >= 1, { timeout: 60000, polling: 50 }).catch(() => {})
  const d = await p.evaluate(() => ({ dark: window.__dark, zone: window.__museum.store.getState().zone, whole: window.__museum.engine.whole, wait: window.__museum.store.getState().bringing }))
  say(d.zone === room, `${name} a jump arrives`, `${d.zone} after ${Date.now() - j} ms`); say(d.dark.length > 0 && d.dark.every((k) => k[1]), `${name} the eyes open only on a whole room`, JSON.stringify(d.dark) + ' room, whole, ms in the dark, the hall in its own light'); if (room === 'hall') say(d.dark.every((k) => k[3]), `${name} the hall is seen only in its own light`); say(!d.wait, `${name} the note is gone`)
  await p.screenshot({ path: path.join(out, `rooms-${slow ? 'slow' : 'fast'}-${room}.jpg`), type: 'jpeg', quality: 88 })
  if (!slow) { await p.waitForFunction(() => window.__museum.engine.rooms.left === 0, { timeout: 120000, polling: 200 }).catch(() => {}); say(await p.evaluate(() => window.__museum.engine.rooms.left === 0), `${name} every other room follows by itself`, `${mb(works)} MB of works, ${mb()} MB in all`) }
  await c.close()
}
await b.close(); if (wrong.length) { console.log('WRONG:', wrong.join('; ')); process.exit(1) }
