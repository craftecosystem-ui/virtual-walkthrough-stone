/**
 * How many pictures the engine draws for each one that a script times: one, and none while nobody asks. The same in any tree, the live one too. No times are taken, so any machine will do.
 *   npx tsx scripts/look/loops.mjs <tier> <room:degrees,...>
 */
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [tier, views] = process.argv.slice(2), { page, close } = await open(tier); let bad = 0
try {
  for (const v of views.split(',')) {
    const [id, deg] = v.split(':'), z = P.ZONES.find((q) => q.id === id), [x, w] = z.arrive, y = (z.floor ?? 0) + 1.65, a = (Number(deg) * Math.PI) / 180; await stand(page, 'day', [x, y, w], [x + Math.sin(a) * 10, y, w - Math.cos(a) * 10])
    const r = await page.evaluate(async () => {
      const { e } = window.S, g = e.gl.getContext(), px = new Uint8Array(4), n = { frame: 0, post: 0, render: 0, draws: 0 }, back = []
      const count = (o, k, as) => { const had = Object.hasOwn(o, k), was = o[k]; o[k] = function (...q) { n[as]++; return was.apply(this, q) }; back.push(() => { if (had) o[k] = was; else delete o[k] }) }
      count(e, 'frame', 'frame'); count(e.post, 'run', 'post'); count(e.gl, 'render', 'render'); for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) count(g, k, 'draws')
      const idle = async () => { const was = { ...n }; let asked = 0; const end = performance.now() + 2000; while (performance.now() < end) { await new Promise((s) => requestAnimationFrame(s)); asked++ } return { asked, frame: n.frame - was.frame, draws: n.draws - was.draws } }
      const before = await idle(), was = { ...n }, N = 30; for (let k = 0; k < N; k++) { e.mirrored = null; e.frame(0); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); if (k % 3 === 2) await new Promise((s) => setTimeout(s, 30)) }
      const each = Object.fromEntries(Object.keys(n).map((k) => [k, +((n[k] - was[k]) / N).toFixed(2)])), after = await idle(); back.reverse().forEach((u) => u()); return { before, each, after, loop: !!e.raf }
    }), ok = !r.loop && r.each.frame === 1 && r.each.post === 1 && !r.before.frame && !r.after.frame && !r.before.draws && !r.after.draws
    if (!ok) bad = 1; console.log(`${ok ? 'one picture for each timed' : 'NOT ONE FOR ONE'}  ${tier} ${v} ${JSON.stringify(r)}`)
  }
} finally { await close() } process.exitCode ||= bad
