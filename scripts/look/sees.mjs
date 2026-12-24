/**
 * Which rooms can be seen from where, worked out from the stone itself and not from a list kept by hand: the engine draws the whole museum from places all over its floors, six ways round,
 * and every point of stone tells which room it belongs to. Whatever opening there is, a door, an arched window, a lattice, the sky above a wall, is found by looking through it.
 * What is drawn and what is loaded are to read this one table (docs/RUNBOOK.md). Works, plants, water and air are left out, so that nothing hides anything but stone.
 *   npx tsx scripts/look/sees.mjs <file> [tier] [metres between places, 1] [share k/n]      then      … --table <folder>
 */
import fs from 'node:fs'
import path from 'node:path'
import * as P from '../../src/stone/world/plan.ts'
import { open } from './browser.mjs'
const [file = 'sees.json', tier = 'low', apart = '1', share = '1/1'] = process.argv.slice(2), ROOMS = [...P.ZONES.map((z) => z.id), 'terrain']
if (file === '--table') { // every file of the folder together: room by room what is seen, beside the plan's own list
  const all = fs.readdirSync(tier, { recursive: true }).filter((f) => /sees[^\\/]*\.json$/.test(f)).flatMap((f) => JSON.parse(fs.readFileSync(path.join(tier, f), 'utf8')).places), from = {}; let gaps = 0
  for (const [x, y, z, zone, seen] of all) for (const [r, n] of Object.entries(seen)) { const c = ((from[zone] ??= {})[r] ??= { places: 0, most: 0 }); c.places++; if (n > c.most) { c.most = n; c.at = [x, y, z] } }
  for (const z of P.ZONES) { const got = from[z.id] ?? {}, list = P.SEES[z.id], places = all.filter((p) => p[3] === z.id).length, more = Object.entries(got).filter(([r]) => r !== 'terrain' && !list.includes(r)), idle = list.filter((r) => !got[r]); gaps += more.length
    console.log(`${z.id.padEnd(9)} ${places} places; sees ${Object.entries(got).sort((a, b) => b[1].places - a[1].places).map(([r, c]) => `${r} ${((c.places / places) * 100).toFixed(0)} %`).join(', ')}`); for (const [r, c] of more) console.log(`   NOT IN THE LIST: ${r}, from ${c.places} places, at most ${c.most} points, from ${c.at.map((n) => n.toFixed(2)).join(',')}`); if (idle.length) console.log(`   in the list, but never seen: ${idle.join(', ')}`) }
  console.log(`${all.length} looks round; ${gaps} pairs of rooms are missing in the list`); process.exit(gaps ? 1 : 0) }
const A = Number(apart), [mine, of] = share.split('/').map(Number), at = [], { x0, x1, z0, z1 } = P.REACH; for (let x = x0 + A / 2; x < x1; x += A) for (let z = z0 + A / 2; z < z1; z += A) for (const y of P.floorsAt(x, z)) if (P.walkable(x, z, y)) for (const up of [1.2, P.EYE + 0.95]) at.push([x, y + up, z, P.zoneIn(x, y + P.EYE, z)])
at.sort((a, b) => (a[3] < b[3] ? -1 : a[3] > b[3] ? 1 : a[0] - b[0] || a[2] - b[2])); const here = at.slice(Math.floor(((mine - 1) * at.length) / of), Math.floor((mine * at.length) / of)), places = []; let page, close
const fresh = async () => { await close?.(); ({ page, close } = await open(tier))
  await page.evaluate((ROOMS) => { const { e } = S, N = 512, made = new Map(), c = e.camera, HEAD = 'void main(){int M=vM;', MARK = 7, half = (h) => { const x = (h >> 10) & 31, m = h & 1023; return x ? 2 ** (x - 15) * (1 + m / 1024) : m / 16777216 }
    e.sparing = false; e.setHour('day'); e.mix = 0.999; e.visitor.update = () => {}; e.film.update = () => {}; e.film.playing = false; e.scale = 1; e.frame(0.1); e.narrow = false; e.doorways = () => undefined; e.sighted = () => ROOMS; const show = e.show; e.show = function (...q) { show.apply(this, q); for (const k of e.chunks) if (k.zone === 'terrain') k.mesh.visible = true }
    const roomOf = (z) => (z === 'pillars' ? 'hall' : z.replace('+', '')), stones = () => { const l = []; for (const [g, r] of [...e.chunks.map((k) => [k.mesh, roomOf(k.zone)]), ...[...e.lits.values()].map((k) => [k.group, k.id])]) g.traverse((m) => { if (m.isMesh && m.material.fragmentShader?.includes(HEAD)) l.push([m, ROOMS.indexOf(r)]) }); return l }, own = e.post.scene.clone(); own.samples = 0; own.setSize(N, N); const px = new Uint16Array(N * N * 4)
    window.stands = () => { const l = [...(e.busy ? ['busy'] : []), ...e.late.keys(), ...[...e.lits.values()].filter((q) => !q.ready).map((q) => q.id)]; e.lacking(S.get().zone); return l }
    window.round = ([x, y, z]) => { const l = stones().map(([m, r]) => { const old = m.material, k = old.uuid + r; let n = made.get(k); if (!n) { n = old.clone(); n.uniforms = old.uniforms; n.fragmentShader = old.fragmentShader.replace(HEAD, `void main(){if(vW.y>-1e3){o=vec4(${r + 1}.,${MARK}.,${MARK}.,1.);return;}int M=vM;`); made.set(k, n) } m.material = n; return [m, old] }), mineToo = new Set(l.map(([m]) => m.material)), gone = []
      for (const q of e.lits.values()) q.first.traverse((m) => { if (m.isMesh) mineToo.add(m.material) }); e.scene.traverse((m) => { for (const t of [m.material].flat()) if (t && t.visible && !mineToo.has(t)) { t.visible = false; gone.push(t) } })
      const run = e.post.run, scene = e.post.scene, clear = e.reflect, fov = c.fov, asp = c.aspect, seen = {}; e.cubeJobs = []; e.post.scene = own; e.post.run = () => {}; e.reflect = () => {}; let any = 0
      try { for (const d of [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]) { c.fov = 90; c.aspect = 1; c.updateProjectionMatrix(); c.position.set(x, y, z); c.up.set(0, d[1] ? 0 : 1, d[1] ? 1 : 0); c.lookAt(x + d[0], y + d[1], z + d[2]); c.updateMatrixWorld(); e.frame(0); e.gl.readRenderTargetPixels(own, 0, 0, N, N, px)
        for (let i = 0; i < px.length; i += 4) { if (half(px[i + 1]) !== MARK || half(px[i + 2]) !== MARK) continue; any++; const r = ROOMS[half(px[i]) - 1]; if (r) seen[r] = (seen[r] ?? 0) + 1 } } }
      finally { for (const [m, old] of l) m.material = old; for (const t of gone) t.visible = true; e.post.run = run; e.reflect = clear; e.post.scene = scene; c.fov = fov; c.aspect = asp; c.updateProjectionMatrix() }
      if (!any) throw new Error(`no stone at all from ${x}, ${y}, ${z}`); return seen } }, ROOMS)
  for (const t = Date.now(); ; ) { const left = await page.evaluate(async () => { const { e } = S, t = performance.now(); let l; do { e.stream(); e.frame(0); await new Promise((r) => setTimeout(r, 12)); l = stands() } while (l.length && performance.now() - t < 3000); return l }); if (!left.length) break; if (Date.now() - t > 1500000) throw new Error('not every room came: ' + left.join()) } }
try {
  for (const [i, v] of here.entries()) { if (i % 1500 === 0) await fresh(); places.push([...v.map((n) => (typeof n === 'number' ? +n.toFixed(2) : n)), await page.evaluate((v) => round(v), v)]); if (i % 500 === 499) console.log(`${i + 1} of ${here.length} places`) }
} finally { fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); fs.writeFileSync(file, JSON.stringify({ rooms: ROOMS, places })); await close?.() }
console.log(`${places.length} places, all of them looked round`)
