/**
 * Is a work that is being turned as sharp and as steady as one that stands still? Opens works, turns them as a hand does, and compares a frame
 * taken in the turn with the same pose at rest. Any smear, trail, shimmer or drop in size shows as a difference.
 *   node scripts/look/hand.mjs <base> <outDir> [tier] [name]
 */
import fs from 'node:fs'
import path from 'node:path'
import pp from 'puppeteer-core'
import sharp from 'sharp'
const [base = 'http://localhost:3000', out = 'out', tier = 'medium', name = 'here'] = process.argv.slice(2), win = process.platform === 'win32'; fs.mkdirSync(out, { recursive: true })
const b = await pp.launch({ executablePath: process.env.CHROME_PATH ?? (win ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : '/usr/bin/google-chrome'), headless: true, args: [...(win ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--ignore-gpu-blocklist'], defaultViewport: { width: 1536, height: 730, deviceScaleFactor: 1.25 } }); let wrong = 0
// the White Gallery first, then works of several stones or none: whatever is odd in a model shows here and not in the others
const WORKS = (process.argv[6] ?? 'marcus-aurelius,caryatid,octavia,cycladic-figure,opus-sectile,amenhotep,senenmut,stone-bowl,parthenon-cavalcade,durga').split(',')
try {
  const p = await b.newPage(); p.on('pageerror', (e) => { console.log('page error', e.message); wrong++ })
  await p.goto(`${base}/gallery?autostart&noarrival&nolive&noanalytics&hour=day&quality=${tier}`); await p.waitForFunction(() => window.__museum?.store.getState().phase === 'entered', { timeout: 120000 })
  // steps of the test's own do not wait for a room, as the picture does for a visitor: every room stands first
  await p.waitForFunction(() => { const e = window.__museum.engine; return !e.busy && !e.late.size && [...e.lits.values()].every((l) => l.ready) && e.hung }, { timeout: 180000, polling: 200 })
  for (const id of WORKS) {
    const r = await p.evaluate(async (id) => {
      const e = window.__museum.engine, q = e.stood(id), wait = (ms) => new Promise((k) => setTimeout(k, ms)); if (!q) return null; e.fixedScale = false; window.__museum.teleport(q.slot.x + 2 * Math.sin((q.slot.yaw * Math.PI) / 180), q.slot.z - 2 * Math.cos((q.slot.yaw * Math.PI) / 180), 0, 0); await wait(1500); e.openPiece(id); const t0 = performance.now(); while (!q.full && performance.now() - t0 < 25000) await wait(200); await wait(4000)
      // what the machine makes of it by itself, in real time, while the work turns
      const gaps = []; let last = performance.now(); await new Promise((done) => { const go = () => { const n = performance.now(); gaps.push(n - last); last = n; e.orbit(0.02, 0); gaps.length < 90 ? requestAnimationFrame(go) : done() }; requestAnimationFrame(go) })
      const size = e.scale; e.held = true; e.u.uTime.value = 1000
      const shot = () => e.canvas.toDataURL('image/png'); for (let k = 0; k < 40; k++) { e.orbit(0.03, 0); e.frame(1 / 30) } const turning = shot(); e.inspect.to = e.inspect.spin; for (let k = 0; k < 48; k++) { e.u.uTime.value = 1000 + 40 / 30 - 1 / 30; e.frame(1 / 30) } const still = shot()
      // the smallest turn, eight times over: what jumps from one frame to the next is shimmer, for the carving itself has moved by less than a pixel
      const g = e.gl.getContext(), W = g.drawingBufferWidth, H = g.drawingBufferHeight, w = Math.round(W * 0.38), h = Math.round(H * 0.7), grab = () => { e.u.uTime.value = 1001; e.frame(1e-4); const a = new Uint8Array(w * h * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(Math.round(W * 0.14), Math.round(H * 0.15), w, h, g.RGBA, g.UNSIGNED_BYTE, a); return a }
      let jump = 0, was = grab(); for (let k = 0; k < 8; k++) { e.inspect.to += 0.0006; e.inspect.spin = e.inspect.to; const now = grab(); let n = 0; for (let i = 0; i < now.length; i += 4) if (Math.abs(now[i] - was[i]) + Math.abs(now[i + 1] - was[i + 1]) + Math.abs(now[i + 2] - was[i + 2]) > 60) n++; jump += (n / (w * h)) * 12.5; was = now }
      const near = q.near?.visible; e.held = false; e.closePiece(); await wait(300)
      gaps.sort((a, c) => a - c); return { turning, still, jump, near, drawn: e.stats.triangles, size, gap: gaps[45], full: !!q.full }
    }, id)
    if (!r) { console.log('WRONG no such work', id); wrong++; continue }
    const A = Buffer.from(r.turning.split(',')[1], 'base64'), B = Buffer.from(r.still.split(',')[1], 'base64'), { width: W, height: H } = await sharp(A).metadata(), box = { left: Math.round(W * 0.14), top: Math.round(H * 0.12), width: Math.round(W * 0.38), height: Math.round(H * 0.72) }
    const [a, c] = await Promise.all([A, B].map((x) => sharp(x).extract(box).removeAlpha().raw().toBuffer())), edge = (d) => { let s = 0; for (let y = 0; y < box.height; y++) for (let x = 1; x < box.width; x++) { const i = (y * box.width + x) * 3 + 1; s += Math.abs(d[i] - d[i - 3]) } return s }
    let diff = 0, n = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - c[i]); diff += d; if (d > 12) n++ } diff /= a.length
    // one more frame of turning lies between the two poses at most, and that is told apart from a smear by the sharpness, which must not fall
    const kept = edge(a) / edge(c), ok = kept > 0.97 && kept < 1.05 && diff < 3 && r.size >= 0.999 && r.jump < 0.6
    console.log(ok ? 'ok   ' : 'WRONG', `${name} ${tier} ${id}: as sharp turning as still ${kept.toFixed(3)}, shimmer ${r.jump.toFixed(2)} %, mean difference ${diff.toFixed(2)}, pixels that differ ${((n / a.length) * 100).toFixed(1)} %; drawn at ${r.size.toFixed(2)} of the screen; ${r.gap.toFixed(0)} ms a frame; whole scan ${r.full}`); if (!ok) wrong++
    await sharp({ create: { width: box.width * 2 + 10, height: box.height, channels: 3, background: '#000' } }).composite([{ input: await sharp(A).extract(box).toBuffer(), left: 0, top: 0 }, { input: await sharp(B).extract(box).toBuffer(), left: box.width + 10, top: 0 }]).jpeg({ quality: 93 }).toFile(path.join(out, `hand-${name}-${tier}-${id}.jpg`))
  }
} finally { await b.close() }
process.exitCode = wrong ? 1 : 0
