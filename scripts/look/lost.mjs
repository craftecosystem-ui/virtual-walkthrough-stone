/**
 * The museum on a bad line. First: every file of the rooms, the works and the sounds is lost at its first request, by turns refused by a busy server, shut without a word and broken off in the middle; the
 * museum must open all the same, with every room here to its last file. Then: the list of rooms cannot be had at all; the page must say so, and open once the line is back and "Open it again" is pressed.
 *   npx tsx scripts/look/lost.mjs http://localhost:3000 [low|medium|high]
 */
import pp from 'puppeteer-core'
import { door } from './door.mjs'
const [base = 'http://localhost:3000', tier = 'low'] = process.argv.slice(2), win = process.platform === 'win32', wrong = [], say = (ok, what, more = '') => { console.log(ok ? 'ok   ' : 'WRONG', what, more); if (!ok) wrong.push(what) }
const HOW = ['busy', 'gone', 'half'], sum = (s) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7); let shut = false
// a browser asks by itself once more when a line it has used before is shut without a word, so such a file is shut twice
const hurt = (f, n) => { if (!/^\/(world|pieces|sound)\//.test(f)) return null; if (shut) return f === '/world/manifest.json' ? 'busy' : null; const how = HOW[sum(f) % 3]; return n <= (how === 'gone' ? 2 : 1) ? how : null }
const gate = await door(base, 0, hurt), b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, protocolTimeout: 600000, args: ['--mute-audio', '--no-sandbox', '--ignore-gpu-blocklist', '--use-angle=' + (process.platform === 'darwin' ? 'metal' : win ? 'd3d11' : 'default')] })
const visit = async () => { const c = await b.createBrowserContext(), p = await c.newPage(); await p.setViewport({ width: 960, height: 600 }); p.on('pageerror', (e) => say(false, 'no error on the page', e.message.slice(0, 300))); await p.goto(`${gate.site}/gallery?quality=${tier}&nolive&noanalytics&autostart&noarrival&lang=en`, { waitUntil: 'domcontentloaded' }); return p }
const till = (p, f, ms) => p.waitForFunction(f, { timeout: ms, polling: 250 }).then(() => true, () => false), opens = (p) => till(p, () => window.__museum?.store.getState().phase === 'entered', 420000)
try {
  let p = await visit(), t = Date.now(); say(await opens(p), 'the museum opens though every file is lost once', `${((Date.now() - t) / 1000).toFixed(0)} s`)
  say(await till(p, () => window.__museum.engine.rooms.left === 0 && !window.__museum.engine.busy, 400000), 'every room is here to its last file', await p.evaluate(() => `${window.__museum?.engine.rooms.left} left`))
  { const n = Object.fromEntries(HOW.map((h) => [h, gate.asked.filter((a) => a[1] === h).length])); say(HOW.every((h) => n[h] > 0), 'files were lost in each way', JSON.stringify(n)) }
  await p.close(); shut = true; gate.asked.length = 0; p = await visit()
  say(await till(p, () => !!document.querySelector('#st-trouble'), 60000), 'without the list of rooms the page says what is wrong', await p.evaluate(() => document.querySelector('.st-trouble__text')?.textContent ?? 'nothing'))
  say(gate.asked.filter((a) => a[2] === '/world/manifest.json').length === 4, 'it was asked for four times', gate.asked.filter((a) => a[2] === '/world/manifest.json').length)
  shut = false; await p.evaluate(() => { [...document.querySelectorAll('.ui-entry__actions button')].at(-1)?.click() }); say(await opens(p), '"Open it again" opens it once the line is back')
} finally { await b.close(); gate.close() }
console.log(wrong.length ? `\nWRONG: ${wrong.join('; ')}` : '\nall well'); process.exit(wrong.length ? 1 : 0)
