/**
 * Whether anybody sees that the rooms beyond the way in are not here yet when the doors open. They are held back on the line; from the entrance and along the cleft, as far as the picture waits for no other room, all round, level and
 * upwards, by day and by night, every picture is taken without them and once more, twice, when all stand. A point counts that lies more than STEPS of 255 off and does not stir by itself between the last two.
 *   npx tsx scripts/look/crumbs.mjs <out folder> <tier>
 * The worst views lie there in full size, without the rooms and with them, and a third picture says where the points are. Red with more than three such points in a picture, or two that touch.
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { awaited } from '../../src/stone/engine/ahead.ts'
import { lists, table } from '../world/fetched.mjs'
import { jpeg, open } from './browser.mjs'
const [out = 'crumbs', tier = 'high'] = process.argv.slice(2), STEPS = 6, l = lists(tier), has = new Set(l.before), beyond = [...l.close, ...['first', 'works', 'then'].flatMap((k) => Object.entries(l[k]).filter(([z]) => z !== 'cleft').flatMap(([, f]) => f))].filter((u) => !has.has(u) && !(l.then.cleft ?? []).includes(u) && !(l.works.cleft ?? []).includes(u)); fs.mkdirSync(out, { recursive: true })
const sight = table(), [ax, az] = P.ZONES.find((z) => z.id === 'cleft').arrive, spots = []; for (let z = az; z > P.CLEFT.end; z -= 5) { const x = z === az ? ax : P.cleftX(z), y = P.groundY(x, z, 6); if (awaited(sight, x, z, 'cleft', P.SEES, y).join() !== 'cleft') break; spots.push([x, y + P.EYE, z]) }
console.log(`${beyond.length} files held back; ${spots.length} places, the farthest ${(az - spots.at(-1)[2]).toFixed(0)} m from the entrance`)
const { page, close } = await open(tier, { helpers: true, before: `{ const held = new Set(${JSON.stringify(beyond)}), f = window.fetch; let go; const till = new Promise((k) => (go = k)); window.__go = go; window.fetch = async (u, ...a) => { if (held.has(new URL(String(u.url ?? u), location.href).pathname)) await till; return f(u, ...a) } }` })
const rows = []; try {
  console.log('here when the doors opened:', await page.evaluate(() => S.e.chunks.map((c) => c.zone).join(' ')), '; not here:', await page.evaluate(() => [...S.e.late.keys()].join(' ')))
  await page.evaluate(() => { const { e } = S; e.visitor.update = () => {}; e.film.update = () => {}; window.__pics = {}
    window.look = async (key, hour, pos, yaw, pitch, note, steps) => { const c = e.camera; if (e.__hour !== hour) { e.setHour(hour); e.mix = 0.999; e.frame(0.1); e.__hour = hour } c.position.set(...pos); c.rotation.set(pitch, yaw, 0, 'YXZ'); c.updateMatrixWorld(); for (let k = 0; k < 4; k++) { e.frame(0); await new Promise((r) => setTimeout(r)) } e.u.uTime.value = 100; for (let k = 0; k < 24; k++) e.frame(1 / 60); e.u.uTime.value = 100; e.frame(0)
      const g = e.gl.getContext(), X = g.drawingBufferWidth, Y = g.drawingBufferHeight, a = new Uint8Array(X * Y * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X, Y, g.RGBA, g.UNSIGNED_BYTE, a); if (note === 0) { const small = await new Response(new Blob([a]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(); __pics[key] = small; return null }
      if (note === 1) { __pics.again = a; return null }
      const was = new Uint8Array(await new Response(new Blob([__pics[key]]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), b = __pics.again, mark = new Uint8Array(X * Y); let n = 0, most = 0, touch = 0; const off = (p, q, i) => Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2]))
      for (let i = 0, k = 0; i < a.length; i += 4, k++) { const stir = off(a, b, i), d = Math.min(off(was, a, i), off(was, b, i)); if (d > steps + 2 * stir) { mark[k] = 1; n++; most = Math.max(most, d) } } for (let k = X + 1; k < X * Y - X; k++) if (mark[k] && (mark[k + 1] || mark[k + X] || mark[k + X + 1] || mark[k + X - 1])) touch++
      const pic = (d) => { const v = document.createElement('canvas'); v.width = X; v.height = Y; const im = new ImageData(X, Y); for (let y = 0; y < Y; y++) im.data.set(d.subarray((Y - 1 - y) * X * 4, (Y - y) * X * 4), y * X * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; v.getContext('2d').putImageData(im, 0, 0); return v.toDataURL('image/jpeg', 0.95) }
      let three = null; if (n > 0) { const m = new Uint8Array(X * Y * 4); for (let k = 0; k < X * Y; k++) { const v = mark[k] ? 255 : a[k * 4] >> 2; m[k * 4] = v; m[k * 4 + 1] = m[k * 4 + 2] = mark[k] ? 0 : v } three = [pic(was), pic(a), pic(m)] } return { n, most, touch, three } } })
  const views = spots.flatMap((s, i) => ['day', 'night'].flatMap((h) => [0, 45, 90, 135, 180, 225, 270, 315].flatMap((d) => [0, 0.5].map((up) => [`${i}-${h}-${d}-${up}`, h, s, (d * Math.PI) / 180, up])))).sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0))
  const calm = (all) => page.evaluate(async (all) => { const { e } = S, t = performance.now(); let n = 0; while (performance.now() - t < 240000 && n < 12) { e.stream(); e.frame(0); if (all) void e.kindle(); await new Promise((r) => setTimeout(r, 60)); n = !e.cubeJobs.length && (!all || (!e.late.size && ![...e.lits.values()].some((l) => !l.ready) && ![...e.placed.values()].some((q) => !q.far))) && performance.now() - t > 8000 ? n + 1 : 0 } return n >= 12 }, all)
  // the cleft at its finest in both: only what lies beyond it is another
  await page.evaluate(async (s) => { S.e.camera.position.set(...s); await S.e.refine('cleft').catch(() => {}) }, spots[0]); await calm(false); for (const [k, h, s, yaw, up] of views) await page.evaluate((...a) => look(...a), k, h, s, yaw, up, 0, STEPS)
  await page.evaluate(() => __go()); if (!(await calm(true))) throw new Error('the rooms did not come'); console.log('all stand')
  for (const [k, h, s, yaw, up] of views) { await page.evaluate((...a) => look(...a), k, h, s, yaw, up, 1, STEPS); const r = await page.evaluate((...a) => look(...a), k, h, s, yaw, up, 2, STEPS); if (r.n) { rows.push([k, r.n, r.most, r.touch]); r.three.forEach((u, i) => fs.writeFileSync(path.join(out, `${tier}-${k}-${['without', 'with', 'where'][i]}.jpg`), jpeg(u))) } }
  rows.sort((a, b) => b[1] - a[1]); console.log(`${views.length} views; ${rows.length} in which a point is another`); for (const r of rows.slice(0, 30)) console.log(r.join('  ')); for (const r of rows.slice(30)) for (const w of ['without', 'with', 'where']) fs.rmSync(path.join(out, `${tier}-${r[0]}-${w}.jpg`))
} finally { await close() }
const bad = rows.filter(([, n, , touch]) => n > 3 || touch); console.log(bad.length ? `WRONG: ${bad.length} views` : 'ok'); process.exitCode = bad.length ? 1 : 0
