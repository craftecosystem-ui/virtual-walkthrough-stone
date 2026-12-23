/** How long a first visit waits, on Windows' own graphics compiler with nothing cached. node scripts/look/start.mjs <base> [times] */
import pp from 'puppeteer-core'
const [base, times = '2'] = process.argv.slice(2), all = []
for (let k = 0; k < +times; k++) {
  const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, protocolTimeout: 600000, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-shader-disk-cache'], defaultViewport: { width: 640, height: 360 } }), p = await b.newPage()
  try { const t = Date.now(); await p.goto(`${base}/gallery?autostart&noarrival&nolive&noanalytics&lang=en&hour=day&quality=medium`, { timeout: 120000 }); await p.waitForFunction(() => window.__museum?.store.getState().phase === 'entered', { timeout: 420000, polling: 200 }); all.push(+((Date.now() - t) / 1000).toFixed(1)); if (!k) console.log(await p.evaluate(() => { const g = window.__museum.engine.gl.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return x && g.getParameter(x.UNMASKED_RENDERER_WEBGL) })) } finally { await b.close() }
}
console.log('seconds to walking', base, all.join(' '))
