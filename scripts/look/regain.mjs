/**
 * The graphics are lost on purpose, and the museum has to come back by itself to the same place, look, hour and weather; a second loss soon after is only offered a lighter picture. In the served museum:
 *   npx tsx scripts/look/regain.mjs http://localhost:3000 [low|medium|high] [out folder]
 * given back: the browser returns the graphics after a second, and nothing is loaded anew. not given back: the page loads itself anew, once. killed: the graphics process itself is ended, as in a real crash.
 * twice: lost again within two minutes, the page must ask, not load itself, and go on one step lighter where one stood. on the way: lost while it is coming back. opening: lost while it is still loading for the first time.
 * AT=x,z,yaw,pitch,y stands elsewhere than where one comes in: among many works, say.
 * CASES='not given back,killed' looks at those only; SIZE=480x270 makes the window so small and SETTLE=1200000 waits so long for the rain, for a computer that draws in software.
 */
import fs from 'node:fs'
import path from 'node:path'
import pp from 'puppeteer-core'
const [base = 'http://localhost:3000', tier = 'low', out = 'regain'] = process.argv.slice(2), win = process.platform === 'win32', wrong = [], rest = (ms) => new Promise((k) => setTimeout(k, ms)); fs.mkdirSync(out, { recursive: true })
const say = (ok, what, more = '') => { console.log(ok ? 'ok   ' : 'WRONG', `${tier}:`, what, more); if (!ok) wrong.push(what) }, till = (p, f, ms, ...a) => p.waitForFunction(f, { timeout: ms, polling: 200 }, ...a).then(() => true, () => false)
const [width, height] = (process.env.SIZE ?? '1280x720').split('x').map(Number), only = process.env.CASES?.split(','), on = (c) => !only || only.includes(c), gone = async (p) => { await p.browserContext().close(); await rest(1000) }
const launch = () => pp.launch({ executablePath: process.env.CHROME_PATH ?? (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, protocolTimeout: 900000, args: ['--mute-audio', '--no-sandbox', '--ignore-gpu-blocklist', ...(process.env.SOFT ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=' + (process.platform === 'darwin' ? 'metal' : win ? 'd3d11' : 'default')])] })
const inside = (p) => till(p, () => window.__museum?.store.getState().phase === 'entered' && !document.querySelector('.st-applying'), 600000)
const now = (p) => p.evaluate(() => { const e = window.__museum.engine, s = window.__museum.store.getState(), v = e.visitor; return { x: v.pos.x, y: v.pos.y, z: v.pos.z, yaw: v.yaw, pitch: v.pitch, zone: s.zone, hour: s.hour, rain: s.rain, torch: s.torch, tier: e.tier } })
const settle = async (p) => { await till(p, () => { const e = window.__museum.engine; return !e.busy && !e.cubeJobs.length && e.u.uRain.value > 0.99 }, Number(process.env.SETTLE ?? 240000)); await rest(4000) }
/** What one sees, without the page's own controls; and how far two such pictures are apart. */
const see = async (p, name, signs = false) => { const s = await p.addStyleTag({ content: signs ? 'i{}' : '[data-ui],[data-ui] *{visibility:hidden!important;transition:none!important;animation:none!important}' }), b = await p.screenshot({ encoding: 'base64' }); await s.evaluate((n) => n.remove()); fs.writeFileSync(path.join(out, `${tier}-${name}.png`), Buffer.from(b, 'base64')); return b }
const apart = (p, a, b) => p.evaluate(async (a, b) => { const l = []; for (const s of [a, b]) { const i = await createImageBitmap(await (await fetch('data:image/png;base64,' + s)).blob()), c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); l.push(c.getImageData(0, 0, i.width, i.height).data) } let n = 0, lit = 0; const [q, r] = l; for (let i = 0; i < q.length; i += 4) { if (Math.max(Math.abs(q[i] - r[i]), Math.abs(q[i + 1] - r[i + 1]), Math.abs(q[i + 2] - r[i + 2])) > 32) n++; if (r[i] + r[i + 1] + r[i + 2] > 12) lit++ } return { n: (400 * n) / q.length, lit: (400 * lit) / q.length } }, a, b)
const enter = async (b) => {
  const p = await (await b.createBrowserContext()).newPage(); p.loads = 0; await p.setViewport({ width, height }); await p.evaluateOnNewDocument((q) => { if (!localStorage.getItem('stone.prefs')) localStorage.setItem('stone.prefs', JSON.stringify({ quality: q, seen: true, sound: false })) }, tier)
  p.on('pageerror', (e) => console.log('  page error:', (e.stack ?? e.message).slice(0, 600))); p.on('request', (r) => { if (r.isNavigationRequest() && r.frame() === p.mainFrame()) p.loads++ }) // not framenavigated: that tells of every new address as well, and the site writes its own once a load
  await p.goto(`${base}/gallery?nolive&noanalytics&autostart&noarrival&lang=en`, { waitUntil: 'domcontentloaded' }); if (!(await inside(p))) throw new Error('the museum did not open')
  await p.keyboard.press('2'); await p.evaluate((to) => { const m = window.__museum; m.store.setState({ rain: true, torch: true }); const at = m.engine.visitor.pos; if (to) m.teleport(...to); else m.teleport(at.x, at.z, 37, -6, at.y) }, process.env.AT ? process.env.AT.split(',').map(Number) : null); await settle(p); p.loads = 0; return p
}
/** What the page shows and remembers, for whoever has to find out why. */
const told = async (p, what) => console.log(`     ${what}:`, await p.evaluate(() => { const m = window.__museum; return JSON.stringify({ phase: m?.store.getState().phase, sign: document.querySelector('.st-applying')?.textContent, trouble: document.querySelector('#st-trouble')?.textContent, lost: m?.engine.gl.getContext().isContextLost(), marked: [...document.querySelectorAll('canvas')].map((c) => c.dataset.lost ?? '-'), kept: sessionStorage.getItem('stone.regain'), ago: Date.now() - (JSON.parse(sessionStorage.getItem('stone.regain'))?.at ?? 0), text: document.body.innerText.slice(0, 160) }) }).catch((x) => x.message), `loaded ${p.loads} times`)
/** How many pictures the engine draws for each one the browser asks for: one. */
const perPicture = (p) => p.evaluate(async () => { const e = window.__museum.engine, was = e.frame; let n = 0, asked = 0; e.frame = function (...a) { n++; return was.apply(this, a) }; await new Promise((k) => { const f = () => { if (++asked > 20) k(); else requestAnimationFrame(f) }; requestAnimationFrame(f) }); delete e.frame; return n / asked })
/** `lose` ends the graphics; afterwards all has to be as it was. */
const back = async (p, what, lose, loads) => {
  const was = await now(p), a = await see(p, `${what}-before`), t = performance.now(); await p.evaluate(() => { window.mine = window.__museum.engine }); await lose()
  say(await till(p, () => !!document.querySelector('.st-applying'), 15000), `${what}: the sign is there`, await p.evaluate(() => document.querySelector('.st-applying')?.textContent ?? 'none').catch(() => 'the page is being loaded'))
  const ok = await till(p, () => window.__museum && window.__museum.engine !== window.mine && window.__museum.store.getState().phase === 'entered' && !document.querySelector('.st-applying'), 600000).catch(() => false) || await inside(p); say(ok, `${what}: the museum is back by itself`, `after ${((performance.now() - t) / 1000).toFixed(1)} s`); if (ok) say(await till(p, () => window.__museum.engine.u.uRain.value > 0.99, 60000), `${what}: it rains already`); if (ok) { const ago = await p.evaluate(() => Date.now() - JSON.parse(sessionStorage.getItem('stone.regain')).at); say(ago < (process.env.SOFT ? 60000 : 10000), `${what}: the two minutes are counted from now, not from the loss`, `${(ago / 1000).toFixed(1)} s`) } if (ok) { const n = await perPicture(p); say(n > 0.7 && n < 1.3, `${what}: each picture is drawn once`, `${n.toFixed(2)} times`) } await told(p, what); if (!ok) return see(p, `${what}-after`)
  await settle(p); const is = await now(p), d = Math.hypot(is.x - was.x, is.y - was.y, is.z - was.z), turn = Math.max(Math.abs(is.yaw - was.yaw), Math.abs(is.pitch - was.pitch)); say(d < 0.05 && turn < 0.01 && is.zone === was.zone, `${what}: at the same place, looking the same way`, `${d.toFixed(3)} m, ${turn.toFixed(4)} rad, ${is.zone}`)
  say(is.hour === was.hour && is.hour === 'gold' && is.rain && is.torch, `${what}: the same hour and weather`, `${is.hour}, rain ${is.rain}, lamp ${is.torch}`); say(is.tier === was.tier, `${what}: the same picture quality`, is.tier); say(loads.includes(p.loads), `${what}: the page was loaded anew ${loads.join(' or ')} times`, String(p.loads))
  const q = await apart(p, a, await see(p, `${what}-after`)); say(q.n < 8 && q.lit > 20, `${what}: the same picture`, `${q.n.toFixed(2)} % of it changed (water and rain move), ${q.lit.toFixed(0)} % lit`)
}
const lose = (p, again) => p.evaluate((again) => { const x = window.__museum.engine.gl.getContext().getExtension('WEBGL_lose_context'); x.loseContext(); if (again) setTimeout(() => x.restoreContext(), 1000) }, again)
const quiet = async (p) => { const n = p.loads; await rest(9000); return p.loads === n }
const b = await launch()
try {
  let p
  if (on('given back')) { p = await enter(b); await back(p, 'given back', () => lose(p, true), [0])
  // the second loss follows within two minutes
  { const was = await now(p); await p.evaluate(() => sessionStorage.setItem('stone.regain', JSON.stringify({ ...JSON.parse(sessionStorage.getItem('stone.regain')), at: Date.now() - 60000 }))); await lose(p, true)
    say(await till(p, () => !!document.querySelector('#st-trouble'), 40000), 'twice: the page asks', await p.evaluate(() => `${document.querySelector('#st-trouble')?.textContent} / ${document.querySelector('.st-trouble__text')?.textContent ?? '(no word of a lighter picture)'}`)); say(await quiet(p) && (await p.evaluate(() => !!document.querySelector('#st-trouble'))), 'twice: and does nothing by itself')
    say((await p.evaluate(() => !!document.querySelector('.st-trouble__text'))) === (tier !== 'low'), 'twice: a lighter picture is offered only where there is one'); await see(p, 'twice', true); await told(p, 'twice'); p.loads = 0; await p.evaluate(() => { [...document.querySelectorAll('.ui-entry__actions button')].at(-1).click() })
    say(await inside(p), 'twice: the museum opens again when asked'); await settle(p); const is = await now(p), want = { high: 'medium', medium: 'low', low: 'low' }[tier]; say(is.tier === want, 'twice: one step lighter', is.tier); say(Math.hypot(is.x - was.x, is.z - was.z) < 0.05 && is.rain && is.hour === was.hour, 'twice: where one stood', `${is.zone}, ${is.hour}`) }
  await gone(p) }
  if (on('not given back')) { p = await enter(b); await back(p, 'not given back', () => lose(p, false), [1])
  await p.evaluate(() => sessionStorage.setItem('stone.regain', JSON.stringify({ ...JSON.parse(sessionStorage.getItem('stone.regain')), at: Date.now() - 130000 }))); p.loads = 0; await lose(p, true); await till(p, () => !!document.querySelector('.st-applying'), 15000); await till(p, () => window.__museum?.store.getState().phase === 'loading', 20000); await rest(1500)
  await p.evaluate(() => sessionStorage.setItem('stone.regain', JSON.stringify({ ...JSON.parse(sessionStorage.getItem('stone.regain')), at: Date.now() - 130000 }))); await lose(p, true) // as on a slow computer: the way back alone took longer than two minutes
  say(await till(p, () => !!document.querySelector('#st-trouble'), 15000) && (await quiet(p)), 'on the way: lost again while coming back, the page asks and does nothing by itself'); await gone(p) }
  // lost while the museum is still coming: the page must begin again by itself and not say that it did not open
  if (on('opening')) for (const wait of [2000, 6000, 12000]) {
    const p = await (await b.createBrowserContext()).newPage(); await p.setViewport({ width, height })
    await p.evaluateOnNewDocument((q, wait) => {
      localStorage.setItem('stone.prefs', JSON.stringify({ quality: q })); const was = HTMLCanvasElement.prototype.getContext; let done = false
      HTMLCanvasElement.prototype.getContext = function (...a) { const g = was.apply(this, a); if (g && a[0] === 'webgl2' && this.getAttribute('role') === 'application' && !done) { done = true; setTimeout(() => { window.early = window.__museum?.store.getState().phase !== 'entered'; const x = g.getExtension('WEBGL_lose_context'); x.loseContext(); setTimeout(() => x.restoreContext(), 1000) }, wait) } return g }
    }, tier, wait)
    await p.goto(`${base}/gallery?nolive&noanalytics&autostart&noarrival&lang=en`, { waitUntil: 'domcontentloaded' }); await till(p, () => window.early !== undefined, wait + 60000); await rest(3000)
    say(!(await p.evaluate(() => !!document.querySelector('#st-trouble'))), `opening, lost after ${wait / 1000} s: it does not say that it did not open`, await p.evaluate(() => document.querySelector('#st-trouble')?.textContent ?? '')); say(await inside(p), `opening, lost after ${wait / 1000} s: the doors open`, (await p.evaluate(() => window.early)) ? 'lost before the doors opened' : 'the doors were open already'); await gone(p) }
  if (on('killed')) { p = await enter(b); const kill = async () => { const s = await b.target().createCDPSession(), { processInfo } = await s.send('SystemInfo.getProcessInfo'), g = processInfo.filter((q) => /gpu/i.test(q.type)); if (g.length !== 1) throw new Error(`the graphics process is not found among ${processInfo.map((q) => q.type)}`); process.kill(g[0].id, 'SIGKILL') }
  await back(p, 'killed', kill, [0, 1]) }
} catch (x) { say(false, 'the look came to its end', x.message) } finally { await b.close() }
console.log(wrong.length ? `\nWRONG: ${wrong.join('; ')}` : '\nall well'); process.exit(wrong.length ? 1 : 0)
