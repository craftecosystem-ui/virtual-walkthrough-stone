/**
 * The built site really draws: the museum opens at one quality, every room is entered and looked at to four sides, and it fails on a shader
 * that does not compile, on any error in the console or on the page, on a room that comes out black, on a single empty picture,
 * on an error of the graphics card, and on water that is not drawn from its shore. Unit tests see none of this: the
 * stone was once missing on every branch while all of them were green. Wants a machine with a graphics chip.
 *   npx tsx scripts/look/opens.mjs http://localhost:3000 out low|medium|high [/models/]
 * At the end every room is loaded to its last file, and what was asked for under a folder one wants to know about is listed.
 */
import fs from 'node:fs'
import path from 'node:path'
import pp from 'puppeteer-core'
import { door } from './door.mjs'
import { brokenPrograms } from './programs.mjs'
import { shores } from './shores.mjs'
const [base = 'http://localhost:3000', out = 'out', tier = 'medium', folder = '/models/'] = process.argv.slice(2), win = process.platform === 'win32', wrong = [], errors = []
/** Of 255: darker than this is black; and the share of a room, all four sides together, that may be. */
const BLACK = 5, SHARE = Number(process.env.SHARE ?? 0.5)
fs.mkdirSync(out, { recursive: true })
const gate = await door(base), say = (ok, what, more = '') => { console.log(ok ? 'ok   ' : 'WRONG', what, more); if (!ok) wrong.push(what) }
/** The stone in public/world and the plan are of one make only after the last bake (scripts/world/land.mjs writes it down); before, a place of the plan may lie inside the old rock, and what is seen there is told but not judged. */
const CARVED = /export const CARVED = true/.test(fs.readFileSync(new URL('../../tests/unit/stone.ts', import.meta.url), 'utf8')), shown = (ok, what, more = '') => (ok || CARVED ? say(ok, what, more) : console.log('note ', what, more, '(the stone here is older than the plan)'))
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, protocolTimeout: 600000, args: ['--mute-audio', '--no-sandbox', '--ignore-gpu-blocklist', '--use-angle=' + (process.platform === 'darwin' ? 'metal' : win ? 'd3d11' : 'default')] })
try {
  const p = await b.newPage(), missing = new Set(); await p.setViewport({ width: 960, height: 600 })
  p.on('pageerror', (e) => errors.push(e.message.slice(0, 300)))
  // what is not there is listed by its name; the console only says that something was not there
  p.on('console', (m) => { const t = m.text(); if ((m.type() === 'error' && !/Failed to load resource/.test(t)) || /INVALID_|not valid|\[stone\](?! the helper for the ways is not up)/.test(t)) errors.push(t.slice(0, 300)) }); p.on('response', (r) => { if (r.status() >= 400) missing.add(`${r.status()} ${new URL(r.url()).pathname}`) })
  await p.goto(`${gate.site}/gallery?quality=${tier}&nolive&noanalytics&autostart&noarrival&lang=en`, { waitUntil: 'domcontentloaded' })
  const open = await p.waitForFunction(() => window.__museum?.store.getState().phase === 'entered', { timeout: 420000, polling: 500 }).then(() => true, () => false); say(open, `the museum opens, ${tier}`)
  if (open) {
    const rooms = await p.evaluate(() => { window.__museum.engine.setHour('day'); return [...new Set([...window.__museum.engine.placed.values()].map((q) => q.slot.zone))] }); say(rooms.length > 0, 'there are rooms', rooms.length)
    // one picture as it is on the screen: how dark, whether all of it is one colour, and what the graphics card says. A picture that cannot be drawn is an answer, not the end
    await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 160; c.height = 100; const g = c.getContext('2d', { willReadFrequently: true })
      window.side = (BLACK) => { const e = window.__museum.engine, gl = e.gl.getContext(), bad = new Set(); let threw = '', dark = 0, light = 0, one = true
        try { e.frame(0) } catch (x) { threw = String(x?.message ?? x).slice(0, 200) }
        const lost = gl.isContextLost(); for (let n = gl.getError(), i = 0; n && i < 9; n = gl.getError(), i++) bad.add(n)
        g.drawImage(e.canvas, 0, 0, 160, 100); const d = g.getImageData(0, 0, 160, 100).data; for (let i = 0; i < d.length; i += 4) { const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; light += l; if (l < BLACK) dark++; if (d[i] !== d[0] || d[i + 1] !== d[1] || d[i + 2] !== d[2]) one = false }
        return { threw, lost, bad: [...bad], one, dark: (dark * 4) / d.length, light: (light * 4) / d.length, shot: c.toDataURL('image/jpeg', 0.8) } } })
    const judge = (name, sides) => {
      sides.forEach((s, k) => fs.writeFileSync(path.join(out, `opens-${tier}-${name}-${k}.jpg`), Buffer.from(s.shot.split(',')[1], 'base64')))
      const no = (what, f, say_ = say) => { const l = sides.filter(f); if (l.length) say_(false, `${name}: ${what}`, `${l.length} of ${sides.length} views ${[...new Set(l.map((s) => s.threw || s.bad.join()))].join(' | ')}`) }
      no('it can be drawn', (s) => s.threw); no('the graphics card holds', (s) => s.lost); no('no error from the graphics card', (s) => s.bad.length); no('no picture is empty', (s) => s.one, shown)
    }
    for (const z of rooms) {
      gate.where = z
      await p.evaluate((z) => window.__museum.engine.visitor.goTo(z), z); await new Promise((r) => setTimeout(r, 1500))
      const rest = await p.waitForFunction(() => !window.__museum.engine.busy && window.__museum.engine.post.fade >= 1, { timeout: 90000, polling: 250 }).then(() => true, () => false)
      const r = await p.evaluate(async (BLACK) => {
        const v = window.__museum.engine.visitor, was = v.yaw, sides = []
        for (let k = 0; k < 4; k++) { v.yaw = was + (k * Math.PI) / 2; for (let i = 0; i < 25; i++) await new Promise((r) => requestAnimationFrame(r)); sides.push(window.side(BLACK)) }
        v.yaw = was; return sides
      }, BLACK)
      judge(z, r); const dark = r.reduce((n, s) => n + s.dark, 0) / r.length
      shown(dark < SHARE, `${z} is not black`, `${(dark * 100).toFixed(0)} % black, light ${(r.reduce((n, s) => n + s.light, 0) / r.length).toFixed(0)} of 255${rest ? '' : ', still busy after 90 s'}`)
    }
    // every water and the great fall from near by and in view: once nothing at all was drawn as soon as water lay within 22 metres
    for (const { id, eye, some } of shores()) {
      gate.where = `shore ${id}`
      const went = await p.evaluate((id, eye, some) => {
        const e = window.__museum.engine, v = e.visitor, c = v.body.c, o = e.camera.position.clone(), d = o.clone()
        const ms = e.water.filter((w) => w.id === id.split('-')[0]).sort((a, b) => a.mesh.position.distanceTo({ x: some[0].to[0], y: some[0].to[1], z: some[0].to[2] }) - b.mesh.position.distanceTo({ x: some[0].to[0], y: some[0].to[1], z: some[0].to[2] })), w = ms[0]
        if (id !== 'fall' && !w) return -1
        for (const { from: [x, y, z], to, zone } of some) { if (w && zone !== w.home) continue; o.set(x, y + eye, z); d.set(...to).sub(o); const far = d.length(); d.divideScalar(far); if (c.cast(o, d, far) < far - 0.7) continue
          v.place(x, z, (Math.atan2(d.x, -d.z) * 180) / Math.PI, (Math.asin(d.y) * 180) / Math.PI, y); const m = w?.mesh; window.drawn = m ? 0 : null; if (m && !m.counted) { m.counted = true; const f = m.onBeforeRender; m.onBeforeRender = function (...a) { window.drawn++; return f.apply(this, a) } } return far }
        return null
      }, id, eye, some)
      if (went === -1) { say(false, `${id}: the engine has its water`); continue }
      if (went === null) { shown(false, `${id}: a place on its shore`, `${some.length} tried`); continue }
      await new Promise((r) => setTimeout(r, 1500)); const rest = await p.waitForFunction(() => !window.__museum.engine.busy && window.__museum.engine.post.fade >= 1, { timeout: 90000, polling: 250 }).then(() => true, () => false)
      const r = await p.evaluate((BLACK) => { if (window.drawn !== null) window.drawn = 0; const s = window.side(BLACK); return { ...s, drawn: window.drawn } }, BLACK)
      judge(`shore-${id}`, [r]); say(!!rest, `shore-${id} is ready`); shown(r.drawn === null || r.drawn > 0, `${id}: its water is drawn`, `from ${went.toFixed(1)} m`)
    }
    say(await p.waitForFunction(() => window.__museum.engine.visitor.router?.there, { timeout: 120000, polling: 500 }).then(() => true, () => false), 'the helper for the ways is up', await p.evaluate(() => JSON.stringify(window.__museum.engine.visitor.router?.helper?.times ?? 'none')))
    say(await p.waitForFunction(() => window.__museum.engine.rooms.left === 0 && !window.__museum.engine.busy, { timeout: 300000, polling: 500 }).then(() => true, () => false), 'every room is here to its last file', await p.evaluate(() => `${window.__museum.engine.rooms.left} left`))
    const g = await brokenPrograms(p); say(g.n > 0 && !g.bad.length, `every shader compiles, ${tier}`, `${g.n} programs ${g.bad.join(' | ')}`)
  }
  say(!errors.length, 'no error in the console', [...new Set(errors)].slice(0, 6).join(' | ')); if (missing.size) console.log('not there:', [...missing].slice(0, 20).join(', '))
  const mine = gate.asked.filter((a) => a[2].startsWith(folder)); console.log(`${gate.asked.length} requests, ${new Set(gate.asked.map((a) => a[2])).size} files; under ${folder}: ${mine.length}`); for (const m of new Set(mine.map(([w, s, u]) => `${s} ${u} from ${w}`))) console.log('  ', m)
} finally { await b.close(); gate.close() }
console.log(wrong.length ? `\nWRONG: ${wrong.join('; ')}` : '\nall well'); process.exit(wrong.length ? 1 : 0)
