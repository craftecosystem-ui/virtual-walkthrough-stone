/**
 * The finished build, visited as a whole: every page in every language, the bazaar, the makers and the curators' desk, and every room of the
 * museum at one quality. Says what broke, what was missing, and every file asked for under a folder one wants to know about.
 *   node scripts/look/whole.mjs http://localhost:3000 out pages|low|medium|high [/models/]
 * The pages are fetched through a small door of its own that writes down each request, so that what workers ask for is seen as well.
 */
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import pp from 'puppeteer-core'
import { brokenPrograms } from './programs.mjs'
const [base = 'http://localhost:3000', out = 'out', part = 'pages', folder = '/models/'] = process.argv.slice(2), to = new URL(base), wrong = [], asked = [], T0 = Date.now()
fs.mkdirSync(out, { recursive: true })
let where = ''
const door = http.createServer((q, r) => {
  const u = http.request({ host: to.hostname, port: to.port, path: q.url, method: q.method, headers: q.headers }, (a) => { asked.push([where, a.statusCode, q.url.split('?')[0]]); r.writeHead(a.statusCode, a.headers); a.pipe(r) })
  u.on('error', () => { r.statusCode = 502; r.end() }); q.pipe(u)
})
await new Promise((k) => door.listen(3999, k)); const site = `http://localhost:3999`
const say = (ok, what, more = '') => { console.log(`${((Date.now() - T0) / 1000).toFixed(0).padStart(4)} s`, ok ? 'ok   ' : 'WRONG', what, more); if (!ok) wrong.push(what) }, wait = (ms) => new Promise((k) => setTimeout(k, ms))
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', headless: true, protocolTimeout: 900000, args: ['--enable-unsafe-swiftshader', '--mute-audio', '--no-sandbox'] })
async function open(link, name = link) {
  where = name; const p = await b.newPage(); p.errors = []; await p.setViewport({ width: 1280, height: 800 })
  p.on('pageerror', (e) => p.errors.push(e.message.slice(0, 300))); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) p.errors.push(m.text().slice(0, 300)) })
  const r = await p.goto(site + link, { waitUntil: 'load', timeout: 120000 }); p.status = r?.status() ?? 0; return p
}
const picture = (p, name) => p.screenshot({ path: path.join(out, `whole-${name}.jpg`), type: 'jpeg', quality: 80 })
const down = (p) => p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight && y < 60000; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)) } })
const LANGS = ['en', 'hi', 'bn'], SCRIPT = { en: /[a-z]/i, hi: /[\u0900-\u097f]/, bn: /[\u0980-\u09ff]/ }

if (part === 'pages') {
  const seen = new Set(), links = new Set()
  for (const [link, tongues] of [['/', 0], ['/guide', 1], ['/credits', 0], ['/privacy', 0], ['/bazaar', 0], ['/bazaar/basket', 0], ['/bazaar/commission', 0]]) for (const l of LANGS) {
    const p = await open(`${link}?lang=${l}`), h = await p.$eval('h1', (n) => n.textContent.trim()).catch(() => ''); await down(p); await wait(600)
    say(p.status === 200 && !!h && !p.errors.length && (!tongues || SCRIPT[l].test(h)), `${link} ${l}`, `${p.status} “${h}” ${p.errors.slice(0, 2).join(' | ')}`); if (['/', '/guide', '/credits'].includes(link)) await picture(p, `${link.slice(1) || 'home'}-${l}`)
    for (const a of await p.$$eval('a[href^="/"]', (l) => l.map((n) => n.getAttribute('href').split('#')[0]))) links.add(a); await p.close(); seen.add(link)
  }
  // one of each kind of page that only a link leads to
  const kinds = new Map(); for (const a of links) { const u = a.split('?')[0], k = u.split('/').slice(0, 2).join('/') + (u.split('/').length > 2 ? '/…' : ''); if (seen.has(u) || u.startsWith('/gallery') || /\.\w+$/.test(u)) continue; if (!kinds.has(k)) kinds.set(k, a) }
  for (const a of [...kinds.values(), '/qr/work/nandi', '/makers/nobody']) { const p = await open(a); await wait(500); console.log('      ', a, p.status, await p.title(), p.errors.slice(0, 2).join(' | ')); await p.close() }
  // the curators' desk, with an account made for this run alone
  if (process.env.ADMIN_EMAIL) {
    const p = await open('/admin'); await p.waitForSelector('input[type=password]', { timeout: 60000 }).catch(() => {}); await p.type('input[type=email], input[name=email], input[autocomplete=username]', process.env.ADMIN_EMAIL).catch(() => {}); await p.type('input[type=password]', process.env.ADMIN_PASSWORD).catch(() => {}); await p.keyboard.press('Enter'); await wait(6000)
    say(!(await p.$('input[type=password]')), 'the curators’ desk opens', p.errors.slice(0, 2).join(' | ')); await picture(p, 'admin')
    const n = await p.$$eval('nav a, nav button', (l) => l.length); for (let i = 0; i < n; i++) { const t = await p.evaluate((i) => { const q = document.querySelectorAll('nav a, nav button')[i]; if (!q || /sign out|log out|view|museum$/i.test(q.textContent)) return ''; q.click(); return q.textContent.trim() }, i).catch(() => ''); if (t) { where = `/admin ${t}`; await wait(1500); console.log('       desk:', t) } }
    await p.close()
  }
} else {
  // the museum: the door in every language, then every room at this quality until nothing is on its way any more
  for (const l of part === 'low' ? LANGS : ['en']) {
    const p = await open(`/gallery?quality=${part}&nolive&noanalytics&autostart&noarrival&lang=${l}`, `/gallery ${part} ${l}`)
    const ok = await p.waitForFunction(() => window.__museum?.store.getState().phase === 'entered', { timeout: 900000, polling: 500 }).then(() => true, () => false); say(ok, `the museum opens, ${part}, ${l}`, await p.evaluate(() => `${document.documentElement.lang} ${document.body.innerText.slice(0, 60).replace(/\s+/g, ' ')}`)); await picture(p, `gallery-${part}-${l}`); if (ok) say(await p.waitForFunction(() => window.__museum.engine.visitor.router.there, { timeout: 90000, polling: 500 }).then(() => true, () => false), `the helper that finds the ways is there, ${part}, ${l}`)
    if (ok && l === 'en') {
      const rooms = await p.evaluate(() => [...new Set([...window.__museum.engine.placed.values()].map((q) => q.slot.zone))])
      for (const z of rooms) { where = `/gallery ${part} ${z}`; const t = Date.now(); await p.evaluate((z) => window.__museum.engine.visitor.goTo(z), z); await wait(1500); const still = await p.waitForFunction(() => { const e = window.__museum.engine; return !e.busy && window.__museum.store.getState().phase === 'entered' }, { timeout: 90000, polling: 500 }).then(() => true, () => false); console.log('      ', z, still ? 'at rest' : 'STILL BUSY', `${((Date.now() - t) / 1000).toFixed(0)} s`) }
    }
    if (ok) { const g = await brokenPrograms(p); say(g.n > 0 && !g.bad.length, `every shader compiles, ${part}, ${l}`, `${g.n} programs ${g.bad.slice(0, 3).join(' | ')}`) }
    say(!p.errors.length, `nothing broke, ${part}, ${l}`, p.errors.slice(0, 3).join(' | ')); await p.close()
  }
}
await wait(500); await b.close(); door.close()
const bad = new Map(); for (const [w, s, u] of asked) if (s >= 400 && !u.startsWith('/api/')) bad.set(`${s} ${u}`, w); console.log(`\n${asked.length} requests, ${new Set(asked.map((a) => a[2])).size} files; refused:`, bad.size); for (const [u, w] of bad) console.log('  ', u, 'from', w)
const mine = asked.filter((a) => a[2].startsWith(folder)); console.log(`\nunder ${folder}: ${mine.length} requests`); for (const m of new Set(mine.map(([w, s, u]) => `${s} ${u} from ${w}`))) console.log('  ', m)
const tops = {}; for (const a of asked) { const k = a[2].split('/').slice(0, 3).join('/'); tops[k] = (tops[k] ?? 0) + 1 } fs.writeFileSync(path.join(out, `asked-${part}.json`), JSON.stringify(asked)); console.log('\nby folder', JSON.stringify(Object.fromEntries(Object.entries(tops).filter(([k]) => /^\/(models|pieces|world|making|games|sound|basis|brand|fonts|_next)/.test(k)))))
console.log(wrong.length ? `\nWRONG: ${wrong.join('; ')}` : '\nall well'); process.exit(wrong.length ? 1 : 0)
