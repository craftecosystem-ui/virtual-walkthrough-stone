/**
 * What each sheet of water can mirror: which patches of every room's walls any ray meets that leaves its surface upwards, by rays through the finished stone. A pool never moves, so its list is good from
 * wherever one looks into it, and the water's own picture need not hold the rest. Of the same room's walls whatever has a corner within
 * half a metre to a metre of a place that was met is kept as well; not of the next room's, which lies behind the thickness of the wall.
 * The same rays tell from which floors each pool shows: every square metre whose eyes' height a ray crosses before it meets stone. The sheet counts half a metre wider there, for its shore.
 *   npx tsx scripts/world/above.mjs <world folder> --part k/n <file>      the pools of one part
 *   npx tsx scripts/world/above.mjs <world folder> --join <file …>        writes them into the manifest: pools[id][chunk], a bit for each patch, in base64; and into sight.bin which pools show from each place (sight.ts, pools)
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { MeshoptDecoder } from 'meshoptimizer'
import * as THREE from 'three'
import * as P from '../../src/stone/world/plan.ts'
import { opened } from './patches.mjs'
import { bvhOf } from './rays.mjs'
await MeshoptDecoder.ready
/** The table of what is seen from where, unpacked: its head, how long a place is in it and where the places begin. */
const tableOf = (dir) => { const b = zlib.gunzipSync(fs.readFileSync(path.join(dir, 'sight.bin'))), n = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + n)); return { b, head, size: (head.eye ? 18 : 14) + (head.pools ? 2 : 0), from: 4 + n } }
const [dir, how, ...rest] = process.argv.slice(2), MAN = path.join(dir, 'manifest.json'), man = JSON.parse(fs.readFileSync(MAN, 'utf8')), CELL = 0.5
/** Every chunk's nearest faces, with the patch each belongs to; those without patches only stand in the way. */
export const sizesOf = (c) => c.patches.flatMap((sets) => sets[0])
if (how === '--join') {
  const all = Object.assign({}, ...rest.map((f) => JSON.parse(fs.readFileSync(f, 'utf8')))), pools = {}; for (const p of P.POOLS) if (!all[p.id]) throw new Error(`${p.id} is missing`)
  for (const [id, { by }] of Object.entries(all)) { pools[id] = {}; const sums = []; let kept = 0, sum = 0
    for (const [k, c] of Object.entries(man.chunks)) { if (!c.patches) continue; const n = sizesOf(c), on = new Set(by[k] ?? []), bits = Buffer.alloc(Math.ceil(n.length / 8)); let f = 0; for (const q of on) { bits[q >> 3] |= 1 << (q & 7); f += n[q] / 3 } const whole = n.reduce((a, b) => a + b, 0) / 3; pools[id][k] = on.size ? bits.toString('base64') : ''; kept += f; sum += whole; if (f) sums.push([k, f, whole]) }
    console.log(`${id.padEnd(8)} ${(kept / 1e3).toFixed(0)} of ${(sum / 1e3).toFixed(0)} thousand faces; ${sums.sort((a, b) => b[1] - a[1]).map(([k, f, w]) => `${k} ${(f / 1e3).toFixed(0)}/${(w / 1e3).toFixed(0)}`).join(', ')}`) }
  { const { b, head, size, from } = tableOf(dir), ids = P.POOLS.map((p) => p.id), old = head.pools ? size - 2 : size, body = Buffer.alloc(head.cells * (old + 2)), on = ids.map((id) => Buffer.from(all[id].cells, 'base64')); let dry = 0; if (on.some((q) => q.length !== Math.ceil(head.cells / 8))) throw new Error('made with another table')
    for (let k = 0; k < head.cells; k++) { b.copy(body, k * (old + 2), from + k * size, from + k * size + old); let bits = 0; on.forEach((q, i) => { if (q[k >> 3] & (1 << (k & 7))) bits |= 1 << i }); if (!bits) dry++; body.writeUInt16LE(bits, k * (old + 2) + old) }
    const h = Buffer.from(JSON.stringify({ ...head, pools: ids })), len = Buffer.alloc(4); len.writeUInt32LE(h.length); const out = zlib.gzipSync(Buffer.concat([len, h, body]), { level: 9 }); fs.writeFileSync(path.join(dir, 'sight.bin'), out)
    console.log(`of ${head.cells} places on the floors ${dry} see no water; ${ids.map((id, i) => `${id} ${on[i].reduce((n, v) => n + (v.toString(2).match(/1/g)?.length ?? 0), 0)}`).join(', ')}; sight.bin ${(out.length / 1e3).toFixed(0)} kB`) }
  fs.writeFileSync(MAN, JSON.stringify({ ...man, pools, pooled: Object.fromEntries(Object.entries(man.chunks).filter(([, c]) => c.patches).map(([k, c]) => [k, c.file])) })); console.log(`${(JSON.stringify(pools).length / 1e3).toFixed(1)} kB in the manifest`); process.exit(0) }
const [mine, of] = rest[0].split('/').map(Number), PLACES = Number(process.env.PLACES ?? 500), RAYS = Number(process.env.RAYS ?? 50000), SHORE = Math.round(PLACES * 0.8), t0 = Date.now(), said = (s) => console.log(((Date.now() - t0) / 1e3).toFixed(0).padStart(5), 's', s)
const rooms = []; let V = 0, F = 0
for (const [k, c] of Object.entries(man.chunks)) { if (k === 'pillars' || k.endsWith('+') || !fs.existsSync(path.join(dir, c.file))) continue /* pillars hide nothing here: what stands behind them counts as met */
  const { pos, lists } = opened(fs.readFileSync(path.join(dir, c.file)), c); rooms.push({ k, c, pos, ix: lists[0], v0: V, f0: F }); V += pos.length / 3; F += lists[0].length / 3 }
const pos = new Float32Array(V * 3), idx = new Uint32Array(F * 3); for (const r of rooms) { pos.set(r.pos, r.v0 * 3); for (let i = 0; i < r.ix.length; i++) idx[r.f0 * 3 + i] = r.ix[i] + r.v0; r.pos = r.ix = null }
const bvh = bvhOf(pos, idx); said(`${rooms.length} chunks, ${(F / 1e6).toFixed(1)} million faces`)
let s = 7; const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
// the floors by the square metre, as in the table: which of its places lie there, and how high the highest is
const T = tableOf(dir), W = 4096, floors = new Map(); let top = -Infinity
for (let k = 0; k < T.head.cells; k++) { const o = T.from + k * T.size, y = T.b.readInt16LE(o + 4) / 100, q = T.b.readInt16LE(o) * W + T.b.readInt16LE(o + 2), l = floors.get(q); if (l) l.push(k, y); else floors.set(q, [k, y]); if (y > top) top = y }
/** Marks every place whose eyes' height, a child's to the top of a jump, this look crosses on its way. */
function passes(on, x, y, z, d, far) { const most = Math.min(far, d.y > 1e-6 ? (top + 2.8 - y) / d.y : far, 400), sx = d.x < 0 ? -1 : 1, sz = d.z < 0 ? -1 : 1, ix = 1 / (Math.abs(d.x) || 1e-12), iz = 1 / (Math.abs(d.z) || 1e-12); let i = Math.floor(x), j = Math.floor(z), a = (d.x < 0 ? x - i : i + 1 - x) * ix, b = (d.z < 0 ? z - j : j + 1 - z) * iz, t = 0
  while (t < most) { const e = Math.min(a, b, most), l = floors.get(i * W + j); if (l) { const lo = y + d.y * t, hi = y + d.y * e; for (let n = 0; n < l.length; n += 2) if (hi > l[n + 1] + 0.35 && lo < l[n + 1] + 2.8) on[l[n] >> 3] |= 1 << (l[n] & 7) } t = e; if (a < b) { a += ix; i += sx } else { b += iz; j += sz } } }
const out = {}, ray = new THREE.Ray(), key = (x, y, z) => (Math.floor(x / CELL) + 1024) * 4194304 + (Math.floor(y / CELL) + 512) * 4096 + Math.floor(z / CELL) + 2048
for (const [n, p] of P.POOLS.entries()) { if (n % of !== mine - 1) continue
  const met = rooms.map(() => new Set()), on = Buffer.alloc(Math.ceil(T.head.cells / 8)), whose = (f) => { let a = 0, b = rooms.length - 1; while (a < b) { const m = (a + b + 1) >> 1; if (rooms[m].f0 <= f) a = m; else b = m - 1 } return a }; let places = 0, shut = 0, shore = 0, dry = 0
  const round = (x, z) => [0, 1, 2, 3, 4, 5, 6, 7].map((k) => p.inside(x + Math.cos((k * Math.PI) / 4) * 0.5, z + Math.sin((k * Math.PI) / 4) * 0.5))
  /** One place, looked round from upwards; `dry`: on the shore, where nothing is mirrored but the sheet counts as reaching; `sunk`: under the shore, at the water's height. */
  const look = (x, y, z, dry, sunk) => { const hits = [], at = rnd(), turn = rnd() * 6.2832; let back = 0
    for (let i = 0; i < RAYS; i++) { const u = (i + at) / RAYS, r = Math.sqrt(1 - u * u), a = i * 2.399963 + turn; ray.origin.set(x, y, z); ray.direction.set(Math.cos(a) * r, u, Math.sin(a) * r); const h = bvh.raycastFirst(ray, THREE.DoubleSide), behind = h && h.face.normal.dot(ray.direction) > 0
      if (behind) back++; else if (!sunk) passes(on, x, y, z, ray.direction, h ? h.distance : 400); if (h && !dry) hits.push([whose(h.faceIndex), key(h.point.x, h.point.y, h.point.z)]) }
    if (dry) return true; if (!sunk && back > hits.length * 0.23) return false /* under the wall's edge or within the rock: nobody sees the water there */; for (const [r, h] of hits) met[r].add(h); return true }
  for (let tries = 0; places < PLACES && tries < PLACES * 400; tries++) { const x = p.x + (rnd() * 2 - 1) * p.half, z = p.z + (rnd() * 2 - 1) * p.half; if (!p.inside(x, z)) continue; if (look(x, p.y + 0.03, z)) places++; else if (++shut > PLACES * 3) break }
  // along the edge, where a pool shows last over its own kerb: within half a metre inside, and as far outside
  for (let tries = 0; shore + dry < SHORE && tries < SHORE * 400; tries++) { const x = p.x + (rnd() * 2 - 1) * (p.half + 0.6), z = p.z + (rnd() * 2 - 1) * (p.half + 0.6), l = round(x, z); if (p.inside(x, z)) { if (l.every(Boolean)) continue; look(x, p.y + 0.03, z); shore++ } else if (l.some(Boolean)) { const y = Math.max(...P.floorsAt(x, z).filter((y) => y > p.y - 0.1 && y < p.y + 1.5)); if (y > -1e3) { look(x, y + 0.03, z, true); dry++ } } }
  // a wave tilts the look, and near the far shore what it then shows lies in the pool's picture beyond the water's edge: there the picture holds what is met from under the shore, up to six metres out
  let under = 0; for (let tries = 0; under < SHORE && tries < SHORE * 400; tries++) { const x = p.x + (rnd() * 2 - 1) * (p.half + 6), z = p.z + (rnd() * 2 - 1) * (p.half + 6); if (p.inside(x, z) || ![0.7, 2, 4, 6].some((d) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].some((k) => p.inside(x + Math.cos((k * Math.PI) / 6) * d, z + Math.sin((k * Math.PI) / 6) * d)))) continue; look(x, p.y + 0.03, z, false, true); under++ }
  if (!places) throw new Error(`no open water found in ${p.id}`)
  const near = met.map((l) => { const wide = new Set(); for (const h of l) { const x = Math.floor(h / 4194304), y = Math.floor((h % 4194304) / 4096), z = h % 4096; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) wide.add((x + i) * 4194304 + (y + j) * 4096 + z + k) } return wide })
  const by = {}; for (const [n, r] of rooms.entries()) { const wide = near[n]; if (!r.c.patches || !wide.size) continue; const on = []; let f = r.f0; sizesOf(r.c).forEach((m, q) => { let is = false; for (let t = f * 3; !is && t < f * 3 + m; t++) { const v = idx[t] * 3; is = wide.has(key(pos[v], pos[v + 1], pos[v + 2])) } f += m / 3; if (is) on.push(q) }); if (on.length) by[r.k] = on }
  out[p.id] = { by, cells: on.toString('base64') }; said(`${p.id}: ${places} places, ${shut} under stone, ${shore} and ${dry} along the edge, ${under} under the shore; seen from ${on.reduce((n, v) => n + (v.toString(2).match(/1/g)?.length ?? 0), 0)} of ${T.head.cells} floors; ${met.reduce((n, l) => n + l.size, 0)} half metres met; ${Object.entries(by).map(([k, l]) => `${k} ${l.length}`).join(', ')}`) }
fs.writeFileSync(rest[1], JSON.stringify(out))
