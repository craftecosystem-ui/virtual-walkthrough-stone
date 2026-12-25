/**
 * Direct3D knows no corners of three 16-bit or three 8-bit values, so the browser keeps converted copies of the stone's places and directions. This hands both over as four values, which it knows, the spare one being in the file already: the same picture, but is it quicker? In one browser, everything laid down anew each time, so that only like is held against like.
 *   npx tsx scripts/look/native.mjs <file> <tier> <room:degrees> [browsers] [rounds]
 */
import fs from 'node:fs'
import * as P from '../../src/stone/world/plan.ts'
import { open, stand } from './browser.mjs'
const [file, tier, view, browsers = '3', rounds = '2'] = process.argv.slice(2), [id, deg] = view.split(':'), z = P.ZONES.find((q) => q.id === id), [x, w] = z.arrive, y = (z.floor ?? 0) + P.EYE, a = (Number(deg) * Math.PI) / 180, all = []; let bad = 0
for (let k = 1; k <= Number(browsers); k++) {
  const { page, close } = await open(tier)
  try {
    await stand(page, 'day', [x, y, w], [x + Math.sin(a) * 10, y, w - Math.cos(a) * 10])
    const r = await page.evaluate(async (rounds) => {
      const { e } = window.S, g = e.gl.getContext(), px = new Uint8Array(4), mid = (l) => [...l].sort((p, q) => p - q)[l.length >> 1], rest = (ms) => new Promise((s) => setTimeout(s, ms)), out = {}; e.film.playing = false
      for (let i = 0; i < 1200; i++) { e.stream(); e.frame(0); await rest(12); if (i > 120 && !e.busy && !e.waker?.busy && !e.cubeJobs.length) break }
      const one = () => { const t = performance.now(); e.mirrored = null; e.frame(0); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return performance.now() - t }, time = async (warm) => { for (let i = 0; i < warm; i++) { one(); if (i % 10 === 9) await rest(5) } const l = []; for (let i = 0; i < 12; i++) { l.push(one()); if (i % 3 === 2) await rest(30) } return +mid(l).toFixed(1) }
      const W = g.drawingBufferWidth, H = g.drawingBufferHeight, shot = () => { one(); const l = new Uint8Array(W * H * 4); g.readPixels(0, 0, W, H, g.RGBA, g.UNSIGNED_BYTE, l); return l }, apart = (p, q) => { let n = 0, most = 0; for (let i = 0; i < p.length; i++) { const d = Math.abs(p[i] - q[i]); if (d) n++; if (d > most) most = d } return `${n} values, by at most ${most}` }
      // every shape that uses corners of three short values
      const shapes = new Set(); e.scene.traverse((o) => { for (const q of [o.geometry, ...(o.userData.all ?? [])]) if (q) shapes.add(q) }); for (const c of e.chunks) c.mesh.traverse((o) => { for (const q of [o.geometry, ...(o.userData.all ?? [])]) if (q) shapes.add(q) })
      const uses = []; for (const s of shapes) for (const [n, t] of Object.entries(s.attributes)) if (t.itemSize === 3 && t.array && t.array.BYTES_PER_ELEMENT < 4) uses.push([s, n, t]); const kinds = [...new Set(uses.map((q) => q[2]))], corners = kinds.reduce((n, t) => n + (t.name === 'position' || t.array instanceof Uint16Array ? t.count : 0), 0), odd = []
      const Four = [...shapes].flatMap((s) => Object.values(s.attributes)).find((t) => t.isInterleavedBufferAttribute)?.constructor, Own = (() => { let C = e.chunks[0].mesh.children.find((o) => o.geometry?.index).geometry.index.constructor; while (Object.getPrototypeOf(C) !== Function.prototype) C = Object.getPrototypeOf(C); return C })()
      const there = new Map(), apartFrom = new Map()
      for (const t of kinds) { const B = t.array.BYTES_PER_ELEMENT
        if (t.isInterleavedBufferAttribute && t.offset + 4 <= t.data.stride) there.set(t, new Four(t.data, 4, t.offset, t.normalized)); else { const l = new t.array.constructor(t.count * 4); for (let i = 0; i < t.count; i++) for (let c = 0; c < 3; c++) l[i * 4 + c] = t.isInterleavedBufferAttribute ? t.data.array[i * t.data.stride + t.offset + c] : t.array[i * 3 + c]; there.set(t, new Own(l, 4, t.normalized)) }
        if (B === 2) { const l = new Uint16Array(t.count * 4), s = t.isInterleavedBufferAttribute ? t.data.stride : 3, o = t.isInterleavedBufferAttribute ? t.offset : 0, from = t.isInterleavedBufferAttribute ? t.data.array : t.array; if (from instanceof Uint16Array) { for (let i = 0; i < t.count; i++) for (let c = 0; c < 3; c++) l[i * 4 + c] = from[i * s + o + c]; apartFrom.set(t, new Own(l, 4, t.normalized)) } else { odd.push('places that are not read as 16-bit values'); apartFrom.set(t, there.get(t)) } } else apartFrom.set(t, there.get(t)) }
      odd.push(`${uses.length} uses in ${shapes.size} shapes of ${kinds.length} lists of three short values, ${(corners / 1e6).toFixed(2)} million corners`)
      const anew = (put) => { for (const s of shapes) s.dispose(); for (const [s, n, t] of uses) s.setAttribute(n, put ? put.get(t) : t); g.finish() }
      out['as it opened'] = [await time(4)]; const was = shot(); const ways = { 'three values, laid down anew': null, 'four values, where they lie': there, 'four values, the places by themselves': apartFrom }, same = {}
      for (let i = 0; i < rounds; i++) for (const [n, put] of Object.entries(ways)) { anew(put); await rest(200); (out[n] ??= []).push([await time(4), await time(150)].join(' then ')); same[n] = apart(was, shot()) }
      return { out, same, odd, lost: g.isContextLost(), error: g.getError() }
    }, Number(rounds))
    all.push(r); if (r.lost || r.error) bad++; fs.writeFileSync(file, JSON.stringify(all)); console.log(`${tier} ${view}, browser ${k}${r.lost ? '; GRAPHICS LOST' : ''}${r.error ? `; WRONG CALL ${r.error}` : ''}: ms at once, then after 150 pictures`); for (const q of r.odd) console.log(`  (${q})`); for (const [n, l] of Object.entries(r.out)) console.log(`  ${n.padEnd(40)} ${l.join('   ')}${r.same[n] ? `   the picture: ${r.same[n]}` : ''}`)
  } catch (q) { bad++; console.log(`${tier} ${view}, browser ${k}: ${String(q.stack ?? q).slice(0, 400)}`) } finally { await close() }
}
process.exitCode = bad ? 1 : 0
