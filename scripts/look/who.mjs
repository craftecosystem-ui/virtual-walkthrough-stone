/**
 * Whose stone or works a lost point belongs to: from a view that unseen.mjs names, one room after another is left out alone, and the points that change are counted.
 *   npx tsx scripts/look/who.mjs <file> <tier> <x,y,z,turned,pitch> […]
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { open } from './browser.mjs'
const [file = 'who.json', tier = 'high', ...views] = process.argv.slice(2), { page, close } = await open(tier), all = {}
try {
  await page.evaluate((ids) => { const { e } = S; window.ZONES = ids; e.sparing = false; e.setHour('day'); e.mix = 0.999; e.visitor.update = () => {}; e.film.update = () => {}; e.film.playing = false; e.scale = 1; e.resize(); e.frame(0.1)
    const g = e.gl.getContext(), X = g.drawingBufferWidth, Y = g.drawingBufferHeight; window.take = () => { e.mirrored = null; e.frame(0); const p = new Uint8Array(X * Y * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X, Y, g.RGBA, g.UNSIGNED_BYTE, p); return p } }, P.ZONES.map((z) => z.id))
  for (const t = Date.now(); ; ) { const left = await page.evaluate(async () => { const { e } = S, t = performance.now(); let l; do { e.stream(); e.frame(0); await new Promise((r) => setTimeout(r, 12)); e.lacking(S.get().zone); l = [...(e.busy ? ['busy'] : []), ...e.late.keys(), ...[...e.lits.values()].filter((q) => !q.ready).map((q) => q.id), ...[...e.placed.values()].filter((q) => !q.far).map((q) => q.piece.id)] } while (l.length && performance.now() - t < 3000); return l }); if (!left.length) break; if (Date.now() - t > 1500000) throw new Error('not everything came: ' + left.slice(0, 5)) }
  for (const view of views) { const v = view.split(',').map(Number)
    all[view] = await page.evaluate(async (v) => { const { e } = S, a = (v[3] * Math.PI) / 180, b = (v[4] * Math.PI) / 180, c = e.camera, out = {}, show = e.show; c.position.set(v[0], v[1], v[2]); c.up.set(0, 1, 0); c.lookAt(v[0] + Math.sin(a) * Math.cos(b) * 10, v[1] + Math.sin(b) * 10, v[2] - Math.cos(a) * Math.cos(b) * 10); c.updateMatrixWorld()
      for (const t = performance.now(); performance.now() - t < 4000; ) { e.stream(); e.frame(0); await new Promise((r) => setTimeout(r, 12)) } take(); const full = take(), named = [...(e.sight?.around(v[0], v[2], 18) ?? [])]
      for (const z of ZONES) for (const kind of ['stone', 'works']) { e.show = function (...q) { show.apply(this, q); if (kind === 'stone') { for (const k of e.chunks) if ((k.zone === 'pillars' ? 'hall' : k.zone.replace('+', '')) === z) k.mesh.visible = false; for (const l of e.lits.values()) if (l.id === z) l.group.visible = l.first.visible = false } else for (const p of e.placed.values()) if (p.slot.zone === z) p.root.visible = false }
        take(); const p = take(); let n = 0, most = 0; for (let i = 0; i < p.length; i += 4) { const d = Math.max(Math.abs(p[i] - full[i]), Math.abs(p[i + 1] - full[i + 1]), Math.abs(p[i + 2] - full[i + 2])); if (d > 8) n++; most = Math.max(most, d) } if (n) out[`${kind} of ${z}${named.includes(z) ? '' : ' (NOT NAMED)'}`] = [n, most] }
      e.show = show; return out }, v); console.log(view, JSON.stringify(all[view])) }
} finally { fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); fs.writeFileSync(file, JSON.stringify(all, null, 1)); await close() }
