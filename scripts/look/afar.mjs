/**
 * Which rooms seen from afar need the finest steps of their light and of their carved sheets: one sheet at a time is read from its first, second, third coarser step on, and the points of the picture that change are counted; with the eye as it is and drawn as near as a visitor can (two and a half times).
 *   npx tsx scripts/look/afar.mjs <file> <tier> <room:degrees,...>
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [file = 'afar.json', tier = 'medium', views = 'court:0'] = process.argv.slice(2), { page, close } = await open(tier), all = {}; let bad = false
try {
  for (const v of views.split(',')) {
    const [id, deg = '0'] = v.split(':'), z = P.ZONES.find((q) => q.id === id), [x, w] = z.arrive, y = (z.floor ?? 0) + 1.65, a = (Number(deg) * Math.PI) / 180; await stand(page, 'day', [x, y, w], [x + Math.sin(a) * 10, y, w - Math.cos(a) * 10])
    const r = await page.evaluate(async () => {
      const { e } = S, gl = e.gl, g = gl.getContext(), c = e.camera, out = []; e.film.playing = false; const until = performance.now() + 90000; for (let k = 0; performance.now() < until; k++) { e.stream(); e.frame(0); if (k > 200 && !e.busy && [...e.lits.values()].every((l) => l.asleep || l.refined || !l.ready || !(e.about?.fine.has(l.id) ?? true))) break; await new Promise((s) => setTimeout(s, 12)) }
      for (let k = 0; k < 90; k++) e.frame(1 / 60)
      const shot = () => { let d; for (let k = 0; k < 2; k++) { e.mirrored = null; e.frame(0) } const w = g.drawingBufferWidth, h = g.drawingBufferHeight; d = new Uint8Array(w * h * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, d); return d }, differ = (p, q) => { let n = 0, most = 0; for (let i = 0; i < p.length; i += 4) { const k = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); if (k) n++; if (k > most) most = k } return [n, most] }
      const least = (t, k) => { gl.state.bindTexture(g.TEXTURE_2D_ARRAY, gl.properties.get(t).__webglTexture); g.texParameterf(g.TEXTURE_2D_ARRAY, g.TEXTURE_MIN_LOD, k) }, far = (id) => { let d = Infinity; for (const q of e.chunks) if (q.zone === id) q.mesh.traverse((m) => { if (m.geometry?.boundingBox && m.isMesh) d = Math.min(d, m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld).distanceToPoint(c.position)) }); return d }
      const own = c.fov, sheets = new Map(); for (const l of e.lits.values()) if (l.ready && !l.asleep) for (const k of ['uLit', 'uCut']) { const t = l.own[k]?.value; if (!t || !gl.properties.get(t).__webglTexture) continue; const s = sheets.get(t) ?? { k, rooms: [], near: Infinity, wide: t.mipmaps[0].width, high: t.mipmaps[0].height, deep: t.image.depth, fine: !!t.userData.fine }; s.rooms.push(l.id); s.near = Math.min(s.near, far(l.id)); sheets.set(t, s) }
      for (const zoom of [1, 2.5]) { c.fov = (Math.atan(Math.tan((own * Math.PI) / 360) / zoom) * 360) / Math.PI; c.updateProjectionMatrix(); const as = shot(), twice = differ(as, shot()); out.push({ zoom, twice })
        for (const [t, s] of sheets) { if (s.near < 5) continue; const row = { zoom, sheet: s.k, rooms: s.rooms.join(' '), near: +s.near.toFixed(0), size: `${s.wide}x${s.high}x${s.deep}`, fine: s.fine, coarser: [] }; for (const k of [1, 2, 3, 4]) { least(t, k); const d = differ(as, shot()); row.coarser.push(d); if (d[0] > 5000) break } least(t, -1000); out.push(row) } out.push({ zoom, after: differ(as, shot()) }) }
      c.fov = own; c.updateProjectionMatrix(); return { out, lost: g.isContextLost(), rows: g.drawingBufferHeight / 2 / Math.tan((own * Math.PI) / 360) }
    })
    all[v] = r; bad ||= r.lost; console.log(`\n${tier} ${v}, ${r.rows.toFixed(0)} rows to a slope of one${r.lost ? '; GRAPHICS LOST' : ''}`); for (const q of r.out) console.log(q.sheet ? `  x${q.zoom} ${q.sheet} ${q.size}${q.fine ? '' : ' coarse'} of ${q.rooms}, nearest ${q.near} m: points that change without the finest 1, 2, 3, 4 steps ${q.coarser.map(([n, m]) => `${n} (${m})`).join(', ')}` : `  x${q.zoom} ${JSON.stringify(q)}`)
  }
} finally { fs.writeFileSync(file, JSON.stringify(all)); await close() }
if (bad) process.exitCode = 1
