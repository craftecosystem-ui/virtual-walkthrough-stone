/**
 * Points of sky that come and go in the White Gallery's walls: twenty pictures from each place, the eye turning a little between them, each drawn with the sky as it is and with none, without and with the
 * stone the engine lays behind the open joints (engine/behind.ts). A point of the wall between 5.9 and 7.3 metres that changes with the sky alone is a hole. And whether that stone itself stands in the open anywhere: that is asked without the shading of the corners, and what the shading makes of it has a limit of its own, 250 points in all these pictures and 6 of 255 at any one. Last, three pictures of the gallery by night.
 *   npx tsx scripts/look/blink.mjs <out> <tier>
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { jpeg, open, stand } from './browser.mjs'
const [out = 'out', tier = 'low', room = 'marble'] = process.argv.slice(2), G = P.MARBLE, [CX, CZ] = P.C1, RAD = Math.PI / 180, on = (r, az) => [CX + r * Math.sin(az * RAD), CZ - r * Math.cos(az * RAD)], rows = []; fs.mkdirSync(out, { recursive: true })
/** Eye and what it looks at. The first is where the blinking point was seen; the others look at both walls of the hall and round the rotunda. */
const VIEWS = { seen: [[-42.9, -46.18], 45, 58.6] }; for (const az of [256, 266, 281, 292]) { const [x, z] = on(G.r1 - 2.6, az), [u, w] = on(G.r0 + 2.6, az); VIEWS[`outer${az}`] = [[x, z], az, 58]; VIEWS[`inner${az}`] = [[u, w], az + 180, 58] } for (const az of [60, 200, 300]) VIEWS[`rotunda${az}`] = [[G.domeX + 7.4 * Math.sin(az * RAD), G.domeZ - 7.4 * Math.cos(az * RAD)], az, 60]
if (room === 'workshop') { for (const k of Object.keys(VIEWS)) delete VIEWS[k]; Object.assign(VIEWS, { seen: [[57.64, 32.6], 0, 70.8], lanes: [[60.4, 34], 330, 55], north: [[48, 36], 60, 45], south: [[62, 40], 200, 50] }) } // the first is where the dots were seen
const { page, close } = await open(tier); let bad = 0, errors = 0, strong = 0
page.on('console', (m) => { if (m.type() === 'error' || /Shader Error|not compiled|stays in plain light/.test(m.text())) { errors++; console.log('ERROR on the page:', m.text().slice(0, 300)) } }); page.on('pageerror', () => { errors++ })
try {
  await (room === 'workshop' ? stand(page, 'day', [57.64, P.EYE, 32.6], [57.64, 10, 29.6]) : stand(page, 'day', [G.domeX, P.EYE, G.domeZ], [G.domeX + 5, 6, G.domeZ])) // the rooms come one by one
  await page.waitForFunction((r) => S.e.chunks.some((c) => c.zone === r) && S.e.lits.get(r)?.ready && !S.e.busy, { timeout: 600000, polling: 500 }, room)
  await page.evaluate((walls, room) => {
    const e = S.e, g = e.gl.getContext(), X = () => g.drawingBufferWidth, Y = () => g.drawingBufferHeight, laid = () => e.chunks.find((c) => c.zone === room).mesh.children.find((c) => c.name === 'behind'), sky = e.scene.children.find((c) => c.geometry?.type === 'SphereGeometry' && c.renderOrder === 5)
    if (!laid() || !sky) throw new Error('no stone behind the joints, or no sky')
    window.gap = laid; const first = () => laid().userData.first
    const read = (behind, dome) => { const a = laid(), f = first(), l = a.layers.mask; a.layers.mask = behind ? l : 0; if (f) f.layers.mask = behind ? l : 0; sky.layers.mask = dome ? 1 : 0; try { e.frame(0); e.frame(0); const p = new Uint8Array(X() * Y() * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X(), Y(), g.RGBA, g.UNSIGNED_BYTE, p); return p } finally { a.layers.mask = l; if (f) f.layers.mask = l; sky.layers.mask = 1 } }
    const shot = (p) => { const w = X(), h = Y(), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), d = x.createImageData(w, h); for (let y = 0; y < h; y++) d.data.set(p.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); for (let i = 3; i < d.data.length; i += 4) d.data[i] = 255; x.putImageData(d, 0, 0); return c.toDataURL('image/jpeg', 0.95) }
    // where on a round wall a point of the picture lies: its height there, or nothing
    const height = (k) => {
      const c = e.camera, v = c.position.clone().set((((k % X()) + 0.5) / X()) * 2 - 1, ((Math.floor(k / X()) + 0.5) / Y()) * 2 - 1, 0.5).unproject(c).sub(c.position).normalize(), o = c.position; let best = Infinity
      for (const [x, z, r] of walls) { const a = v.x * v.x + v.z * v.z, px = o.x - x, pz = o.z - z, b = px * v.x + pz * v.z, q = b * b - a * (px * px + pz * pz - r * r); if (q < 0) continue; for (const t of [(-b - Math.sqrt(q)) / a, (-b + Math.sqrt(q)) / a]) if (t > 0.2 && t < best) best = t }
      return o.y + v.y * best
    }
    const apart = (a, b, over) => { const l = []; for (let i = 0; i < a.length; i += 4) if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > over) l.push(i / 4); return l }
    window.look = async (yaw, pitch) => {
      const c = e.camera, r = Math.PI / 180, p = c.position; c.lookAt(p.x + Math.sin(yaw * r) * Math.cos(pitch * r), p.y + Math.sin(pitch * r), p.z - Math.cos(yaw * r) * Math.cos(pitch * r)); c.updateMatrixWorld()
      const A = read(false, true), B = read(false, false), C = read(true, true), D = read(true, false), tier = e.post.tier; e.post.tier = 'low' /* the same without the shading of the corners, which reads the depth through a joint and changes a little round it */; let E, F; try { E = read(false, true); F = read(true, true) } finally { e.post.tier = tier } const broad = (l) => { const seen = new Set(l); return l.filter((k) => [-X() - 1, -X(), -X() + 1, -1, 1, X() - 1, X(), X() + 1].every((o) => seen.has(k + o))) }
      const wall = (l) => {
        if (room === 'marble') return l.filter((k) => { const h = height(k); return h > 5.9 && h < 7.3 })
        const wide = new Set(broad(l)); return l.filter((k) => { for (let u = -4; u <= 4; u++) for (let v = -4; v <= 4; v++) if (wide.has(k + u * X() + v)) return false; return true }) // the vault has openings to the sky: a hair is what no broad piece of sky lies beside
      }, open = wall(apart(A, B, 12)), left = wall(apart(C, D, 12)), change = apart(A, C, 6), patch = broad(apart(E, F, 6)), byShade = (k) => Math.max(...[0, 1, 2].map((q) => Math.abs(C[k * 4 + q] - A[k * 4 + q] - (F[k * 4 + q] - E[k * 4 + q])))) /* a hole that is closed also takes its glow away: that is no shading */, some = []; for (let k = 0; k < X() * Y(); k++) if (byShade(k) > 2) some.push(k); const shade = broad(some), most = shade.reduce((s, k) => Math.max(s, byShade(k)), 0) /* a joint is a line: where a point and all round it change, the stone behind stands in the open */
      return { open: open.length, left: left.length, changed: change.length, patch: patch.length, shade: shade.length, most, points: X() * Y(), ...(open.length || left.length || patch.length || shade.length ? { at: ((k) => [k % X(), Y() - 1 - Math.floor(k / X())])(patch[0] ?? left[0] ?? shade[0] ?? open[0]), pics: { without: shot(A), with: shot(C) } } : {}) }
    }
  }, [[CX, CZ, G.r1], [CX, CZ, G.r0], [G.domeX, G.domeZ, G.domeR]], room)
  console.log(tier, await page.evaluate(() => { const g = S.e.gl.getContext(), i = g.getExtension('WEBGL_debug_renderer_info'); return i ? g.getParameter(i.UNMASKED_RENDERER_WEBGL) : 'chip unknown' }))
  for (const [name, [[x, z], yaw, pitch]] of Object.entries(VIEWS)) {
    const eye = [x, P.EYE, z], r = Math.PI / 180, url = await stand(page, 'day', eye, [x + Math.sin(yaw * r) * Math.cos(pitch * r), P.EYE + Math.sin(pitch * r), z - Math.cos(yaw * r) * Math.cos(pitch * r)]); if (name === 'seen') fs.writeFileSync(path.join(out, `${name}-${tier}.jpg`), jpeg(url))
    const all = { pictures: 0, holed: 0, open: 0, left: 0, changed: 0, patch: 0, shade: 0, most: 0 }; let kept = 0
    for (let k = 0; k < (name === 'seen' ? 20 : 8); k++) { const { pics, at, ...s } = await page.evaluate((a, b) => look(a, b), yaw + Math.sin(k * 1.7) * 3 + k * 0.013, pitch + Math.cos(k * 2.3) * 1.5); all.pictures++; if (s.open) all.holed++; for (const q of ['open', 'left', 'changed', 'patch', 'shade']) all[q] += s[q]; all.most = Math.max(all.most, s.most); if (pics && (s.left || s.patch || s.shade || kept < 1)) { kept++; for (const [w, p] of Object.entries(pics)) fs.writeFileSync(path.join(out, `${name}-${tier}-${k}-${w}.jpg`), jpeg(p)); all.at = at } }
    rows.push({ name, tier, ...all }); bad += all.left + all.patch; if (all.most > 6) strong++; console.log(all.left || all.patch ? 'WRONG' : 'ok   ', name, JSON.stringify(all))
  }
  // the gallery as a whole by night, along the hall both ways and across the rotunda: to be looked at
  const along = (from, to) => { const [x, z] = on((G.r0 + G.r1) / 2, from), [u, w] = on((G.r0 + G.r1) / 2, to); return [[x, P.EYE, z], [u, 3.2, w]] }
  for (const [name, [eye, look]] of Object.entries(room === 'workshop' ? {} : { north: along(254, 274), south: along(296, 276), rotunda: [[G.domeX, P.EYE, G.domeZ + 7], [G.domeX, 5, G.domeZ - 4]] })) fs.writeFileSync(path.join(out, `night-${name}-${tier}.jpg`), jpeg(await stand(page, 'night', eye, look)))
  const holes = rows.reduce((s, r) => s + r.open, 0); console.log(bad ? `✖ ${bad} points of sky, or of the stone behind in the open (${holes} without the stone behind)` : `ok    no point of sky in the walls (${holes} without the stone behind)`); { const n = rows.reduce((q, r) => q + r.shade, 0), over = n > 250 || strong; if (over) bad++; console.log(`${over ? '✖' : 'ok   '} the shading of the corners changes at ${n} points round the joints, by ${Math.max(...rows.map((r) => r.most))} of 255 at most (allowed: 250 points, 6 of 255)`) } if (!holes) { console.log('✖ this machine saw no hole without it either: nothing is proved'); bad++ }
} finally { fs.writeFileSync(path.join(out, `blink-${tier}.json`), JSON.stringify(rows, null, 1)); await close() }
console.log(errors ? `✖ ${errors} errors on the page` : 'ok    no error on the page'); process.exit(bad || errors || process.exitCode ? 1 : 0)
