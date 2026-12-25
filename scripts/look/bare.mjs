/**
 * What a picture costs before and beside anything that is drawn: each step of the script by itself, and the picture with all things hidden and one pass after another left out. The same in any tree of this museum, the live one too.
 *   npx tsx scripts/look/bare.mjs <file> <tier> <room:degrees,...> [turns]
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [file, tier, views, turns = '7'] = process.argv.slice(2), { page, close } = await open(tier), all = {}
try {
  for (const v of views.split(',')) {
    const [id, deg] = v.split(':'), z = P.ZONES.find((q) => q.id === id), [x, w] = z.arrive, y = (z.floor ?? 0) + 1.65, a = (Number(deg) * Math.PI) / 180; await stand(page, 'day', [x, y, w], [x + Math.sin(a) * 10, y, w - Math.cos(a) * 10])
    const r = await page.evaluate(async (turns) => {
      const { e } = window.S, g = e.gl.getContext(), px = new Uint8Array(4), mid = (l) => [...l].sort((p, q) => p - q)[l.length >> 1], f = (q) => +q.toFixed(2), rest = (ms) => new Promise((s) => setTimeout(s, ms)); e.film.playing = false
      for (let k = 0; k < 2000; k++) { e.stream(); e.frame(0); if (k > 40 && !e.busy) break; await rest(12) }
      const one = () => { const t = performance.now(); e.mirrored = null; e.frame(0); const cpu = performance.now() - t; g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return [performance.now() - t, cpu] }
      // each step by itself: what it takes without the steps it calls
      const stack = [], own = {}, calls = {}, back = [], wrap = (o, n, as = n) => { const had = Object.hasOwn(o, n), was = o[n]; if (typeof was !== 'function') return; o[n] = function (...q) { const t = performance.now(); stack.push(0); try { return was.apply(this, q) } finally { const d = performance.now() - t, inner = stack.pop(); own[as] = (own[as] ?? 0) + d - inner; calls[as] = (calls[as] ?? 0) + 1; if (stack.length) stack[stack.length - 1] += d } }; back.push(() => { if (had) o[n] = was; else delete o[n] }) }
      for (const n of ['stream', 'show', 'patches', 'shown', 'fineness', 'worksFor', 'strew', 'veil', 'reflect', 'dusk', 'torch', 'cubeStep', 'seen', 'rise', 'applyHour', 'pace', 'extras']) wrap(e, n)
      for (const [o, n, as] of [[e.gl, 'render', 'three: render'], [e.post, 'run', 'post'], [e.visitor, 'update', 'visitor'], [e.film, 'update', 'film'], [e.wet, 'update', 'wet'], [e.rain, 'update', 'rain'], [e.life, 'update', 'life'], [e.cloth, 'update', 'cloth'], [e.marks, 'update', 'marks'], [e.panels, 'update', 'panels'], [e.signs, 'show', 'signs'], [e.sight, 'around', 'table of sight'], [e.sight, 'pools', 'table of pools']]) if (o) wrap(o, n, as)
      wrap(e, 'frame', 'the rest of a picture'); const N = 90, t0 = performance.now(); for (let k = 0; k < N; k++) { one(); if (k % 3 === 2) await rest(20) } const span = performance.now() - t0; back.reverse().forEach((u) => u())
      const steps = Object.entries(own).map(([n, t]) => [n, f(t / N), f(calls[n] / N)]).filter((q) => q[1] >= 0.02).sort((p, q) => q[1] - p[1])
      // nothing in the picture, and then one pass less
      const mats = new Set(); e.scene.traverse((o) => { for (const m of [o.material].flat()) if (m) mats.add(m) }); const seen = [...mats].map((m) => [m, m.visible]), bare = { on: () => seen.forEach(([m]) => (m.visible = false)), off: () => seen.forEach(([m, was]) => (m.visible = was)) }
      const without = (o, n) => { if (typeof o?.[n] !== 'function') return null; const had = Object.hasOwn(o, n), was = o[n]; return { on: () => (o[n] = () => {}), off: () => { if (had) o[n] = was; else delete o[n] } } }
      const ways = { 'nothing drawn': [], 'and no passes after it': [without(e.post, 'run')], 'and no mirror': [without(e, 'reflect')], 'and no choosing of what is drawn': [without(e, 'show')], 'and not even the empty scene': [{ was: null, on() { this.was = e.scene.children; e.scene.children = [] }, off() { e.scene.children = this.was } }] }
      const time = async () => { const l = []; for (let k = 0; k < 9; k++) { const t = one(); if (k > 2) l.push(t); if (k % 3 === 2) await rest(30) } return [mid(l.map((q) => q[0])), mid(l.map((q) => q[1]))] }
      const got = {}, whole = []; await time(); for (let k = 0; k < turns; k++) { whole.push(await time()); for (const [n, l] of Object.entries(ways)) { if (l.includes(null)) continue; bare.on(); l.forEach((q) => q.on()); try { (got[n] ??= []).push(await time()) } finally { l.forEach((q) => q.off()); bare.off() } } }
      const say = (l) => [f(mid(l.map((q) => q[0]))), f(Math.min(...l.map((q) => q[0]))), f(Math.max(...l.map((q) => q[0]))), f(mid(l.map((q) => q[1])))]
      return { whole: say(whole), left: Object.fromEntries(Object.entries(got).map(([n, l]) => [n, say(l)])), steps, each: f(span / N), objects: (() => { let n = 0; e.scene.traverse(() => n++); return n })(), lost: g.isContextLost() }
    }, Number(turns))
    all[v] = r; console.log(`${tier} ${v}: ${r.whole[0]} ms (${r.whole[1]} to ${r.whole[2]}), ${r.whole[3]} of them in the script; ${r.objects} objects in the scene${r.lost ? '; GRAPHICS LOST' : ''}`)
    for (const [n, l] of Object.entries(r.left)) console.log(`  left with ${n.padEnd(34)} ${l[0]} ms (${l[1]} to ${l[2]}), script ${l[3]}`); for (const [n, t, k] of r.steps) console.log(`  step ${n.padEnd(24)} ${t} ms a picture, called ${k} times`)
  }
} finally { fs.writeFileSync(file, JSON.stringify(all)); await close() }
