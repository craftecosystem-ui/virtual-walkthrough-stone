/**
 * What the eye gets while moving: frames caught in the middle of a turn and of a walk, against the same view standing still.
 *   npx tsx scripts/look/motion.mjs <out folder>
 */
import fs from 'node:fs'
import path from 'node:path'
import { jpeg, open, stand } from './browser.mjs'
const out = process.argv[2] ?? 'out'; fs.mkdirSync(out, { recursive: true }); const { page, close } = await open('medium')
try {
  await page.setViewport({ width: 1536, height: 864, deviceScaleFactor: 1.25 }); await page.evaluate(() => { S.e.scale = 0.55; S.e.resize() }); await stand(page, 'day', [9, 1.7, 33], [2, 8.5, 8])
  for (const [name, turn, walk, fps] of [['turn-60fps', 60, 0, 60], ['turn-25fps', 60, 0, 25], ['slow-turn-25fps', 15, 0, 25], ['walk-25fps', 0, 3, 25], ['both-25fps', 40, 3, 25]]) {
    const r = await page.evaluate(async (turn, walk, fps) => {
      const { e } = S, c = e.camera, g = e.gl.getContext(), W = g.drawingBufferWidth, H = g.drawingBufferHeight, grab = () => { const a = new Uint8Array(W * H * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, a); return a }
      const put = (t) => { const a = ((-18 + turn * t) * Math.PI) / 180; c.position.set(9 - walk * t * 0.27, 1.7, 33 - walk * t); c.lookAt(c.position.x + Math.sin(a) * 25, 8.5, c.position.z - Math.cos(a) * 25) }
      put(-0.8); for (let k = 0; k < 30; k++) e.frame(1 / 60)
      const n = Math.round(0.8 * fps); for (let k = 1; k <= n; k++) { put(-0.8 + k / fps); e.frame(1 / fps) }
      const moving = grab(), shot = e.canvas.toDataURL('image/jpeg', 0.92); for (let k = 0; k < 60; k++) e.frame(1 / 60)
      const still = grab(), sharp = (a) => { let s = 0; for (let y = 1; y < H - 1; y += 2) for (let x = 1; x < W - 1; x += 2) { const i = (y * W + x) * 4; s += Math.abs(a[i] * 4 - a[i - 4] - a[i + 4] - a[i - W * 4] - a[i + W * 4]) } return s }
      let d = 0; for (let i = 0; i < still.length; i += 4) d += Math.abs(still[i] - moving[i]); return { shot, still: e.canvas.toDataURL('image/jpeg', 0.92), kept: +(sharp(moving) / sharp(still)).toFixed(2), off: +(d / (still.length / 4)).toFixed(2) }
    }, turn, walk, fps)
    fs.writeFileSync(path.join(out, `${name}.jpg`), jpeg(r.shot)); fs.writeFileSync(path.join(out, `${name}-still.jpg`), jpeg(r.still)); console.log(name, 'sharpness kept', r.kept, '; mean difference from standing still, of 255:', r.off)
  }
} finally { await close() }
