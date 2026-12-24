/**
 * The museum on a bad line. First: every file of the rooms, the works and the sounds is lost at its first request, by turns refused by a busy server, shut without a word and broken off in the middle; the
 * museum must open all the same, with every room here to its last file. Then: the list of rooms cannot be had at all; the page must say so, and open once the line is back and "Open it again" is pressed.
 *   npx tsx scripts/look/lost.mjs http://localhost:3000 [low|medium|high]
 * Nearer to a real bad line: so many of a hundred requests are lost, by lot but the same ones every time, by turns in the three ways, on a line of so many megabits. Says how long the opening takes with and without the loss.
 *   npx tsx scripts/look/lost.mjs http://localhost:3000 low --some=2 --mbit=25 [--seed=1]
 * One file after the other: what the opening needs besides the rooms (the lists, the walls, the program's later parts, the helper for the ways) is lost once each, and the museum must open every time.
 *   npx tsx scripts/look/lost.mjs http://localhost:3000 low --each
 * SOFT=1: on a machine without a graphics chip; its seconds then say nothing.
 */
import pp from 'puppeteer-core'
import { door } from './door.mjs'
const args = process.argv.slice(2), [base = 'http://localhost:3000', tier = 'low'] = args.filter((a) => !a.startsWith('--')), of = (k, d) => Number(args.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? d), some = of('some', 0), mbit = of('mbit', 0), seed = of('seed', 1), win = process.platform === 'win32', wrong = [], say = (ok, what, more = '') => { console.log(ok ? 'ok   ' : 'WRONG', what, more); if (!ok) wrong.push(what) }
const HOW = ['busy', 'gone', 'half'], sum = (s) => [...s].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7), each = args.includes('--each'); let shut = false, lossy = false, turn = 0, only = ''
/** One lot for every request, from 0 to 1: it hangs on the file and on how often it was asked for, not on the order in which they come. */
const lot = (s) => { let h = 2166136261; for (const c of `${seed} ${s}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
// a browser asks by itself once more when a line it has used before is shut without a word, so such a file is shut twice
const hurt = (f, n) => { if (each) return f === only && n <= 2 ? 'gone' : null; if (!/^\/(world|pieces|sound)\//.test(f)) return null; if (shut) return f === '/world/manifest.json' ? 'busy' : null; if (some) return lossy && lot(`${f} ${n}`) < some / 100 ? HOW[turn++ % 3] : null; const how = HOW[sum(f) % 3]; return n <= (how === 'gone' ? 2 : 1) ? how : null }
const told = [], gate = await door(base, 0, hurt, mbit), b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, protocolTimeout: 600000, args: ['--mute-audio', '--no-sandbox', '--ignore-gpu-blocklist', ...(process.env.SOFT ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=' + (process.platform === 'darwin' ? 'metal' : win ? 'd3d11' : 'default')])] })
const visit = async () => { const c = await b.createBrowserContext(), p = await c.newPage(); await p.setViewport({ width: 960, height: 600 }); p.on('pageerror', (e) => say(false, 'no error on the page', e.message.slice(0, 300))); p.on('console', (m) => { if (m.type() === 'error') told.push(m.text()) }); await p.goto(`${gate.site}/gallery?quality=${tier}&nolive&noanalytics&autostart&noarrival&lang=en`, { waitUntil: 'domcontentloaded' }); return p }
const till = (p, f, ms) => p.waitForFunction(f, { timeout: ms, polling: 250 }).then(() => true, () => false), opens = (p) => till(p, () => window.__museum?.store.getState().phase === 'entered', 420000)
/** Opens the museum in a browser that knows nothing of it yet, and says how many seconds it took. */
const timed = async (what) => { const p = await visit(), t = performance.now(), ok = await opens(p), s = (performance.now() - t) / 1000; say(ok, `the museum opens ${what}`, `${s.toFixed(1)} s`); return { p, s } }
const whole = async (p) => say(await till(p, () => window.__museum.engine.rooms.left === 0 && !window.__museum.engine.busy, 900000), 'every room is here to its last file', await p.evaluate(() => `${window.__museum?.engine.rooms.left} left`))
const lost = () => Object.fromEntries(HOW.map((h) => [h, gate.asked.filter((a) => a[1] === h).length]))
try { if (each) {
  const first = await (await fetch(`${base}/gallery?quality=${tier}&nolive&noanalytics&autostart&noarrival&lang=en`)).text(), up = (p) => till(p, () => window.__museum?.engine.visitor.router?.there, 300000), clean = await timed('with nothing lost'); say(await up(clean.p), 'the helper for the ways is there'); await clean.p.close()
  // the page's own first scripts are the browser's to fetch: nothing of ours runs before they are there
  const files = [...new Set(gate.asked.map((a) => a[2]))].filter((f) => (/^\/world\/(manifest\.json|touch\.bin|scatter\.json|sight\.bin)$/.test(f) || /^\/api\/stone\/content/.test(f) || (/^\/_next\/static\/.*\.js$/.test(f) && !first.includes(f)))); console.log(`${files.length} files, one after the other`)
  for (const f of files) { only = f; gate.afresh(); gate.asked.length = 0; const { p } = await timed(`though ${f} is lost once`); if (/_next/.test(f) || /touch/.test(f)) say(await up(p), '   and the helper for the ways comes'); if (!gate.asked.some((a) => a[1] === 'gone' && a[2] === f)) say(false, `   ${f} was asked for`); await p.close() }
} else if (some) {
  // once without loss before and once after, for the second opening finds the programs of the graphics chip made
  const a = await timed('without loss'); await a.p.close(); lossy = true; gate.asked.length = 0; const b_ = await timed(`with ${some} of 100 requests lost`), n = gate.asked.length, l = lost()
  await whole(b_.p); say(HOW.some((h) => lost()[h] > 0), 'requests were lost', `while it opened ${JSON.stringify(l)} of ${n}, in all ${JSON.stringify(lost())} of ${gate.asked.length}, ${gate.asked.filter((a) => /^\/(world|pieces|sound)\//.test(a[2])).length} of them for rooms, works and sounds`)
  { const still = await b_.p.evaluate(() => window.__museum?.store.getState().phase); say(still === 'entered', 'and it stays open', still) }
  await b_.p.close(); lossy = false; const c = await timed('without loss, again'); await c.p.close(); console.log(`seconds to open, ${tier}${mbit ? `, ${mbit} Mbit/s` : ''}: ${a.s.toFixed(1)} and ${c.s.toFixed(1)} without loss, ${b_.s.toFixed(1)} with`)
} else {
  let p = await visit(), t = Date.now(); say(await opens(p), 'the museum opens though every file is lost once', `${((Date.now() - t) / 1000).toFixed(0)} s`)
  await whole(p)
  { const n = lost(); say(HOW.every((h) => n[h] > 0), 'files were lost in each way', JSON.stringify(n)) }
  await p.close(); shut = true; gate.asked.length = 0; p = await visit()
  say(await till(p, () => !!document.querySelector('#st-trouble'), 60000), 'without the list of rooms the page says what is wrong', await p.evaluate(() => document.querySelector('.st-trouble__text')?.textContent ?? 'nothing'))
  say(told.some((t) => t.includes('/world/manifest.json')), 'and the console names the file that was lost')
  say(gate.asked.filter((a) => a[2] === '/world/manifest.json').length === 4, 'it was asked for four times', gate.asked.filter((a) => a[2] === '/world/manifest.json').length)
  shut = false; await p.evaluate(() => { [...document.querySelectorAll('.ui-entry__actions button')].at(-1)?.click() }); say(await opens(p), '"Open it again" opens it once the line is back')
} } finally { await b.close(); gate.close() }
console.log(wrong.length ? `\nWRONG: ${wrong.join('; ')}` : '\nall well'); process.exit(wrong.length ? 1 : 0)
