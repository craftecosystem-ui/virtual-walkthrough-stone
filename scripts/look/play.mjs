/**
 * Plays the museum the way a visitor does, with a real mouse and real keys, against a running production build:
 * mouse look, panels, running, a jump into the pool, a dive, the climb out, a sculpture opened and lit.
 *   node scripts/look/play.mjs [http://localhost:3210] [folder for pictures]
 */
import fs from 'node:fs'
import path from 'node:path'
import pp from 'puppeteer-core'
const [base = 'http://localhost:3210', out] = process.argv.slice(2), win = process.platform === 'win32'
if (out) fs.mkdirSync(out, { recursive: true })
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, args: [...(win ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--ignore-gpu-blocklist', '--window-size=1536,800'], defaultViewport: { width: 1536, height: 730 } })
const p = await b.newPage(), wrong = [], S = () => p.evaluate(() => { const m = window.__museum, v = m.engine.visitor, s = m.store.getState(); return { x: v.pos.x, y: v.pos.y, z: v.pos.z, yaw: v.yaw, pitch: v.pitch, wet: s.wet, locked: s.locked, phase: s.stage, open: s.open, zone: s.zone, near: s.near, floor: v.body.onFloor, expo: m.engine.expo } })
/** Slow machines take longer: wait for the thing itself, holding keys meanwhile, and give back what is seen last. */
const till = async (ok, ms, keys = []) => { const end = Date.now() + ms; for (const k of keys) await p.keyboard.down(k); let q = await S(); while (!ok(q) && Date.now() < end) { await new Promise((r) => setTimeout(r, 80)); q = await S() } for (const k of keys) await p.keyboard.up(k); return q }
const say = (ok, what, more = '') => { console.log(ok ? 'ok   ' : 'WRONG', what, more); if (!ok) wrong.push(what) }, wait = (ms) => new Promise((k) => setTimeout(k, ms)), shot = async (n) => { if (out) await p.screenshot({ path: path.join(out, n + '.jpg'), type: 'jpeg', quality: 86 }) }
const hold = async (keys, ms) => { for (const k of keys) await p.keyboard.down(k); await wait(ms); for (const k of keys) await p.keyboard.up(k) }, go = (...a) => p.evaluate((a) => window.__museum.teleport(...a), a)
p.on('pageerror', (e) => { console.log('page error', e.message.slice(0, 300)); wrong.push('page error') }); p.on('console', (m) => { if (m.type() === 'error' && !/404|Failed to load resource/.test(m.text())) { console.log('console', m.text().slice(0, 300)); wrong.push('console error') } })
try {
  // hosted Macs ask for reduced motion, and the museum obeys
  await p.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]); await p.evaluateOnNewDocument(() => { const was = AudioNode.prototype.connect; AudioNode.prototype.connect = function (to, ...r) { if (to instanceof AudioDestinationNode && !(this instanceof AnalyserNode)) { const e = this.context.createAnalyser(); e.fftSize = 32768; was.call(this, e); (window.__ears ??= []).push(e) } return was.call(this, to, ...r) } }) // an ear at the way out of the sound
  await p.goto(base + '/gallery?autostart&noarrival', { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => window.__museum?.store.getState().phase === 'entered' && window.__museum.engine.visitor.body, { timeout: 90000, polling: 200 }); await wait(1500)
  await p.mouse.move(760, 420); await p.mouse.click(760, 420); let a = await till((q) => q.locked, 4000); say(a.locked, 'a click lets the mouse look')
  await p.mouse.move(860, 400, { steps: 8 }); await wait(200); let c = await S(); say(Math.abs(c.yaw - a.yaw) > 0.05, 'moving the mouse turns the head', (c.yaw - a.yaw).toFixed(2)); await shot('1-look')
  await p.keyboard.press('l'); await wait(500); c = await S(); say(!c.locked, 'a panel gives the pointer back'); await shot('2-works')
  await p.keyboard.press('Escape'); await wait(700); c = await S(); say(c.locked, 'closing it takes the mouse again')
  if (process.env.HIDE) await p.addStyleTag({ content: `${process.env.HIDE} { display: none !important }` }) // the walk without a part of the interface, to tell what it costs
  await go(8, 34, 0, 0); await wait(700); a = await S()
  // how the first steps in a room go, frame by frame, and what the page was busy with
  await p.evaluate(() => { const v = window.__museum.engine.visitor.pos, r = (window.__steps = []); let was = performance.now(); const f = (n) => { r.push([Math.round(n - was), +v.z.toFixed(2)]); was = n; if (r.length < 400 && !window.__stepsEnd) requestAnimationFrame(f) }; requestAnimationFrame(f) })
  const cpu = await p.createCDPSession(); await cpu.send('Profiler.enable'); await cpu.send('Profiler.start')
  await hold(['KeyW'], 1500); c = await S()
  const { profile } = await cpu.send('Profiler.stop'); { const own = new Map(), by = new Map(profile.nodes.map((n) => [n.id, n])); profile.samples.forEach((id, i) => { const q = by.get(id).callFrame, k = `${q.functionName || '?'} ${q.url.split('/').pop()}:${q.lineNumber}:${q.columnNumber}`; own.set(k, (own.get(k) ?? 0) + profile.timeDeltas[i] / 1000) }); console.log('first walk, busiest:', [...own].sort((x, y) => y[1] - x[1]).slice(0, 14).map(([k, v]) => `${v.toFixed(0)} ms ${k}`).join(' | ')) }
  console.log('first walk, frame ms and z:', JSON.stringify(await p.evaluate(() => { window.__stepsEnd = true; return window.__steps })).slice(0, 1800));
  console.log('first walk, while the court still loads:', Math.hypot(c.x - a.x, c.z - a.z).toFixed(1), 'm in 1.5 s (told, not judged: it depends on the machine)')
  // whether W walks is judged in a room that has loaded
  await p.waitForFunction(() => !window.__museum.engine.busy, { timeout: 60000, polling: 200 }); await go(8, 34, 0, 0); await wait(700); a = await S(); await hold(['KeyW'], 1500); c = await S()
  const w = Math.hypot(c.x - a.x, c.z - a.z); await hold(['KeyW', 'ShiftLeft'], 1200); a = await S(); say(w > 1.8, 'W walks', w.toFixed(1) + ' m'); say(Math.hypot(c.x - a.x, c.z - a.z) > w, 'Shift runs', Math.hypot(c.x - a.x, c.z - a.z).toFixed(1) + ' m')
  a = await S(); await p.keyboard.down('Space'); await wait(330); c = await S(); await p.keyboard.up('Space'); say(c.y - a.y > 0.5, 'Space jumps', (c.y - a.y).toFixed(2) + ' m'); c = await till((q) => q.floor && Math.abs(q.y - a.y) < 0.6, 4000); say(c.floor && Math.abs(c.y - a.y) < 0.6, 'and lands')
  // the moat round the monolith: walk off the edge
  await go(12, 13, 0, -10); await wait(500); const M = await p.evaluate(() => window.__museum.engine.visitor.pos.z); await hold(['KeyW', 'ShiftLeft'], 900); for (let k = 0; k < 15; k++) { c = await S(); if (c.wet === 'swim' || c.wet === 'under') break; await wait(100) } say(c.wet === 'swim' || c.wet === 'under', 'running off the edge ends in the moat', `${c.wet} at ${c.y.toFixed(1)}, from z ${M.toFixed(1)}`); await wait(2900); c = await S(); say(c.wet === 'swim', 'and one floats', c.wet); await shot('3-afloat')
  await hold(['KeyC'], 1300); c = await S(); say(c.wet === 'under', 'C dives', c.y.toFixed(1)); await shot('4-under'); await hold(['Space'], 1800); c = await S(); say(c.wet === 'swim', 'Space rises')
  await p.mouse.move(900, 400); await hold(['KeyS'], 3500); await hold(['KeyS', 'Space'], 1500); c = await till((q) => q.wet === 'dry' && q.floor, 6000, ['KeyS', 'Space']); say(c.wet === 'dry' && c.floor, 'one climbs out again', `${c.wet} ${c.y.toFixed(1)}`)
  // out of the water the feet are wet; and a dive from the lip into the stepwell
  await hold(['KeyS'], 1600); await go(0, -108, 0, -35); await wait(300); await p.evaluate(() => { const m = window.__museum; m.teleport(5, -138, 0, -20, -4); m.engine.visitor.body.place(5, -10, -138); m.engine.visitor.body.p.y = -3; m.engine.visitor.body.onFloor = false }); await wait(1050); await shot('4b-plunge'); await wait(500); await shot('4c-plunge'); await wait(3500); await shot('4d-pool'); c = await till((q) => q.wet === 'swim', 12000); say(c.wet === 'swim', 'a dive from above ends afloat', c.wet)
  // the pigeons of the court
  await go(-7, 37, 0, 4); await wait(800); await shot('4e-pigeons'); await hold(['KeyW'], 2600); const up = await p.evaluate(() => window.__museum.engine.life.aloft); say(up > 5, 'pigeons go up when one walks at them', String(up)); await wait(900); await shot('4f-flock')
  // how long a frame takes in three rooms (a hosted Mac: compare runs with each other, not with a real one)
  console.log('      still:', await p.evaluate(() => window.__museum.store.getState().still))
  for (const [n, x, z, yaw] of [['court', 14, 24, -30], ['bazaar', -44, 18.9, 270], ['stepwell', 0, -108, 0], ['workshop', 58, 18.9, 90], ['hall', 0, -60, 0]]) { await go(x, z, yaw, 0); await wait(2500); const ms = await p.evaluate(() => new Promise((done) => { const a = []; let last = performance.now(); const f = (t) => { const now = performance.now(); a.push(now - last); last = now; if (a.length < 90) requestAnimationFrame(f); else { const slow = a.flatMap((v, i) => (v > 60 ? [i] : [])); a.sort((x, y) => x - y); done([a[45], a[85], slow]) } }; requestAnimationFrame(f) })); console.log('      frame', n, ms.slice(0, 2).map((q) => q.toFixed(1)).join(' / '), 'ms, middle and slow; over 60 ms at frames', ms[2].join(' ') || 'none')
    const heard = await p.evaluate(async () => { const f = (x) => Math.round(20 * Math.log10(Math.max(1e-6, x))), sum = (window.__ears ?? []).map(() => [0, 0, 0]); for (let k = 0; k < 6; k++) { await new Promise((r) => setTimeout(r, 700)); window.__ears?.forEach((q, i) => { const d = new Float32Array(q.fftSize); q.getFloatTimeDomainData(d); for (const v of d) { sum[i][0] += v * v; sum[i][1] = Math.max(sum[i][1], Math.abs(v)) } sum[i][2] += d.length }) } return sum.map(([e, top, n], i) => ({ state: window.__ears[i].context.state, at: +window.__ears[i].context.currentTime.toFixed(1), mean: f(Math.sqrt(e / n)), top: f(top) })) })
    const on = heard.filter((q) => q.state === 'running'); // offline ones only make echoes
    say(on.length > 0 && on.every((q) => q.top < 0 && q.mean > -46), `the ${n} is heard and does not clip`, on.map((q) => `${q.mean} dB, at most ${q.top}`).join(', ')) }
  // a sculpture
  const id = await p.evaluate(() => { const m = window.__museum, q = m.store.getState().pieces.find((k) => !k.held); m.engine.openPiece(q.id); return q.id }); void id; await wait(2600); c = await S(); say(c.phase === 'inspect' && !c.locked, 'a work opens and the pointer is free'); await shot('5-work')
  const lit = await p.evaluate(() => window.__museum.engine.scene.children.filter((o) => o.visible).length); say(lit > 3, 'its surroundings stay', lit + ' things in sight')
  await p.keyboard.press('f'); await p.mouse.move(180, 420, { steps: 5 }); await wait(700); await shot('6-lamp'); await p.keyboard.press('Escape'); await wait(1100); c = await S(); say(c.phase === 'walk', 'Esc puts it down')
  // moments to have again, asked for as a visitor does: help, then a button
  for (const [name, hour, there] of [['Pigeons in the court', 'day', (q) => q.z > 30 && q.z < 40 && q.up === 0 && q.flock[1] === 30], ['Evening in the Nave', 'gold', (q) => q.x > 40 && q.x < 52], ['Behind the great fall', 'day', (q) => q.z < -166], ['The Rim at sunset', 'gold', (q) => q.y > 8], ['The flight in', 'day', null]]) {
    await p.keyboard.press('h'); await wait(900); const hit = await p.evaluate((n) => { const q = [...document.querySelectorAll('.st-again li')].find((k) => k.firstChild.textContent === n)?.querySelector('button'); q?.click(); return !!q }, name)
    await wait(there ? 7500 : 2500); const at = await p.evaluate(() => { const m = window.__museum, s = m.store.getState(), v = m.engine.visitor.pos; return { x: v.x, y: v.y, z: v.z, up: m.engine.life.aloft, flock: m.engine.life.where, hour: s.hour, playing: m.engine.film.playing } })
    say(hit && at.hour === hour && (there ? there(at) && !at.playing : at.playing), `again: ${name}`, JSON.stringify(at)); await shot('7-' + name.toLowerCase().replaceAll(' ', '-'))
  }
} finally { await b.close() }
console.log(wrong.length ? `${wrong.length} wrong` : 'all right'); process.exitCode = wrong.length ? 1 : 0
