/**
 * The picture with what a face carries unchanged taken from its first corner (as engine.ts asks for) beside the one with it taken from the last, point by point: every room from where one
 * arrives, two ways. A pillar's tone may differ by a hair, being thrown by a number that hangs on the last digit of its place; nothing else may.
 *   npx tsx scripts/look/corner.mjs <out folder> <tier>
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [out = 'out', tier = 'low'] = process.argv.slice(2), all = []; fs.mkdirSync(out, { recursive: true }); const { page, close } = await open(tier)
try {
  const has = await page.evaluate(() => { const { e } = S, g = e.gl.getContext(), x = g.getExtension('WEBGL_provoking_vertex'), X = g.drawingBufferWidth, Y = g.drawingBufferHeight
    const take = (last) => { x.provokingVertexWEBGL(last ? x.LAST_VERTEX_CONVENTION_WEBGL : x.FIRST_VERTEX_CONVENTION_WEBGL); e.mirrored = null; e.frame(0); const p = new Uint8Array(X * Y * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X, Y, g.RGBA, g.UNSIGNED_BYTE, p); return p }
    window.beside = () => { e.film.playing = false; take(0); const a = take(0), b = take(1), c = take(0); let own = 0, seen = 0, over = 0, most = 0; for (let i = 0; i < a.length; i += 4) { let d = 0, q = 0; for (let k = 0; k < 3; k++) { d = Math.max(d, Math.abs(a[i + k] - b[i + k])); q = Math.max(q, Math.abs(a[i + k] - c[i + k])) } if (q) own++; if (d) seen++; if (d > 1) over++; most = Math.max(most, d) } return { points: X * Y, own, seen, over, most } }; return !!x && g.getParameter(g.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? g.RENDERER) })
  console.log(has ? `drawn with ${has}` : 'this browser has no choice of corner: nothing to compare')
  if (has) for (const z of P.ZONES) for (const deg of [0, 180]) { const [x, v] = z.arrive, y = (z.floor ?? 0) + P.EYE, a = (deg * Math.PI) / 180; await stand(page, 'day', [x, y, v], [x + Math.sin(a) * 10, y, v - Math.cos(a) * 10]); const r = await page.evaluate(() => beside()); all.push({ room: z.id, deg, ...r }); console.log(`${tier} ${z.id}:${deg} ${r.seen} of ${r.points} points differ, ${r.over} by more than one step, by ${r.most} at most (${r.own} of their own)`) }
} finally { fs.writeFileSync(path.join(out, 'corner.json'), JSON.stringify(all)); await close() }
