/**
 * How long one stands after a click before the first step, and whether a frame is lost meanwhile: to rooms near and far, with the helper that
 * finds the ways and, as a browser without helpers would, without it. Wants a machine with a graphics chip.
 *   node scripts/look/setoff.mjs http://localhost:3000 [low|medium|high] [ready: only whether the helper comes]
 */
import pp from 'puppeteer-core'
import { brokenPrograms } from './programs.mjs'
const [base = 'http://localhost:3000', tier = 'medium', only] = process.argv.slice(2), win = process.platform === 'win32', wrong = []
const say = (ok, what, more = '') => { console.log(ok ? 'ok   ' : 'WRONG', what, more); if (!ok) wrong.push(what) }
const FAR = [['court', 'hall'], ['court', 'stepwell'], ['stepwell', 'frieze'], ['sanctum', 'frieze'], ['cleft', 'dawn'], ['colossus', 'rim'], ['quarry', 'lotus'], ['nave', 'moon']], b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, protocolTimeout: 600000, args: ['--mute-audio', '--no-sandbox', '--use-angle=' + (process.platform === 'darwin' ? 'metal' : win ? 'd3d11' : 'default')] })
for (const helper of [true, false]) {
  const p = await b.newPage(); await p.setViewport({ width: 1280, height: 720 }); const errors = []; await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]) /* with less motion one is set down there at once */; p.on('console', (m) => { if (/\[stone\]/.test(m.text())) console.log('      ', m.text()) }); p.on('requestfailed', (r) => console.log('       failed', r.url().slice(-70), r.failure()?.errorText)); p.on('pageerror', (e) => errors.push(e.message.slice(0, 200)))
  if (!helper) await p.evaluateOnNewDocument(() => { delete window.Worker })
  await p.goto(`${base}/gallery?quality=${tier}&nolive&noanalytics&autostart&noarrival&lang=en`, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__museum?.store.getState().phase === 'entered', { timeout: 420000, polling: 500 })
  if (helper) say(await p.waitForFunction(() => window.__museum.engine.visitor.router.there, { timeout: 60000 }).then(() => true, () => false), 'the helper is ready')
  { const g = await brokenPrograms(p); say(g.n > 0 && !g.bad.length, 'every shader compiles', `${g.n} programs ${g.bad.slice(0, 2).join(' | ')}`) } // times without the stone would say nothing
  if (only) { await b.close(); process.exit(wrong.length ? 1 : 0) }
  const rows = []
  for (const [from, to] of FAR) {
    await p.evaluate((z) => window.__museum.engine.visitor.goTo(z), from); await p.waitForFunction(() => !window.__museum.engine.busy, { timeout: 60000 }).catch(() => {}); await new Promise((r) => setTimeout(r, 6000))
    rows.push(await p.evaluate(async (from, to) => {
      const e = window.__museum.engine, v = e.visitor, q = [...e.placed.values()].find((s) => s.slot.zone === to), next = () => new Promise((r) => requestAnimationFrame(r)), gaps = []
      let t = await next(); for (let k = 0; k < 90; k++) { const n = await next(); gaps.push(n - t); t = n } const usual = [...gaps].sort((a, b) => a - b)
      if (!q) return { from, to, none: true }; const x = v.pos.x, z = v.pos.z, t0 = performance.now(); v.approach(q.piece.id); let step = null, ring = null, worst = 0, lost = 0, held = []; t = await next()
      while (performance.now() - t0 < 12000) { const n = await next(), d = n - t; t = n; if (ring === null && v.marks.showing.goal > 0.05) ring = performance.now() - t0; if (step === null) { held.push(d); if (d > usual[45] * 1.8) lost++; worst = Math.max(worst, d) } if (step === null && Math.hypot(v.pos.x - x, v.pos.z - z) > 0.03) step = performance.now() - t0; if (step !== null && performance.now() - t0 > step + 500) break }
      const quest = v.trip?.search ? 'still looking' : 'known'; v.halt(); return { from, to, step: step && Math.round(step), ring: ring && Math.round(ring), frame: +usual[45].toFixed(1), slowUsual: gaps.filter((g) => g > usual[45] * 1.8).length, worst: Math.round(worst), lost, frames: held.length, quest }
    }, from, to))
  }
  console.log(helper ? '\nwith the helper' : '\nwithout'); console.table(rows)
  if (helper) for (const r of rows) say(!r.none && r.step !== null && r.step <= 300, `${r.from} to ${r.to}: the first step within 0.3 s`, `${r.step} ms`); else for (const r of rows) say(!r.none && r.step !== null, `${r.from} to ${r.to}: sets off`, `${r.step} ms`)
  for (const r of rows) say(r.ring !== null && r.ring < 100, `${r.from} to ${r.to}: the ripple comes at once`, `${r.ring} ms`); say(!errors.length, 'nothing broke', errors.join(' | ')); await p.close()
}
await b.close(); console.log(wrong.length ? `\nWRONG: ${wrong.length}` : '\nall well'); process.exit(wrong.length ? 1 : 0)
