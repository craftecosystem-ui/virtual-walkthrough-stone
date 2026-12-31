/**
 * What somebody meets who comes here for the first time and presses: seconds from the link to the button, from the press until they stand inside, until they can walk after skipping the flight, and how long rooms they have seen are dark when they jump back.
 *   node scripts/look/press.mjs <address> <enter|soon|back|keys|pictures> [out folder]      LINE=3 with thinline.sh: behind that line; DOOR=3: through the door of slow.mjs, on any machine (a build then has to be made for it); TELL=1: only told, never red (the museum that is live)
 * enter: waits for "Enter", presses, and skips the flight three seconds later. soon: presses "Enter without waiting" as soon as it is offered, and watches what is still coming. back: jumps through four rooms and at once back to each.
 * keys: a jump on the small map by keyboard, then the arrows, Page Up and Page Down, and a menu of the toolbar closed.   pictures: the same places by the same light, to be laid beside those of the other address. Every case begins in a browser that has never been here.
 */
import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import pp from 'puppeteer-core'
import { slow } from './slow.mjs'
const [at, what = 'enter', out = 'out'] = process.argv.slice(2), held = process.env.DOOR, line = process.env.LINE ?? held ?? '0', tell = !!process.env.TELL, wrong = [], wait = (ms) => new Promise((k) => setTimeout(k, ms)), say = (ok, s) => { console.log(ok ? 'ok   ' : tell ? 'so   ' : 'WRONG', s); if (!ok) wrong.push(s) }, row = { at, what, line }
fs.mkdirSync(out, { recursive: true }); const win = process.platform === 'win32', here = new URL(at)
const gate = held ? await slow(held, at) : null
const door = process.env.LINE && here.hostname === 'localhost' && net.createServer((c) => { const u = net.connect(+here.port, '10.77.0.1'); c.pipe(u).pipe(c); for (const s of [c, u]) s.on('error', () => { c.destroy(); u.destroy() }) }); if (door) await new Promise((k) => door.listen(+here.port, '127.0.0.1', k)) // see thinline.mjs
const large = what === 'pictures', b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'press-')), protocolTimeout: 1100000, defaultViewport: large ? { width: 1280, height: 720 } : { width: 480, height: 300 }, args: ['--no-sandbox', '--mute-audio', '--ignore-gpu-blocklist', ...(win ? ['--use-angle=d3d11'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--disable-gpu-watchdog', '--disable-component-update', '--disable-background-networking', ...(gate?.args ?? [])] })
const p = await b.newPage(); await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]) // a Windows without a desk asks for no motion, and nobody would fly
const t0 = Date.now(), secs = () => (Date.now() - t0) / 1000; p.on('pageerror', (e) => console.log(`${secs().toFixed(0)} s page error ${e.message.slice(0, 300)}`)); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warn') console.log(`${secs().toFixed(0)} s said: ${m.text().slice(0, 200)}`) })
await p.evaluateOnNewDocument(() => {
  // everything is timed in the page itself, at every picture and by a clock beside it, for a page that stands still draws none
  const w = (window.__press = { press: 0, buttons: 0, moved: 0, inside: 0, skip: 0, walks: 0, offered: 0, dark: 0, owing: [], was: 0, n: 0, at: {}, steps: [] }), look = () => {
    const now = performance.now(), m = window.__museum, s = m?.store.getState(), e = m?.engine, acts = document.querySelector('.ui-entry__actions'), bar = document.querySelector('.ui-entry .ui-progress__bar'), leaving = !!s && s.stage !== 'loading' && s.stage !== 'ready'
    if (!w.offered && document.querySelector('.ui-entry__now')) w.offered = now; if (w.press && !w.buttons && !acts) { w.buttons = now; w.at.buttons = w.n } if (w.press && !w.moved && bar && !leaving) w.moved = now
    const open = !!e && e.post.fade > 0.5 && e.post.shut > 0.5; if (w.press && !w.inside && leaving && open) { w.inside = now; w.at.inside = w.n } if (w.skip && !w.walks && s?.stage === 'walk' && open) { w.walks = now; w.at.walks = w.n }
    if (w.was && leaving && s.stage === 'walk' && !open) w.dark += now - w.was; w.was = now
    if (e && w.press) { const k = [s.stage, s.zone, e.aired ? 'air' : e.nearing ? 'near' : 'far', s.coming ? `waits ${s.coming.k}` : '', open ? '' : 'dark'].filter(Boolean).join(' '); if (w.steps.at(-1)?.[1] !== k && w.steps.length < 60) w.steps.push([now, k, w.n]) }
    if (s && w.inside) { const l = w.owing.at(-1), n = s.owing ?? -1, d = !!s.bringing; if (!l || l[1] !== n || l[2] !== d) w.owing.push([Math.round(now), n, d, s.zone]) } }
  setInterval(look, 50); const f = () => { w.n++; look(); requestAnimationFrame(f) }; requestAnimationFrame(f)
})
const url = (more) => `${gate?.base ?? at}/gallery?quality=high&noanalytics&nolive&lang=en&hour=day${more}`, till = (f, ms, ...a) => p.waitForFunction(f, { timeout: ms, polling: 100 }, ...a).then(() => true, () => false), seen = () => p.evaluate(() => ({ ...window.__press, now: performance.now(), phase: window.__museum?.store.getState().stage, zone: window.__museum?.store.getState().zone })), s1 = (ms) => +(ms / 1000).toFixed(1)
await p.goto(url(what === 'back' || what === 'keys' || large ? '&autostart&noarrival' : ''), { waitUntil: 'domcontentloaded', timeout: 300000 })
const push = (css) => p.evaluate((css) => { const n = document.querySelector(css); if (!n) return false; window.__press.press = performance.now(); window.__press.at.press = window.__press.n; n.click(); return true }, css), MOST = Number(process.env.MOST ?? 840) * 1000
if (what === 'enter') {
  const there = await till(() => !!document.querySelector('.ui-entry__enter:not([disabled])'), MOST); row.enter = s1(await p.evaluate(() => performance.now())); say(there, `"Enter" is there after ${row.enter} s`)
  await wait(700); await push('.ui-entry__enter'); const inside = await till(() => window.__press.inside > 0, 90000); let r = await seen(); row.buttons = s1(r.buttons - r.press); row.pressed = s1(r.inside - r.press); row.all = s1(r.inside)
  say(inside, `inside ${row.pressed} s after the press, ${row.all} s after the link, by "${r.phase}"; the buttons were gone after ${row.buttons} s`); say(r.buttons > 0 && (r.buttons - r.press < 400 || r.at.buttons - r.at.press < 3), `the buttons go at once; ${r.at.inside - r.at.press} pictures were drawn from the press until inside`); await p.screenshot({ path: path.join(out, 'inside.png') })
  if (r.phase === 'film') { await wait(3000); await p.evaluate(() => { window.__press.skip = performance.now(); window.__press.at.skip = window.__press.n; document.querySelector('.ui-arrival__skip')?.click() }); const walks = await till(() => window.__press.walks > 0, 120000); r = await seen(); row.skip = s1(r.walks - r.skip); say(walks, `one walks ${row.skip} s after skipping the flight, in ${r.zone}, ${r.at.walks - r.at.skip} pictures later`); await p.screenshot({ path: path.join(out, 'walks.png') }) } else console.log('     no flight: it began on foot')
  r = await seen(); console.log('     step by step:', r.steps.map(([t, k, n]) => `${s1(t - r.press)} s (${n - r.at.press}) ${k}`).join(' · '))
}
if (what === 'soon') {
  const got = await till(() => !!document.querySelector('.ui-entry__now, .ui-entry__enter'), MOST), early = got && (await push('.ui-entry__now')); let r = await seen(); row.offered = s1(r.offered); say(early, `"Enter without waiting" is offered after ${row.offered} s`)
  if (early) { await wait(500); console.log('     told:', await p.evaluate(() => document.querySelector('.ui-entry__wait')?.innerText ?? '')); await p.screenshot({ path: path.join(out, 'waits.png') }); const inside = await till(() => window.__press.inside > 0, MOST); r = await seen(); row.all = s1(r.inside); say(inside, `inside by itself, ${row.all} s after the link, in ${r.zone}`)
    for (const s of [1, 30, 90]) { await wait((s === 1 ? 1 : s === 30 ? 29 : 60) * 1000); await p.screenshot({ path: path.join(out, `after-${s}.png`) }) } r = await seen(); const l = r.owing.map(([t, n, d, z]) => `${s1(t - r.inside)} s ${z}: ${n}${d ? ' dark' : ''}`); console.log('     works still coming:', l.join(' · ')); row.owing = r.owing; row.dark = s1(r.dark); say(r.dark < 1500, `dark for ${row.dark} s in the first ${s1(r.now - r.inside)} s`) }
}
if (what === 'back') {
  const go = async (z, most) => { const a = await seen(); await p.evaluate((z) => { location.hash = '#zone=' + z }, z); const ok = await till((z) => { const s = window.__museum.store.getState(), e = window.__museum.engine; return s.stage === 'walk' && s.zone === z && e.post.fade > 0.95 && e.post.shut > 0.95 }, most, z), c = await seen(); return { z, ok, after: s1(c.now - a.now), dark: s1(c.dark - a.dark) } }, tellOf = (r, back) => { console.log(`     ${back ? 'back to' : 'to'} ${r.z}: ${r.after} s, dark for ${r.dark} s${r.ok ? '' : ', NEVER there'}`); return r }
  await till(() => window.__museum?.store.getState().stage === 'walk' && window.__museum.engine.post.fade > 0.95, MOST); row.enter = s1((await seen()).now); console.log(`     inside after ${row.enter} s`); row.first = []; row.back = []; const rooms = (process.env.ROOMS ?? 'rim,hall,stepwell').split(',')
  for (const z of rooms) { row.first.push(tellOf(await go(z, 300000))); await wait(3000) } for (const z of rooms) { row.back.push(tellOf(await go(z, 120000), true)); await wait(1000) }
  say(row.back.every((r) => r.ok && r.after < 4), 'a room that has been seen is there within four seconds')
}
if (what === 'keys') {
  const on = () => p.evaluate(() => { const v = window.__museum.engine.visitor, a = document.activeElement; return { view: a?.tagName === 'CANVAS', at: a?.className?.baseVal ?? a?.className ?? '', yaw: v.yaw, pitch: v.pitch, zone: window.__museum.store.getState().zone, x: v.pos.x, z: v.pos.z } }), hold = async (k, ms = 900) => { await p.keyboard.down(k); await wait(ms); await p.keyboard.up(k); await wait(900) }
  await till(() => window.__museum?.store.getState().stage === 'walk' && window.__museum.engine.post.fade > 0.95, MOST); await p.setViewport({ width: 1280, height: 720 }); await wait(1500)
  if (!(await p.$('.ui-map [data-room="court"]'))) { await p.keyboard.press('m'); await wait(1000) }
  const found = await p.evaluate(() => { const r = document.querySelector('.ui-map [data-room="court"]'); r?.focus(); return !!r && document.activeElement === r }); say(found, 'a room of the small map has the focus'); await p.keyboard.press('Enter')
  await till(() => window.__museum.store.getState().zone === 'court' && window.__museum.engine.post.fade > 0.95 && !window.__museum.engine.flight, 120000); await wait(1500); const a = await on(); say(a.view, `after the jump the 3D view has the keys (${a.at || 'the view'}), in ${a.zone}`)
  await hold('ArrowRight'); const b1 = await on(); say(Math.abs(b1.yaw - a.yaw) > 0.05, `the arrow turns: ${(b1.yaw - a.yaw).toFixed(2)}`); await hold('ArrowUp', 1500); const c = await on(); say(Math.hypot(c.x - b1.x, c.z - b1.z) > 0.2, `the arrow walks: ${Math.hypot(c.x - b1.x, c.z - b1.z).toFixed(1)} m`)
  await hold('PageUp'); const d = await on(); say(d.pitch > c.pitch + 0.05, `Page Up looks up: ${(d.pitch - c.pitch).toFixed(2)}`); await hold('PageDown', 1500); const e = await on(); say(e.pitch < d.pitch - 0.05, `Page Down looks down: ${(e.pitch - d.pitch).toFixed(2)}`)
  for (const how of ['Escape', 'Enter']) { const got = await p.evaluate(() => { const n = document.querySelector('.ui-hud .ui-quality > button, .ui-hud .ui-lang > button'); n?.focus(); n?.click(); return !!n }); await wait(400); if (how === 'Enter') await p.evaluate(() => document.activeElement?.click()); else await p.keyboard.press('Escape'); await wait(500); const m = await on(); say(got && m.view, `a menu of the toolbar closed by ${how}: the view has the keys (${m.at || 'the view'})`) }
}
if (large) {
  await till(() => window.__museum?.store.getState().stage === 'walk' && window.__museum.engine.post.fade > 0.95, MOST); await p.addStyleTag({ content: '.st > :not(canvas):not(:has(canvas)){visibility:hidden!important}' })
  const list = [['lamp-low', 'sanctum', -0.6, -3.1, -2.3, 0.45, -4.9], ['lamp-tall', 'sanctum', 0.6, -3.1, 2.35, 1.5, -4.9], ['altar', 'sanctum', 0, -1.2, 0, 1, -5], ...['cleft', 'court', 'ring', 'nave', 'marble', 'stepwell', 'hall'].map((z) => [z, z])]
  for (const [name, zone, x, z, X, Y, Z] of list) { await p.evaluate((z) => { location.hash = ''; location.hash = '#zone=' + z }, zone); await till((z) => window.__museum.store.getState().zone === z && window.__museum.engine.post.fade > 0.95, 120000, zone)
    if (x !== undefined) await p.evaluate(([x, z, X, Y, Z]) => { const e = window.__museum.engine, v = e.visitor.pos, dx = X - x, dz = Z - z, y = v.y > 1.2 ? v.y - 1.62 : v.y; e.teleport(x, z, Math.atan2(-dx, -dz), Math.atan2(Y - (y + 1.62), Math.hypot(dx, dz)), y) }, [x, z, X, Y, Z])
    await wait(2500); await till(() => window.__museum.engine.whole, 60000); await wait(2500); await p.screenshot({ path: path.join(out, `${name}.png`) }); console.log(`     ${name}`, JSON.stringify(await p.evaluate(() => { const v = window.__museum.engine.visitor.pos; return [v.x, v.y, v.z, window.__museum.store.getState().zone] }))) }
}
await b.close(); door && door.close(); if (gate) { console.log('     files asked for:', JSON.stringify(gate.asked)); gate.close() } console.log(JSON.stringify(row)); fs.writeFileSync(path.join(out, 'press.json'), JSON.stringify(row)); process.exit(wrong.length && !tell ? 1 : 0)
