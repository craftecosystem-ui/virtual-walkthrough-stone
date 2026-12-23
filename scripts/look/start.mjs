/**
 * What the start of the museum is spent on: the processor's own record, step by step, from the page's opening until the first pictures have
 * been drawn.   node scripts/look/start.mjs http://localhost:3000 [medium]
 */
import pp from 'puppeteer-core'
const [base = 'http://localhost:3000', tier = 'medium'] = process.argv.slice(2), win = process.platform === 'win32'
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, protocolTimeout: 180000, args: ['--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio', '--window-size=1280,720'] })
const p = await b.newPage(); await p.setViewport({ width: 1280, height: 720 })
await p.evaluateOnNewDocument(() => { window.__long = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push([Math.round(e.startTime), Math.round(e.duration)]) }).observe({ type: 'longtask', buffered: true }) })
const c = await p.createCDPSession(); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval', { interval: 1000 }); await c.send('Performance.enable')
await c.send('Profiler.start'); await p.goto(base + '/gallery?quality=' + tier, { waitUntil: 'domcontentloaded' })
await p.waitForFunction(() => window.__museum?.store.getState().progress >= 1, { timeout: 120000, polling: 100 }); const open = await p.evaluate(() => { performance.mark('stone:the page answers'); return performance.now() })
await new Promise((r) => setTimeout(r, 5000)); const { profile: q } = await c.send('Profiler.stop')
const { marks, zero, long } = await p.evaluate(() => ({ marks: performance.getEntriesByType('mark').filter((m) => m.name.startsWith('stone:')).map((m) => [m.name.slice(6), m.startTime]), zero: performance.now(), long: window.__long }))
// the profile's clock is the browser's own; its end and the page's "now" are the same moment, to a few ms
const end = q.endTime / 1000, at = (t) => t / 1000 - end + zero, by = new Map(q.nodes.map((n) => [n.id, n])), up = new Map(); for (const n of q.nodes) for (const k of n.children ?? []) up.set(k, n.id)
const steps = [['the page', 0], ...marks, ['the first five seconds', Infinity]], sums = steps.map(() => new Map()), inc = steps.map(() => new Map()); let t = q.startTime
q.samples.forEach((id, i) => { t += q.timeDeltas[i]; const ms = (q.timeDeltas[i + 1] ?? 0) / 1000, k = steps.findIndex(([, e], j) => j > 0 && at(t) < e); if (k < 0) return
  const n = by.get(id), name = (f) => `${f.functionName || '(no name)'}${f.url ? ' ' + f.url.split('/').pop().slice(0, 14) + ':' + f.columnNumber : ''}`, s = name(n.callFrame); sums[k].set(s, (sums[k].get(s) ?? 0) + ms)
  const seen = new Set(); for (let u = id; u; u = up.get(u)) { const f = name(by.get(u).callFrame); if (!seen.has(f)) { seen.add(f); inc[k].set(f, (inc[k].get(f) ?? 0) + ms) } } })
console.log(`${tier}: the page answers at ${(open / 1000).toFixed(1)} s`)
steps.forEach(([name, e], k) => { if (!k) return; const from = steps[k - 1][1], len = Math.min(e, zero) - from, top = (m, n) => [...m].filter(([f]) => !/^\((root|idle)\)/.test(f)).sort((x, y) => y[1] - x[1]).slice(0, n).map(([f, ms]) => `${Math.round(ms)} ${f}`).join(' · ')
  console.log(`\n${name}: ${(len / 1000).toFixed(1)} s, idle ${(((sums[k].get('(idle)') ?? 0)) / 1000).toFixed(1)} s`); if (len > 300) { console.log('  itself:', top(sums[k], 12)); console.log('  with what it calls:', top(inc[k], 14)) } })
console.log('\nheld up longest, ms (when: how long):', long.sort((x, y) => y[1] - x[1]).slice(0, 14).map(([s, d]) => `${s}: ${d}`).join(' · '))
await b.close()
