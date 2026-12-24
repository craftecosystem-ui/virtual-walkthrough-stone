/**
 * Which other rooms can be seen at all from each square metre of floor -> public/world/sight.bin. A doorway may lie in the picture and yet behind a wall, a pillar or the
 * turn of a stair; the room behind it is then drawn for nobody. Asked of the graphics card, the answer comes one picture late, so it is worked out here once.
 *   npx tsx scripts/world/sight.mjs            after settle.mjs: it reads the rooms' files as they are shipped
 * From five places over every metre, at the heights of a stooping, a standing and a jumping visitor, looks go out through every opening of plan.ts, eight hundred
 * to each and nine times that with its neighbours'; the same from sixty places on every water, for what its mirror may show. A room is seen if a look ends on its stone or passes through it. What one metre sees, the two metres round it see as well: the answer errs to the side of drawing.
 * Stone is drawn from its front alone, so a look goes through the back of it as the picture does; and from a patch outwards it is the backs that stop it.
 * The same for every patch of the walls (patches.mjs), of the mountain's skin and for every pillar, for places two metres wide: by looks all round, then by looks at
 * points of each that none of them met, with what the places round it see, and with the patches that touch a seen one. A strip behind a lattice or under an eave
 * is still missed that way, so looks go out from every patch as well, and each place they pass at the height of an eye sees it. At the end fresh looks from
 * everywhere ask whether anything seen is missing; what they find is added, and asked again. The mountain's skin is never hidden: it is the dark behind the joints.
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import * as THREE from 'three'
import * as P from '../../src/stone/world/plan.ts'
import { MeshoptDecoder } from 'meshoptimizer'
import { opened } from './patches.mjs'
import { bvhOf } from './rays.mjs'
import { stoneName } from '../../src/stone/engine/sight.ts'

const ROOMS = P.ZONES.map((z) => z.id), bit = Object.fromEntries(ROOMS.map((z, i) => [z, 1 << i])), LOOKS = 160, ROUND = Number(process.env.ROUND ?? 700), AIM = Number(process.env.AIM ?? 10), POINTS = 512, BACK = Number(process.env.BACK ?? 12000), CHECK = Number(process.env.CHECK ?? 1500)
const OUT = path.resolve(process.env.PUBLIC_DIR ?? path.join(import.meta.dirname, '../../public'), 'world')
const SPOTS = [[0, 1.66, 0], [0.42, 1.2, 0.42], [-0.42, 1.66, 0.42], [0.42, 2.6, -0.42], [-0.42, 2, -0.42]]

if (!isMainThread) {
  const { pos, idx, room, patch, patches, cells, pools, seed, places, points, home, back, check, table } = workerData, part = new Int32Array(patch), words = Math.ceil(patches / 32), bvh = bvhOf(new Float32Array(pos), new Uint32Array(idx)), of = new Uint8Array(room), ray = new THREE.Ray(), out = []
  let s = seed; const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff)
  /** Which patches are seen by looks all round, or over a water's face only upwards. */
  const round = (o, n, set, up) => { ray.origin.set(...o); for (let k = 0; k < n; k++) { const u = up ? rnd() ** 2 : 2 * rnd() - 1, a = rnd() * 2 * Math.PI, r = Math.sqrt(1 - u * u); ray.direction.set(r * Math.cos(a), u, r * Math.sin(a)); const h = bvh.raycastFirst(ray, THREE.FrontSide); if (h) { const p = part[h.faceIndex]; if (p >= 0) set[p >> 5] |= 1 << (p & 31) } } }
  /** Looks at points of each patch in question, from any of `eyes`: seen if nothing stands before it. */
  const aim = (eyes, tries, set, may) => { const T = new Float32Array(points), H = new Uint8Array(home); for (let p = 0; p < patches; p++) { if (set[p >> 5] & (1 << (p & 31)) || !(H[p] === 255 || may & (1 << H[p]))) continue
    for (let k = 0; k < tries; k++) { const o = eyes[Math.floor(rnd() * eyes.length)], q = (p * POINTS + Math.floor(rnd() * POINTS)) * 3; ray.origin.set(...o); ray.direction.set(T[q] - o[0], T[q + 1] - o[1], T[q + 2] - o[2]); const d = ray.direction.length(); ray.direction.divideScalar(d); const h = bvh.raycastFirst(ray, THREE.FrontSide); if (!h || h.distance > d - 0.05 || part[h.faceIndex] === p) { set[p >> 5] |= 1 << (p & 31); break } } } }
  const at = new THREE.Vector3(), known = new Map(), where = ({ x, y, z }) => { const k = (Math.floor(x) + 512) * 1048576 + (Math.floor(z) + 512) * 1024 + Math.floor(y / 1.5) + 64; let v = known.get(k); if (v === undefined) known.set(k, (v = bit[P.zoneIn(x, y, z)] ?? 0)); return v }
  const look = (o, zone, q, b, had) => { let seen = had; for (let k = 0; k < LOOKS && !(seen & bit[q]); k++) {
    ray.origin.set(...o); ray.direction.set(b[0] + rnd() * (b[3] - b[0]) - o[0], b[1] + rnd() * (b[4] - b[1]) - o[1], b[2] + rnd() * (b[5] - b[2]) - o[2]).normalize()
    const h = bvh.raycastFirst(ray, THREE.FrontSide), far = h ? h.distance : 160, end = h ? of[h.faceIndex] : 255; if (h && ROOMS[end] === zone && far < 1.5) continue
    if (end < 255) { seen |= 1 << end; if (ROOMS[end] === zone) continue } // it never left the room
    for (let d = 1; d < far; d += 1.5) { ray.at(d, at); if (at.y > 30 || at.y < -20) break; seen |= where(at) } } return seen }
  // a water mirrors what is seen from its surface, through any opening and over any wall
  /** From points of the patches `back`, half all round and half towards a place somewhere: every place passed at the height of an eye has seen it. */
  const backward = () => { const T = new Float32Array(points), rows = new Uint32Array(table.length * words), near = new Map(); table.forEach(([x, z, y], i) => { const k = x * 4096 + z, l = near.get(k); if (l) l.push([y, i]); else near.set(k, [[y, i]]) })
    for (let p = back[0]; p < back[1]; p++) for (let k = 0; k < BACK; k++) { const q = (p * POINTS + Math.floor(rnd() * POINTS)) * 3; if (T[q] > 9e3) break
      if (k & 1) { const u = 2 * rnd() - 1, a = rnd() * 2 * Math.PI, r = Math.sqrt(1 - u * u); ray.direction.set(r * Math.cos(a), u, r * Math.sin(a)) } else { const [x, z, y] = table[Math.floor(rnd() * table.length)]; ray.direction.set((x + rnd()) * 2 - T[q], y + 1.2 + rnd() * 1.4 - T[q + 1], (z + rnd()) * 2 - T[q + 2]).normalize() }
      ray.origin.set(T[q], T[q + 1], T[q + 2]).addScaledVector(ray.direction, 0.05); const h = bvh.raycastFirst(ray, THREE.BackSide), far = h ? h.distance : 300
      for (let d = 0; d < far; d += 0.8) { ray.at(d, at); if (at.y > 80 || at.y < -30) break; for (const [y, i] of near.get(Math.floor(at.x / 2) * 4096 + Math.floor(at.z / 2)) ?? []) { const up = at.y - y; if (up > 0.6 && up < 3.2) rows[i * words + (p >> 5)] |= 1 << (p & 31) } } }
    return rows }
  /** Fresh looks from anywhere on every metre: how many end on a patch its place would leave out, and on which. */
  const missed = () => { const { rows, list } = check, R = new Uint32Array(rows), found = new Set(); let lost = 0, all = 0
    for (const [x, z, y, row] of list) for (let k = 0; k < CHECK; k++) { const u = 2 * rnd() - 1, a = rnd() * 2 * Math.PI, r = Math.sqrt(1 - u * u); ray.origin.set(x + (rnd() - 0.5) * 0.98, y + 1.2 + rnd() * 1.4, z + (rnd() - 0.5) * 0.98); ray.direction.set(r * Math.cos(a), u, r * Math.sin(a)); all++
      const h = bvh.raycastFirst(ray, THREE.FrontSide), p = h ? part[h.faceIndex] : -1; if (p >= 0 && !(R[row * words + (p >> 5)] & (1 << (p & 31)))) { lost++; found.add(row * patches + p) } }
    return { lost, all, found: [...found] } }
  if (back) parentPort.postMessage(backward()); else if (check) parentPort.postMessage(missed()); else if (places) { for (const { eyes, set, may } of places) aim(eyes, AIM, set, may); parentPort.postMessage(places.map((p) => p.set)) } else if (pools) { const all = pools.map(({ zone, spots }) => { let seen = bit[zone]; for (const o of spots) { for (const [q, b] of Object.entries(P.OPENINGS[zone] ?? {})) seen = look(o, zone, q, b, seen); for (let k = 0; k < 4000; k++) { const u = 1 - rnd() ** 2, a = rnd() * 2 * Math.PI, r = Math.sqrt(1 - u * u); ray.origin.set(...o); ray.direction.set(r * Math.cos(a), u, r * Math.sin(a)); const h = bvh.raycastFirst(ray, THREE.FrontSide); if (h) seen |= 1 << of[h.faceIndex] } } const set = new Uint32Array(words); for (const o of spots) round(o, 10000, set, true); aim(spots, 400, set, -1); return { seen: seen >>> 0, set } }); parentPort.postMessage(all) }
  else {
  const sets = []
  for (const [x, z, y, zone] of cells) {
    const set = new Uint32Array(words); sets.push(set)
    const boxes = P.OPENINGS[zone] ?? {}, ask = P.SEES[zone].filter((q) => boxes[q]), goal = ask.reduce((m, q) => m | bit[q], 0); let seen = 0
    for (const [dx, dy, dz] of SPOTS) { if ((seen & goal) === goal) break
      const o = [x + dx, y + dy, z + dz]; if (P.zoneIn(o[0], o[1], o[2]) !== zone && dx) continue // beyond the wall
      for (const q of ask) seen = look(o, zone, q, boxes[q], seen) }
    for (const [dx, dy, dz] of SPOTS) { const o = [x + dx, y + dy, z + dz]; if (P.zoneIn(o[0], o[1], o[2]) === zone || !dx) round(o, ROUND, set) }
    out.push(seen | bit[zone])
  }
  parentPort.postMessage({ out, sets }) }
} else {
  await MeshoptDecoder.ready
  const t0 = Date.now(), man = JSON.parse(fs.readFileSync(path.join(OUT, 'manifest.json'), 'utf8')), walls = Object.entries(man.chunks).filter(([k]) => k !== 'land' && k !== 'plinth'), files = walls.map(([k, c]) => ({ k, c, ...opened(fs.readFileSync(path.join(OUT, c.file)), c) }))
  files.splice(files.findIndex((f) => f.k === 'terrain'), 1) // it hides nothing, and is never hidden
  const nv = files.reduce((n, f) => n + f.pos.length, 0), ni = files.reduce((n, f) => n + f.lists[0].length, 0), pos = new SharedArrayBuffer(nv * 4), idx = new SharedArrayBuffer(ni * 4), room = new SharedArrayBuffer(ni / 3), patch = new SharedArrayBuffer((ni / 3) * 4), A = new Float32Array(pos), I = new Uint32Array(idx), R = new Uint8Array(room), T = new Int32Array(patch).fill(-1); let a = 0, b = 0
  /** Patches of all rooms, numbered on through the rooms: the box round each in every fineness, and where a room's numbers begin. */
  const boxes = [], first = {}, block = [], points = [], home = [], rnd = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(97)
  /** Points spread over the faces of a patch. */
  const strew = (p, list, t, n) => { const sum = []; let all = 0; for (let f = t; f < t + n; f += 3) { const [a, b, c] = [0, 1, 2].map((k) => list[f + k] * 3), u = [0, 1, 2].map((d) => p[b + d] - p[a + d]), v = [0, 1, 2].map((d) => p[c + d] - p[a + d]); sum.push((all += Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) + 1e-9)) }
    const out = new Float32Array(POINTS * 3); for (let k = 0; k < POINTS; k++) { const w = ((k + rnd()) / POINTS) * all; let lo = 0, hi = sum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (sum[m] < w) lo = m + 1; else hi = m } let i = rnd(), j = rnd(); if (i + j > 1) { i = 1 - i; j = 1 - j } const [a, b, c] = [0, 1, 2].map((q) => list[t + lo * 3 + q] * 3); for (let d = 0; d < 3; d++) out[k * 3 + d] = p[a + d] + (p[b + d] - p[a + d]) * i + (p[c + d] - p[a + d]) * j } return out }
  for (const { k, c, pos: p, lists: [near, far] } of files) { const r = ROOMS.indexOf(k === 'pillars' ? 'hall' : k.replace('+', '')); if (r < 0) throw new Error(`no room called ${k}`)
    A.set(p, a); for (const v of near) I[b++] = v + a / 3; const from = (b - near.length) / 3; R.fill(r, from, b / 3); a += p.length; if (!c.patches) continue; first[k] = boxes.length
    c.patches.forEach((sets, q) => { const base = boxes.length; { let t = c.cells[q][0]; for (const n of sets[0]) { boxes.push([1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); block.push(`${k} ${q}`); home.push(r); points.push(n ? strew(p, near, t, n) : new Float32Array(POINTS * 3).fill(1e4)); t += n } }
      sets.forEach((set, l) => { if (!set) return; const list = l ? far : near; let t = c.cells[q][l * 2]; set.forEach((n, m) => { const x = boxes[base + m]; if (!l) T.fill(base + m, from + t / 3, from + (t + n) / 3); for (const e = t + n; t < e; t++) for (let d = 0; d < 3; d++) { const v = p[list[t] * 3 + d]; if (v < x[d]) x[d] = v; if (v > x[d + 3]) x[d + 3] = v } }) }) }) }
  for (const [id, r] of Object.entries(man.rooms)) if (r.repeats?.length) { first[`${id}'s pillars`] = boxes.length; for (const { wide: w, tall: [y0, y1], standing } of r.repeats) for (const [x, z] of standing) { const s = w * 0.7; boxes.push([x - s, y0, z - s, x + s, y1, z + s]); block.push(`pillar ${x} ${z}`); home.push(ROOMS.indexOf(id)); const q = new Float32Array(POINTS * 3); for (let k = 0; k < POINTS; k++) { const a = k * 2.39996; q.set([x + Math.sin(a) * s, y0 + ((k + 0.5) / POINTS) * (y1 - y0), z + Math.cos(a) * s], k * 3) } points.push(q) } }
  const aims = new SharedArrayBuffer(points.length * POINTS * 12), homes = new SharedArrayBuffer(home.length); points.forEach((q, k) => new Float32Array(aims).set(q, k * POINTS * 3)); new Uint8Array(homes).set(home)
  const kin = boxes.map((x, i) => { const l = []; for (let q = i; q >= 0 && block[q] === block[i]; q--) l.push(q); for (let q = i + 1; block[q] === block[i]; q++) l.push(q); return l.filter((q) => { const y = boxes[q]; return [0, 1, 2].every((d) => x[d] < y[d + 3] + 0.06 && y[d] < x[d + 3] + 0.06) }) })
  const cells = []; for (let x = Math.floor(P.REACH.x0); x <= P.REACH.x1; x++) for (let z = Math.floor(P.REACH.z0); z <= P.REACH.z1; z++) { const ys = new Map(); for (const [dx, dz] of [[0.5, 0.5], [0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]]) for (const y of P.floorsAt(x + dx, z + dz)) { const zone = P.zoneIn(x + dx, y + P.EYE, z + dz); if ((P.OPENINGS[zone] || zone === 'rim') && ![...ys.keys()].some((q) => Math.abs(q - y) < 0.5)) ys.set(y, zone) } for (const [y, zone] of ys) cells.push([x + 0.5, z + 0.5, y, zone]) }
  const n = os.availableParallelism(), size = Math.ceil(cells.length / n / 6), parts = []; for (let k = 0; k < cells.length; k += size) parts.push([k, cells.slice(k, k + size)])
  const seen = new Uint32Array(cells.length), sets = []; let next = 0
  await Promise.all(Array.from({ length: n }, async () => { while (next < parts.length) { const [k, mine] = parts[next++]; await new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { pos, idx, room, patch, patches: boxes.length, cells: mine, points: aims, home: homes, seed: 7919 + k } }); w.once('message', (m) => { seen.set(m.out, k); m.sets.forEach((q, i) => (sets[k + i] = q)); ok() }); w.once('error', no) }) } }))
  const pools = Object.fromEntries(P.POOLS.map((p) => { const spots = []; for (let k = 1; spots.length < 60 && k < 40000; k++) { const x = p.x + (((k * 0.7548776662) % 1) - 0.5) * 80, z = p.z + (((k * 0.569840291) % 1) - 0.5) * 80; if (p.inside(x, z)) spots.push([x, p.y + 0.05, z]) } if (!spots.length) throw new Error(`no water found in ${p.id}`); return [p.id, { zone: P.zoneIn(spots[0][0], p.y + 1, spots[0][2]), spots }] }))
  const water = await new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { pos, idx, room, patch, patches: boxes.length, pools: Object.values(pools), points: aims, home: homes, seed: 31 } }); w.once('message', (m) => ok(Object.fromEntries(Object.keys(pools).map((k, i) => [k, m[i]])))); w.once('error', no) })
  for (const [k, { seen: m }] of Object.entries(water)) console.log(`water ${k} mirrors: ${ROOMS.filter((z) => m & bit[z]).join(', ')}`)
  // what one metre sees, those two metres round it see as well: a sliver behind a pillar is easily missed from one
  const at = new Map(); cells.forEach(([x, z], k) => { const q = Math.floor(x) * 4096 + Math.floor(z); if (!at.has(q)) at.set(q, []); at.get(q).push(k) })
  const wide = cells.map(([x, z, y], k) => { let m = seen[k]; for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) for (const q of at.get((Math.floor(x) + i) * 4096 + Math.floor(z) + j) ?? []) if (Math.abs(cells[q][2] - y) < 1.3) m |= seen[q]; return m >>> 0 })
  /** What the looks all round did not meet is looked at on purpose, from anywhere in the place: a patch far off is a small mark. */
  const aimed = async () => { const eyes = new Map(), may = new Map(); cells.forEach(([x, z, y, zone], k) => { const g = of[k], l = eyes.get(g) ?? []; eyes.set(g, l); may.set(g, zone === 'rim' ? -1 : (may.get(g) ?? 0) | wide[k]); for (const [dx, dy, dz] of SPOTS) if (!dx || P.zoneIn(x + dx, y + dy, z + dz) === zone) l.push([x + dx, y + dy, z + dz]) })
    const size = Math.ceil(places.length / n / 6); let next = 0; await Promise.all(Array.from({ length: n }, async () => { while (next < places.length) { const mine = places.slice(next, (next += size)); await new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { pos, idx, room, patch, patches: boxes.length, points: aims, home: homes, seed: 104729 + next, places: mine.map((g) => ({ eyes: eyes.get(g), set: g.set, may: may.get(g) })) } }); w.once('message', (m) => { m.forEach((s, i) => (mine[i].set = s)); ok() }); w.once('error', no) }) } })) }
  // places two metres wide, each with what is seen from it and from those round it; written as what changes from one to the next
  const words = Math.ceil(boxes.length / 32), group = new Map(), of = cells.map(([x, z, y], k) => { const q = `${Math.floor(x / 2)},${Math.floor(z / 2)}`, l = group.get(q) ?? []; if (!l.length) group.set(q, l); let g = l.find((e) => Math.abs(e.y - y) < 1.3); if (!g) l.push((g = { y, x: Math.floor(x / 2), z: Math.floor(z / 2), set: new Uint32Array(words) })); for (let w = 0; w < words; w++) g.set[w] |= sets[k][w]; return g })
  const places = [...new Set(of)], pop = (w) => { let n = 0; for (let v = w; v; v &= v - 1) n++; return n }, among = async (jobs, done) => { let next = 0; await Promise.all(Array.from({ length: n }, async () => { while (next < jobs.length) { const k = next++; await new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { pos, idx, room, patch, patches: boxes.length, points: aims, home: homes, ...jobs[k] } }); w.once('message', (m) => { done(m); ok() }); w.once('error', no) }) } })) }
  await aimed(); const batch = Math.ceil(boxes.length / n / 6), jobs = []; let more = 0; for (let k = 0; k < boxes.length; k += batch) jobs.push({ seed: 15485863 + k, back: [k, Math.min(boxes.length, k + batch)], table: places.map((g) => [g.x, g.z, g.y]) })
  await among(jobs, (m) => places.forEach((g, i) => { for (let w = 0; w < words; w++) { const now = m[i * words + w]; more += pop(now & ~g.set[w]); g.set[w] |= now } })); console.log(`looks from the patches: ${more} sights more, ${(more / places.length).toFixed(1)} to a place, ${((Date.now() - t0) / 1000).toFixed(0)} s`)
  const spread = (from) => { const o = new Uint32Array(words); for (let p = 0; p < boxes.length; p++) if (from[p >> 5] & (1 << (p & 31))) for (const q of kin[p]) o[q >> 5] |= 1 << (q & 31); return o }, count = (u) => u.reduce((n, w) => n + pop(w), 0)
  const full = places.map((g) => { const o = new Uint32Array(words); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const e of group.get(`${g.x + i},${g.z + j}`) ?? []) if (Math.abs(e.y - g.y) < 1.3) for (let w = 0; w < words; w++) o[w] |= e.set[w]; return spread(o) })
  for (let turn = 0; turn < 3; turn++) { const rows = new SharedArrayBuffer(places.length * words * 4), R = new Uint32Array(rows), nth = new Map(places.map((g, i) => [g, i])); full.forEach((u, i) => R.set(u, i * words)); const list = cells.map(([x, z, y], k) => [x, z, y, nth.get(of[k])]), size = Math.ceil(list.length / n / 6), jobs = []; for (let k = 0; k < list.length; k += size) jobs.push({ seed: 32452843 + k + turn * 99991, check: { rows, list: list.slice(k, k + size) } })
    let lost = 0, all = 0; const found = new Set(); await among(jobs, (m) => { lost += m.lost; all += m.all; for (const q of m.found) found.add(q) }); console.log(`fresh looks: ${lost} of ${all} ended on stone left out (${((lost / all) * 1e6).toFixed(2)} in a million), ${found.size} sights`)
    // what one place misses its neighbours miss too
    for (const q of found) { const g = places[Math.floor(q / boxes.length)], p = q % boxes.length; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const e of group.get(`${g.x + i},${g.z + j}`) ?? []) if (Math.abs(e.y - g.y) < 1.3) for (const o of kin[p]) full[nth.get(e)][o >> 5] |= 1 << (o & 31) } }
  // a room of which any patch is seen is seen
  const rooms = full.map((u) => { let m = 0; for (let p = 0; p < boxes.length; p++) if (u[p >> 5] & (1 << (p & 31))) m |= 1 << home[p]; return m }); { const nth = new Map(places.map((g, i) => [g, i])); cells.forEach((_, k) => (wide[k] = (wide[k] | rooms[nth.get(of[k])]) >>> 0)); const never = {}; cells.forEach(([, , , z], k) => ROOMS.forEach((r) => { if (wide[k] & bit[r] && z !== r && !P.SEES[z].includes(r)) never[`${z} -> ${r}`] = (never[`${z} -> ${r}`] ?? 0) + 1 })); console.log('seen, but the plan (SEES) never draws it:', JSON.stringify(never)) }
  const mirrors = Object.values(water).map((m) => spread(m.set)), rows = [...mirrors, ...full], bits = Buffer.alloc(rows.length * words * 4)
  rows.forEach((u, i) => { for (let w = 0; w < words; w++) bits.writeUInt32LE((u[w] ^ (i ? rows[i - 1][w] : 0)) >>> 0, (i * words + w) * 4) }); const row = new Map(places.map((g, i) => [g, i + mirrors.length]))
  const head = Buffer.from(JSON.stringify({ stone: stoneName(man.chunks), rooms: ROOMS, cells: cells.length, water: Object.fromEntries(Object.entries(water).map(([k, m]) => [k, m.seen])), first, patches: boxes.length, rows: rows.length })), len = Buffer.alloc(4), body = Buffer.alloc(cells.length * 12); len.writeUInt32LE(head.length); cells.forEach(([x, z, y], k) => { body.writeInt16LE(Math.floor(x), k * 12); body.writeInt16LE(Math.floor(z), k * 12 + 2); body.writeInt16LE(Math.round(y * 100), k * 12 + 4); body.writeUInt32LE(wide[k], k * 12 + 6); body.writeUInt16LE(row.get(of[k]), k * 12 + 10) })
  const all = zlib.gzipSync(Buffer.concat([len, head, body, bits]), { level: 9 }); fs.writeFileSync(path.join(OUT, 'sight.bin'), all); { const f = path.join(OUT, 'manifest.json'); fs.writeFileSync(f, JSON.stringify({ ...JSON.parse(fs.readFileSync(f, 'utf8')), sight: true })) } // only then is it fetched
  console.log(`${boxes.length} patches, seen from a place ${(full.reduce((n, u) => n + count(u), 0) / full.length).toFixed(0)} on the middle; mirrored ${mirrors.map(count).join(', ')}; ${places.length} places`)
  for (const z of ROOMS) { const mine = cells.flatMap((c, k) => (c[3] === z ? [k] : [])), ask = P.SEES[z].filter((q) => P.OPENINGS[z]?.[q]); if (mine.length) console.log(z.padEnd(9), `${mine.length} m²; out of sight from:`, ask.map((q) => `${q} ${Math.round((mine.filter((k) => !(wide[k] & bit[q])).length / mine.length) * 100)} %`).join(', ')) }
  console.log(`${cells.length} places, ${((Date.now() - t0) / 1000).toFixed(0)} s, ${(all.length / 1e3).toFixed(0)} kB`)
}
