/**
 * The charts of where rain comes to each room (src/stone/engine/charted.ts), drawn once and written as pictures of three values: dry 0, wet 255, and 128 where a point has to ask for itself. One room after another, each put to rest again.
 *   npx tsx scripts/look/charts.mjs <folder> <tier>            draws them, twice each, and says what they weigh
 *   npx tsx scripts/look/charts.mjs <folder> <tier> <other>    compares them with those of another folder, drawn by another graphics card: where one says wet and the other dry, the point is left to ask for itself
 * The folder also gets rained-<points of the map>.bin, all of them in one, for public/world. To be drawn anew whenever stone has landed (low and medium; high shows medium's).
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import sharp from 'sharp'
import { open } from './browser.mjs'
import { pack } from '../../src/stone/engine/rained.ts'
import { stoneName } from '../../src/stone/engine/sight.ts'
const [out = 'out', tier = 'low', other = ''] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true })
const world = JSON.parse(fs.readFileSync('public/world/manifest.json', 'utf8')), size = (f) => { const b = fs.readFileSync(path.join('public/world', f)); return [b.readUInt32LE(20), b.readUInt32LE(24)] }
{ let points = 0, n = 0; const walk = (o, at) => { if (o && typeof o === 'object') { if (typeof o.lightSmall === 'string') { const [w, h] = size(o.lightSmall); points += w * h; n++; console.log('SIZE', at, w, 'x', h) } for (const [k, v] of Object.entries(o)) walk(v, k) } }; walk(world, ''); console.log('SIZES', n, 'charts,', (points / 1e6).toFixed(1), 'million points') }
const rained = {}; const { page, close } = await open(tier, { helpers: true }), sum = { rooms: 0, points: 0, webp: 0, brotli: 0, asks: 0, own: 0, differ: 0 }
try {
  const rooms = await page.evaluate(async () => { const { e } = S; for (const id of [...e.late.keys()]) await e.raise(id); return { rooms: [...e.lits.keys()], late: e.late.size, map: [e.suns.at(-1).rt.width, e.suns.length] } }); console.log('WORLD', tier, JSON.stringify(rooms))
  for (const id of rooms.rooms) {
    const r = await page.evaluate(async (id) => { const { e } = S, g = e.gl.getContext(), l = e.lits.get(id); if (l.asleep) l.wake(e.gl); await e.kindle(id); if (!l.ready) return { failed: true }; if (!l.rain) { l.rest(); return { dry: true } }
      l.rain.whole = false; const take = async () => { await l.rain.draw(e.gl, async () => {}, () => false); const [w, h] = l.chart, t = l.rain.to, px = new Uint8Array(w * h * 4); e.gl.setRenderTarget(t); g.readPixels(0, 0, w, h, g.RGBA, g.UNSIGNED_BYTE, px); e.gl.setRenderTarget(null); if (g.isContextLost()) throw new Error('the graphics are lost'); const o = new Uint8Array(w * h); for (let i = 0; i < o.length; i++) { const k = px[i * 4] / 255; o[i] = k <= 0.002 ? 0 : k >= 0.998 ? 255 : 128 } return o }
      const a = await take(), b = await take(), [w, h] = l.chart; let own = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) own++; l.rest(); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return { w, h, own, px: btoa(s) } }, id)
    if (!r.px) { console.log('CHART', tier, id, JSON.stringify(r)); if (r.failed) process.exitCode = 1; continue }
    const px = Buffer.from(r.px, 'base64'), file = `${id}-${rooms.map[0]}.webp`; let any = 0, sure = 0
    if (other) { const was = await sharp(path.join(other, file)).extractChannel(0).raw().toBuffer(); if (was.length !== px.length) throw new Error(`${file}: not the same stone`); for (let i = 0; i < px.length; i++) if (px[i] !== was[i]) { any++; if (px[i] !== 128 && was[i] !== 128) { sure++; px[i] = 128 } } }
    const two = Buffer.alloc(Math.ceil(px.length / 4)); let asks = 0, wet = 0; px.forEach((v, i) => { if (v === 128) asks++; if (v === 255) wet++; two[i >> 2] |= (v === 0 ? 0 : v === 255 ? 1 : 2) << ((i & 3) * 2) })
    const webp = await sharp(px, { raw: { width: r.w, height: r.h, channels: 1 } }).webp({ lossless: true, effort: 6 }).toBuffer(), brotli = zlib.brotliCompressSync(two); fs.writeFileSync(path.join(out, file), webp); rained[id] = { w: r.w, h: r.h, points: new Uint8Array(px) }
    const back = await sharp(webp).extractChannel(0).raw().toBuffer(); if (!back.equals(px)) { console.log('CHART', id, 'does not come back the same'); process.exitCode = 1 }
    const said = { size: `${r.w} x ${r.h}`, webp: webp.length, brotli: brotli.length, asks: +((100 * asks) / px.length).toFixed(2), wet: +((100 * wet) / px.length).toFixed(1), own: r.own }
    if (other) { Object.assign(said, { differ: any, 'wet against dry': sure }); sum.differ += any; sum.against = (sum.against ?? 0) + sure }
    sum.rooms++; sum.points += px.length; sum.webp += webp.length; sum.brotli += brotli.length; sum.asks += asks; sum.own += r.own; console.log('CHART', tier, id, JSON.stringify(said))
  }
  { const b = await pack(stoneName(world), rained), f = `rained-${rooms.map[0]}.bin`; fs.writeFileSync(path.join(out, f), b); console.log('FILE', f, b.length) }
  console.log('CHARTS', tier, JSON.stringify(sum))
} catch (x) { console.log('CHARTS stopped', String(x.stack ?? x).slice(0, 600)); process.exitCode = 1 } finally { await close() }
