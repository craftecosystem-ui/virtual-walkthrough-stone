/**
 * One room, measured and photographed the same way each time, so that two versions can be put side by side:
 *   node scripts/look/room.mjs <out folder> <name> [tier]
 * Pictures from fixed places; how much of a still picture changes by itself, and as the head turns by a hair; what a frame costs the
 * graphics chip; what is sent to it (every texture, buffer and render target asked for, added up); what was downloaded; triangles and programs.
 */
import fs from 'node:fs'
import path from 'node:path'
import { jpeg, open, stand } from './browser.mjs'
const [out = 'out', name = 'here', only] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true })
const VIEWS = {
  aisle: [[0, 1.7, -47.5], [0, 2.7, -80]], corner: [[6, 1.7, -58], [0, 3, -70]], side: [[-24.2, 1.7, -53], [-9, 3.2, -75]], screen: [[-14.8, 1.7, -69], [-27, 3.4, -63]],
  close: [[4.75, 1.65, -60.6], [3.9, 1.62, -58.4]], foot: [[5.6, 1.1, -61.2], [3.6, 0.15, -58.9]], wall: [[-25.2, 1.65, -57.2], [-27, 1.5, -58.4]], up: [[6, 1.7, -61], [4.2, 9.4, -57]],
}
const HOOK = () => { // every byte asked of the graphics chip
  const G = WebGL2RenderingContext.prototype, mem = (window.MEM = { tex: 0, comp: 0, buf: 0, rb: 0, live: new Map() }), bpp = { 0x8058: 4, 0x8c43: 4, 0x881a: 8, 0x8814: 16, 0x81a6: 4, 0x81a5: 2, 0x8cac: 4, 0x1908: 4, 0x8229: 1, 0x822b: 2, 0x8236: 4, 0x823c: 8, 0x8d70: 16, 0x822e: 4, 0x8230: 8, 0x8c3a: 4, 0x8c3d: 4, 0x8d8e: 4 }, bound = new Map()
  const put = (k, o, n) => { if (!o) return; const was = mem.live.get(o) ?? 0; mem.live.set(o, n); mem[k] += n - was }
  const bt = G.bindTexture; G.bindTexture = function (t, x) { bound.set(t >= 0x8515 && t <= 0x851a ? 0x8513 : t, x); return bt.call(this, t, x) }
  const chain = (w, h, d, l) => { let s = 0; for (let i = 0; i < l; i++) s += Math.max(1, w >> i) * Math.max(1, h >> i) * d; return s }, blk = (f) => (f >= 0x8e8c && f <= 0x8e8f) || f === 0x93b0 || f === 0x93d0 || f === 0x9278 || f === 0x9279 || f === 0x83f3 ? 1 : f === 0x9274 || f === 0x83f0 ? 0.5 : 0
  const s2 = G.texStorage2D; G.texStorage2D = function (t, l, f, w, h) { put(blk(f) ? 'comp' : 'tex', bound.get(t), chain(w, h, t === 0x8513 ? 6 : 1, l) * (blk(f) || bpp[f] || 4)); return s2.call(this, t, l, f, w, h) }
  const s3 = G.texStorage3D; G.texStorage3D = function (t, l, f, w, h, d) { put(blk(f) ? 'comp' : 'tex', bound.get(t), chain(w, h, d, l) * (blk(f) || bpp[f] || 4)); return s3.call(this, t, l, f, w, h, d) }
  const i2 = G.texImage2D; G.texImage2D = function (...a) { if (a.length === 9 && a[1] === 0) put('tex', bound.get(a[0] >= 0x8515 ? 0x8513 : a[0]), a[3] * a[4] * (bpp[a[2]] || 4) * (a[0] >= 0x8515 ? 6 : 1)); return i2.apply(this, a) }
  const dt = G.deleteTexture; G.deleteTexture = function (x) { const n = mem.live.get(x); if (n) { mem.tex -= n; mem.live.delete(x) } return dt.call(this, x) }
  let ab = {}; const bb = G.bindBuffer; G.bindBuffer = function (t, x) { ab[t] = x; return bb.call(this, t, x) }; const bd = G.bufferData; G.bufferData = function (t, d, ...r) { put('buf', ab[t], typeof d === 'number' ? d : (d?.byteLength ?? 0)); return bd.call(this, t, d, ...r) }; const db = G.deleteBuffer; G.deleteBuffer = function (x) { const n = mem.live.get(x); if (n) { mem.buf -= n; mem.live.delete(x) } return db.call(this, x) }
  let rb; const br = G.bindRenderbuffer; G.bindRenderbuffer = function (t, x) { rb = x; return br.call(this, t, x) }; const rs = G.renderbufferStorageMultisample; G.renderbufferStorageMultisample = function (t, s, f, w, h) { put('rb', rb, w * h * Math.max(1, s) * (bpp[f] || 4)); return rs.call(this, t, s, f, w, h) }
}
const report = {}
for (const tier of only ? [only] : ['low', 'medium', 'high']) {
  const got = { bytes: 0, files: {} }, { page, close } = await open(tier, { before: HOOK, got })
  try {
    await page.setViewport({ width: 1536, height: 864, deviceScaleFactor: 1.25 }); const R = (report[tier] = { downloads: +(got.bytes / 1e6).toFixed(1), room: +(Object.entries(got.files).filter(([f]) => /world\/(hall|carve|basis)/.test(f)).reduce((a, [, n]) => a + n, 0) / 1e6).toFixed(2), views: {} })
    await page.evaluate(() => { S.e.scale = 1; S.e.resize() })
    for (const hour of ['day', 'night']) for (const [v, [eye, look]] of Object.entries(VIEWS)) {
      if (tier === 'low' && !['aisle', 'close'].includes(v)) continue
      fs.writeFileSync(path.join(out, `${v}-${hour}-${tier}-${name}.jpg`), jpeg(await stand(page, hour, eye, look)))
      const m = await page.evaluate(() => {
        const e = S.e, g = e.gl.getContext(), W = g.drawingBufferWidth, H = g.drawingBufferHeight, w = Math.min(1100, W), h = Math.min(800, H), px = new Uint8Array(4), grab = (dt) => { e.frame(dt); const a = new Uint8Array(w * h * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels((W - w) >> 1, (H - h) >> 1, w, h, g.RGBA, g.UNSIGNED_BYTE, a); return a }
        const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 45) n++; return (n / (w * h)) * 100 }
        for (let k = 0; k < 20; k++) e.frame(1 / 60); let still = 0, turn = 0; for (let k = 0; k < 6; k++) still = Math.max(still, diff(grab(1 / 60), grab(1 / 60)))
        const q = e.camera.quaternion.clone(), axis = e.camera.up.clone(), r = q.clone(), at = (a) => { e.camera.quaternion.copy(q).premultiply(r.setFromAxisAngle(axis, a)); e.camera.updateMatrixWorld() }; let was = null; for (let k = 0; k < 9; k++) { at(0.0002 * k); const c = grab(1 / 60); if (was) turn += diff(was, c) / 8; was = c } at(0)
        const t = []; for (let k = 0; k < 4; k++) e.frame(1 / 60); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); const end = performance.now() + 900; while (performance.now() < end || t.length < 7) { const a = performance.now(); e.frame(1 / 60); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); t.push(performance.now() - a) } t.sort((a, b) => a - b)
        return { ms: +t[t.length >> 1].toFixed(1), still: +still.toFixed(3), turn: +turn.toFixed(2), triangles: e.stats.triangles, calls: e.stats.calls, programs: e.stats.programs }
      })
      R.views[`${v} ${hour}`] = m; console.log(name, tier, v, hour, JSON.stringify(m))
    }
    R.memory = await page.evaluate(() => { const m = window.MEM, f = (x) => +(x / 1e6).toFixed(1); return { textures: f(m.tex), compressed: f(m.comp), buffers: f(m.buf), multisampled: f(m.rb), all: f(m.tex + m.comp + m.buf + m.rb) } })
    // the other ways the room can be: rain outside, the lamp in the hand, evening
    if (tier === 'medium') for (const [v, hour, air, eye, look] of [['rain', 'day', 'rain', ...VIEWS.aisle], ['torch', 'night', 'torch', ...VIEWS.close], ['gold', 'gold', '', ...VIEWS.side]]) fs.writeFileSync(path.join(out, `${v}-${tier}-${name}.jpg`), jpeg(await stand(page, hour, eye, look, air)))
    R.chip = await page.evaluate(() => { const g = S.e.gl.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '?' })
    // and the path-traced photograph of it
    if (tier === 'medium') { await stand(page, 'day', ...VIEWS.corner); const url = await page.evaluate(async () => { try { const b = await S.e.photograph({ samples: 24, type: 'image/jpeg' }); return await new Promise((k) => { const f = new FileReader(); f.onload = () => k(f.result); f.readAsDataURL(b) }) } catch (x) { return 'no ' + x.message } }); if (url.startsWith('no')) { console.log('WRONG photograph', url); process.exitCode = 1 } else fs.writeFileSync(path.join(out, `photograph-${name}.jpg`), jpeg(url)) }
    console.log(name, tier, JSON.stringify({ ...R, views: undefined }))
  } finally { await close() }
}
fs.writeFileSync(path.join(out, `numbers-${name}${only ? '-' + only : ''}.json`), JSON.stringify(report, null, 1))
