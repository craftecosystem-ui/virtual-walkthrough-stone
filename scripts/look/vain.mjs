/**
 * Does the opening page end when something never answers? The browser is made to swallow the answers of one of them, everything else is as ever.
 *   node scripts/look/vain.mjs <address> <programs|stone|pictures|rest|none> <out folder>
 * programs: no program is ever said to be ready; stone: the helpers that unpack meshes; pictures: those that unpack packed pictures; rest: the museum's own helpers. Red if after 5 minutes nobody can go in.
 * LATE=1: nothing is swallowed, but everything of that kind is slow: a program is said to be ready 15 seconds after it was asked for, a helper hears 5 seconds late. Then nobody may have given up.
 */
import fs from 'node:fs'
import path from 'node:path'
import pp from 'puppeteer-core'
const [at, what = 'programs', out = 'out'] = process.argv.slice(2), LATE = !!process.env.LATE, MOST = LATE ? 420 : 300; let gaveUp = 0; fs.mkdirSync(out, { recursive: true })
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome', headless: true, timeout: 120000, protocolTimeout: 900000, args: ['--no-sandbox', '--mute-audio', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'] }), p = await b.newPage(); await p.setViewport({ width: 640, height: 400 })
p.on('console', (m) => { const s = m.text(); if (/nobody waits any longer|no answer from/.test(s)) gaveUp++; if (s.includes('[stone]') || m.type() === 'error') console.log(`     ${((Date.now() - t0) / 1000).toFixed(1)} s  ${s.slice(0, 200)}`) })
await p.evaluateOnNewDocument((what, LATE) => {
  window.__swallowed = 0; const G = WebGL2RenderingContext.prototype, ask = G.getProgramParameter, link = G.linkProgram, at = new WeakMap(); G.linkProgram = function (q) { at.set(q, performance.now()); return link.call(this, q) }
  // a card drawn by the processor cannot be asked whether a program is ready: it is made to seem so
  if (what === 'programs') { const has = G.getExtension; G.getExtension = function (n) { return n === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: 0x91b1 } : has.call(this, n) } }
  if (what === 'programs') G.getProgramParameter = function (q, n) { if (n === 0x91b1 && !(LATE && performance.now() - at.get(q) > 15000)) { window.__swallowed++; return false } if (n === 0x91b1) return true; return ask.call(this, q, n) }
  // both unpackers run from blobs; that of the meshes begins with its own program
  const W = window.Worker, B = window.Blob, begins = new WeakMap(), blobs = new Map(), url = URL.createObjectURL; window.Blob = class extends B { constructor(parts, o) { super(parts, o); begins.set(this, String(parts?.[0] ?? '').slice(0, 60)) } }
  URL.createObjectURL = (x) => { const u = url.call(URL, x); if (begins.has(x)) blobs.set(u, begins.get(x)); return u }
  const kind = (u) => (blobs.has(String(u)) ? (blobs.get(String(u)).startsWith('self.ready = WebAssembly') ? 'stone' : 'pictures') : 'rest')
  window.__kinds = {}; window.Worker = class extends W { constructor(u, o) { super(u, o); const k = kind(u); window.__kinds[k] = (window.__kinds[k] ?? 0) + 1; if (k === what) this.postMessage = (...a) => { window.__swallowed++; if (LATE) setTimeout(() => super.postMessage(...a), 5000) } } }
}, what, LATE)
const t0 = Date.now(); await p.goto(`${at}/gallery?quality=low&noanalytics&nolive`, { waitUntil: 'domcontentloaded', timeout: 60000 })
const came = await p.waitForFunction(() => document.querySelector('.ui-entry__enter'), { timeout: MOST * 1000, polling: 250 }).then(() => true, () => false), s = ((Date.now() - t0) / 1000).toFixed(1), told = await p.evaluate(() => ({ swallowed: window.__swallowed, helpers: window.__kinds, says: document.querySelector('.ui-entry')?.innerText.replace(/\s+/g, ' ').slice(0, 200) })).catch((e) => String(e))
await p.screenshot({ path: path.join(out, `vain-${what}.png`) }).catch(() => {})
const meant = (what === 'none' || told.swallowed > 0) && !(LATE && gaveUp); console.log(`${came && meant ? 'ok   ' : 'WRONG'} ${LATE ? 'late ' : ''}${what}: ${came ? `one can go in ${s} s after the link` : `still closed after ${s} s`}${meant ? '' : gaveUp ? ' (but somebody gave up on what was only slow)' : ' (nothing was swallowed: this proves nothing)'} ${JSON.stringify(told)}`)
await b.close(); process.exit(came && meant ? 0 : 1)
