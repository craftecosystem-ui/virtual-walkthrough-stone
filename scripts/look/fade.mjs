/**
 * What a visitor sees when the finest light of a room comes while they look: the picture before (the coarser sheet alone), after, and on the way (Carved.settle), with one opening of the lens.
 *   npx tsx scripts/look/fade.mjs <out folder>
 * 1. In the High Hall and the Star Court, where one arrives: before, half way, after; and the largest change from one picture to the next in a second of sixty pictures, beside that of a plain cut.
 * 2. Through the doors of the six largest rooms, from outside, and further back as far as the floor goes: how far the picture is from the one with the finest light. The guard: middle under one step of
 *    255, 99.9 of a hundred points within four. It is told, not judged: the finest is fetched for all that is in sight, however far.
 */
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import * as P from '../../src/stone/world/plan.ts'
import { alive, open } from './browser.mjs'
const [out = 'out'] = process.argv.slice(2), told = { pairs: [], doors: [] }; fs.mkdirSync(out, { recursive: true })
const cells = []; for (let x = Math.floor(P.REACH.x0) + 0.5; x < P.REACH.x1; x++) for (let z = Math.floor(P.REACH.z0) + 0.5; z < P.REACH.z1; z++) for (const y of P.floorsAt(x, z)) if (P.walkable(x, z, y)) cells.push({ x, y, z, id: P.zoneIn(x, y + P.EYE, z) })
const size = {}; for (const c of cells) size[c.id] = (size[c.id] ?? 0) + 1
/** Before the door from which most of a room's floor lies near: a place outside it next to its floor, looking in. */
const door = (id) => { const own = cells.filter((c) => c.id === id), beside = cells.filter((c) => c.id !== id && own.some((q) => Math.abs(q.x - c.x) + Math.abs(q.z - c.z) < 1.1 && Math.abs(q.y - c.y) < 0.4)), left = new Set(beside); let best = [], most = 0
  for (const c of beside) { if (!left.delete(c)) continue; const l = [c]; for (let k = 0; k < l.length; k++) for (const q of left) if (Math.hypot(q.x - l[k].x, q.z - l[k].z) < 1.6 && Math.abs(q.y - l[k].y) < 0.5) { left.delete(q); l.push(q) } const n = own.filter((q) => Math.hypot(q.x - c.x, q.z - c.z) < 25 && Math.abs(q.y - c.y) < 0.6).length; if (l.length > 1 && n > most) { best = l; most = n } }
  if (!best.length) return null
  const m = best.reduce((s, c) => [s[0] + c.x / best.length, s[1] + c.z / best.length], [0, 0]), at = best.reduce((a, c) => (Math.hypot(c.x - m[0], c.z - m[1]) < Math.hypot(a.x - m[0], a.z - m[1]) ? c : a)), near = own.filter((q) => Math.hypot(q.x - at.x, q.z - at.z) < 25 && Math.abs(q.y - at.y) < 0.6), to = near.reduce((s, c) => [s[0] + c.x / near.length, s[1] + c.z / near.length], [0, 0]), l = Math.hypot(to[0] - at.x, to[1] - at.z), d = [(to[0] - at.x) / l, (to[1] - at.z) / l], views = []
  for (const back of [0, 4, 8, 12, 16, 24, 32]) { const x = at.x - d[0] * back, z = at.z - d[1] * back, y = P.floorsAt(x, z).find((f) => Math.abs(f - at.y) < 0.6 && P.walkable(x, z, f)); if (y === undefined || (back && P.zoneIn(x, y + P.EYE, z) === id)) break; views.push({ back, v: [x, y + P.EYE, z, d[0], d[1]] }) } return { from: at.id, views } }
const { page, close } = await open('medium')
try { await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 })
  await page.evaluate(() => { const { e } = S, proto = Object.getPrototypeOf([...e.lits.values()][0]), settle = proto.settle, refine = proto.refine; e.visitor.update = () => {}; e.film.update = () => {}; e.film.playing = false; e.scale = 1; e.resize(); e.setHour('day'); e.mix = 0.999; e.strain = 0; e.pace = () => {}
    const E = e.post.m.final.uniforms.uE; let own = E.value, held = null; Object.defineProperty(E, 'value', { get: () => held ?? own, set: (v) => { own = v } })
    window.hold = (on) => { if (!on) { held = null; return } const t = e.post.eyes[0], b = new Uint16Array(4), T = new t.texture.constructor(); e.gl.readRenderTargetPixels(t, 0, 0, 1, 1, b); T.image = { data: b, width: 1, height: 1 }; T.isDataTexture = true; T.format = 1023; T.type = t.texture.type; T.minFilter = T.magFilter = 1003; T.generateMipmaps = false; T.flipY = false; T.unpackAlignment = 1; T.needsUpdate = true; held = T }
    window.stop = (on) => { proto.refine = on ? () => Promise.resolve() : refine }; proto.settle = () => {} // frame(0) would end it at once; here it goes by hand
    /** How much of the finest shows, 0 to 1. */
    window.to = (k) => { for (const l of e.lits.values()) if (l.refined) { l.rising = [l.own.uLit, l.own.uCut].filter((u) => u?.value.userData.fine).map((u) => [u.value, 0]); settle.call(l, e.gl, k) } }
    window.go = async ([x, y, z, dx, dz], fine) => { const c = e.camera; c.position.set(x, y, z); c.up.set(0, 1, 0); c.lookAt(x + dx * 10, y - 0.6, z + dz * 10); c.updateMatrixWorld(); const t0 = performance.now(); let left
      for (let k = 0; performance.now() - t0 < 300000; k++) { e.stream(); const lack = e.lacking(S.get().zone); e.frame(0); await new Promise((r) => setTimeout(r, 15)); const shown = [...e.lits.values()].filter((l) => l.ready && !l.asleep && l.group.visible); left = [...(lack ? ['lacking'] : []), ...(fine ? shown.filter((l) => !l.refined).map((l) => l.id) : [])]; if (fine) for (const l of shown) if (!l.refined) void e.refine(l.id); if (k > 12 && !left.length && !e.busy && !e.cubeJobs.length) break } if (left.length) throw new Error('not all came: ' + left) }
    const g = e.gl.getContext(); window.kept = {}; window.X = g.drawingBufferWidth; window.Y = g.drawingBufferHeight
    window.shot = (n) => { for (let k = 0; k < 2; k++) { e.post.snap = true; e.frame(0) } const p = new Uint8Array(X * Y * 4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, X, Y, g.RGBA, g.UNSIGNED_BYTE, p); drawn(p); kept[n] = p }
    window.gap = (a, b) => { const h = new Uint32Array(256), A = kept[a], B = kept[b]; let s = 0; for (let o = 0; o < A.length; o += 4) { const d = Math.max(Math.abs(A[o] - B[o]), Math.abs(A[o + 1] - B[o + 1]), Math.abs(A[o + 2] - B[o + 2])); h[d]++; s += d } let n = 0, at = 0; const N = X * Y; while ((n += h[at]) < N * 0.999) at++; let within = 0; for (let k = 0; k <= 4; k++) within += h[k]; let most = 255; while (!h[most]) most--; return { middle: +(s / N).toFixed(3), within4: +((within / N) * 100).toFixed(2), at999: at, most } }
    window.png = (n) => { let s = ''; for (let i = 0; i < kept[n].length; i += 32768) s += String.fromCharCode(...kept[n].subarray(i, i + 32768)); return { s: btoa(s), X, Y } } })
  const save = async (n, f) => { const { s, X, Y } = await page.evaluate((n) => png(n), n); await sharp(Buffer.from(s, 'base64'), { raw: { width: X, height: Y, channels: 4 } }).flip().removeAlpha().jpeg({ quality: 92 }).toFile(path.join(out, f)) }
  for (const id of ['hall', 'star']) { const z = P.ZONES.find((q) => q.id === id), a = (z.arrive[2] * Math.PI) / 180, v = [z.arrive[0], (z.floor ?? 0) + P.EYE, z.arrive[1], Math.sin(a), -Math.cos(a)]
    await page.evaluate(() => { stop(true); hold(false) }); await page.evaluate((v) => go(v, false), v); const never = await page.evaluate((id) => !S.e.lits.get(id).refined, id); await page.evaluate(() => { shot('alone'); hold(true); shot('alone') })
    await page.evaluate(() => stop(false)); await page.evaluate((v) => go(v, true), v)
    const r = await page.evaluate(() => { to(0); shot('before'); to(0.5); shot('half'); to(1); shot('after'); shot('again'); const cut = gap('before', 'after'), own = gap('after', 'again'), same = gap('alone', 'before'); let step = { middle: 0, at999: 0, most: 0 }; to(0); shot('p'); for (let k = 1; k <= 60; k++) { to(k / 60); shot('q'); const d = gap('p', 'q'); for (const n in step) step[n] = Math.max(step[n], d[n]); kept.p = kept.q } return { own, same, cut, step } })
    told.pairs.push({ id, never, ...r }); console.log(`${id}, where one arrives: the coarser sheet alone and the first picture of the fade: ${never ? '' : '(the finest was there already) '}${JSON.stringify(r.same)}; a plain cut ${JSON.stringify(r.cut)}; the fade, largest step of sixty ${JSON.stringify(r.step)}; the same picture twice ${JSON.stringify(r.own)}`)
    for (const n of ['before', 'half', 'after']) await save(n, `${id}-${n}.jpg`) }
  const six = Object.entries(size).filter(([id]) => P.ZONES.some((z) => z.id === id) && id !== 'rim').sort((a, b) => b[1] - a[1]).map(([id]) => id).filter((id) => door(id)).slice(0, 6)
  for (const id of six) { const { from, views } = door(id); for (const { back, v } of views) { try { await page.evaluate(() => hold(false)); await page.evaluate((v) => go(v, true), v); const r = await page.evaluate(() => { to(1); shot('after'); hold(true); shot('after'); to(0); shot('before'); to(1); shot('again'); return { ...gap('after', 'before'), own: gap('after', 'again').most } }), good = r.middle < 1 && r.at999 <= 4; told.doors.push({ id, from, back, v, ...r, good }); console.log(`into ${id} from ${from}, ${back} m before the door: middle ${r.middle}, ${r.within4} % within 4, 99.9 % within ${r.at999}, most ${r.most} (the same twice ${r.own}): ${good ? 'within the guard' : 'BEYOND the guard'}`)
    if (!back) for (const n of ['before', 'after']) await save(n, `door-${id}-${n}.jpg`) } catch (x) { console.log(`into ${id}, ${back} m: not judged: ${x.message}`); process.exitCode = 1 } } }
  await alive(page)
} finally { fs.writeFileSync(path.join(out, 'fade.json'), JSON.stringify(told)); await close() }
