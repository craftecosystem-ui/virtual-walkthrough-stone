/**
 * Which other rooms can be seen at all from each square metre of floor -> public/world/sight.bin. A doorway may lie in the picture and yet behind a wall, a pillar or the
 * turn of a stair; the room behind it is then drawn for nobody. Asked of the graphics card, the answer comes one picture late, so it is worked out here once.
 *   npx tsx scripts/world/sight.mjs            after any change of the plan or the rooms
 * From five places over every metre, at the heights of a stooping, a standing and a jumping visitor, looks go out through every opening of plan.ts, more than two thousand
 * to each; a room is seen if a look ends on its stone or passes through it. What one metre sees, the metres round it see as well: the answer errs to the side of drawing.
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import * as THREE from 'three'
import * as P from '../../src/stone/world/plan.ts'
import { bvhOf } from './rays.mjs'

const ROOMS = P.ZONES.map((z) => z.id), bit = Object.fromEntries(ROOMS.map((z, i) => [z, 1 << i])), LOOKS = 400
const SPOTS = [[0, 1.66, 0], [0.42, 1.2, 0.42], [-0.42, 1.66, 0.42], [0.42, 2.6, -0.42], [-0.42, 2, -0.42]]

if (!isMainThread) {
  const { pos, idx, room, cells, seed } = workerData, bvh = bvhOf(new Float32Array(pos), new Uint32Array(idx)), of = new Uint8Array(room), ray = new THREE.Ray(), out = []
  let s = seed; const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff)
  for (const [x, z, y, zone] of cells) {
    const boxes = P.OPENINGS[zone] ?? {}, ask = P.SEES[zone].filter((q) => boxes[q]), goal = ask.reduce((m, q) => m | bit[q], 0); let seen = 0
    for (const [dx, dy, dz] of SPOTS) { if ((seen & goal) === goal) break
      const o = [x + dx, y + dy, z + dz]; if (P.zoneIn(...o) !== zone && dx) continue // beyond the wall
      for (const q of ask) { const b = boxes[q]; for (let k = 0; k < LOOKS && !(seen & bit[q]); k++) {
        ray.origin.set(...o); ray.direction.set(b[0] + rnd() * (b[3] - b[0]) - o[0], b[1] + rnd() * (b[4] - b[1]) - o[1], b[2] + rnd() * (b[5] - b[2]) - o[2]).normalize()
        const h = bvh.raycastFirst(ray, THREE.DoubleSide), far = h ? h.distance : 160, end = h ? of[h.faceIndex] : 255; if (h && ROOMS[end] === zone && far < 1.5) continue
        if (end < 255) seen |= 1 << end
        for (let d = 1; d < far; d += 1.5) { const p = ray.at(d, new THREE.Vector3()); if (p.y > 30 || p.y < -20) break; seen |= bit[P.zoneIn(p.x, p.y, p.z)] ?? 0 } } } }
    out.push(seen | bit[zone])
  }
  parentPort.postMessage(out)
} else {
  const { chunksOf, stones } = await import('./stones.mjs'), t0 = Date.now(), Z = await stones(), names = chunksOf(Z).filter((k) => k !== 'terrain' && k !== 'land'), nv = names.reduce((n, k) => n + Z[k].p.length, 0), ni = names.reduce((n, k) => n + Z[k].i.length, 0)
  const pos = new SharedArrayBuffer(nv * 4), idx = new SharedArrayBuffer(ni * 4), room = new SharedArrayBuffer(ni / 3), A = new Float32Array(pos), I = new Uint32Array(idx), R = new Uint8Array(room); let a = 0, b = 0
  for (const k of names) { const c = Z[k], r = ROOMS.indexOf(k === 'pillars' ? 'hall' : k.replace('+', '')); if (r < 0) throw new Error(`no room called ${k}`); A.set(c.p, a); for (const v of c.i) I[b++] = v + a / 3; R.fill(r, (b - c.i.length) / 3, b / 3); a += c.p.length }
  const cells = []; for (let x = Math.floor(P.REACH.x0); x <= P.REACH.x1; x++) for (let z = Math.floor(P.REACH.z0); z <= P.REACH.z1; z++) { const ys = new Map(); for (const [dx, dz] of [[0.5, 0.5], [0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]]) for (const y of P.floorsAt(x + dx, z + dz)) { const zone = P.zoneIn(x + dx, y + P.EYE, z + dz); if (P.OPENINGS[zone] && ![...ys.keys()].some((q) => Math.abs(q - y) < 0.5)) ys.set(y, zone) } for (const [y, zone] of ys) cells.push([x + 0.5, z + 0.5, y, zone]) }
  const n = os.availableParallelism(), size = Math.ceil(cells.length / n / 6), parts = []; for (let k = 0; k < cells.length; k += size) parts.push([k, cells.slice(k, k + size)])
  const seen = new Uint32Array(cells.length); let next = 0
  await Promise.all(Array.from({ length: n }, async () => { while (next < parts.length) { const [k, mine] = parts[next++]; await new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { pos, idx, room, cells: mine, seed: 7919 + k } }); w.once('message', (m) => { seen.set(m, k); ok() }); w.once('error', no) }) } }))
  // what one metre sees, those round it see as well
  const at = new Map(); cells.forEach(([x, z], k) => { const q = Math.floor(x) * 4096 + Math.floor(z); if (!at.has(q)) at.set(q, []); at.get(q).push(k) })
  const wide = cells.map(([x, z, y], k) => { let m = seen[k]; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of at.get((Math.floor(x) + i) * 4096 + Math.floor(z) + j) ?? []) if (Math.abs(cells[q][2] - y) < 1.3) m |= seen[q]; return m >>> 0 })
  const head = Buffer.from(JSON.stringify({ rooms: ROOMS, cells: cells.length })), len = Buffer.alloc(4), body = Buffer.alloc(cells.length * 10); len.writeUInt32LE(head.length); cells.forEach(([x, z, y], k) => { body.writeInt16LE(Math.floor(x), k * 10); body.writeInt16LE(Math.floor(z), k * 10 + 2); body.writeInt16LE(Math.round(y * 100), k * 10 + 4); body.writeUInt32LE(wide[k], k * 10 + 6) })
  fs.writeFileSync(path.resolve(import.meta.dirname, '../../public/world/sight.bin'), Buffer.concat([len, head, body]))
  for (const z of ROOMS) { const mine = cells.flatMap((c, k) => (c[3] === z ? [k] : [])), ask = P.SEES[z].filter((q) => P.OPENINGS[z]?.[q]); if (mine.length) console.log(z.padEnd(9), `${mine.length} m²; out of sight from:`, ask.map((q) => `${q} ${Math.round((mine.filter((k) => !(wide[k] & bit[q])).length / mine.length) * 100)} %`).join(', ')) }
  console.log(`${cells.length} places, ${((Date.now() - t0) / 1000).toFixed(0)} s, ${(body.length / 1e3).toFixed(0)} kB`)
}
