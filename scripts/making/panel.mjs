/** Opens a demonstration in the running site and works its panel by keyboard and pointer. node scripts/making/panel.mjs <out folder> [port] [station] */
import path from 'node:path'
import assert from 'node:assert/strict'
import pp from 'puppeteer-core'
const out = path.resolve(process.argv[2] ?? '.'), port = process.argv[3] ?? '3213', id = process.argv[4] ?? 'making-inlay'
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, protocolTimeout: 120000, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] })
const enter = async (view, still) => {
  const p = await (await b.createBrowserContext()).newPage(); await p.setViewport(view); await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: still ? 'reduce' : 'no-preference' }])
  p.on('pageerror', (e) => console.log('page error', e.message.slice(0, 300))); p.on('console', (m) => { if (/\[stone\]/.test(m.text()) || m.type() === 'error' && !/404|Failed to load/.test(m.text())) console.log('console', m.text().slice(0, 300)) })
  await p.goto(`http://localhost:${port}/gallery#do=${id}`, { waitUntil: 'domcontentloaded', timeout: 90000 }); await p.waitForSelector('.ui-entry__enter', { timeout: 90000 }); await p.click('.ui-entry__enter')
  await p.waitForFunction(() => document.querySelector('.ui-prompt.is-visible'), { timeout: 30000 }).catch(() => console.log('no label')); await p.keyboard.press('Enter')
  await p.waitForSelector('.mk-steps', { timeout: 30000 }); await p.waitForFunction(() => !document.querySelector('.mk-play button.mk-go')?.disabled, { timeout: 60000 }); return p
}
const file = (n) => path.join(out, `${id}-${n}.png`), at = (p) => p.$eval('.mk-time input', (e) => +e.value), step = (p) => p.$eval('.mk-steps [data-on] .mk-step', (e) => e.textContent), wait = (ms) => new Promise((r) => setTimeout(r, ms))
try {
  let p = await enter({ width: 1280, height: 720 }, false)
  const a = await at(p); await wait(1500); assert.ok(await at(p) > a, 'it plays by itself')
  await p.focus('.mk-go'); await p.keyboard.press('Space'); await wait(250); const c = await at(p); await wait(800); assert.equal(await at(p), c, 'the space bar holds it')
  await p.focus('.mk-play button:last-child'); await p.keyboard.press('Enter'); await wait(250); assert.match(await step(p), /^2/, 'step forward')
  await p.evaluate(() => document.querySelectorAll('.mk-step')[4].click()); await wait(300); assert.match(await step(p), /^5/)
  await p.focus('.mk-time input'); const d = await at(p); for (let i = 0; i < 20; i++) await p.keyboard.press('ArrowRight'); await wait(300); assert.ok(await at(p) > d, 'the slider moves by keys')
  await wait(1200); await p.screenshot({ path: file('wide') })
  await p.evaluate(() => [...document.querySelectorAll('.mk-step')].at(-1).click()); await p.focus('.mk-play button:last-child'); await p.keyboard.press('Enter'); await wait(400); assert.equal(await at(p), 1000)
  assert.ok(await p.evaluate((id) => (localStorage.getItem('stone.passport.v1') ?? '').includes(id), id), 'the seal is pressed'); await wait(700); await p.screenshot({ path: file('end') }); await p.close()
  p = await enter({ width: 390, height: 800, isMobile: true, hasTouch: true }, true); assert.equal(await at(p), 1000, 'finished to begin with'); await p.click('.mk-go'); await wait(300); assert.match(await step(p), /^1/); await p.click('.mk-go'); await wait(400); const s = await at(p); await wait(1500); assert.equal(await at(p), s, 'still when motion is reduced')
  assert.match(await step(p), /^2/); assert.match(await p.$eval('.mk-go', (e) => e.textContent), /next step/); await wait(800); await p.screenshot({ path: file('small') }); console.log('panel ok')
} finally { await b.close() }
