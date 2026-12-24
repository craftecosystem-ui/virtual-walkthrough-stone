/**
 * What the black polished floor costs in the Nave: the room with that floor and with the bare paving it lies on (POLISHED in shaders.ts), by turns, each time in a fresh page, turning round where one arrives and halfway down the room.
 *   npx tsx scripts/look/floor-time.mjs [tier, default medium] [turns of each, default 4]
 */
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [tier = 'medium', turns = '4'] = process.argv.slice(2), z = P.ZONES.find((q) => q.id === 'nave'), y = (z.floor ?? 0) + P.EYE, SPOTS = { door: [z.arrive[0], y, z.arrive[1]], middle: [P.NAVE.x0 + 26, y, P.NAVE.zc] }, got = { 'bare paving': {}, 'black floor': {} }
const PLAIN = `{const g=WebGL2RenderingContext.prototype,was=g.shaderSource;g.shaderSource=function(s,t){return was.call(this,s,t.replace('#define POLISHED 1','#define POLISHED 0'))}}`
const mid = (t) => { const s = [...t].sort((a, b) => a - b); return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 }
for (let k = 0; k < +turns * 2; k++) { const black = [0, 1, 1, 0][k % 4], name = black ? 'black floor' : 'bare paving', { page, close } = await open(tier, { before: black ? '' : PLAIN })
  try { if (!k) console.log(await page.evaluate(() => { const g = S.e.gl.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : '?' }))
    for (const [spot, [x, h, w]] of Object.entries(SPOTS)) { await stand(page, 'day', [x, h, w], [x + 10, h, w]); const ms = await page.evaluate(async (x, y, z) => { const { e } = S, g = e.gl.getContext(), px = new Uint8Array(4), out = []; e.film.playing = false
        for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6; e.camera.lookAt(x + Math.sin(a) * 10, y, z - Math.cos(a) * 10); e.camera.updateMatrixWorld(); for (let q = 0; q < 2000; q++) { e.stream(); e.frame(0); if (q > 2 && !e.busy && !e.lacking?.(S.get().zone)) break; await new Promise((r) => setTimeout(r, 12)) }
          const t = []; for (let i = 0; i < 9; i++) { const s = performance.now(); e.mirrored = null; e.frame(0); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); if (i > 1) t.push(performance.now() - s) } out.push(t.sort((a, b) => a - b)[3]) } return out }, x, h, w)
      ;(got[name][spot] ??= []).push({ mid: mid(ms), worst: Math.max(...ms) }); console.log(k + 1, name.padEnd(12), spot.padEnd(7), 'middle', mid(ms).toFixed(1), 'worst', Math.max(...ms).toFixed(1)) } } finally { await close() } }
for (const spot of Object.keys(SPOTS)) for (const w of ['mid', 'worst']) { const [a, b] = Object.values(got).map((g) => mid(g[spot].map((q) => q[w]))); console.log(spot.padEnd(7), (w === 'mid' ? 'middle' : w).padEnd(7), 'bare paving', a.toFixed(1), 'black floor', b.toFixed(1), 'more by', (b - a).toFixed(1), 'ms') }
