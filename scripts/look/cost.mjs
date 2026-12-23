/**
 * What each part of a frame costs the graphics chip: the same view drawn with one part left out at a time. Reading one pixel back makes the
 * chip finish, so the times are its own and not the screen's.
 *   node scripts/look/cost.mjs <base> [tier] [seconds a row, default 0.25]
 */
import pp from 'puppeteer-core'
const base = process.argv[2] ?? 'http://localhost:3000', tier = process.argv[3] ?? 'medium', secs = +(process.argv[4] ?? 0.25), win = process.platform === 'win32'
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, args: [...(win ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--ignore-gpu-blocklist'], defaultViewport: { width: 1536, height: 730, deviceScaleFactor: 1.25 } })
try {
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('page error', e.message))
  await p.goto(`${base}/gallery?autostart&noarrival&nolive&noanalytics&hour=day&quality=${tier}`); await p.waitForFunction(() => window.__museum?.store.getState().phase === 'entered', { timeout: 120000 })
  console.log(await p.evaluate(() => { const g = window.__museum.engine.gl.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '?' }))
  for (const [name, x, z, yaw, piece] of [['court', 8, 34, 0], ['hall', 0, -60, 0], ['marble', -57.4, 9.4, 256], ['stepwell', 0, -122, 0], ['a work in hand', -57.4, 9.4, 256, 'marcus-aurelius']]) {
    await p.evaluate(async (x, z, yaw, piece) => { const m = window.__museum, e = m.engine; m.teleport(x, z, yaw, 0); e.held = false; await new Promise((r) => setTimeout(r, 5000)); if (piece) { e.openPiece(piece); await new Promise((r) => setTimeout(r, 6000)) } await e.settle() }, x, z, yaw, piece)
    const rows = await p.evaluate(async (secs) => {
      const e = window.__museum.engine, g = e.gl.getContext(), px = new Uint8Array(4), P = e.post, out = []; e.held = true; e.fixedScale = true
      const time = () => { const t = []; for (let k = 0; k < 4; k++) e.frame(0.016); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); const end = performance.now() + secs * 1000; while (performance.now() < end || t.length < 5) { const t0 = performance.now(); e.frame(0.016); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); t.push(performance.now() - t0) } t.sort((a, b) => a - b); return +t[t.length >> 1].toFixed(1) }
      const row = (what, on, off) => { on?.(); out.push([what, time()]); off?.() }, draw = P.draw, skip = (names) => () => { P.draw = function (m, to) { if (names.some((n) => m === P.m[n])) return; return draw.call(P, m, to) } }, back = () => { P.draw = draw }
      const hide = (f) => { const was = []; return [() => { const r = e.gl.render; e.gl.render = function (s, c) { if (s !== e.scene) return r.call(this, s, c); was.length = 0; for (const o of s.children) if (f(o)) { was.push([o, o.visible]); o.visible = false } r.call(this, s, c); for (const [o, v] of was) o.visible = v }; e.__r = r }, () => { e.gl.render = e.__r }] }
      for (const s of [1, 0.8, 0.55]) row(`size ${s}`, () => e.fit(s)); e.fit(0.8)
      row('0.8 without contact shade', skip(['ao']), back); row('0.8 without bloom', skip(['down', 'up']), back); row('0.8 without gathering', skip(['gather']), back)
      { const r = e.reflect; row('0.8 without mirror', () => { e.reflect = () => {} }, () => { e.reflect = r }) }
      const works = new Set([...e.placed.values()].map((q) => q.root)); row('0.8 without works', ...hide((o) => works.has(o))); row('0.8 empty scene', ...hide(() => true))
      const s = { ...e.stats }; e.fit(e.scale); e.held = false; e.fixedScale = false; return [...out, ['calls', s.calls], ['triangles', s.triangles]]
    }, secs)
    console.log(name.padEnd(16), rows.map(([k, v]) => `${k}: ${v}`).join(' | '))
  }
} finally { await b.close() }
