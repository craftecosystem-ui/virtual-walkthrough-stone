/**
 * Hard single points in the mirrored room on polished and wet floors: each view as it was, with the softness that follows the relief, and without any mirrored room, still and in a slow step.
 *   npx tsx scripts/look/floors.mjs <out folder> <tier> [room@degrees:hour[:rain] …]        those views, all pictures kept
 *   STEP=.0008 before it: a step under one point, in which a vein that only slides by hardly counts, and what flickers does
 *   ROOMS=nave,ring npx tsx scripts/look/floors.mjs <out folder> <tier>                     places spread over the rooms, at evening and in rain; pictures kept where many points stand out
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [out = 'floors', tier = 'medium', ...want] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true }); const { page, close } = await open(tier), all = [], views = []
const spread = (z, n) => { const floor = z.floor ?? 0, l = [], own = [[z.arrive[0], z.arrive[1], floor]]; for (let x = P.REACH.x0; x < P.REACH.x1; x += 1.7) for (let w = P.REACH.z0; w < P.REACH.z1; w += 1.7) for (const y of P.floorsAt(x, w)) if (P.walkable(x, w, y) && P.zoneIn(x, y + P.EYE, w) === z.id) l.push([x, w, y])
  while (own.length < n && l.length) { let best = null, far = 0; for (const q of l) { const d = Math.min(...own.map((o) => Math.hypot(o[0] - q[0], o[1] - q[1], 2 * (o[2] - q[2])))); if (d > far) { far = d; best = q } } if (!best || far < 2) break; own.push(best) } return own }
for (const w of want) { const [, id, deg, hour, air] = /^([a-z]+)@(-?\d+):(\w+?)(?::(rain))?$/.exec(w), z = P.ZONES.find((q) => q.id === id); views.push([id, z.arrive[0], z.arrive[1], z.floor ?? 0, Number(deg), hour, air ?? '', true]) }
if (!want.length) for (const id of process.env.ROOMS.split(',')) for (const [k, [x, w, floor]] of spread(P.ZONES.find((z) => z.id === id), 3).entries()) for (let t = 0; t < 3; t++) for (const [hour, air] of [['gold', ''], ['day', 'rain']]) views.push([id, x, w, floor, t * 120 + k * 40, hour, air, false])
try {
  await page.evaluate(() => { const { e } = S, g = e.gl.getContext(), X = g.drawingBufferWidth, Y = g.drawingBufferHeight, made = new Map(), put = (f, a, b) => { if (!f.includes(a)) throw new Error('not in the shader: ' + a); return f.replace(a, b) }
    const HOW = { now: null, was: (f) => put(put(f, 'max(rough*6.,log2(max(sweep*float(textureSize(uCube,0).x),1.)))', 'rough*6.'), '.5:mix(.8,.2,feet)', '.5:mix(.8,.2,dry)'), softer: (f) => put(f, 'feet*.16', 'feet*.32'), none: (f) => put(f, 'if(shiny&&uCubeOn>.5){', 'if(shiny&&uCubeOn>9.){') }
    const stones = () => { const l = []; for (const c of [...e.chunks.map((q) => q.mesh), ...[...e.lits.values()].map((q) => q.group)]) c.traverse((m) => { if (m.isMesh && m.material.fragmentShader?.includes('void main(){int M=vM;')) l.push(m) }); return l }
    const as = (n) => { if (!HOW[n]) return () => {}; const l = stones().map((m) => { const was = m.material, k = n + was.uuid; let x = made.get(k); if (!x) { x = was.clone(); x.uniforms = was.uniforms; x.fragmentShader = HOW[n](x.fragmentShader); made.set(k, x) } m.material = x; return [m, was] }); return () => { for (const [m, was] of l) m.material = was } }
    const take = () => { e.mirrored = null; e.frame(0); const p = new Uint8Array(X * Y * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X, Y, g.RGBA, g.UNSIGNED_BYTE, p); const l = new Float32Array(X * Y); for (let i = 0; i < l.length; i++) l[i] = p[i * 4] * 0.3 + p[i * 4 + 1] * 0.55 + p[i * 4 + 2] * 0.15; return { p, l } }
    const image = (p) => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = X; c.height = Y; const d = x.createImageData(X, Y); for (let y = 0; y < Y; y++) d.data.set(p.subarray((Y - 1 - y) * X * 4, (Y - y) * X * 4), y * X * 4); for (let i = 3; i < d.data.length; i += 4) d.data[i] = 255; x.putImageData(d, 0, 0); return c.toDataURL('image/png') }
    /** Points far lighter than most of those two away from them: hard ones in the mirrored room, but also a lit edge; what counts is the difference between the forms. */
    const hard = (l) => { let n = 0; const r = new Float32Array(8); for (let y = 2; y < Y - 2; y++) for (let x = 2; x < X - 2; x++) { const i = y * X + x; r[0] = l[i - 2]; r[1] = l[i + 2]; r[2] = l[i - 2 * X]; r[3] = l[i + 2 * X]; r[4] = l[i - 2 - 2 * X]; r[5] = l[i + 2 - 2 * X]; r[6] = l[i - 2 + 2 * X]; r[7] = l[i + 2 + 2 * X]; r.sort(); if (l[i] - r[4] > 25) n++ } return n }
    window.go = (names, step) => { const c = e.camera, from = c.position.clone(), side = from.clone().set(1, 0, 0).applyQuaternion(c.quaternion), o = {}
      for (const n of names) { const back = as(n); c.position.copy(from); c.updateMatrixWorld(); take(); const a = take(), l = [a.l]; for (let k = 1; k < 8; k++) { c.position.copy(from).addScaledVector(side, step * k); c.updateMatrixWorld(); l.push(take().l) } let twinkle = 0; for (let i = 0; i < X * Y; i++) for (let k = 1; k < 7; k++) if (Math.abs(l[k - 1][i] - 2 * l[k][i] + l[k + 1][i]) > 30) { twinkle++; break }
        let sum = 0; for (const v of a.l) sum += v; o[n] = { hard: hard(a.l), twinkle, mean: +(sum / a.l.length).toFixed(2), pic: image(a.p) }; back(); c.position.copy(from); c.updateMatrixWorld() }
      const broken = (e.gl.info.programs ?? []).filter((p) => p.diagnostics && !p.diagnostics.runnable).length; return { o, broken } } })
  for (const [id, x, w, floor, deg, hour, air, keep] of views) { const a = (deg * Math.PI) / 180, y = floor + P.EYE; await stand(page, hour, [x, y, w], [x + Math.sin(a) * 10, y - 3, w - Math.cos(a) * 10], air)
    const { o, broken } = await page.evaluate((n, step) => { S.e.film.playing = false; return go(n, step) }, keep ? ['was', 'now', 'softer', 'none'] : ['was', 'now'], Number(process.env.STEP ?? 0.005)); if (broken) throw new Error(`${broken} programs do not compile`)
    const name = `${tier}-${id}-${x.toFixed(1)}_${w.toFixed(1)}-${deg}-${hour}${air && '-' + air}`, stands = keep || o.was.hard - o.now.hard > 60 || o.now.hard > 400; for (const [n, r] of Object.entries(o)) { if (stands) fs.writeFileSync(path.join(out, `${name}-${n}.png`), Buffer.from(r.pic.split(',')[1], 'base64')); delete r.pic } all.push({ name, ...o })
    console.log(`${name}: ${Object.entries(o).map(([n, r]) => `${n} ${r.hard} hard, ${r.twinkle} twinkle, mean ${r.mean}`).join('; ')}`) }
} finally { fs.writeFileSync(path.join(out, 'floors.json'), JSON.stringify(all, null, 1)); await close() }
