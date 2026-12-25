/**
 * The rooms' table (sight.bin) was looked up in the finest stone alone; farther off coarser faces are drawn, and between those a look may open that the finest close. So the same places are asked once more in the
 * stone as it is drawn on screens of three heights and at its finest, by faces and not by pictures (around.cpp), and whatever room shows there is added to what the eye sees: a bit that is there already in every place,
 * so the table does not grow. Pillars stand in it, in their coarsest copy; works do not, for they come late, are taken in hand and moved by curators, and nothing may hang on one hiding a room.
 * Nobody looks from inside stone: an eye counts only where a body stands free of walls and pillars (touch.bin), and what an eye in a pillar once found is struck out.
 *   npx tsx scripts/world/shows.mjs --plan <world folder> <plan> 1/99999      the faces; then
 *   npx tsx scripts/world/stepped.mjs --lay <world folder> <plan> k/n         and around <plan> 2048 with CALM=999
 *   npx tsx scripts/world/stepped.mjs --join <world folder> <plan …>          all shares together, into sight.bin
 *   LOTS=2500 SEED=1 … --ask <world folder> <plan> k/n        eyes by lot in every room, or with WALK=1 over every threshold and along every rail, for around with TAB=1: which rooms would a picture there lack, four metres kept round the eye?
 *   NEAR=1 with --ask: by lot where visitors stand most: at thresholds, along rails and drops, on stairs and before the works, as many of each
 *   … --learn <world folder> <answer …>        what such eyes found goes into the place they stood in; the proof is then asked of other eyes (SEED), for these it knows
 * FRESH=1 with --join: the table there is of other stone, and only its places are taken; what the walls show is from these looks alone.
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { MeshoptDecoder } from 'meshoptimizer'
import { Sight, stoneName } from '../../src/stone/engine/sight.ts'
import { openCollider } from '../../src/stone/world/collide.ts'
import * as P from '../../src/stone/world/plan.ts'
import { opened } from './patches.mjs'
await MeshoptDecoder.ready
const [how, world, to, ...rest] = process.argv.slice(2), read = (f) => fs.readFileSync(path.join(world, f)), man = JSON.parse(read('manifest.json')), put = (n, a) => fs.writeFileSync(path.join(to, n), Buffer.from(a.buffer, a.byteOffset, a.byteLength))
const table = () => { const b = zlib.gunzipSync(read('sight.bin')), n = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + n)); if (!head.eye) throw new Error('the table does not say what the eye itself sees'); return { b, head, at: 4 + n, size: 18 + (head.pools ? 2 : 0) } }
const places = ({ b, head, at, size }) => Array.from({ length: head.cells }, (_, k) => { const o = at + k * size; return { x: b.readInt16LE(o), z: b.readInt16LE(o + 2), y: b.readInt16LE(o + 4) / 100, o } })
const KEEP = 4, sightOf = (b) => new Sight(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), WALLS = (r) => !['rim', 'terrain', 'land'].includes(r)
const halton = (i, b) => { let f = 1, r = 0; while (i) { f /= b; r += f * (i % b); i = Math.floor(i / b) } return r }
/** A slim body, so that whoever leans or brushes along a wall is still asked. */
const body = async () => { const raw = read('touch.bin'), stone = await openCollider(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)); return (x, y, z) => P.walkable(x, z, y) && stone.free(x, y, z, 0.5, 1.7, 0.12, []) }
/** The plan's faces, every patch in the number of its room, and the pillars where they stand. */
function faces(rooms) {
  const plan = JSON.parse(fs.readFileSync(path.join(to, 'cells.json'), 'utf8')), whose = plan.walls.flatMap(([k, m]) => Array(m).fill(rooms.indexOf(k.replace('+', '')))); if (whose.includes(-1)) throw new Error('a wall of no room')
  const load = (n, C) => { const b = fs.readFileSync(path.join(to, n)); return new C(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }, pos = load('pos.bin', Float32Array), idx = load('idx.bin', Uint32Array), sets = load('sets.bin', Uint32Array), more = { pos: [], idx: [], sets: [] }; let V = pos.length / 3, F = idx.length, stands = 0
  for (let k = 0; k < sets.length; k += 13) if (sets[k] < 0x80000000) { if (sets[k] >= whose.length) throw new Error('a patch of no wall'); sets[k] = whose[sets[k]] }
  for (const [room, r] of Object.entries(man.rooms)) for (const kind of r.repeats ?? []) { const c = kind.copies.at(-1), { pos: p, lists } = opened(read(c.file), c), l = lists[0]; if (l.length / 3 !== c.triangles || p.some((v, k) => (k % 3 === 1 ? v < -0.1 || v > kind.tall[1] + 0.1 : Math.abs(v) > 2.5))) throw new Error(`${c.file}: no pillar`)
    for (const [x, z, s, w] of kind.standing) { for (let v = 0; v < p.length; v += 3) more.pos.push(w * p[v] + s * p[v + 2] + x, p[v + 1], w * p[v + 2] - s * p[v] + z); for (const i of l) more.idx.push(i + V); more.sets.push(rooms.indexOf(room), 0, F, 0, 0, 0, l.length, 0, 0, 0, 0, 0, 0); V += p.length / 3; F += l.length; stands++ } }
  if (!stands) throw new Error('no pillars'); const join = (C, a, b) => { const o = new C(a.length + b.length); o.set(a); o.set(b, a.length); return o }; put('pos.bin', join(Float32Array, pos, more.pos)); put('idx.bin', join(Uint32Array, idx, more.idx)); put('sets.bin', join(Uint32Array, sets, more.sets))
  return `${stands} pillars of ${more.idx.length / 3} faces`
}
if (how === '--lay') {
  const t = table(), [mine, of] = (rest[0] ?? '1/1').split('/').map(Number), all = places(t), free = await body(), here = all.map((c, k) => ({ ...c, k })).filter((c) => c.k % of === mine - 1), SPOTS = Number(process.env.SPOTS ?? 3)
  const floorAt = (c, x, z) => P.floorsAt(x, z).find((f) => Math.abs(f - c.y) < 0.5), eyes = [], within = [], none = []
  here.forEach((c, i) => { const own = []; for (let q = 1; own.length < SPOTS && q < 60; q++) { const x = c.x + 0.01 + halton(q + c.k, 2) * 0.98, z = c.z + 0.01 + halton(q + c.k, 3) * 0.98, y = floorAt(c, x, z); if (y !== undefined && free(x, y, z)) own.push([x, y + (own.length ? 0.55 + halton(q + c.k, 5) * (P.EYE + 0.4) : P.EYE), z]) }
    if (!own.length) none.push(c.k); for (const e of own) for (let s = 0; s < 4; s++) eyes.push([...e, i])
    // where the table's own look was taken from (sees.mjs)
    const was = [[0.5, 0.5], [0.15, 0.15], [0.85, 0.15], [0.15, 0.85], [0.85, 0.85]].map(([a, b]) => [c.x + a, c.z + b]).find(([x, z]) => { const y = floorAt(c, x, z); return y !== undefined && P.walkable(x, z, y) }); if (was && !free(was[0], floorAt(c, ...was), was[1])) within.push(c.k) })
  const rooms = t.head.rooms, stood = faces(rooms)
  const f = new Float32Array(eyes.length * 4), u = new Uint32Array(f.buffer); eyes.forEach((e, k) => { f.set(e.slice(0, 3), k * 4); u[k * 4 + 3] = e[3] }); put('eyes.bin', f); put('size.bin', Uint32Array.of(here.length, rooms.length)); fs.writeFileSync(path.join(to, 'stepped.json'), JSON.stringify({ stone: stoneName(man), cells: all.length, rooms, here: here.map((c) => c.k), within, none }))
  console.log(`${here.length} of ${all.length} places, ${eyes.length} eyes, ${stood}; at ${none.length} places nobody can stand; ${within.length} looks of the table were taken from inside stone`)
}
if (how === '--join') {
  const t = table(), { b, head } = t, all = places(t), was = all.map((c) => b.readUInt32LE(c.o + 14)), walls = head.rooms.reduce((n, r, k) => (WALLS(r) ? n | (1 << k) : n), 0) >>> 0, now = was.map((v) => (process.env.FRESH ? (v & ~walls) >>> 0 : v)), old = sightOf(Buffer.from(b)), met = new Set(); let struck = 0, more = 0
  for (const d of [to, ...rest]) { const q = JSON.parse(fs.readFileSync(path.join(d, 'stepped.json'), 'utf8')), on = fs.readFileSync(path.join(d, 'on.bin')), wide = Math.ceil(q.rooms.length / 8), no = new Set([...q.within, ...q.none]); if (q.stone !== stoneName(man) || (!process.env.FRESH && head.stone !== q.stone) || q.cells !== head.cells || q.rooms.join() !== head.rooms.join()) throw new Error(`${d}: worked out for another stone`)
    q.here.forEach((k, i) => { if (met.has(k)) throw new Error(`place ${k} twice`); met.add(k); let bits = 0; for (let w = 0; w < wide; w++) bits |= on[i * wide + w] << (w * 8); bits &= walls; if (no.has(k) && was[k] & walls & ~bits) { struck++; now[k] = was[k] & ~walls } if (bits & ~now[k]) more++; now[k] = (now[k] | bits) >>> 0 }) }
  if (met.size !== head.cells) throw new Error(`${met.size} places of ${head.cells}`)
  all.forEach((c, k) => { b.writeUInt32LE(now[k] >>> 0, c.o + 14); b.writeUInt32LE((b.readUInt32LE(c.o + 6) | now[k]) >>> 0, c.o + 6) }); const count = (l) => (l.reduce((n, v) => { for (v = (v & walls) >>> 0; v; v &= v - 1) n++; return n }, 0) / l.length).toFixed(2), named = Buffer.from(JSON.stringify({ ...head, stone: stoneName(man) })), len = Buffer.alloc(4); len.writeUInt32LE(named.length); const whole = Buffer.concat([len, named, b.subarray(t.at)]), out = zlib.gzipSync(whole, { level: 9 }), anew = sightOf(whole)
  fs.writeFileSync(path.join(world, 'sight.bin'), out); fs.writeFileSync(path.join(world, 'manifest.json'), JSON.stringify({ ...man, sight: true })); console.log(`rooms the eye sees from a place: ${count(was)} -> ${count(now)}; ${more} places see more, ${struck} looks from inside stone struck out; sight.bin ${(out.length / 1e3).toFixed(0)} kB`)
  // what is left out with four metres kept round the eye: in every room on average, and where one arrives
  const heavy = (id) => Object.entries(man.chunks).reduce((n, [k, c]) => (k.replace('+', '') === id && c.patches ? n + c.patches.reduce((m, l) => m + l[0].reduce((p, q) => p + q, 0), 0) / 3 : n), 0), size = new Map(head.rooms.map((r) => [r, heavy(r)])), sum = new Map(), off = (g, x, y, z, own) => [...g.behind(x, y, z, KEEP)].filter((r) => WALLS(r) && r !== own), mass = (l) => l.reduce((n, r) => n + size.get(r), 0) / 1e6
  for (const c of all) { const own = P.zoneIn(c.x + 0.5, c.y + P.EYE, c.z + 0.5), q = [old, anew].map((g) => off(g, c.x + 0.5, c.y + P.EYE, c.z + 0.5, own)); if (!sum.has(own)) sum.set(own, [0, 0, 0, 0, 0]); const m = sum.get(own); m[0]++; q.forEach((l, i) => { m[1 + i * 2] += l.length; m[2 + i * 2] += mass(l) }) }
  for (const [r, [n, a, am, c, cm]] of sum) console.log(`  ${String(r).padEnd(10)} rooms left out ${(a / n).toFixed(1)} -> ${(c / n).toFixed(1)}, million faces ${(am / n).toFixed(1)} -> ${(cm / n).toFixed(1)}`)
  for (const zone of P.ZONES) { const [x, z] = zone.arrive, y = P.floorsAt(x, z).sort((p, q) => Math.abs(p - (zone.floor ?? 0)) - Math.abs(q - (zone.floor ?? 0)))[0] + P.EYE, [p, q] = [old, anew].map((g) => off(g, x, y, z, zone.id)); console.log(`  arriving in ${zone.id}: ${mass(p).toFixed(1)} -> ${mass(q).toFixed(1)} million; still out: ${q.join(' ')}; no longer: ${p.filter((r) => !q.includes(r)).join(' ')}`) }
}
if (how === '--ask') {
  const { b, head, ...t } = table(), seen = sightOf(b), rooms = head.rooms, all = places({ b, head, ...t }), free = await body(), [mine, of] = (rest[0] ?? '1/1').split('/').map(Number), LOTS = Number(process.env.LOTS ?? 2500), eyes = [], stood = faces(rooms); if (head.stone !== stoneName(man)) throw new Error('the table is of another stone')
  let r = Number(process.env.SEED ?? Date.now() % 1e9) + mine * 7919; console.log('seed', r); const rnd = () => { r = (r + 0x6d2b79f5) | 0; let v = Math.imul(r ^ (r >>> 15), 1 | r); v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v; return ((v ^ (v >>> 14)) >>> 0) / 4294967296 }
  if (process.env.WALK) { const l = []; for (const d of P.LAYOUT.doors) { const [a, c] = [d.p, d.q], m = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, u = [(c[0] - a[0]) / m, (c[1] - a[1]) / m]; for (let k = -3; k <= m + 3; k += 0.2) for (const v of [-0.6, 0, 0.6]) { const w = v + (rnd() - 0.5) * 0.5 /* another line over it each time */; const x = a[0] + u[0] * k - u[1] * w, z = a[1] + u[1] * k + u[0] * w; for (const y of P.floorsAt(x, z)) if (free(x, y, z)) l.push([x, y + P.EYE, z]) } }
    for (const c of all) if (c.y > 2) { const x = c.x + rnd(), z = c.z + rnd(), y = P.floorsAt(x, z).find((f) => Math.abs(f - c.y) < 0.5); if (y !== undefined && [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].some(([i, j]) => !P.walkable(x + i, z + j, y)) && free(x, y, z)) l.push([x, y + P.EYE, z]) } eyes.push(...l.filter((_, k) => k % of === mine - 1)) }
  else if (process.env.NEAR) { const floor = (x, z, y, d = 0.5) => P.floorsAt(x, z).find((f) => Math.abs(f - y) < d), round = [[0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]], spots = { thresholds: P.LAYOUT.doors.flatMap((d) => [d.p, d.q].flatMap(([x, z]) => P.floorsAt(x, z).map((y) => [x, y, z]))), rails: [], stairs: [], works: P.SLOTS.map((q) => [q.x, P.groundY(q.x, q.z, q.y), q.z]) }
    for (const c of all) { const x = c.x + 0.5, z = c.z + 0.5, y = floor(x, z, c.y); if (y === undefined) continue; const by = round.map(([i, j]) => floor(x + i, z + j, y, 1)); if (c.y > 2 && by.some((f, k) => f === undefined || !P.walkable(x + round[k][0], z + round[k][1], f))) spots.rails.push([x, y, z]); if (by.some((f) => f !== undefined && Math.abs(f - y) > 0.12)) spots.stairs.push([x, y, z]) }
    const kinds = Object.keys(spots), met = {}; for (const k of kinds) if (!spots[k].length) throw new Error(`no ${k}`)
    for (let k = 0; eyes.length < LOTS; k++) { if (k > LOTS * 80) throw new Error('too few places'); const kind = kinds[eyes.length % kinds.length], [a, h, b] = spots[kind][Math.floor(rnd() * spots[kind].length)], far = kind === 'works' ? 0.6 + rnd() * 2 : rnd() * 1.2, w = rnd() * 2 * Math.PI, x = a + Math.cos(w) * far, z = b + Math.sin(w) * far, y = floor(x, z, h, 0.8); if (y !== undefined && free(x, y, z)) { eyes.push([x, y + (rnd() < 0.7 ? P.EYE : 0.55 + rnd() * (P.EYE + 0.4)), z]); met[kind] = (met[kind] ?? 0) + 1 } } console.log(kinds.map((k) => `${k} ${met[k]} eyes at ${spots[k].length} spots`).join(', ')) }
  else { const by = new Map(); for (const c of all) { const z = P.zoneIn(c.x + 0.5, c.y + P.EYE, c.z + 0.5); if (!by.has(z)) by.set(z, []); by.get(z).push(c) } const ids = [...by.keys()]
    for (let k = 0; eyes.length < LOTS; k++) { if (k > LOTS * 50) throw new Error('too few places'); const l = by.get(ids[Math.floor(rnd() * ids.length)]), c = l[Math.floor(rnd() * l.length)], x = c.x + rnd(), z = c.z + rnd(), y = P.floorsAt(x, z).find((f) => Math.abs(f - c.y) < 0.5); if (y !== undefined && free(x, y, z)) eyes.push([x, y + (rnd() < 0.5 ? P.EYE : 0.55 + rnd() * (P.EYE + 0.4)), z]) } }
  const wide = Math.ceil(rooms.length / 8), tab = new Uint8Array(eyes.length * wide).fill(255); let gone = 0; eyes.forEach((e, i) => { const away = seen.behind(...e, KEEP), own = P.zoneIn(...e); rooms.forEach((n, k) => { if (WALLS(n) && n !== own && away.has(n)) { gone++; tab[i * wide + (k >> 3)] &= ~(1 << (k & 7)) } }) })
  const f = new Float32Array(eyes.length * 4), u = new Uint32Array(f.buffer); eyes.forEach((e, k) => { f.set(e, k * 4); u[k * 4 + 3] = k }); put('eyes.bin', f); put('tab.bin', tab); put('size.bin', Uint32Array.of(eyes.length, rooms.length)); console.log(`${eyes.length} eyes; ${stood}; ${(gone / eyes.length).toFixed(1)} rooms left out in the middle; rooms by number: ${rooms.join(' ')}`)
}
if (how === '--learn') {
  const t = table(), all = places(t); let n = 0; if (t.head.stone !== stoneName(man)) throw new Error('the table is of another stone')
  for (const f of [to, ...rest]) for (const l of fs.readFileSync(f, 'utf8').split('\n')) { const q = /^from ([-\d.]+),([-\d.]+),([-\d.]+), .*table:(.*)$/.exec(l); if (!q) continue; const [x, y, z] = [1, 2, 3].map((k) => Number(q[k])), near = all.filter((c) => Math.abs(c.x + 0.5 - x) < 1.6 && Math.abs(c.z + 0.5 - z) < 1.6 && y - c.y > 0.2 && y - c.y < 3).sort((a, b) => Math.hypot(a.x + 0.5 - x, a.z + 0.5 - z) - Math.hypot(b.x + 0.5 - x, b.z + 0.5 - z))[0]; if (!near) throw new Error(`no place at ${l}`)
    for (const m of q[4].matchAll(/(\d+) \(/g)) for (const at of [6, 14]) t.b.writeUInt32LE((t.b.readUInt32LE(near.o + at) | (1 << Number(m[1]))) >>> 0, near.o + at); n++ }
  if (!n) throw new Error('nothing to learn'); fs.writeFileSync(path.join(world, 'sight.bin'), zlib.gzipSync(t.b, { level: 9 })); console.log(`${n} looks learned`)
}
