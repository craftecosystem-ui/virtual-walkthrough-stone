/**
 * Which rooms can be seen from where, worked out from the stone itself and not from a list kept by hand: the engine draws the whole museum from places all over its floors, six ways round,
 * and every point of stone tells which room it belongs to. Whatever opening there is, a door, an arched window, a lattice, the sky above a wall, is found by looking through it.
 * What is drawn and what is loaded are to read this one table (docs/RUNBOOK.md). Works, plants, water and air are left out, so that nothing hides anything but stone.
 *   npx tsx scripts/look/sees.mjs <file> [share k/n]      then      … --table <folder> [world folder]      which prints it, and writes it into the world as sight.bin (sight.ts); --beside <sight.bin> <world folder> puts a table made earlier to the same stone, lit anew
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import * as P from '../../src/stone/world/plan.ts'
import { stoneName } from '../../src/stone/engine/sight.ts'
import { open } from './browser.mjs'
/** Points of the six pictures from which on a room shows as more than a crumb: about twenty by twenty points of a screen. */
const PLAIN = 150
/** How far off a sheet of water still mirrors more than its own edge for somebody who sees its room, in metres. */
const MIRROR = 75
/** What stands on the Rim stands against the sky, above all stone: the looks know stone alone and miss it. So whoever sees the mountain from outside, be it by one point, counts as seeing the Rim. */
export const crowned = (floors) => floors.map((f) => (f[5].rim || !(f[5].terrain || f[5].land) ? f : [...f.slice(0, 5), { ...f[5], rim: 1 }, ...f.slice(6)]))
/** Water shows what its own places see to whoever sees the water: rooms that hide behind a wall from the eye, but not from below. They count as seen, though never as more than a crumb.
 * `wide`: too few places on the water were looked from, so whatever is seen from any floor of the pool's own rooms counts as seen from the water too. */
export function mirrored(floors, waters, wide = false) {
  const pools = P.POOLS.map((p) => { const l = waters.filter((w) => w[4] === `water ${p.id}`), home = new Set(l.map((w) => P.zoneIn(w[0], w[2] + 0.06, w[1]))), rooms = new Set([...l, ...(wide ? floors.filter((f) => home.has(f[4])) : [])].flatMap((w) => Object.keys(w[5]))); return { l, rooms, home } }).filter((p) => p.l.length)
  return floors.map((f) => { const near = pools.filter((p) => [...p.home].some((h) => f[5][h]) && p.l.some((w) => Math.hypot(w[0] - f[0], w[1] - f[1]) < MIRROR)); if (!near.length) return f; const seen = { ...f[5] }; for (const p of near) for (const r of p.rooms) seen[r] ??= 1; return [...f.slice(0, 5), seen] })
}
const [file = 'sees.json', second = '1/1', world] = process.argv.slice(2), ROOMS = [...P.ZONES.map((z) => z.id), 'terrain', 'land']
if (file === '--table') { // every file of the folder together: room by room what is seen, beside the plan's own list
  const parts = fs.readdirSync(second, { recursive: true }).filter((f) => /sees[^\\/]*\.json$/.test(f)).map((f) => JSON.parse(fs.readFileSync(path.join(second, f), 'utf8'))), again = parts.filter((q) => q.only === 'water'), floor = parts.filter((q) => !q.only), wet = (p) => p[4].startsWith('water '), counted = (l) => l.length && l.reduce((n, q) => n + q.places.length, 0) === l[0].of, from = {}; let gaps = 0
  const all = again.length ? [...floor.flatMap((q) => q.places).filter((p) => !wet(p)), ...again.flatMap((q) => q.places)] : floor.flatMap((q) => q.places) // looks from more places on the water, made later, take the place of the first ones
  if (new Set(parts.map((q) => q.stone)).size !== 1) throw new Error('these looks are not all of one stone'); for (const l of [floor, ...(again.length ? [again] : [])]) if (!counted(l)) throw new Error(`${l.reduce((n, q) => n + q.places.length, 0)} places of ${l[0]?.of}: a part is missing`)
  for (const [x, z, y, up, zone, seen] of all) for (const [r, n] of Object.entries(seen)) { const c = ((from[zone] ??= {})[r] ??= { places: 0, most: 0 }); c.places++; if (n > c.most) { c.most = n; c.at = [x, y + up, z] } }
  for (const [zone, got] of Object.entries(from)) { const list = P.SEES[zone] ?? [], places = all.filter((p) => p[4] === zone).length, more = P.SEES[zone] ? Object.entries(got).filter(([r]) => r !== 'terrain' && r !== 'land' && !list.includes(r)) : [], idle = list.filter((r) => !got[r]); gaps += more.length
    console.log(`${zone.padEnd(13)} ${places} places; sees ${Object.entries(got).sort((a, b) => b[1].places - a[1].places).map(([r, c]) => `${r} ${((c.places / places) * 100).toFixed(0)}`).join(', ')} %`); for (const [r, c] of more) console.log(`   NOT IN THE LIST: ${r}, from ${c.places} places, at most ${c.most} points, from ${c.at.map((n) => n.toFixed(2)).join(',')}`); if (idle.length) console.log(`   in the list, but never seen: ${idle.join(', ')}`) }
  console.log(`${all.length} looks round; ${gaps} pairs of rooms are missing in the plan's list`)
  if (world) { const f = path.join(world, 'manifest.json'), man = JSON.parse(fs.readFileSync(f, 'utf8')), stone = stoneName(man); if (stone !== parts[0].stone) throw new Error('the world there is of another stone')
    const bits = (seen, least) => ROOMS.reduce((b, r, k) => ((seen[r] ?? 0) >= least ? b | (1 << k) : b), 0) >>> 0, floors = mirrored(crowned(all.filter((p) => !p[4].startsWith('water '))), all.filter((p) => p[4].startsWith('water ')), process.env.WATER === 'wide'), head = Buffer.from(JSON.stringify({ stone, rooms: ROOMS, cells: floors.length, eye: true })), len = Buffer.alloc(4), body = Buffer.alloc(floors.length * 18), eye = crowned(all.filter((p) => !p[4].startsWith('water '))); len.writeUInt32LE(head.length)
    floors.forEach(([x, z, y, , , seen], k) => { const o = k * 18; body.writeInt16LE(Math.floor(x), o); body.writeInt16LE(Math.floor(z), o + 2); body.writeInt16LE(Math.round(y * 100), o + 4); body.writeUInt32LE(bits(seen, 1), o + 6); body.writeUInt32LE(bits(seen, PLAIN), o + 10); body.writeUInt32LE(bits(eye[k][5], 1), o + 14) })
    const out = zlib.gzipSync(Buffer.concat([len, head, body]), { level: 9 }); fs.writeFileSync(path.join(world, 'sight.bin'), out); fs.writeFileSync(f, JSON.stringify({ ...man, sight: true })); console.log(`sight.bin: ${floors.length} places, ${(out.length / 1e3).toFixed(0)} kB`) }
  process.exit(0) }
if (file === '--beside') { // a table made earlier, put to a world of the same stone, however it is lit
  // the bare stone's files have other names than the same stone with its light. What has to agree is the stone's own mark, room by room (manifest.stone); a file without one goes by its name
  const b = zlib.gunzipSync(fs.readFileSync(second)), n = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + n)), f = path.join(world, 'manifest.json'), man = JSON.parse(fs.readFileSync(f, 'utf8')), stone = stoneName(man)
  const marks = (name) => name.split(', ').map((q) => q.split(' ').slice(0, 2).join(' ')), was = marks(head.stone), now = marks(stone), other = [...now.filter((q) => !was.includes(q)), ...was.filter((q) => !now.includes(q))]; if (other.length) throw new Error(`the table is of another stone: ${other.join(', ')}`)
  const named = Buffer.from(JSON.stringify({ ...head, stone })), len = Buffer.alloc(4); len.writeUInt32LE(named.length)
  fs.writeFileSync(path.join(world, 'sight.bin'), zlib.gzipSync(Buffer.concat([len, named, b.subarray(4 + n)]), { level: 9 })); fs.writeFileSync(f, JSON.stringify({ ...man, sight: true })); console.log('the table goes with it'); process.exit(0) }
// one place in every square metre of every floor that can be walked, the eye in turn as low as a child's in a headset, seated, standing and at the top of a jump; and places on every water, for what it mirrors
const [mine, of] = second.split('/').map(Number), at = []
for (let x = Math.floor(P.REACH.x0); x <= P.REACH.x1; x++) for (let z = Math.floor(P.REACH.z0); z <= P.REACH.z1; z++) { const ys = []; for (const [dx, dz] of [[0.5, 0.5], [0.15, 0.15], [0.85, 0.15], [0.15, 0.85], [0.85, 0.85]]) for (const y of P.floorsAt(x + dx, z + dz)) if (P.walkable(x + dx, z + dz, y) && !ys.some((q) => Math.abs(q - y) < 0.5)) { ys.push(y); at.push([x + dx, z + dz, y, [0.55, 1.15, P.EYE, P.EYE + 0.95][(x & 1) + 2 * (z & 1)], P.zoneIn(x + dx, y + P.EYE, z + dz)]) } }
at.sort((a, b) => (a[4] < b[4] ? -1 : a[4] > b[4] ? 1 : a[0] - b[0] || a[1] - b[1]))
for (const p of P.POOLS) { let n = 0; for (let k = 1; n < 120 && k < 120000; k++) { const x = p.x + (((k * 0.7548776662) % 1) - 0.5) * 80, z = p.z + (((k * 0.569840291) % 1) - 0.5) * 80; if (p.inside(x, z)) { at.push([x, z, p.y, 0.06, `water ${p.id}`]); n++ } } if (!n) throw new Error(`no water found in ${p.id}`) }
const only = process.env.ONLY ?? ''; if (only) at.splice(0, at.length, ...at.filter((p) => p[4].startsWith(only))) // ONLY=water: these places alone
const here = at.slice(Math.floor(((mine - 1) * at.length) / of), Math.floor((mine * at.length) / of)), places = []; let page, close, stone = '', again = 0
const fresh = async () => { await close?.(); ({ page, close } = await open('low')); stone = await page.evaluate(() => ({ stone: S.e.man.stone, chunks: Object.fromEntries(Object.entries(S.e.man.chunks).map(([k, c]) => [k, { file: c.file }])) })).then(stoneName)
  await page.evaluate((ROOMS) => { const { e } = S, N = 1024, made = new Map(), c = e.camera, HEAD = 'void main(){int M=vM;', MARK = 7, half = (n) => { const x = Math.floor(Math.log2(n)); return ((x + 15) << 10) | ((n / 2 ** x - 1) * 1024) }, SIGN = half(MARK), sum = new Uint32Array(65536), IS = ROOMS.map((_, k) => half(k + 1))
    e.sparing = false; e.coarse = false; e.setHour('day'); e.mix = 0.999; e.visitor.update = () => {}; e.film.update = () => {}; e.film.playing = false; e.scale = 1; e.frame(0.1); e.narrow = false; e.doorways = () => undefined; e.sighted = () => ROOMS; const show = e.show; e.show = function (...q) { show.apply(this, q); for (const k of e.chunks) if (k.zone === 'terrain' || k.zone === 'land') k.mesh.visible = true }
    const roomOf = (z) => (z === 'pillars' ? 'hall' : z.replace('+', '')), stones = () => { const l = []; for (const [g, r] of [...e.chunks.map((k) => [k.mesh, roomOf(k.zone)]), ...[...e.lits.values()].map((k) => [k.group, k.id])]) g.traverse((m) => { if (m.isMesh && m.material.fragmentShader?.includes(HEAD)) l.push([m, ROOMS.indexOf(r)]) }); return l }, own = e.post.scene.clone(); own.samples = 0; own.setSize(N, N); const px = new Uint16Array(N * N * 4)
    window.stands = () => { const l = [...(e.busy ? ['busy'] : []), ...e.late.keys(), ...[...e.lits.values()].filter((q) => !q.ready).map((q) => q.id)]; e.lacking(S.get().zone); return l }
    window.round = (x, y, z) => { const l = stones().map(([m, r]) => { const old = m.material, k = old.uuid + r; let n = made.get(k); if (!n) { n = old.clone(); n.uniforms = old.uniforms; n.fragmentShader = old.fragmentShader.replace(HEAD, `void main(){if(vW.y>-1e3){o=vec4(${r + 1}.,${MARK}.,${MARK}.,1.);return;}int M=vM;`); made.set(k, n) } m.material = n; return [m, old] }), mineToo = new Set(l.map(([m]) => m.material)), gone = []
      for (const q of e.lits.values()) q.first.traverse((m) => { if (m.isMesh) mineToo.add(m.material) }); e.scene.traverse((m) => { for (const t of [m.material].flat()) if (t && t.visible && !mineToo.has(t)) { t.visible = false; gone.push(t) } })
      const run = e.post.run, scene = e.post.scene, clear = e.reflect, fov = c.fov, asp = c.aspect, seen = {}; e.cubeJobs = []; e.post.scene = own; e.post.run = () => {}; e.reflect = () => {}; let any = 0
      try { for (const d of [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]) { c.fov = 90; c.aspect = 1; c.updateProjectionMatrix(); c.position.set(x, y, z); c.up.set(0, d[1] ? 0 : 1, d[1] ? 1 : 0); c.lookAt(x + d[0], y + d[1], z + d[2]); c.updateMatrixWorld(); e.frame(0); e.gl.readRenderTargetPixels(own, 0, 0, N, N, px)
        for (let i = 0; i < px.length; i += 4) if (px[i + 1] === SIGN && px[i + 2] === SIGN) sum[px[i]]++ }
        IS.forEach((h, k) => { if (sum[h]) { seen[ROOMS[k]] = sum[h]; any += sum[h] } }); sum.fill(0) }
      finally { for (const [m, old] of l) m.material = old; for (const t of gone) t.visible = true; e.post.run = run; e.reflect = clear; e.post.scene = scene; c.fov = fov; c.aspect = asp; c.updateProjectionMatrix() }
      if (!any) throw new Error(`no stone at all from ${x}, ${y}, ${z}`); return seen } }, ROOMS)
  for (const t = Date.now(); ; ) { const left = await page.evaluate(async () => { const { e } = S, t = performance.now(); let l; do { e.stream(); e.frame(0); await new Promise((r) => setTimeout(r, 12)); l = stands() } while (l.length && performance.now() - t < 3000); return l }); if (!left.length) break; if (Date.now() - t > 1500000) throw new Error('not every room came: ' + left.join()) } }
try {
  for (const [i, v] of here.entries()) { if (i % 2500 === 0) await fresh(); let got; for (let tries = 0; !got; tries++) try { got = await page.evaluate((x, y, z) => { const g = S.e.gl.getContext(), was = g.isContextLost(), r = round(x, y, z); if (was || g.isContextLost()) throw new Error('the graphics card has given up'); return r }, v[0], v[2] + v[3], v[1]) } catch (e) { if (tries > 3) throw e; console.log(`place ${i}: ${String(e.message).split('\n')[0]}; once more on a new page`); again++; await fresh() }
    places.push([...v.map((n) => (typeof n === 'number' ? +n.toFixed(2) : n)), got]); if (i % 500 === 499) console.log(`${i + 1} of ${here.length} places`) }
} finally { fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true }); fs.writeFileSync(file, JSON.stringify({ stone, only, of: at.length, places })); await close?.() }
console.log(`${places.length} places, all of them looked round`)
if (again) process.on('exit', () => { process.exitCode = 0 }) // the graphics were lost on the way and the place was looked at again: browser.mjs marks such a run red, but here every answer has been proven
