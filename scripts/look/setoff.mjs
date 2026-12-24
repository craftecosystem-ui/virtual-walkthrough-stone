/**
 * How long one stands after a click before the first step, and whether a frame is lost meanwhile: to rooms near and far, with the helper that
 * finds the ways and, as a browser without helpers would, without it. Wants a machine with a graphics chip.
 * Ten times each, and ten times as the very first thing after the museum has opened. Every one has to be within 0.3 s, and no click may do nothing.
 *   node scripts/look/setoff.mjs http://localhost:3000 [low|medium|high] [ready: only whether the helper comes] [times]
 */
import pp from 'puppeteer-core'
import { brokenPrograms } from './programs.mjs'
const [base = 'http://localhost:3000', tier = 'medium', only, times = '10'] = process.argv.slice(2), win = process.platform === 'win32', wrong = []
const say = (ok, what, more = '') => { console.log(ok ? 'ok   ' : 'WRONG', what, more); if (!ok) wrong.push(what) }
const LIMIT = 300, RIPPLE = 100, FAR = [['court', 'hall'], ['court', 'stepwell'], ['stepwell', 'frieze'], ['sanctum', 'frieze'], ['cleft', 'dawn'], ['colossus', 'rim'], ['quarry', 'lotus'], ['nave', 'moon']], b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, protocolTimeout: 600000, args: ['--mute-audio', '--no-sandbox', '--use-angle=' + (process.platform === 'darwin' ? 'metal' : win ? 'd3d11' : 'default')] })
/** In the page: a click on the way to a work in another room, and what happened then. */
const setOff = async (from, to) => {
  const e = window.__museum.engine, v = e.visitor, q = [...e.placed.values()].find((s) => s.slot.zone === to), next = () => new Promise((r) => requestAnimationFrame(r)); if (!q) return { from, to, none: true }
  const x = v.pos.x, z = v.pos.z, t0 = performance.now(), gaps = []; let step = null, ring = null, told = null, t = t0; v.halt(); v.approach(q.piece.id)
  while (performance.now() - t0 < 8000) {
    const n = await next(), now = performance.now() - t0; if (step === null) gaps.push(n - t); t = n; if (ring === null && v.marks.showing.goal > 0.05) ring = now; if (told === null && document.querySelector('.st-toast')?.dataset.on === '') told = now
    if (step === null && Math.hypot(v.pos.x - x, v.pos.z - z) > 0.03) step = now; if (step !== null || (told !== null && !v.going)) break
  }
  const way = v.trip ? (v.trip.search ? 'still looking' : 'known') : 'none'; v.halt(); return { from, to, step, ring, told, worst: Math.max(...gaps.slice(1), 0), way }
}
const at = (l, k) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * k))]
function judge(name, runs, strict) {
  const by = new Map(); for (const r of runs) { const k = `${r.from} to ${r.to}`; by.set(k, [...(by.get(k) ?? []), r]) }
  console.log('\n' + name); console.table([...by].map(([way, l]) => { const s = l.map((r) => r.step).filter((v) => v !== null), g = l.map((r) => r.ring).filter((v) => v !== null); return { way, times: l.length, 'set off': s.length, half: Math.round(at(s, 0.5)), most: Math.round(Math.max(...s)), late: s.filter((v) => v > LIMIT).length, ripple: Math.round(at(g, 0.5)), 'ripple, most': Math.round(Math.max(...g)), 'worst frame': Math.round(Math.max(...l.map((r) => r.worst))), told: l.filter((r) => r.told !== null).length } }))
  for (const [way, l] of by) { const off = l.filter((r) => r.step !== null), nothing = l.filter((r) => r.none || (r.step === null && r.told === null)); say(!nothing.length, `${name}, ${way}: no click does nothing`, nothing.length || ''); if (strict) { say(off.every((r) => r.step <= LIMIT), `${name}, ${way}: always off within ${LIMIT} ms`, off.map((r) => Math.round(r.step)).join(' ')); say(l.every((r) => r.ring !== null && r.ring < RIPPLE), `${name}, ${way}: the ripple comes at once`, l.map((r) => Math.round(r.ring ?? -1)).join(' ')) } }
}
async function visit(helper, errors) {
  const p = await b.newPage(); await p.setViewport({ width: 1280, height: 720 }); await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]) // with less motion one is set down there at once
  p.on('console', (m) => { if (/\[stone\] no helper/.test(m.text()) && helper) console.log('      ', m.text()) }); p.on('pageerror', (e) => errors.push(e.message.slice(0, 200)))
  if (!helper) await p.evaluateOnNewDocument(() => { delete window.Worker })
  await p.goto(`${base}/gallery?quality=${tier}&nolive&noanalytics&autostart&noarrival&lang=en`, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__museum?.store.getState().phase === 'entered', { timeout: 420000, polling: 50 }); return p
}
const errors = [], N = Number(times)
if (!only || only === 'all') { // the first click after opening, whether the helper is ready or not
  const runs = []; for (let k = 0; k < 2 * N; k++) { const p = await visit(true, errors); runs.push(await p.evaluate(setOff, 'the door', FAR[k % 2 ? 1 : 0][1])); await p.close() } judge('just after opening', runs, true)
}
for (const helper of only === 'ready' ? [true] : [true, false]) {
  const p = await visit(helper, errors); const has = await p.evaluate(() => Boolean(window.__museum.engine.visitor.router)); if (helper && !has) console.log('      this museum has no helper for the ways'); if (helper && has) say(await p.waitForFunction(() => window.__museum.engine.visitor.router.there, { timeout: 60000 }).then(() => true, () => false), 'the helper is ready', await p.evaluate(() => { const h = window.__museum.engine.visitor.router?.helper; return h ? JSON.stringify({ ...h.times, why: h.why, 'page ms': Math.round(performance.now()) }) : '' }))
  { const g = await brokenPrograms(p); say(g.n > 0 && !g.bad.length, 'every shader compiles', `${g.n} programs ${g.bad.slice(0, 2).join(' | ')}`) } // times without the stone would say nothing
  if (only === 'ready') break
  const runs = []; for (const [from, to] of FAR) for (let k = 0; k < N; k++) { if (!(await p.evaluate(([a, z]) => { const e = window.__museum.engine; try { e.visitor.goTo(a) } catch { return false } return [...e.placed.values()].some((s) => s.slot.zone === z) }, [from, to]))) { console.log(`      ${from} to ${to}: not in this museum`); break } await p.waitForFunction(() => !window.__museum.engine.busy && window.__museum.engine.post.fade >= 1, { timeout: 60000 }).catch(() => {}); await new Promise((r) => setTimeout(r, k ? 700 : 4000)); runs.push(await p.evaluate(setOff, from, to)) }
  judge(helper ? 'with the helper' : 'without a helper', runs, helper); await p.close()
}
say(!errors.length, 'nothing broke', errors.slice(0, 4).join(' | '))
await b.close(); console.log(wrong.length ? `\nWRONG: ${wrong.length}` : '\nall well'); process.exit(wrong.length ? 1 : 0)
