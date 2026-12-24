/**
 * Stone that comes room by room: how much is fetched before the doors open, that a room which came late looks to the last point as if it had always
 * been there (sun, rain and all), how long the page stands still when one is put up, and that nobody ever sees a room that is missing.
 *   npx tsx scripts/look/arrive.mjs <out folder> <tier>
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { lists } from '../world/fetched.mjs'
import { jpeg, open, stand } from './browser.mjs'
const [out = 'out', tier = 'medium'] = process.argv.slice(2), got = {}, wrong = [], say = (ok, what, more = '') => { console.log(ok ? 'ok   ' : 'WRONG', what, more); if (!ok) wrong.push(what) }
fs.mkdirSync(out, { recursive: true })
// the well's stone is held back until the page is told to let it come
const { page, close } = await open(tier, { got, before: () => { const f = window.fetch; window.__let = new Promise((k) => (window.__go = k)); window.fetch = async (u, ...a) => { if (/\/world\/stepwell/.test(String(u))) await window.__let; return f(u, ...a) } } })
try {
  const man = JSON.parse(fs.readFileSync('public/world/manifest.json', 'utf8')), at = await page.evaluate(() => ({ late: [...S.e.late.keys()], here: S.e.chunks.map((c) => c.zone) })), size = (k) => fs.statSync('public/world/' + man.chunks[k].file).size / 1e6, all = Object.keys(man.chunks).reduce((n, k) => n + size(k), 0)
  console.log('stone in all', all.toFixed(1), 'MB; here when the doors open', at.here.reduce((n, k) => n + size(k), 0).toFixed(1), at.here.join(' '), '; to come', at.late.join(' '))
  say(at.late.includes('stepwell'), 'the well is still to come')
  const bytes = Object.entries(got.files), mb = (f) => (bytes.filter(([u]) => f(u)).reduce((n, [, s]) => n + s, 0) / 1e6).toFixed(1); console.log('sent so far, as it lies on the disk:', mb(() => true), 'MB; works', mb((u) => u.startsWith('/pieces/')), 'light', mb((u) => /light|relief/.test(u)), 'stone', mb((u) => /^\/world\/.*\.glb$/.test(u) && !/prop-/.test(u)))
  // the list the promises are reckoned with (budget.mjs) is what a browser really asks for first. What it asks for after the last of the list is for later: here the line has no end, and some of it is there before the doors open
  { const up = await page.evaluate(() => performance.timeOrigin + performance.getEntriesByName('stone:sculptures up')[0].startTime), asked = Object.keys(got.files).filter((u) => got.at[u] <= up && /^\/(world|pieces)\//.test(u)), told = new Set(lists(tier).before), last = Math.max(...[...told].map((u) => got.at[u] ?? 0)), more = asked.filter((u) => !told.has(u) && got.at[u] < last), less = [...told].filter((u) => !got.files[u]), of = (l) => l.reduce((n, u) => n + fs.statSync('public' + u).size, 0) / 1e6
    console.log(`until the doors opened a browser asked for ${of(asked).toFixed(1)} MB as they lie on the disk; the list says ${of([...told]).toFixed(1)}, and ${of(more).toFixed(1)} that are not on it came before its last file`); say(of(more) < 0.02 * of(asked) && !less.length, 'the list of what comes before the doors is the true one', [...more.map((u) => '+' + u), ...less.map((u) => '-' + u)].slice(0, 12).join(' ')) }
  const well = P.ZONES.find((z) => z.id === 'stepwell'), [x, z, yaw] = well.arrive
  const dark = await page.evaluate(async (x, z, yaw, y) => { const e = S.e, t = () => e.u.uTime.value; e.teleport(x, z, yaw, 0, y); window.__run = setInterval(() => e.frame(), 16); await new Promise((r) => setTimeout(r, 1500)); const a = t(); await new Promise((r) => setTimeout(r, 500)); return { shut: e.post.shut, still: t() === a, told: S.get().bringing, zone: S.get().zone, whole: e.whole } }, x, z, yaw, well.floor ?? 0)
  say(dark.zone === 'stepwell' && dark.shut === 0 && dark.still && dark.told && !dark.whole, 'in a room whose stone is missing the picture is dark, time waits and the visitor is told', JSON.stringify(dark))
  const lit = await page.evaluate(async () => { const e = S.e, t0 = performance.now(); let most = 0, was = t0, on = true; const f = () => { const n = performance.now(); most = Math.max(most, n - was); was = n; if (on) requestAnimationFrame(f) }; requestAnimationFrame(f); window.__go(); while ((e.late.has('stepwell') || e.post.shut < 1) && performance.now() - t0 < 60000) await new Promise((r) => setTimeout(r, 20)); on = false; clearInterval(window.__run); return { shut: e.post.shut, told: S.get().bringing, ms: Math.round(performance.now() - t0), longest: Math.round(most) } })
  say(lit.shut === 1 && !lit.told, 'and opens when it stands', JSON.stringify(lit))
  // every room as it stands after coming late, and again with both suns and the rain drawn afresh from all the stone at once
  const grab = () => page.evaluate(() => { const e = S.e, g = e.gl.getContext(), X = g.drawingBufferWidth, Y = g.drawingBufferHeight; e.u.uTime.value = 100; e.frame(0); const a = new Uint8Array(X * Y * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X, Y, g.RGBA, g.UNSIGNED_BYTE, a); const b = window.__was; window.__was = a; if (!b) return null; let n = 0, m = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); if (d) n++; if (d > m) m = d } return [n, m] })
  for (const q of P.ZONES) { const [x, z, yaw] = q.arrive, a = (yaw * Math.PI) / 180, y = (q.floor ?? 0) + P.EYE; for (const hour of ['day', 'gold']) {
    const url = await stand(page, hour, [x, y, z], [x + Math.sin(a) * 10, y + 0.6, z - Math.cos(a) * 10]); if (hour === 'day') fs.writeFileSync(path.join(out, `arrive-${q.id}-${tier}.jpg`), jpeg(url))
    await page.evaluate(() => (window.__was = null)); await grab(); const twice = await grab(); await page.evaluate(() => { S.e.suns.length = 0; S.e.sunMaps() }); const fresh = await grab(); say(fresh[0] <= twice[0], `${q.id}, ${hour}: a room that came late is the same to the last point`, `${JSON.stringify(fresh)}, twice the same ${JSON.stringify(twice)}`) } }
  say(await page.evaluate(() => S.e.late.size === 0), 'every room has come')
} finally { await close() }
if (wrong.length) { console.log('WRONG:', wrong.join('; ')); process.exit(1) }
