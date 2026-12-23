/**
 * How long until the doors open, for several copies of the site by turns on one machine: machines differ by more than most changes gain.
 *   node scripts/look/doors.mjs 4 http://localhost:3000 http://localhost:3001
 */
import pp from 'puppeteer-core'
const [times = '4', ...sites] = process.argv.slice(2), win = process.platform === 'win32', took = sites.map(() => []), held = sites.map(() => [])
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, protocolTimeout: 180000, args: ['--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio', '--window-size=1280,720'] })
for (let n = -1; n < +times; n++) for (const k of n % 2 ? sites.map((_, i) => sites.length - 1 - i) : sites.keys()) { // the first round only warms the machine
  const c = await b.createBrowserContext(), p = await c.newPage(); await p.setViewport({ width: 1280, height: 720 })
  await p.evaluateOnNewDocument(() => { window.__long = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push([e.startTime, e.duration]) }).observe({ type: 'longtask', buffered: true }) })
  await p.goto(sites[k] + '/gallery?quality=medium', { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__museum?.store.getState().progress >= 1 && window.__museum.engine.seenOnce, { timeout: 120000, polling: 50 })
  const [t, h] = await p.evaluate(() => { const t = performance.now(); return [t, Math.max(0, ...window.__long.filter(([s, d]) => s + d > t - 6000).map(([, d]) => d))] }); if (n >= 0) { took[k].push(t / 1000); held[k].push(h / 1000) } await c.close()
}
const mid = (l) => [...l].sort((x, y) => x - y)[l.length >> 1]
sites.forEach((s, k) => console.log(`${s}: first picture after ${mid(took[k]).toFixed(1)} s (${took[k].map((t) => t.toFixed(1)).join(', ')}); longest stop near the end ${mid(held[k]).toFixed(1)} s`))
await b.close()
