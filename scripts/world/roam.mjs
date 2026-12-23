/**
 * The robot that tries to get stuck. It walks, runs, jumps, climbs, swims and falls through the museum with the same body
 * and the same stone as a visitor, and names every place that would trap one.
 *   npx tsx scripts/world/roam.mjs [walks, default 1600] [--seed n] [--map] [--plain]
 * --plain: on the plan in plain volumes (plain.ts), before it is carved.
 * 1. The map: wherever the plan says there is floor, on every level, there is floor, at that height, with room to stand.
 * 2. Roaming: seeded random walks from every room and from up on the mountain. Nobody may fall through, leave the
 *    world, be wedged so that no direction helps, or be in water they cannot climb out of.
 * 3. The stairs: every turning stair of the plan, up and down again, the way a click on the floor leads.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { plain } from './plain.ts'
import { Collider, openCollider } from '../../src/stone/world/collide.ts'
import { Body, STEP, TALL, WIDE } from '../../src/stone/world/body.ts'
import * as P from '../../src/stone/world/plan.ts'
import { standing } from '../../src/stone/content/fit.ts'
import { bundledContent } from '../../src/stone/content/seed.ts'
import { Stroll, Way } from '../../src/stone/world/way.ts'
const PLAIN = process.argv.includes('--plain') || workerData?.plain, cut = () => { const p = plain({ leaf: 0.1 }).pos, s = new Float32Array(new SharedArrayBuffer(p.byteLength)); s.set(p); return s }, rough = PLAIN ? (workerData?.plain ?? cut()) : null
const c = rough ? new Collider(new MeshBVH(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(rough), 3)))) : await openCollider(fs.readFileSync(path.resolve(import.meta.dirname, '../../public/world/touch.bin')).buffer)
c.posts = standing(bundledContent().pieces)
const at = (p) => [p.x, p.y, p.z].map((v) => +v.toFixed(1)).join(',')
const STARTS = [...P.ZONES.map((z) => [z.arrive[0], P.groundY(z.arrive[0], z.arrive[1], z.floor), z.arrive[1]]), [0, 47, -188], [-60, 40, 30], [70, 40, -60], [0, 20, -83], [-62, 25, -8], [0, P.WELL.water - 2, P.WELL.zc], [3, -2, P.MONO.z - 18], [18, -2, P.MONO.z], [60, 30, 60], [-13, -9, P.WELL.zc]]

/** Niches, bays and alcoves are cut into the rock round a room, the deepest (behind the Colossus) six metres. */
const HEWN = 6.2

function walk(seed) {
  let s = seed * 48271 % 2147483647 || 1; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, b = new Body(c), S = STARTS[seed % STARTS.length], sky = S[1] > 14 && !P.LEVELS.includes(S[1])
  b.place(S[0], sky ? P.mountainY(S[0], S[2]) + 0.5 : S[1], S[2]); const count = {}; b.tell = (m) => { count[m.k] = (count[m.k] ?? 0) + 1 }
  const bad = [], zones = new Set(); let a = rnd() * 6.283, left = 0, jump = 0, ask = { x: 0, z: 0, run: false, jump: false, down: false, pitch: 0 }, wetFor = 0, tried = 0, hx = b.p.x, hy = b.p.y, hz = b.p.z
  for (let t = 0; t < 90; t += 1 / 30) {
    if ((left -= 1 / 30) <= 0) { left = 0.6 + rnd() * 5; a = b.jammed > 0.3 ? rnd() * 6.283 : a + (rnd() - 0.5) * 2.4; ask = { x: Math.sin(a), z: -Math.cos(a), run: rnd() < 0.4, jump: false, down: rnd() < 0.15, pitch: (rnd() - 0.6) * 1.6 } }
    jump = jump > 0 ? jump - 1 : rnd() < 0.03 ? 4 : 0; ask.jump = jump > 0
    const px = at(b.p); if (process.env.TRACE && Math.round(t * 30) % 15 === 0) console.log(t.toFixed(1), px, b.onFloor ? 'floor' : 'air', b.climb >= 0 ? 'climb' : '', b.wet); b.step(1 / 30, ask); b.fell = 0; if (b.lost) { bad.push(['fell out of the world', at(b.lostAt) + ' from ' + px]); break } zones.add(P.zoneIn(b.p.x, b.p.y + P.EYE, b.p.z))
    const { p } = b
    if (p.y < -21 || !Number.isFinite(p.y)) { bad.push(['fell through', at(b.safePlace)]); break }
    // under the mountain's skin, with stone overhead, but in no room
    if (b.onFloor && Math.abs(p.x) < 145 && p.z < 130 && p.y < P.mountainY(p.x, p.z) - 3 && P.MUSEUM.spaces.every((s) => !s.out.holds(p.x, p.z, -HEWN)) && c.floor(p.x, 150, p.z, 200) > p.y + 1) { bad.push(['inside the rock', at(p)]); break }
    wetFor = b.wet === 'swim' || b.wet === 'under' ? wetFor + 1 / 30 : 0
    if (Math.hypot(p.x - hx, p.y - hy, p.z - hz) > 0.8) { hx = p.x; hy = p.y; hz = p.z; tried = 0 } else if ((tried += 1 / 30) > 14) { // no way out in any direction?
      const keep = p.clone(); let out = 0
      for (let k = 0; k < 16 && !out; k++) for (const j of [false, true]) { const q = new Body(c); q.place(keep.x, keep.y, keep.z); q.p.copy(keep); for (let i = 0; i < 90; i++) q.step(1 / 30, { x: Math.sin(k * 0.3927), z: -Math.cos(k * 0.3927), run: false, jump: j && i % 24 < 6, down: false, pitch: 0 }); if (q.p.distanceTo(keep) > 1.2) out++ }
      if (!out) { bad.push(['stuck', at(keep)]); break } tried = 0 }
  }
  for (const q of bad) q[1] += ` (walk ${seed})`
  return { bad, zones: [...zones], count, wetFor, end: at(b.p) }
}
/** From anywhere in the water, a swimmer who makes for the steps gets out. */
function ashore() {
  const bad = []; let n = 0
  for (const w of P.POOLS.slice(0, 2)) for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
    const x = w.x + (i / 6) * (w.half - 0.6), z = w.z + (j / 6) * (w.half - 0.6); if (!w.inside(x, z) || (w.id === 'pool' && Math.abs(x) < 3.1 && z > P.WELL_STAIR.z1 - 2.3)) continue; n++
    const b = new Body(c); b.place(x, w.y - 1.5, z); let ok = false, held = 0, round = 0
    for (let t = 0; t < 40 && !ok; t += 1 / 30) { const goal = w.id === 'pool' ? [0, P.WELL_STAIR.z1 + (Math.abs(b.p.x) < 1.8 ? 6 : -1.2)] : [Math.abs(x) > Math.abs(z - w.z) ? Math.sign(x || 1) * 24 : x, Math.abs(x) > Math.abs(z - w.z) ? z : w.z + Math.sign(z - w.z || 1) * 24], dx = goal[0] - b.p.x, dz = goal[1] - b.p.z, l = Math.hypot(dx, dz) || 1, was = b.p.clone(), aside = round > 0; b.step(1 / 30, { x: aside ? dz / l : dx / l, z: aside ? -dx / l : dz / l, run: true, jump: b.wet === 'under', down: false, pitch: 0 }); ok = b.wet === 'dry' && b.onFloor; held = b.p.distanceTo(was) < 0.01 ? held + 1 : 0; round--; if (held > 20) { round = 24; held = 0 } } // against a pier one swims round it
    if (!ok) bad.push([w.id + ': cannot get out from', [x, w.y, z].map((v) => v.toFixed(1)).join(',') + ' ends ' + at(b.p) + ' ' + b.wet])
  }
  return { bad, n }
}
function map() {
  let n = 0; const bad = new Map(), note = (k, x, y, z) => { const e = bad.get(k) ?? { n: 0, eg: [] }; e.n++; if (e.eg.length < 6) e.eg.push([x, y, z].map((v) => +v.toFixed(1)).join(',')); bad.set(k, e) }
  // counted from the same corner whatever the plan, so that two runs can be compared
  const S = 0.35, from = (v, o) => o + S * Math.floor((v - o) / S)
  for (let x = from(P.REACH.x0, -120); x <= P.REACH.x1; x += S) for (let z = from(P.REACH.z0, -171); z <= P.REACH.z1; z += S) for (const g of P.floorsAt(x, z, c.posts)) { n++; const f = c.floor(x, g + 1.4, z, 3), zone = P.zoneAt(x, z, g + 1)
    if (f === -Infinity) note(`${zone}: no floor`, x, g, z); else if (Math.abs(f - g) > 0.32) note(`${zone}: floor ${f > g ? 'higher' : 'lower'} than the plan`, x, f, z); else if (!c.free(x, f, z, STEP, TALL, WIDE * 0.8)) note(`${zone}: no room to stand`, x, f, z) }
  return { n, bad: [...bad].map(([k, e]) => [`${k} at ${e.n} places`, e.eg.join(' | ')]) }
}
function stairs() {
  const way = new Way(c), bad = []; let n = 0
  for (const s of P.MUSEUM.stairs) for (const line of [s.path, [...s.path].reverse()]) {
    const a = line[0], z = line[line.length - 1], b = new Body(c); b.place(a.x, a.y, a.z); n++; const r = way.find({ x: b.p.x, y: b.p.y, z: b.p.z }, z); let is = r?.whole ? 'go' : 'no way'
    if (is === 'go') { const w = new Stroll(r.path, b.p); for (let t = 0; t < 400 && is === 'go'; t += 1 / 30) { const ask = { x: 0, z: 0, run: false, jump: false, down: false, pitch: 0 }; is = w.step(b, 1 / 30, ask); if (is === 'go') b.step(1 / 30, ask) } }
    if (is !== 'there' || Math.abs(b.p.y - z.y) > 0.5) bad.push([`stair ${s.id}: ${is}`, at(b.p)])
  }
  return { bad, n }
}
if (!isMainThread) { const r = []; for (const j of workerData.jobs) r.push(j === 'map' ? { map: map() } : j === 'ashore' ? { ashore: ashore() } : j === 'stairs' ? { stairs: stairs() } : walk(j)); parentPort.postMessage(r) } else {
  const args = process.argv.slice(2).filter((a) => a !== '--plain'), si = args.indexOf('--seed'), seed0 = si >= 0 ? +args.splice(si, 2)[1] : 1, N = args.includes('--map') ? 0 : +(args[0] ?? 1600), threads = Math.max(2, Math.min(7, os.availableParallelism() - 2)), t0 = Date.now()
  const jobs = [...Array(threads)].map(() => []); jobs[0].push('map'); jobs[1].push('ashore', 'stairs'); for (let k = 0; k < N; k++) jobs[k % threads].push(seed0 + k)
  const all = (await Promise.all(jobs.map((j) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { jobs: j, plain: rough }, execArgv: process.execArgv }); w.on('message', ok); w.on('error', no) })))).flat()
  const m = all.find((r) => r.map).map, s = all.find((r) => r.ashore).ashore, up = all.find((r) => r.stairs).stairs, w = all.filter((r) => r.count), sum = {}, z = {}, tally = new Map(); for (const r of w) { for (const [k, n] of Object.entries(r.count)) sum[k] = (sum[k] ?? 0) + n; for (const q of r.zones) z[q] = (z[q] ?? 0) + 1; for (const [k, p] of r.bad) tally.set(k, [...(tally.get(k) ?? []), p]) }
  console.log(`map: ${m.n} places the plan calls floor`); for (const [k, e] of m.bad) console.log('  ', k, '  e.g.', e)
  console.log(`water: ${s.n} places to swim from, ${s.bad.length} without a way out`); for (const [k, e] of s.bad.slice(0, 8)) console.log('  ', k, e)
  console.log(`stairs: ${up.n} ways up and down, ${up.bad.length} not walked to the end`); for (const [k, e] of up.bad) console.log('  ', k, e)
  console.log(`roaming: ${w.length} walks, ${Math.round(w.length * 1.5)} minutes`, JSON.stringify(sum), JSON.stringify(z)); for (const [k, p] of tally) console.log('  ', k, p.length, 'times  e.g.', p.slice(0, 14).join(' | '))
  console.log(((Date.now() - t0) / 1000).toFixed(1) + ' s'); process.exitCode = tally.size || s.bad.length || up.bad.length ? 1 : 0
}
