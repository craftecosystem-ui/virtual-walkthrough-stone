/**
 * Whether a pool is ever seen without its mirror. The graphics chip tells only a picture or two later that something of a pool shows (water.ts, Shown), so this walks along the museum's length and across it
 * at three metres a second with ten pictures a second, looks ahead and to both sides, and holds each picture against the same one with the mirror always drawn.
 *   npx tsx scripts/look/pools.mjs <folder> <tier>
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand, jpeg } from './browser.mjs'
const [out = 'out', tier = 'high'] = process.argv.slice(2), Y = 1.66
/** Where one walks, from and to, and how the eye turns against the way, in degrees. */
const WAYS = [['cleft to court', [3.2, 129], [0, 30], 0], ['court to hall', [0, 30], [0, -48], 0], ['court to hall, to the left', [0, 30], [0, -48], -70], ['hall to stepwell', [0, -48], [0, -112], 0], ['hall to stepwell, to the right', [0, -48], [0, -112], 60], ['stepwell to hall', [0, -112], [0, -48], 0], ['hall across', [-20, -48.5], [20, -48.5], 0], ['hall across, back', [20, -48.5], [-20, -48.5], 0], ['nave to court', [43, -4], [10, -4], 0], ['hall to court', [0, -48], [0, 30], 0]]
/** Where one stands and turns once round, at 90 and at 30 degrees a second: into sight of the moat, of the pools of Dawn and the Moon court, and of the well's. */
const TURNS = [['court', [0, 33]], ['court by the nave', [12, -4]], ['sanctum', [0, 0.6]], ['hall', [0, -48.5]], ['hall by dawn', [20, -48.5]], ['hall by the moon court', [-20, -48.5]], ['dawn', P.ZONES.find((z) => z.id === 'dawn').arrive], ['moon court', P.ZONES.find((z) => z.id === 'moon').arrive], ['stepwell', [0, -108]]]
const off = [...WAYS.flatMap(([n, p, q]) => [[n, p], [n, q]]), ...TURNS].filter(([, [x, z]]) => !P.walkable(x, z, 0)); if (off.length) throw new Error('nobody can stand there: ' + off.map(([n]) => n).join(', ')) // inside a wall the table of what is seen says nothing true
const ALL = [...WAYS.map((w) => [...w, 0]), ...TURNS.flatMap(([n, p]) => [90, 30].map((v) => [`${n}, turning ${v}`, p, p, 0, v]))]
fs.mkdirSync(out, { recursive: true }); const { page, close } = await open(tier); let bad = 0, all = 0, spared = 0
try {
  for (const [name, [x0, z0], [x1, z1], turn, spin] of ALL) {
    const far = Math.hypot(x1 - x0, z1 - z0), n = spin ? Math.round(3600 / spin) : Math.round(far / 0.3), a = Math.atan2(x1 - x0, -(z1 - z0)) + (turn * Math.PI) / 180
    await stand(page, 'day', [x0, Y, z0], [x0 + Math.sin(a) * 10, Y, z0 - Math.cos(a) * 10])
    const r = await page.evaluate(async (n, [x0, z0], [x1, z1], a, spin, Y) => {
      const { e } = S, g = e.gl.getContext(), X = g.drawingBufferWidth, H = g.drawingBufferHeight, c = e.camera, one = { with: 0, without: 0, seen: 0, points: 0, most: 0, at: null, was: '', now: '' }
      const take = () => { const p = new Uint8Array(X * H * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X, H, g.RGBA, g.UNSIGNED_BYTE, p); return p }, picture = () => { e.mirrored = null; e.frame(0); return take() }
      for (let k = 0; k <= n; k++) { const t = k / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; c.position.set(x, Y, z); c.up.set(0, 1, 0); c.lookAt(x + Math.sin(a + t * (spin ? 2 * Math.PI : 0)) * 10, Y, z - Math.cos(a + t * (spin ? 2 * Math.PI : 0)) * 10); c.updateMatrixWorld(); e.stream()
        await new Promise((r) => setTimeout(r, 30)); e.shy = true; const now = picture(), on = e.water.some((w) => w.u.uMirrorOn.value > 0.5), u1 = on ? null : e.canvas.toDataURL('image/jpeg', 0.92)
        if (on) { one.with++; continue } // it had its mirror
        e.shy = false; const was = picture(), on2 = e.water.some((w) => w.u.uMirrorOn.value > 0.5), off = e.reflect; if (!on2) { e.shy = true; continue }
        e.reflect = function () { this.mirrored = null; for (const w of this.water) w.u.uMirrorOn.value = 0 }; const bare = picture(); e.reflect = off; e.shy = true // and once more without any, for a guide's mark may fade or a work grow finer meanwhile: only what the mirror itself changes counts
        one.without++; let d = 0, m = 0; for (let i = 0; i < now.length; i += 4) { const by = (p) => Math.max(Math.abs(p[i] - was[i]), Math.abs(p[i + 1] - was[i + 1]), Math.abs(p[i + 2] - was[i + 2])), q = Math.min(by(now), by(bare)); if (q > 4) { d++; m = Math.max(m, q) } }
        if (d) { if (d > 3) one.seen++; if (d > one.points) { e.shy = false; picture(); one.was = e.canvas.toDataURL('image/jpeg', 0.92); e.shy = true; Object.assign(one, { points: d, most: m, at: [+x.toFixed(1), +z.toFixed(1)], now: u1 }) } } }
      return one }, n, [x0, z0], [x1, z1], a, spin, Y)
    console.log(`${tier} ${name}: ${r.with} pictures with a mirror, ${r.without} spared it, ${r.seen} of them differ, at most in ${r.points} points by ${r.most}${r.at ? ` at ${r.at.join(', ')}` : ''}`); all += r.seen; spared += r.without; if (r.seen) bad++
    if (r.at) { const f = name.replace(/[^a-z]+/g, '-'); fs.writeFileSync(`${out}/${tier}-${f}-always.jpg`, jpeg(r.was)); fs.writeFileSync(`${out}/${tier}-${f}-now.jpg`, jpeg(r.now)) }
  }
  console.log(`${tier}: ${spared} pictures spared the mirror, ${all} of them with more than three points off by more than 4 of 255`); if (!spared) { console.log('not one was spared: the chip was not asked'); bad++ }
  if (bad) process.exitCode = 1
} finally { await close() }
