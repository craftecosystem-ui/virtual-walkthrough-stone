/**
 * Does the title of the opening page keep its size while the museum loads? In every language, at two windows: each time its box changes, when, how much, and what else changed on the page in that moment.
 *   node scripts/look/titles.mjs <address> <out folder> <part> <parts>
 * The line is held at 3 Mbit/s for 40 seconds, so that the tips, the line after 9 seconds and the button beside it all come. READY=1: then it is let go until the buttons are there, a minute at most.
 * SAME=1: red if the title changed after the first tip.
 */
import fs from 'node:fs'
import path from 'node:path'
import pp from 'puppeteer-core'
const READY = !!process.env.READY
const [at, out = 'out', part = '0', parts = '1'] = process.argv.slice(2), LANGS = [...fs.readFileSync('src/stone/i18n/languages.ts', 'utf8').matchAll(/\{ id: '(\w+)', name: '(\w+)'/g)].map((m) => [m[1], m[2]]), SIZES = [[1536, 695], [390, 844]]
const all = SIZES.flatMap(([w, h]) => LANGS.map(([id, name]) => ({ w, h, id, name }))).filter((_, i) => i % Number(parts) === Number(part)), rest = (ms) => new Promise((k) => setTimeout(k, ms)); fs.mkdirSync(out, { recursive: true })
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', headless: true, timeout: 120000, protocolTimeout: 180000, args: ['--no-sandbox', '--mute-audio', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'] }), rows = []
for (const { w, h, id, name } of all) {
  const ctx = await b.createBrowserContext(), p = await ctx.newPage(), hand = w < 600; await p.setViewport({ width: w, height: h, isMobile: hand, hasTouch: hand })
  await p.evaluateOnNewDocument(() => { const log = (window.__title = []); let was = '', tips = 0, tip = ''
    const look = () => { const t = document.querySelector('#ui-entry-title'), i = document.querySelector('.ui-entry__inner'), box = document.querySelector('.ui-entry'); if (!t || !i || !box || box.classList.contains('is-leaving') || 'fitting' in box.dataset) return
      const r = t.getBoundingClientRect(), s = t.ownerDocument.createRange(); s.selectNodeContents(t); const q = s.getBoundingClientRect(), T = document.querySelector('.ui-entry__tip:not([data-held]) .ui-entry__tip-text:not([data-held])'), says = T?.textContent ?? ''; if (says && says !== tip) { tip = says; tips++ }
      const r1 = (n) => Math.round(n * 10) / 10, row = { zoom: Math.round((Number(i.style.zoom) || 1) * 1000) / 1000, high: r1(r.height), wide: r1(q.width), top: r1(r.top) }, k = JSON.stringify(row); if (k === was) return; was = k
      const size = parseFloat(getComputedStyle(T ?? t).lineHeight) || 1
      log.push({ s: r1(performance.now() / 1000), ...row, font: getComputedStyle(t).fontSize, tip: tips, tipLines: T ? Math.round(T.getBoundingClientRect().height / size / (Number(i.style.zoom) || 1)) : 0, wait: !!document.querySelector('.ui-entry__wait:not([data-held])'), now: !!document.querySelector('.ui-entry__now:not([data-held])'), ready: box.classList.contains('is-ready'), faces: [...document.fonts].filter((f) => f.status === 'loaded').length }) }
    setInterval(look, 50); const f = () => { look(); requestAnimationFrame(f) }; requestAnimationFrame(f) })
  const c = await p.createCDPSession(), line = (mbit) => c.send('Network.emulateNetworkConditions', { offline: false, latency: mbit ? 40 : 0, downloadThroughput: mbit ? (mbit * 1e6) / 8 : -1, uploadThroughput: -1 }); await c.send('Network.enable'); await line(3)
  let error = ''; try {
    await p.goto(`${at}/gallery?quality=low&noanalytics&nolive&lang=${id}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); const begun = Date.now(); await rest(30000); await p.screenshot({ path: path.join(out, `${w}-${id}-30.png`) }).catch(() => {}); await rest(Math.max(0, 40000 - (Date.now() - begun))); if (READY) await line(0), await p.waitForFunction(() => document.querySelector('.ui-entry__enter'), { timeout: 60000, polling: 200 }).catch(() => {}), await rest(1500), await p.screenshot({ path: path.join(out, `${w}-${id}-end.png`) }).catch(() => {}) } catch (e) { error = String(e.message ?? e).slice(0, 200) }
  const log = await p.evaluate(() => window.__title).catch(() => []), load = log.filter((l) => !l.ready), last = log.at(-1), fitted = load.filter((l) => l.s > 0 && l.tip > 0), span = (k, l) => (l.length ? [Math.min(...l.map((x) => x[k])), Math.max(...l.map((x) => x[k]))] : null), times = (k, l) => l.filter((x, i) => i && Math.abs(x[k] - l[i - 1][k]) > (k === 'zoom' ? 0.001 : 0.5)).length
  const row = { window: `${w}x${h}`, id, name, error, sizeChanges: times('zoom', load), highChanges: times('high', load), moves: times('top', load), zoom: span('zoom', load), high: span('high', load), top: span('top', load), sinceTheFirstTip: { sizeChanges: times('zoom', fitted), zoom: span('zoom', fitted), high: span('high', fitted), top: span('top', fitted) }, tips: last?.tip ?? 0, ready: !!last?.ready, atReady: last?.ready ? { zoom: last.zoom, high: last.high, top: last.top } : null, log }
  rows.push(row); console.log('ROW ' + JSON.stringify({ ...row, log: undefined })); await ctx.close(); fs.writeFileSync(path.join(out, 'titles.json'), JSON.stringify(rows))
}
await b.close()
const moved = rows.filter((r) => r.error || !r.tips || r.sinceTheFirstTip.sizeChanges || r.sinceTheFirstTip.high[1] - r.sinceTheFirstTip.high[0] > 0.5 || r.sinceTheFirstTip.top[1] - r.sinceTheFirstTip.top[0] > 0.7); console.log(`${rows.length - moved.length} of ${rows.length} keep their title still${moved.length ? '; not: ' + moved.map((r) => `${r.name} ${r.window}`).join(', ') : ''}`); if (process.env.SAME && moved.length) process.exitCode = 1
