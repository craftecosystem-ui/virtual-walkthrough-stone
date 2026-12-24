/**
 * Names every face of the museum's stone that has next to no light and can be seen from where one walks. The engine draws the whole museum from places all over its floors, six ways round
 * from each; instead of its colour every point of stone tells where it is and how much light the bake has given it. The last bake does not start, nor is it shipped, before this finds nothing.
 *   npx tsx scripts/look/dark.mjs <out folder> [tier] [metres between places] [share k/n] [least size in square metres, 0.01]
 *   ROOMS=dawn,frieze: only from places in these rooms
 * Black: the bake's light times the exposure of the room one stands in is under 0.004, about three of 255 on red stone. Up to four times that it is deep shade: counted room by room, and no fault.
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { jpeg, open } from './browser.mjs'
const [out = 'out', tier = 'medium', apart = '1.6', share = '1/1', least = '0.01'] = process.argv.slice(2), A = Number(apart), [mine, of] = share.split('/').map(Number); fs.mkdirSync(out, { recursive: true })
const at = [], { x0, x1, z0, z1 } = P.REACH; for (let x = x0 + A / 2; x < x1; x += A) for (let z = z0 + A / 2; z < z1; z += A) for (const y of P.floorsAt(x, z)) if (P.walkable(x, z, y) && (!process.env.ROOMS || process.env.ROOMS.split(',').includes(P.zoneIn(x, y + P.EYE, z)))) at.push({ x, y: y + P.EYE, z, zone: P.zoneIn(x, y + P.EYE, z) })
at.sort((a, b) => (a.zone < b.zone ? -1 : a.zone > b.zone ? 1 : a.x - b.x || a.z - b.z)); const here = at.slice(Math.floor(((mine - 1) * at.length) / of), Math.floor((mine * at.length) / of)), cells = new Map()
let page, close
/** A page of its own for every few hundred places: after some thousand pictures the graphics card gave up, and drew nothing. */
const fresh = async () => { await close?.(); ({ page, close } = await open(tier))
  await page.evaluate(() => { const { e } = S, N = 224, half = new Float32Array(65536); for (let i = 0; i < 65536; i++) { const s = i & 32768 ? -1 : 1, x = (i >> 10) & 31, m = i & 1023; half[i] = x === 31 ? 1e9 : x ? s * 2 ** (x - 15) * (1 + m / 1024) : (s * m) / 16777216 }
    e.setHour('day'); e.mix = 0.999; e.visitor.update = () => {}; e.film.update = () => {}; e.film.playing = false; e.scale = 1; e.frame(0.1); const run = e.post.run, c = e.camera, fov = c.fov, asp = c.aspect, made = new Map(), from = 'vec4 L=pL*pL;float open=L.x,bsky=pT.a*pT.a;'
    const mean = `{vec3 e0=open*uSky+T*(bsky*uSky+L.y*.5*uSunCol+L.z*.5*uGoldCol)+pL.w*pL.w*1.6*uLampCol;o=vec4(vW,M==11||M==10?9.:dot(e0,vec3(.3,.55,.15)));if(vW.y>-1e3)return;}`
    const stones = () => { const l = []; for (const q of [...e.chunks.map((k) => k.mesh), ...[...e.lits.values()].map((k) => k.group)]) q.traverse((m) => { if (m.isMesh && m.material.fragmentShader?.includes('Rock over=R;')) l.push(m) }); return l }
    const swap = () => { const l = stones().map((m) => { const old = m.material; let x = made.get(old.uuid); if (!x) { x = old.clone(); x.uniforms = old.uniforms; if (!old.fragmentShader.includes(from)) throw new Error('the stone’s shader has changed'); x.fragmentShader = old.fragmentShader.replace(from, from + mean); made.set(old.uuid, x) } m.material = x; return [m, old] }), air = []; e.scene.traverse((m) => { for (const x of [m.material].flat()) if (x?.transparent && x.visible) { x.visible = false; air.push(x) } }); return () => { for (const [m, old] of l) m.material = old; for (const x of air) x.visible = true } }
    const turn = (v, k, wide) => { c.fov = wide ? 90 : fov; c.aspect = wide ? 1 : asp; c.updateProjectionMatrix(); c.position.set(v.x, v.y, v.z); const d = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 1, 0], [0, -1, 0]][k]; c.up.set(0, d[1] ? 0 : 1, d[1] ? 1 : 0); c.lookAt(v.x + d[0], v.y + d[1], v.z + d[2]); c.updateMatrixWorld() }
    window.dark = async (v, under) => { const dim = new Map(), some = []; for (let k = 0; k < 6; k++) { turn(v, k, true); for (let i = 0; i < 6000; i++) { e.stream(); e.frame(0); if (i > 1 && !e.busy && !e.cubeJobs.length && !e.lacking(S.get().zone)) break; await new Promise((r) => setTimeout(r, 8)) }
        const px = new Uint16Array(N * N * 4)
        for (let tries = 0; !px.some((n) => n); tries++) { if (e.gl.getContext().isContextLost()) throw new Error('the graphics card has given up'); if (tries > 60) throw new Error(`an empty picture from ${v.x}, ${v.y}, ${v.z}, side ${k}`); if (tries) { await new Promise((r) => setTimeout(r, 100)); e.stream(); e.frame(0) }
        const back = swap(), scene = e.post.scene, clear = e.reflect, jobs = e.cubeJobs; e.cubeJobs = []; if (!window.own) { window.own = scene.clone(); own.setSize(N, N) } e.post.scene = own; e.post.run = () => {}; e.reflect = () => {}; try { e.frame(0); e.gl.readRenderTargetPixels(own, 0, 0, N, N, px) } finally { back(); e.post.run = run; e.reflect = clear; e.cubeJobs = [...jobs, ...e.cubeJobs]; e.post.scene = scene } }
        for (let i = 0; i < N * N; i++) { const a = half[px[i * 4 + 3]]; if (a === 1 || a > 8) continue; if (i % 397 === 0) some.push(+a.toFixed(4)); if (a >= under) continue; const X = half[px[i * 4]], Y = half[px[i * 4 + 1]], Z = half[px[i * 4 + 2]], u = (((i % N) + 0.5) / N) * 2 - 1, t = ((((i / N) | 0) + 0.5) / N) * 2 - 1, r2 = (X - v.x) ** 2 + (Y - v.y) ** 2 + (Z - v.z) ** 2; const at = [X, Y, Z].map((n) => Math.round(n * 2) / 2), key = at.join() + '|' + k, c = dim.get(key) ?? dim.set(key, { at, k, size: 0, light: 0 }).get(key); c.size += (r2 * (4 / N / N)) / (1 + u * u + t * t) ** 1.5; c.light = Math.max(c.light, a) } }
      return { dim: [...dim.values()].filter((c) => c.size > 0.001), some } }
    window.see = (v, k) => { turn(v, k, false); for (let i = 0; i < 40; i++) e.frame(1 / 60); return e.canvas.toDataURL('image/jpeg', 0.9) } }) }
try {
  for (const [i, v] of here.entries()) { if (i % 300 === 0) await fresh(); let got; for (let tries = 0; !got; tries++) try { got = await page.evaluate((v) => { const expo = S.e.expoAt(v.zone); return dark(v, 0.016 / expo).then((d) => ({ ...d, expo })) }, v) } catch (e) { if (tries > 3) throw e; console.log(`place ${i}: ${String(e.message).split('\n')[0]}; once more on a new page`); await fresh() }
    const { dim, expo } = got
    for (const { at, k, size, light: a } of dim) { const key = at.join(), c = cells.get(key) ?? cells.set(key, { at, room: P.zoneIn(at[0], at[1], at[2]) ?? v.zone, from: 0, black: 0, best: { size: 0 } }).get(key), shown = a * expo; if (shown < 0.004) c.black++; c.from++; if (c.black ? shown < 0.004 && (c.best.shown >= 0.004 || size > c.best.size) || !c.best.size : size > c.best.size) c.best = { v, k, size, light: a, shown } }
    if (i % 200 === 199) console.log(`${i + 1} of ${here.length} places, ${cells.size} dim spots`) }
  // half metres of black that touch are one patch
  const all = [...cells.values()].filter((c) => c.best.size >= Number(least)), left = new Map(all.filter((c) => c.black).map((c) => [c.at.join(), c])), bad = [], shade = {}; for (const c of all) if (!c.black) shade[c.room] = (shade[c.room] ?? 0) + 1
  while (left.size) { const [k, first] = left.entries().next().value, l = [first]; left.delete(k); for (let i = 0; i < l.length; i++) for (let n = 0; n < 27; n++) { const q = l[i].at.map((x, d) => x + ((Math.floor(n / 3 ** d) % 3) - 1) / 2).join(), c = left.get(q); if (c) { left.delete(q); l.push(c) } }
    bad.push({ ...l.reduce((a, c) => (c.best.size > a.best.size ? c : a)), size: l.reduce((n, c) => n + c.best.size, 0), spots: l.length, from: Math.max(...l.map((c) => c.black)) }) }
  bad.sort((a, b) => b.size - a.size); console.log(`${here.length} places (share ${share}); ${bad.length} black patches; deep shade, in half metres:`, Object.entries(shade).map(([z, n]) => `${z} ${n}`).join(', ') || 'none'); await fresh()
  for (const [i, c] of bad.entries()) { if (i < 24) { await page.evaluate(async (v, k) => { await dark(v, 0); window.pic = see(v, k) }, c.best.v, c.best.k); fs.writeFileSync(path.join(out, `dark-${mine}-${i}.jpg`), jpeg(await page.evaluate('pic'))) } if (i < 150) console.log('  BLACK', c.room, 'at', c.at.join(','), `${c.size.toFixed(3)} m2 in ${c.spots} spots, light ${c.best.light.toFixed(5)}, shown ${c.best.shown.toFixed(4)}, seen from ${c.from} looks, best from`, [c.best.v.x, c.best.v.y, c.best.v.z].map((n) => n.toFixed(2)).join(','), ['north', 'east', 'south', 'west', 'up', 'down'][c.best.k]) }
  fs.writeFileSync(path.join(out, `dark-${mine}.json`), JSON.stringify(bad)); if (bad.length) process.exitCode = 1
} finally { await close?.() }
