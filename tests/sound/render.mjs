/** Renders the museum's sound offline in Chrome and measures it: node tests/sound/render.mjs [echoes|loops|visit|live ...] */
import { buildSync } from 'esbuild'
import puppeteer from 'puppeteer-core'
import http from 'node:http'
const js = buildSync({ entryPoints: [new URL('page.ts', import.meta.url).pathname.replace(/^\/(\w:)/, '$1')], bundle: true, format: 'iife', write: false }).outputFiles[0].text
const srv = http.createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end('<!doctype html><link rel=icon href=data:,><body>' + '<script>' + js.replaceAll('</script', '<\\/script') + '</script>') }).listen(0)
const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] }), what = process.argv.slice(2), errors = []
const at = (x, z, zone, yaw = 0, hour = 'day', y = 1.66) => ({ x, y, z, yaw, zone, hour })
const PLACES = [['cleft', at(0, 100, 'cleft')], ['court', at(0, 33, 'court')], ['sanctum', at(0, -2, 'sanctum')], ['hall', at(0, -60, 'hall')], ['hall aisle', at(-22, -80, 'hall')], ['nave', at(68, -4, 'nave', 1.57)], ['marble', at(-60, -4, 'marble', -1.57)], ['rotunda', at(-108, -2, 'marble', -1.57)], ['stepwell', at(0, -108, 'stepwell')], ['before the fall', at(5, -158, 'stepwell', 0, 'gold')], ['pool, night', at(0, -132, 'stepwell', 0, 'night', -9.5)], ['rim', at(21, 53, 'rim', -0.35, 'gold', 38.06)], ['air', at(84, 128, 'cleft', 0, 'day', 92)]]
try {
  const p = await b.newPage(); p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && errors.push(m.text())); await p.goto(`http://127.0.0.1:${srv.address().port}/`)
  for (const k of what.length ? what : ['echoes', 'loops', 'visit', 'live']) { console.log(k); const show = (r) => { for (const l of Array.isArray(r) ? r : r.out ?? [r]) console.log('  ' + JSON.stringify(l)) }
    if (k === 'visit') { for (const q of PLACES.slice(...(process.env.PLACES || '0,99').split(',').map(Number))) show(await p.evaluate((q) => window.api.visit([q]), q)); continue }
    const r = await p.evaluate((k) => window.api[k](), k); show(r); if (r.clip) console.log('  single sounds with a click, clip or NaN:', r.clip.length ? r.clip.join() : 'none') }
  console.log('errors:', errors.length ? errors : 'none')
} finally { await b.close(); srv.close() }
