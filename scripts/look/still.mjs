/**
 * The opening screen comes to rest and its door opens at the first click: every language, three windows, with and without reduced motion.
 *   node scripts/look/still.mjs http://localhost:3000 [--langs=ta,ml] [--pages=4]
 *   node scripts/look/still.mjs http://localhost:3000 --enter --langs=ta,en    the whole museum is loaded and really entered (wants a graphics chip)
 */
import pp from 'puppeteer-core'
import { LANGUAGES } from '../../src/stone/i18n/languages.ts'
const [base = 'http://localhost:3000', ...flags] = process.argv.slice(2), opt = (n, d) => flags.find((f) => f.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d, really = flags.includes('--enter')
const LANGS = opt('langs', LANGUAGES.filter((l) => l.shown).map((l) => l.id).join()).split(','), SIZES = [[1440, 900], [1536, 695], [390, 844]], SMALL = [1100, 480], wrong = []
const wait = (ms) => new Promise((k) => setTimeout(k, ms)), DOOR = '.ui-entry__enter'
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (process.platform === 'win32' ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, protocolTimeout: 600000, args: [...(really ? ['--enable-gpu', '--ignore-gpu-blocklist'] : ['--enable-unsafe-swiftshader']), '--mute-audio', '--no-sandbox'] })
const watch = (p, what, ms) => p.evaluate(async ([what, ms]) => {
  const seen = [], t = performance.now()
  while (performance.now() - t < ms) {
    const q = document.querySelector(what)?.getBoundingClientRect()
    if (!q) return { lost: true }
    seen.push([q.left, q.top, q.width, q.height]); await new Promise((k) => setTimeout(k, 50))
  }
  const moves = seen.filter((q, n) => n && q.some((v, k) => Math.abs(v - seen[n - 1][k]) > 0.5)).length
  return { looks: seen.length, moves, boxes: [...new Set(seen.map((q) => q.slice(2).map(Math.round).join('x')))].slice(0, 5), at: seen.at(-1), zoom: document.querySelector('.ui-entry__inner').style.zoom || '1' }
}, [what, ms])
const say = (name, bad, r) => { if (bad.length) { wrong.push(name); console.log('WRONG', name, bad.join('; ')) } else console.log('ok   ', name, r.boxes.join(', '), `drawn at ${(+r.zoom).toFixed(2)}`) }
const middle = (r) => [r.at[0] + r.at[2] / 2, r.at[1] + r.at[3] / 2], called = (motion) => (motion === 'reduce' ? 'reduced motion' : 'full motion')

/** The screen alone: the models never come, and the click is caught at the door and goes no further, so that one page serves every window. */
async function look(p, lang, motion) {
  await p.setRequestInterception(true); p.on('request', (r) => (/\.(glb|bin)(\?|$)/.test(r.url()) ? undefined : r.continue()))
  // the rooms behind the screen are not drawn while it is measured: without a graphics chip they would leave no time for anything else
  await p.evaluateOnNewDocument(() => { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (f) => (window.__rest ? 0 : raf(f)) })
  await p.goto(`${base}/gallery?quality=low&noanalytics&nolive&lang=${lang}`, { waitUntil: 'domcontentloaded', timeout: 120000 }); await p.waitForSelector('.ui-entry__title', { timeout: 120000 })
  await p.waitForFunction(() => window.__museum?.store, { timeout: 120000, polling: 250 })
  await p.evaluate((door) => {
    window.__rest = true; window.__want = 'loading'; const st = window.__museum.store
    window.__hold = () => { if (st.getState().phase !== window.__want) st.setState({ phase: window.__want }) }; st.subscribe(window.__hold); window.__hold()
    window.addEventListener('click', (ev) => { ev.stopImmediatePropagation(); ev.preventDefault(); window.__hit = !!ev.target.closest?.(door) }, true)
  }, DOOR); await wait(1500)
  for (const phase of ['loading', 'ready']) {
    await p.evaluate((v) => { window.__want = v; window.__hold() }, phase); await wait(1500)
    for (const [w, h] of [...SIZES, SMALL]) {
      await p.setViewport({ width: w, height: h }); await wait(800)
      // while it loads the figures and the tip change; the button may not move at all
      const r = await watch(p, phase === 'ready' ? DOOR : '.ui-entry__title', phase === 'ready' ? 5000 : 2500), bad = []
      if (r.lost) bad.push('not there')
      else if (r.moves > (phase === 'ready' ? 0 : 3)) bad.push(`moves ${r.moves} times in ${r.looks} looks: ${r.boxes.join(', ')}`)
      if (!r.lost && phase === 'ready') {
        await p.evaluate(() => { window.__hit = false }); await p.mouse.click(...middle(r), { delay: 60 }); await wait(200)
        if (!(await p.evaluate(() => window.__hit))) bad.push('one click does not reach the door'); await p.mouse.move(2, 2)
      }
      say(`${lang} ${w}x${h} ${called(motion)} ${phase}`, bad, r)
    }
  }
}
/** The museum as a visitor gets it: loaded whole, the button watched for five seconds, clicked once, and the doors must open. */
async function go(p, lang, motion) {
  const [w, h] = SMALL; await p.setViewport({ width: w, height: h }); await p.goto(`${base}/gallery?quality=low&noanalytics&nolive&hour=day&lang=${lang}`, { waitUntil: 'domcontentloaded', timeout: 120000 })
  await p.waitForSelector(DOOR, { timeout: 300000 }); await wait(1500)
  const r = await watch(p, DOOR, 5000), bad = []; if (r.moves) bad.push(`moves ${r.moves} times in ${r.looks} looks: ${r.boxes.join(', ')}`)
  await p.mouse.click(...middle(r), { delay: 60 }); const t = Date.now()
  await p.waitForFunction(() => !['loading', 'ready'].includes(window.__museum.store.getState().phase), { timeout: 90000, polling: 200 }).then(() => console.log(`      entered after ${((Date.now() - t) / 1000).toFixed(1)} s`), () => bad.push('one click does not enter'))
  say(`${lang} ${w}x${h} ${called(motion)} really entered`, bad, r)
}
async function one(lang, motion) {
  const c = await b.createBrowserContext(), p = await c.newPage()
  try { await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: motion }]); await p.setViewport({ width: SIZES[0][0], height: SIZES[0][1] }); await (really ? go : look)(p, lang, motion) } catch (e) { wrong.push(lang); console.log('WRONG', lang, called(motion), e.message.slice(0, 200)) } finally { await c.close().catch(() => {}) }
}
const todo = LANGS.flatMap((l) => [[l, 'reduce'], [l, 'no-preference']])
await Promise.all(Array.from({ length: really ? 1 : +opt('pages', 4) }, async () => { while (todo.length) await one(...todo.shift()) }))
await b.close(); console.log(wrong.length ? `WRONG: ${wrong.length}` : 'all good'); process.exit(wrong.length ? 1 : 0)
