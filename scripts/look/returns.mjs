/**
 * What the picture costs in which rooms that were left out behind walls (`walled`) are drawn again, all at once. The steps at which the most of them come back are looked for in the table itself, over every threshold;
 * there the engine draws two hundred pictures without them, so that the driver may let go of them, then takes the step. Beside it the same step with every room always drawn, and how long a picture lasts after it.
 * Nothing may be fetched, made or handed to the chip in that picture: the programs, shapes and pictures on the card are counted before and after.
 *   npx tsx scripts/look/returns.mjs <file> <tier> [metres of reserve, 8] [steps, 6] [turns, 5]
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [file = 'returns.json', tier = 'medium', reserve = '8', many = '6', turns = '5'] = process.argv.slice(2), { page, close } = await open(tier), out = []
try {
  const lines = P.LAYOUT.doors.flatMap((d) => { const [a, b] = [d.p, d.q], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / m, (b[1] - a[1]) / m], l = []; let y = null; for (let t = -9; t < m + 9; t += 0.1) { const x = a[0] + u[0] * t, z = a[1] + u[1] * t, ys = P.floorsAt(x, z).filter((f) => P.walkable(x, z, f) && (y === null || Math.abs(f - y) < 0.4)); if (!ys.length) { if (t > 0) break; l.length = 0; y = null; continue } y = ys[0]; l.push([x, y + P.EYE, z]) } return [l, [...l].reverse()] })
  const steps = await page.evaluate((lines, r) => { const s = S.e.sight, l = []; if (!s) throw new Error('no table'); for (const line of lines) for (let k = 1; k < line.length; k++) { const a = s.behind(...line[k - 1], r), b = s.behind(...line[k], r); if (!a.size || !b.size) continue; const back = [...a].filter((q) => !b.has(q)); if (back.length > 1) l.push({ from: line[k - 1], to: line[k], back }) } return l.sort((p, q) => q.back.length - p.back.length) }, lines, Number(reserve))
  const some = []; for (const s of steps) if (some.length < Number(many) && some.every((q) => Math.hypot(q.to[0] - s.to[0], q.to[2] - s.to[2]) > 6)) some.push(s); console.log(`${steps.length} steps at which two rooms or more come back; the most at once: ${steps[0]?.back.length}`)
  for (const s of some) { const look = [s.to[0] + (s.to[0] - s.from[0]) * 100, s.to[1], s.to[2] + (s.to[2] - s.from[2]) * 100]; await stand(page, 'day', s.from, look)
    const r = await page.evaluate(async (s, reserve, turns) => { const { e } = S, three = e.gl, g = three.getContext(), px = new Uint8Array(4), rest = (ms) => new Promise((k) => setTimeout(k, ms)), mid = (l) => [...l].sort((p, q) => p - q)[l.length >> 1], put = (p) => { e.camera.position.set(...p); e.camera.updateMatrixWorld() }, lay = () => [three.info.programs.length, three.info.memory.geometries, three.info.memory.textures]
      const one = () => { const t = performance.now(); e.mirrored = null; e.frame(0); const cpu = performance.now() - t; g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return [performance.now() - t, cpu] }, got = { always: [], back: [], after: [], script: [], made: 0, faces: [] }; e.sparing = true; e.reserve = reserve
      // every room stands on the card before anything is counted
      e.walled = false; for (const p of [s.from, s.to]) { put(p); for (let k = 0; k < 40; k++) one() }
      for (let t = 0; t < turns; t++) for (const on of [false, true]) { e.walled = on; put(s.from); for (let k = 0; k < 200; k++) { one(); if (k % 10 === 9) await rest(5) } if (on) got.faces[0] = e.stats.triangles; const was = lay().join(); put(s.to); const [ms, cpu] = one(); if (on) { got.faces[1] = e.stats.triangles; got.back.push(ms); got.script.push(cpu); if (lay().join() !== was) got.made++; const l = []; for (let k = 0; k < 20; k++) l.push(one()[0]); got.after.push(mid(l)) } else got.always.push(ms) }
      e.walled = false; const f = (l) => ({ middle: +mid(l).toFixed(1), most: +Math.max(...l).toFixed(1) }); return { always: f(got.always), back: f(got.back), after: f(got.after), script: f(got.script), made: got.made, faces: got.faces } }, s, Number(reserve), Number(turns))
    out.push({ ...s, ...r }); console.log(`${tier} ${s.to.map((n) => n.toFixed(1)).join(',')}: ${s.back.join(' ')} come back, ${(r.faces[0] / 1e6).toFixed(2)} -> ${(r.faces[1] / 1e6).toFixed(2)} million faces; that picture ${r.back.middle} ms (at most ${r.back.most}, script ${r.script.middle}); with every room always drawn ${r.always.middle} (${r.always.most}); the pictures after it ${r.after.middle}${r.made ? `; SOMETHING WAS MADE in ${r.made} of them` : ''}`) }
  if (out.some((q) => q.made) || !out.length) process.exitCode = 1
} finally { fs.writeFileSync(file, JSON.stringify(out)); await close() }
