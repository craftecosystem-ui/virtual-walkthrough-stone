/**
 * What the boxes for sun and rain (src/stone/engine/rays.ts) change in the picture: each room's finished program against the same program that asks everywhere. Nothing should change; a band of sun
 * or a rain stain that goes missing shows as a patch.
 *   npx tsx scripts/look/shone.mjs <out folder> <tier> [spots in a room] [turns at each] [part/of]
 * Per view: points that change (those that change by themselves left out), by how much, and the largest patch over 8 of 255. Pairs of pictures where a patch has more than 20 points. Ends with 1 for
 * such a patch, and at once if a program does not compile.
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { jpeg, open, stand } from './browser.mjs'
const [out = 'shone', tier = 'medium', spots = '4', turns = '4', part = '1/1'] = process.argv.slice(2), [mine, of] = part.split('/').map(Number), all = []; fs.mkdirSync(out, { recursive: true }); const { page, close } = await open(tier); let count = 0, bad = 0, moved = 0, points = 0, over = 0
/** As in missing.mjs: places in a room, as far from one another as may be. */
const places = (z) => { const floor = z.floor ?? 0, l = [], own = [[z.arrive[0], z.arrive[1], floor]]; for (let x = P.REACH.x0; x < P.REACH.x1; x += 1.7) for (let w = P.REACH.z0; w < P.REACH.z1; w += 1.7) for (const y of P.floorsAt(x, w)) if (P.walkable(x, w, y) && P.zoneIn(x, y + P.EYE, w) === z.id) l.push([x, w, y])
  while (own.length < Number(spots) && l.length) { let best = null, far = 0; for (const q of l) { const d = Math.min(...own.map((o) => Math.hypot(o[0] - q[0], o[1] - q[1], 2 * (o[2] - q[2])))); if (d > far) { far = d; best = q } } if (!best || far < 2) break; own.push(best) } return own }
try {
  await page.evaluate(() => { const { e } = S, g = e.gl.getContext(), X = g.drawingBufferWidth, Y = g.drawingBufferHeight, made = new Map()
    const stones = () => { const l = []; for (const c of [...e.chunks.map((q) => q.mesh), ...[...e.lits.values()].map((q) => q.group)]) c.traverse((m) => { if (m.isMesh && m.material.fragmentShader?.includes('void main(){int M=vM;')) l.push(m) }); return l }
    const everywhere = () => { const l = stones().map((m) => { const now = m.material; let x = made.get(now.uuid); if (!x) { x = now.clone(); x.uniforms = now.uniforms; x.fragmentShader = now.fragmentShader.replace(/#define (DAYS|GOLDS|RAINS)\(w\) .*/g, '#define $1(w) true'); made.set(now.uuid, x) } m.material = x; return [m, now] }); return () => { for (const [m, now] of l) m.material = now } }
    const take = () => { e.mirrored = null; e.frame(0); const p = new Uint8Array(X * Y * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X, Y, g.RGBA, g.UNSIGNED_BYTE, p); return p }, free = () => { const back = everywhere(); take(); const p = take(); back(); return p }
    const shot = (p) => { const c = document.createElement('canvas'); c.width = X; c.height = Y; const x = c.getContext('2d'), m = x.createImageData(X, Y); for (let j = 0; j < Y; j++) m.data.set(p.subarray((Y - 1 - j) * X * 4, (Y - j) * X * 4), j * X * 4); for (let i = 3; i < m.data.length; i += 4) m.data[i] = 255; x.putImageData(m, 0, 0); return c.toDataURL('image/jpeg', 0.94) }, far = (a, b, i) => Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2]))
    window.boxed = () => stones().filter((m) => !/#define DAYS\(w\) true\n/.test(m.material.fragmentShader)).length
    window.go = () => { take(); const a = take(), b = free(), a2 = take(), b2 = free(), broken = (e.gl.info.programs ?? []).filter((p) => p.diagnostics && !p.diagnostics.runnable).length, hot = new Uint8Array(X * Y); let n = 0, most = 0, at = null, over4 = 0
      for (let o = 0; o < X * Y; o++) { const i = o * 4; if (far(a, a2, i) || far(b, b2, i)) continue; const d = far(a, b, i); if (!d) continue; n++; if (d > 4) over4++; if (d > 8) hot[o] = 1; if (d > most) { most = d; at = [o % X, Y - 1 - Math.floor(o / X)] } }
      let patch = 0, where = null; for (let o = 0; o < X * Y; o++) if (hot[o]) { const q = [o]; hot[o] = 0; let k = 0; while (q.length) { const c = q.pop(); k++; for (const dy of [-1, 0, 1]) for (const dx of [-1, 0, 1]) { const x = (c % X) + dx, t = c + dy * X + dx; if (x >= 0 && x < X && hot[t]) { hot[t] = 0; q.push(t) } } } if (k > patch) { patch = k; where = [o % X, Y - 1 - Math.floor(o / X)] } }
      return { n, most, at, over4, patch, where, broken, points: X * Y, pics: patch > 20 ? [shot(a), shot(b)] : null } } })
  for (const z of P.ZONES) for (const [k, [x, w, floor]] of places(z).entries()) for (let t = 0; t < Number(turns); t++) { if (count++ % of !== mine - 1) continue; const a = ((t + 0.5 * (k & 1)) * 2 * Math.PI) / Number(turns), y = floor + P.EYE, hour = ['day', 'gold', 'night'][(k + t) % 3]; await stand(page, hour, [x, y, w], [x + Math.sin(a) * 10, y + (t & 1 ? 1.5 : 0), w - Math.cos(a) * 10])
    const { pics, ...r } = await page.evaluate(() => { S.e.film.playing = false; return go() }), what = `${tier} ${z.id} ${x.toFixed(1)},${y.toFixed(1)},${w.toFixed(1)} looking ${Math.round((a * 180) / Math.PI)}, ${hour}`; if (r.broken) throw new Error(`${r.broken} programs do not compile`); if (!all.length && !(await page.evaluate(() => boxed()))) throw new Error('no program has a box: is rays.json of this stone?')
    all.push({ what, ...r }); moved += r.n; over += r.over4; points += r.points; if (r.most > 4) console.log(`${what}: ${r.n} points change, ${r.over4} by more than 4, ${r.most} at most at ${r.at}; largest patch over 8: ${r.patch}${r.where ? ' at ' + r.where : ''}`)
    if (pics) { bad++; for (const [i, p] of pics.entries()) fs.writeFileSync(path.join(out, `${tier}-${z.id}-${mine}-${count}-${i ? 'everywhere' : 'boxes'}.jpg`), jpeg(p)) } }
  console.log(`${tier} ${part}: ${all.length} views; ${moved} of ${points} points change, ${over} by more than 4; ${bad} views with a patch of more than 20 points`); if (bad) process.exitCode = 1
} finally { fs.writeFileSync(path.join(out, 'shone.json'), JSON.stringify(all)); await close() }
