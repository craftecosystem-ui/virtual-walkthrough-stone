/**
 * Photographs the home page in every language shown, on a desk, a small laptop and a phone, and says what does not fit: lines that are cut, boxes wider than the
 * page, letters without a font, pictures fetched before one comes near them, and anything that moves while it loads.
 *   node scripts/look/home.mjs http://localhost:3000 <out folder>
 */
import fs from 'node:fs'
import puppeteer from 'puppeteer-core'
import sharp from 'sharp'
import { LANGUAGES } from '../../src/stone/i18n/languages.ts'

const base = process.argv[2], out = process.argv[3] ?? 'out', SIZES = { desk: [1440, 900], small: [1100, 700], phone: [390, 844] }
fs.mkdirSync(out, { recursive: true }); let wrong = 0; const say = (...a) => { wrong++; console.log('WRONG', ...a) }
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH, headless: true })
for (const lang of LANGUAGES.filter((l) => l.shown).map((l) => l.id)) for (const [size, [width, height]] of Object.entries(SIZES)) {
  const page = await browser.newPage(), name = `${lang}-${size}`, got = []; await page.setViewport({ width, height, deviceScaleFactor: size === 'phone' ? 2 : 1, isMobile: size === 'phone', hasTouch: size === 'phone' })
  page.on('pageerror', (e) => say(name, 'page error', e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/favicon|vercel/i.test(m.text())) say(name, 'console', m.text().slice(0, 200)) }); page.on('response', (r) => { if (/brand\/landing/.test(r.url())) got.push(r.url().split('/').pop()) })
  await page.evaluateOnNewDocument(() => { window.moved = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.moved += e.value }).observe({ type: 'layout-shift', buffered: true }) })
  await page.goto(`${base}/?lang=${lang}`, { waitUntil: 'networkidle2' }); await new Promise((r) => setTimeout(r, 1500)); const early = got.length
  await page.screenshot({ path: `${out}/${name}-0.png` })
  const long = await page.evaluate(() => document.querySelector('.lp').scrollHeight), shots = []
  for (let y = 0; y < long; y += height) { await page.evaluate((y) => document.querySelector('.lp').scrollTo({ top: y, behavior: 'instant' }), y); await new Promise((r) => setTimeout(r, 700)); shots.push(await page.screenshot({ type: 'png' })) }
  const look = await page.evaluate((lang) => {
    const cut = [], wide = [], root = document.querySelector('.lp')
    for (const e of root.querySelectorAll('h1,h2,h3,h4,p,a,dt,dd,li>span,li>strong,.lp-space__name,.lp-space__line,button')) {
      const s = getComputedStyle(e), r = e.getBoundingClientRect(); if (!r.width || s.visibility === 'hidden' || e.closest('.lp-tongues__full, .lp-skip, [hidden]')) continue
      if (/hidden|clip/.test(s.overflow) && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)) cut.push(e.textContent.slice(0, 40))
      if (!e.closest('.lp-rail') && (r.right > innerWidth + 1 || r.left < -1)) wide.push(e.textContent.slice(0, 40))
    }
    const bar = [...document.querySelectorAll('.lp-nav__brand, .lp-nav__links, .lp-tongues, .lp-nav__cta, .lp-nav__iit, .lp-nav__menu-btn')].map((e) => [e.className, e.getBoundingClientRect()]).filter(([, r]) => r.width).sort((a, b) => a[1].left - b[1].left), over = bar.filter(([, r], i) => i && r.left < bar[i - 1][1].right - 0.5).map(([c]) => c)
    const letters = lang === 'en' ? [] : [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family)
    const early = [...document.querySelectorAll('link[rel=preload][as=font]')].map((l) => l.href), used = performance.getEntriesByType('resource').filter((e) => e.initiatorType === 'css' || /woff2/.test(e.name)).map((e) => e.name), twice = used.filter((u, i) => /woff2/.test(u) && used.some((v, j) => j !== i && v !== u && v.split('/').pop().split('.')[0] === u.split('/').pop().split('.')[0]))
    return { early: early.length, twice: twice.length, cut, wide, over, letters: [...new Set(letters)], html: document.documentElement.lang, lp: root.lang, moved: window.moved, sideways: root.scrollWidth - root.clientWidth, links: [...root.querySelectorAll('a[href^="/gallery"]')].filter((a) => !a.getAttribute('href').includes(`lang=${lang}`)).length }
  }, lang)
  console.log(name, 'length', long, 'pictures at first', early, 'in the end', new Set(got).size, 'moved', look.moved.toFixed(4), 'letters', look.letters.join(', '), 'fetched early', look.early); if (look.early < 3 || look.twice) say(name, 'letters fetched early', look.early, 'twice', look.twice)
  for (const k of ['cut', 'wide', 'over']) if (look[k].length) say(name, k, look[k].slice(0, 6))
  if (look.sideways > 1) say(name, 'slides sideways by', look.sideways); if (look.html !== lang || look.lp !== lang) say(name, 'says it is in', look.html); if (look.moved > 0.02) say(name, 'moves while it loads', look.moved); if (look.links) say(name, 'ways in without the language', look.links)
  const w = size === 'phone' ? 390 : 720, h = Math.round((w * height) / width), N = size === 'phone' ? 10 : 4
  await sharp({ create: { width: N * w, height: Math.ceil(shots.length / N) * h, channels: 3, background: '#222' } }).composite(await Promise.all(shots.map(async (b, i) => ({ input: await sharp(b).resize(w, h, { fit: 'fill' }).png().toBuffer(), left: (i % N) * w, top: Math.floor(i / N) * h })))).jpeg({ quality: 86 }).toFile(`${out}/${name}.jpg`)
  await page.close()
}
await browser.close(); if (wrong) process.exitCode = 1
