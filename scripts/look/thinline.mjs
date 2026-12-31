/**
 * A first visit on a slow line, in the net that thinline.sh has made: the real page with its service worker, the real CloudFront.
 *   LINE=3 node scripts/look/thinline.mjs <address> <out folder> [high]
 * Tells: seconds until "Enter"; the MB that came in every minute, as the interface counted them, for ten minutes at least and until "Enter"; and out of the browser's own net log which room files were fetched twice, and from which host.
 * Wrong, unless TELL=1 (the museum that is live): no "Enter" within 25 minutes, a page for trouble, a minute without anything while files are missing, a room file fetched twice, or one from the site while CloudFront answers.
 */
import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import pp from 'puppeteer-core'
const [at, out = 'out', tier = 'high'] = process.argv.slice(2), line = Number(process.env.LINE ?? 0), tell = !!process.env.TELL, wrong = [], say = (ok, what) => { console.log(ok ? 'ok   ' : tell ? 'so   ' : 'WRONG', what); if (!ok) wrong.push(what) }, wait = (ms) => new Promise((k) => setTimeout(k, ms))
fs.mkdirSync(out, { recursive: true }); const log = path.resolve(out, 'net.json'), LEAST = 600, MOST = Number(process.env.MOST ?? 1500)
// a page has a service worker only on https or on "localhost", and that is another one in here: this hands it on to the machine outside, over the same thin line
const here = new URL(at), door = here.hostname === 'localhost' && net.createServer((c) => { const u = net.connect(+here.port, '10.77.0.1'); c.pipe(u).pipe(c); for (const s of [c, u]) s.on('error', () => { c.destroy(); u.destroy() }) }); if (door) await new Promise((k) => door.listen(+here.port, '127.0.0.1', k))
const came = () => Number(/thin1:\s*(\d+)/.exec(fs.readFileSync('/proc/net/dev', 'utf8'))[1])
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', headless: true, userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), 'thin-')), protocolTimeout: 1800000, defaultViewport: { width: 480, height: 300 }, args: ['--no-sandbox', '--mute-audio', '--ignore-gpu-blocklist', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog', '--disable-component-update', '--disable-background-networking', `--log-net-log=${log}`] })
const p = await b.newPage(), told = []; p.on('pageerror', (e) => told.push(`page error ${e.message.slice(0, 200)}`)); p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warn') told.push(`${((Date.now() - t0) / 1000).toFixed(0)} s: ${m.text().slice(0, 200)}`) })
const t0 = Date.now(), first = came(), minutes = [], state = () => p.evaluate(() => { const m = window.__museum, e = m?.engine; return { phase: m?.store.getState().phase ?? '', left: e?.rooms?.left ?? -1, trouble: /did not open/i.test(document.body?.innerText ?? ''), worker: !!navigator.serviceWorker?.controller } }).catch(() => null)
let last = first, open = 0, trouble = 0, at0 = t0, s = null; const lull = { from: t0, bytes: first, most: 0, at: 0 }; let held = 0
const opened = p.goto(`${at}/gallery?quality=${tier}&noanalytics&nolive&lang=en`, { waitUntil: 'domcontentloaded', timeout: 300000 }).then(() => '', (e) => String(e)); let failed = ''; void opened.then((e) => { failed = e })
for (;;) {
  await wait(1000); const asked = Date.now(); s = await Promise.race([state(), wait(20000).then(() => null)]) ?? s; const now = Date.now(), n = came(), secs = (now - t0) / 1000, busy = now - asked > 1000 ? now - asked : 0; held += busy
  if (failed) { console.log(`WRONG the page itself did not load, so this visit says nothing about the museum: ${failed}`); break }
  if (s?.trouble && !trouble) { trouble = secs; await p.screenshot({ path: path.join(out, 'trouble.png') }).catch(() => {}) }
  if (!open && s?.phase && s.phase !== 'loading') { open = secs; console.log(`"Enter" after ${secs.toFixed(0)} s, ${((n - first) / 1e6).toFixed(0)} MB, ${s.left} files to come, service worker: ${s.worker}`); await p.screenshot({ path: path.join(out, 'enter.png') }).catch(() => {}) }
  // the longest time in which next to nothing came, while files were missing
  if (n - lull.bytes > 60000 || (open && s?.left === 0)) { lull.from = now; lull.bytes = n } else if (busy) lull.from += busy /* a page held by its own work, as where a picture is drawn without a graphics chip, asks for nothing: that is not the line's silence, and is told by itself */; else if (now - lull.from > lull.most) { lull.most = now - lull.from; lull.at = secs }
  if (now - at0 >= 60000) { minutes.push((n - last) / 1e6); last = n; at0 = now }
  if ((secs > LEAST && open) || secs > MOST || (trouble && secs > trouble + 60)) break
}
await b.close(); door && door.close()
let text = fs.readFileSync(log, 'utf8'), j; try { j = JSON.parse(text) } catch { j = JSON.parse(text.replace(/,?\s*$/, '') + ']}') } text = ''
const T = j.constants.logEventTypes, zero = t0 - j.constants.timeTickOffset, files = new Map(); for (const e of j.events) { const i = e.source.id, f = files.get(i); if (e.type === T.URL_REQUEST_START_JOB && e.params?.url && !f) files.set(i, { url: e.params.url, how: e.params.method, from: (+e.time - zero) / 1000, to: 0, bytes: 0 }); else if (f && (e.type === T.URL_REQUEST_JOB_BYTES_READ || e.type === T.URL_REQUEST_JOB_FILTERED_BYTES_READ)) { f.bytes += e.params?.byte_count ?? 0; f.to = (+e.time - zero) / 1000 } }
fs.rmSync(log); const all = [...files.values()], rooms = all.filter((f) => f.how !== 'HEAD' && /\/world\/[^/?]+\.(glb|ktx2|webp|bin)$/.test(f.url)), by = new Map(); for (const f of rooms) { const k = f.url.split('/').pop(); by.set(k, [...(by.get(k) ?? []), f]) }
const host = (u) => new URL(u).host, twice = [...by].filter(([, l]) => l.filter((f) => f.bytes > 0).length > 1), site = rooms.filter((f) => host(f.url) === here.host), heads = all.filter((f) => f.how === 'HEAD'), at12 = rooms.filter((f) => f.from < 12).length, most = Math.max(0, ...rooms.map((f) => rooms.filter((g) => g.from <= f.from && g.to > f.from).length))
console.log(`\n${at}, ${tier}, ${line} Mbit/s\nMB by the minute: ${minutes.map((m) => m.toFixed(1)).join(' ')}\nroom files asked for: ${rooms.length} (${by.size} different), ${at12} in the first 12 s, at most ${most} under way at a time; of them from the site: ${site.length}; HEAD questions: ${heads.length}`)
for (const [k, l] of twice.slice(0, 40)) console.log(`  twice: ${k}  ${l.map((f) => `${host(f.url)} ${f.from.toFixed(0)}-${f.to.toFixed(0)} s ${(f.bytes / 1e6).toFixed(2)} MB`).join(' | ')}`); for (const t of told.slice(0, 25)) console.log('  said:', t)
console.log(`the page was held by its own work for ${(held / 1000).toFixed(0)} s in all`); say(!failed, 'the page loaded'); say(!!open, `"Enter" is there: ${open ? open.toFixed(0) + ' s' : 'NEVER'}`); say(!trouble, `no page for trouble${trouble ? `, but at ${trouble.toFixed(0)} s` : ''}`); say(lull.most < 60000, `something came in every minute while files were missing (longest lull ${(lull.most / 1000).toFixed(0)} s, at ${lull.at.toFixed(0)} s)`); say(!twice.length, `no room file came twice (${twice.length})`); if (!tell) say(!site.length, `no room file from the site while CloudFront answers (${site.length})`)
fs.writeFileSync(path.join(out, 'thinline.json'), JSON.stringify({ at, line, open, trouble, minutes, lull, told, files: all })); process.exit((wrong.length && !tell) || failed ? 1 : 0)
