/**
 * The robot that tries to get stuck. It walks, runs, jumps, climbs, swims and falls through the museum with the same body
 * and the same stone as a visitor, and names every place that would trap one.
 *   npx tsx scripts/world/roam.mjs [walks, default 1600] [--seed n] [--map] [--plain] [--swims n]
 * --plain: on the plan in plain volumes (plain.ts), before it is carved.
 * --swims n: that many swims more, all along the rim of the deep water in the Descent, always pushing at its walls, its shelf and what stands in it.
 * 1. The map: wherever the plan says there is floor, on every level, there is floor, at that height, with room to stand.
 * 2. Roaming: seeded random walks from every room and from up on the mountain. Nobody may fall through, leave the
 *    world, be wedged so that no direction helps, or be in water they cannot climb out of.
 * 3. The stairs: every turning stair of the plan, up and down again, the way a click on the floor leads; the main flight of the Descent and every
 *    crossing stair on its faces, both ways; and the dive from the ledge, which has to end in deep water.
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
import { BENCHED } from '../../src/stone/world/north.ts'
import { outline } from '../../src/stone/world/outline.ts'
import { Stroll, Way } from '../../src/stone/world/way.ts'
const PLAIN = process.argv.includes('--plain') || workerData?.plain, cut = () => { const p = plain({ leaf: 0.1 }).pos, s = new Float32Array(new SharedArrayBuffer(p.byteLength)); s.set(p); return s }, rough = PLAIN ? (workerData?.plain ?? cut()) : null
const c = rough ? new Collider(new MeshBVH(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(rough), 3)))) : await openCollider(fs.readFileSync(path.resolve(import.meta.dirname, '../../public/world/touch.bin')).buffer)
c.posts = standing(bundledContent().pieces)
const at = (p) => [p.x, p.y, p.z].map((v) => +v.toFixed(1)).join(',')
const STARTS = [...P.ZONES.map((z) => [z.arrive[0], P.groundY(z.arrive[0], z.arrive[1], z.floor), z.arrive[1]]), [0, 47, -188], [-60, 40, 30], [70, 40, -60], [0, 20, -83], [-62, 25, -8], [0, P.WELL.water - 2, P.WELL.zc], [3, -2, P.MONO.z - 18], [18, -2, P.MONO.z], [60, 30, 60], ...[0, 1, 2, 3, 4].map((t) => P.CROSSINGS.filter((q) => q.tier === t)[3 + 5 * t % 9]).flatMap((q) => [1, 0.7, 1.4].map((d) => [q.lip[0][0] - d * q.out[0], q.y0, q.lip[0][1] - d * q.out[1]]).filter((s) => P.walkable(s[0], s[2], s[1])).slice(0, 1)), [0, P.FALL.ledgeY, P.FALL.z + 1]]

/** Niches, bays and alcoves are cut into the rock round a room, the deepest (behind the Colossus) six metres. */
const HEWN = 6.2
/** The benches high in the open courts' walls, whose rough backs go up to a metre further in. */
const BENCHES = BENCHED.map((b) => outline({ k: 'poly', p: b.p }))

/** The plan's skin, the lowest within a stride: on the cliffs it falls three metres in one, and the weathered stone may stand that much further in. */
const lowest = (x, z) => Math.min(...[[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].map(([a, b]) => P.mountainY(x + a, z + b)))
function walk(seed) {
  let s = seed * 48271 % 2147483647 || 1; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, b = new Body(c), S = STARTS[seed % STARTS.length], sky = S[1] > 14 && !P.LEVELS.includes(S[1])
  b.place(S[0], sky ? P.mountainY(S[0], S[2]) + 0.5 : S[1], S[2]); const count = {}; b.tell = (m) => { count[m.k] = (count[m.k] ?? 0) + 1 }
  const bad = [], zones = new Set(); let a = rnd() * 6.283, left = 0, jump = 0, ask = { x: 0, z: 0, run: false, jump: false, down: false, pitch: 0 }, wetFor = 0, tried = 0, hx = b.p.x, hy = b.p.y, hz = b.p.z
  for (let t = 0; t < 90; t += 1 / 30) {
    if ((left -= 1 / 30) <= 0) { left = 0.6 + rnd() * 5; a = b.jammed > 0.3 ? rnd() * 6.283 : a + (rnd() - 0.5) * 2.4; ask = { x: Math.sin(a), z: -Math.cos(a), run: rnd() < 0.4, jump: false, down: rnd() < 0.15, pitch: (rnd() - 0.6) * 1.6 } }
    jump = jump > 0 ? jump - 1 : rnd() < 0.03 ? 4 : 0; ask.jump = jump > 0
    const px = at(b.p); if (process.env.TRACE && Math.round(t * 30) % 15 === 0) console.log(t.toFixed(1), px, b.onFloor ? 'floor' : 'air', b.climb >= 0 ? 'climb' : '', b.wet); b.step(1 / 30, ask); b.fell = 0; if (b.lost) { bad.push(['fell out of the world', at(b.lostAt) + ' from ' + px]); break } zones.add(P.zoneIn(b.p.x, b.p.y + P.EYE, b.p.z))
    const { p } = b
    if (p.y < -21 || !Number.isFinite(p.y)) { bad.push(['fell through', at(b.safePlace) + ' from ' + px]); break }
    // under the mountain's skin, with stone overhead, but in no room
    if (b.onFloor && Math.abs(p.x) < 145 && p.z < 130 && p.y < lowest(p.x, p.z) - 3 && P.MUSEUM.spaces.every((s) => !s.out.holds(p.x, p.z, -HEWN)) && !BENCHES.some((o) => o.holds(p.x, p.z, -1)) && c.floor(p.x, 150, p.z, 200) > p.y + 1) { bad.push(['inside the rock', at(p)]); break }
    wetFor = b.wet === 'swim' || b.wet === 'under' ? wetFor + 1 / 30 : 0
    if (Math.hypot(p.x - hx, p.y - hy, p.z - hz) > 0.8) { hx = p.x; hy = p.y; hz = p.z; tried = 0 } else if ((tried += 1 / 30) > 14) { // no way out in any direction?
      const keep = p.clone(); let out = 0
      for (let k = 0; k < 16 && !out; k++) for (const j of [false, true]) { const q = new Body(c); q.place(keep.x, keep.y, keep.z); q.p.copy(keep); for (let i = 0; i < 90; i++) q.step(1 / 30, { x: Math.sin(k * 0.3927), z: -Math.cos(k * 0.3927), run: false, jump: j && i % 24 < 6, down: false, pitch: 0 }); if (q.p.distanceTo(keep) > 1.2) out++ }
      if (!out) { bad.push(['stuck', at(keep)]); break } tried = 0 }
  }
  if (b.freed) { count.freed = b.freed; console.log(`   walk ${seed}: helped out of a trap ${b.freed} times`) }
  for (const q of bad) q[1] += ` (walk ${seed})`
  return { bad, zones: [...zones], count, wetFor, end: at(b.p) }
}
/** From anywhere in the water, a swimmer who makes for the nearest way out gets out: in the pool the foot of a stair, elsewhere the bank. */
/** A swim along the rim of the deep water: a minute of pushing outwards and along, up and down, at the walls, the edge of the shelf, the foot of the stair. Nobody may come out behind the stone. */
function swim(seed) {
  let s = seed * 69621 % 2147483647 || 1; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, W = P.WELL, [deep, lane] = [P.DEEP, P.LANE].map(outline), into = (x, z) => Math.max(deep.depth(x, z), lane.depth(x, z)), stair = (x, z, by) => Math.abs(x) < W.stair + by && z > P.WELL_STAIR.z1 - by, b = new Body(c), count = {}, bad = [], zones = new Set(['stepwell'])
  for (let k = 0; k < 5; k++) rnd()
  // outwards from the middle to the edge, at an angle of its own for every swim, and back by an arm's length or two
  const a0 = (seed * 2.399963) % 6.283185; let r = 0; while (into(Math.sin(a0) * r, W.zc - Math.cos(a0) * r) > 0) r += 0.02; r = Math.max(0, r - 0.4 - rnd() * 1.4); while (r > 0 && (stair(Math.sin(a0) * r, W.zc - Math.cos(a0) * r, 0.7) || into(Math.sin(a0) * r, W.zc - Math.cos(a0) * r) < WIDE + 0.08)) r -= 0.02 /* clear of the walls, and of the great stair, which stands in the water with its foot */; b.tell = (m) => { count[m.k] = (count[m.k] ?? 0) + 1 }
  b.place(Math.sin(a0) * r, W.bed, W.zc - Math.cos(a0) * r); b.p.y = W.bed + 0.1 + rnd() * (W.water - W.bed - 1.6); let left = 0, jump = 0, ask, start = at(b.p)
  for (let t = 0; t < 60; t += 1 / 30) {
    if ((left -= 1 / 30) <= 0) { left = 0.4 + rnd() * 3; const out = Math.atan2(b.p.x, W.zc - b.p.z), a = out + (rnd() < 0.8 ? (rnd() - 0.5) * 2.6 : rnd() * 6.283); ask = { x: Math.sin(a), z: -Math.cos(a), run: rnd() < 0.7, jump: false, down: rnd() < 0.2, pitch: (rnd() - 0.5) * 2.4 }; jump = rnd() < 0.25 ? 30 * rnd() * 2 : 0 }
    ask.jump = jump-- > 0; const was = at(b.p); b.step(1 / 30, ask); b.fell = 0; const { p } = b
    if (process.env.TRACE) console.log('swim', seed, t.toFixed(2), was, b.climb >= 0 ? 'climb' : '', b.wet)
    if (b.lost || p.y < W.bed - 0.4 || !Number.isFinite(p.y)) { bad.push(['swam through the bed', `${at(b.lost ? b.lostAt : p)} from ${was}, begun at ${start}`]); break }
    if (b.climb < 0 /* who pulls up over the edge passes it */ && p.y < W.shelf - 0.35 && Math.hypot(p.x, p.z - W.zc) < 24 && (into(p.x, p.z) < -0.15 || stair(p.x, p.z, -0.15))) { bad.push(['swam behind the wall of the pool', `${at(p)} from ${was}, begun at ${start}`]); break }
    if (Math.hypot(p.x, p.z - W.zc) > 16) break // ashore and gone
  }
  for (const q of bad) q[1] += ` (swim ${seed})`
  return { bad, zones: [...zones], count, wetFor: 0, end: at(b.p), swim: true }
}
function ashore() {
  const bad = []; let n = 0
  const feet = [[0, P.WELL_STAIR.z1 + 6], ...P.CROSSINGS.filter((q) => q.tier === P.WELL.tiers - 1).map((q) => [q.q[0], q.q[1], q.p[0], q.p[1]])]
  for (const w of P.POOLS) { const wide = w.half, S = Math.max(0.5, wide / 9), from = w.y - 1.5
    for (let x = w.x - wide + 0.3; x <= w.x + wide; x += S) for (let z = w.z - wide + 0.3; z <= w.z + wide; z += S) {
      if (!w.inside(x, z) || P.groundY(x, z, w.y) > w.y - 0.3 /* the body of a stair */) continue; const b = new Body(c); b.place(x, Math.max(from, w.bed + 0.1), z); if (!w.inside(b.p.x, b.p.z) || !c.free(b.p.x, b.p.y, b.p.z, STEP, TALL, WIDE)) continue; n++
      // the nearest bank: straight out where the water ends first
      let bank = null; for (let k = 0; k < 24 && w.id !== 'pool'; k++) { const a = (k * Math.PI) / 12; for (let r = 0.2; r < 40; r += 0.2) if (!w.inside(x + Math.sin(a) * r, z - Math.cos(a) * r)) { if (P.walkable(x + Math.sin(a) * (r + 0.8), z - Math.cos(a) * (r + 0.8), P.groundY(x + Math.sin(a) * (r + 0.8), z - Math.cos(a) * (r + 0.8), w.y)) && (!bank || r < bank[2])) bank = [x + Math.sin(a) * (r + 1.2), z - Math.cos(a) * (r + 1.2), r]; break } }
      const goals = w.id === 'pool' ? [...feet].sort((p, q) => Math.hypot(p[0] - x, p[1] - z) - Math.hypot(q[0] - x, q[1] - z)).slice(0, 5) : [bank ?? [w.x + 40, w.z]], tries = goals.length * 2
      let ok = false, held = 0, round = 0, on = false, side = 1, was0 = -1, g = goals[0]
      for (let t = 0; t < 20 * tries && !ok; t += 1 / 30) { const turn = Math.floor(t / 20); if (turn !== was0) { was0 = turn; g = goals[turn % goals.length]; on = false } if (g.length === 4 && Math.hypot(b.p.x - g[0], b.p.z - g[1]) < 0.5) on = true; const goal = on ? [g[2], g[3]] : g, dx = goal[0] - b.p.x, dz = goal[1] - b.p.z, l = Math.hypot(dx, dz) || 1, was = b.p.clone(), aside = round > 0; b.step(1 / 30, { x: aside ? (side * dz) / l : dx / l, z: aside ? (-side * dx) / l : dz / l, run: true, jump: b.wet === 'under', down: false, pitch: 0 }); ok = b.wet === 'dry' && b.onFloor; held = b.p.distanceTo(was) < 0.01 ? held + 1 : 0; round--; if (held > 20) { round = 24; held = 0; side = -side } } // against a pier one swims round it
      if (!ok) bad.push([w.id + ': cannot get out from', [x, w.y, z].map((v) => v.toFixed(1)).join(',') + ' ends ' + at(b.p) + ' ' + b.wet])
    } }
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
  // straight up and down the well, without the finder of ways: every flight, from the middle of its landing to its foot and back
  const go = (from, to, y) => { const b = new Body(c); b.place(...from); n++; for (let t = 0; t < 40; t += 1 / 30) { const dx = to[0] - b.p.x, dz = to[1] - b.p.z, l = Math.hypot(dx, dz); if (l < 0.25) break; b.step(1 / 30, { x: dx / l, z: dz / l, run: false, jump: false, down: false, pitch: 0 }) } return Math.hypot(b.p.x - to[0], b.p.z - to[1]) < 0.3 && Math.abs(b.p.y - y) < 0.4 && !b.lost ? '' : at(b.p) }
  for (const [i, q] of P.CROSSINGS.entries()) { const e = [q.p[0] + (q.q[0] - q.p[0]) * -0.06, q.p[1] + (q.q[1] - q.p[1]) * -0.06], k = 1 + 0.4 / Math.hypot(q.q[0] - q.p[0], q.q[1] - q.p[1]), foot = [q.p[0] + (q.q[0] - q.p[0]) * k, q.p[1] + (q.q[1] - q.p[1]) * k]
    for (const [what, r] of [['down', go([e[0], q.y0, e[1]], foot, q.y1)], ['up', go([foot[0], q.y1, foot[1]], e, q.y0)]]) if (r) bad.push([`crossing ${i} on tier ${q.tier + 1}, ${what}`, `${at({ x: e[0], y: q.y0, z: e[1] })} ends ${r}`]) }
  { const S = P.WELL_STAIR, low = P.groundY(0, S.z1 + 2.4, -13); for (const x of [-1.8, 0, 1.8]) for (const [what, r] of [['down', go([x, 0, S.z0 + 0.6], [x, S.z1 + 2.4], low)], ['up', go([x, low, S.z1 + 2.4], [x, S.z0 + 0.6], 0)]]) if (r) bad.push([`main flight ${what}`, r]) }
  for (const leap of [true, false]) for (const x of [-0.7, 0, 0.7]) { const b = new Body(c); b.place(x, P.FALL.ledgeY, P.FALL.z + P.FALL.ledge); n++; let hurt = 0; for (let t = 0; t < 12 && b.wet === 'dry'; t += 1 / 30) { b.step(1 / 30, { x: 0, z: 1, run: true, jump: leap && b.p.z > P.FALL.z + P.FALL.ledge + P.FALL.tongue - 0.5, down: false, pitch: 0 }); hurt = Math.max(hurt, b.fell) } if (b.wet === 'dry' || hurt) bad.push([`dive from ${x}${leap ? ', with a leap' : ''}`, `${at(b.p)} ${b.wet} struck stone at ${hurt.toFixed(0)} m/s`]) }
  return { bad, n }
}
if (!isMainThread) { const r = []; for (const j of workerData.jobs) r.push(j === 'map' ? { map: map() } : j === 'ashore' ? { ashore: ashore() } : j === 'stairs' ? { stairs: stairs() } : typeof j === 'string' ? swim(+j.slice(4)) : walk(j)); parentPort.postMessage(r) } else {
  const args = process.argv.slice(2).filter((a) => a !== '--plain'), wi = args.indexOf('--swims'), swims = wi >= 0 ? +args.splice(wi, 2)[1] : 0, si = args.indexOf('--seed'), seed0 = si >= 0 ? +args.splice(si, 2)[1] : 1, N = args.includes('--map') ? 0 : +(args[0] ?? 1600), threads = Math.max(2, Math.min(7, os.availableParallelism() - 2)), t0 = Date.now()
  const jobs = [...Array(threads)].map(() => []); jobs[0].push('map'); jobs[1].push('ashore', 'stairs'); for (let k = 0; k < N; k++) jobs[k % threads].push(seed0 + k); for (let k = 0; k < swims; k++) jobs[k % threads].push('swim' + (seed0 + k))
  const all = (await Promise.all(jobs.map((j) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { jobs: j, plain: rough }, execArgv: process.execArgv }); w.on('message', ok); w.on('error', no) })))).flat()
  const m = all.find((r) => r.map).map, s = all.find((r) => r.ashore).ashore, up = all.find((r) => r.stairs).stairs, w = all.filter((r) => r.count && !r.swim), swam = all.filter((r) => r.swim), sum = {}, z = {}, tally = new Map(); for (const r of w) { for (const [k, n] of Object.entries(r.count)) sum[k] = (sum[k] ?? 0) + n; for (const q of r.zones) z[q] = (z[q] ?? 0) + 1; for (const [k, p] of r.bad) tally.set(k, [...(tally.get(k) ?? []), p]) }
  console.log(`map: ${m.n} places the plan calls floor`); for (const [k, e] of m.bad) console.log('  ', k, '  e.g.', e)
  console.log(`water: ${s.n} places to swim from, ${s.bad.length} without a way out`); for (const [k, e] of s.bad.slice(0, 8)) console.log('  ', k, e)
  console.log(`stairs: ${up.n} ways up and down, ${up.bad.length} not walked to the end`); for (const [k, e] of up.bad.slice(0, 40)) console.log('  ', k, e)
  console.log(`roaming: ${w.length} walks, ${Math.round(w.length * 1.5)} minutes`, JSON.stringify(sum), JSON.stringify(z)); for (const [k, p] of tally) console.log('  ', k, p.length, 'times  e.g.', p.slice(0, 14).join(' | '))
  if (swims) { const t = new Map(); for (const r of swam) for (const [k, p] of r.bad) t.set(k, [...(t.get(k) ?? []), p]); console.log(`swimming: ${swam.length} swims along the rim of the Descent, ${swam.filter((r) => r.bad.length).length} came out behind the stone`); for (const [k, p] of t) { console.log('  ', k, p.length, 'times  e.g.', p.slice(0, 20).join(' | ')); tally.set(k, p) } }
  console.log(((Date.now() - t0) / 1000).toFixed(1) + ' s'); process.exitCode = tally.size || s.bad.length || up.bad.length ? 1 : 0
}
