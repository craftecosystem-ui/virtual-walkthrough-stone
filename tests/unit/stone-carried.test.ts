/** The one pair of stones whose tables were carried from the one to the other (scripts/world/carried.mjs): the proof that nothing but a few corners by millimetres and the ends of six sills lies between them, and that no other pair is let through. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
// @ts-expect-error a script without types
import { BY, PROOF, before, compared, looks, undone, unpacked } from '../../scripts/world/carried.mjs'
// @ts-expect-error a script without types
import { opened } from '../../scripts/world/patches.mjs'
import { strange } from '../../scripts/deploy/tables'
import { stoneName } from '../../src/stone/engine/sight'
import * as P from '../../src/stone/world/plan'
import rays from '../../src/stone/engine/rays.json'

type Mended = { was: string; now: string; verts: number; moved: number; most: number; corners: string; added?: { corners: number; faces: number[][][] } }
type Pair = { was: { name: string }; now: { name: string }; rooms: Record<string, Mended>; /** The second faces of the mountain's skin, set further behind the first in the finished file as land.mjs lays them now. */ skin: { was: string; now: string; moved: number; most: number; corners: string } }
type Chunk = { file: string; verts: number; cells: number[][]; patches: (number[] | null)[][]; lo: number[]; ext: number }
const W = 'public/world/', K = JSON.parse(fs.readFileSync('scripts/world/carried.json', 'utf8')) as Pair, man = JSON.parse(fs.readFileSync(W + 'manifest.json', 'utf8')) as { stone: Record<string, string>; chunks: Record<string, Chunk> }, ROOMS = Object.entries(K.rooms)
const skip = ROOMS.some(([room, q]) => man.chunks[room]!.file !== q.now) && 'one of these rooms was carved anew since: carried.mjs, carried.json and this test can go', sha = (b: Buffer) => createHash('sha1').update(b).digest('hex').slice(0, 8)
const head = (f: string) => { let b = fs.readFileSync(W + f); if (b[0] === 0x1f) b = zlib.gunzipSync(b); return JSON.parse(b.toString('utf8', 4, 4 + b.readUInt32LE(0))) as { stone: string; made?: { stone: string; by: string } } }

for (const [room, q] of ROOMS) test(`${room}: between the stone the tables were made for and the one that is shown only the named corners have moved, a few millimetres, and looks, sun and rain meet the same`, { skip }, async () => {
  await MeshoptDecoder.ready; await MeshoptEncoder.ready; const now = fs.readFileSync(W + q.now), moved = unpacked(q.corners) as number[][], old = before(now, q.verts, moved) as Buffer, c = { ...man.chunks[room]!, verts: q.verts }
  assert.equal(`${room}-stone.${sha(now)}.glb`, q.now); assert.equal(`${room}-stone.${sha(old)}.glb`, q.was, 'taken back, it is not the file the tables were made for'); assert.equal(moved.length, q.moved); assert.equal(man.chunks[room]!.verts - q.verts, q.added?.corners ?? 0)
  const r = compared(old, now, c, moved, q.verts) as { bad: string[]; most: number; turned: number[] }; assert.deepEqual(r.bad, []); assert.deepEqual(r.turned.map(() => 0), r.turned, 'a face turned over'); assert.ok(r.most < 0.005)
  for (const [name, l] of Object.entries(looks(old, now, c, moved, 20000, 1, room, q.verts) as Record<string, { n: number; other: number; sill: number; eg: string[] }>)) { assert.ok(l.n >= 10000, name); assert.deepEqual([name, l.other, l.eg], [name, 0, []]); if (!q.added) assert.equal(l.sill, 0) }
})
test('in the mountain\'s skin only corners of second faces have moved, and from the floors, the sun and the rain the same rock is met', { skip: man.chunks.terrain!.file !== K.skin.now && 'the skin was laid anew since' }, async () => {
  await MeshoptDecoder.ready; await MeshoptEncoder.ready; const now = fs.readFileSync(W + K.skin.now), moved = unpacked(K.skin.corners) as number[][], old = undone(now, moved) as Buffer, c = man.chunks.terrain!, own = new Set(moved.map((m) => m[0]!)), F = 0.022
  assert.equal(`terrain.${sha(now)}.glb`, K.skin.now); assert.equal(`terrain.${sha(old)}.glb`, K.skin.was, 'taken back, it is not the file the tables were made for'); assert.equal(moved.length, K.skin.moved)
  const r = compared(old, now, c, moved) as { bad: string[]; most: number }; assert.deepEqual(r.bad, [`a corner moved ${(r.most * 1000).toFixed(1)} mm`]); assert.ok(r.most < F)
  const a = opened(old, c) as { pos: Float32Array; lists: Uint32Array[] }, b = opened(now, c) as typeof a, uses = new Map<number, number>(); for (const v of a.lists[0]!) if (own.has(v)) uses.set(v, (uses.get(v) ?? 0) + 1); assert.ok(uses.size === own.size && [...uses.values()].every((n) => n === 1), 'a corner of another face moved')
  const tree = ({ pos, lists }: typeof a) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(lists[0]!.slice(), 1)); return new MeshBVH(g, { indirect: true }) }, A = tree(a), B = tree(b), ray = new THREE.Ray(), other: string[] = []; let s = 11, met = 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
  const eyes: number[][] = []; for (let x = -100; x <= 100; x += 2) for (let z = -200; z <= 132; z += 2) for (const y of P.floorsAt(x, z)) if (P.walkable(x, z, y)) eyes.push([x, y + P.EYE, z])
  for (let k = 0; k < 60000; k++) { const v = moved[Math.floor(rnd() * moved.length)]![0]!, t = [0, 1, 2].map((q) => a.pos[v * 3 + q]! + (rnd() - 0.5) * 0.4), e = k % 3 ? (k % 3 === 1 ? [t[0]!, 90, t[2]!] : t.map((q, i) => q + P[k % 2 ? 'SUN_DAY' : 'SUN_GOLD'][i]! * 120)) : eyes[Math.floor(rnd() * eyes.length)]!
    ray.origin.set(e[0]!, e[1]!, e[2]!); ray.direction.set(t[0]! - e[0]!, t[1]! - e[1]!, t[2]! - e[2]!).normalize(); const p = A.raycastFirst(ray, THREE.DoubleSide), q = B.raycastFirst(ray, THREE.DoubleSide); if (!p && !q) continue; met++; if (p && q && Math.abs(p.distance - q.distance) < F) continue
    if (Math.max(q ? A.closestPointToPoint(q.point)!.distance : 0, p ? B.closestPointToPoint(p.point)!.distance : 0) > F) other.push([...e, ...t].map((n) => n.toFixed(3)).join()) }
  assert.ok(met > 30000); assert.deepEqual(other, [])
})
test('the sills go on in the patches that have them already, and no patch grows by it', { skip }, async () => {
  await MeshoptDecoder.ready; for (const [room, q] of ROOMS.filter(([, q]) => q.added)) { const c = man.chunks[room]!, { pos, lists } = opened(fs.readFileSync(W + q.now), c) as { pos: Float32Array; lists: Uint32Array[] }; let seen = 0
    assert.ok(q.added!.faces.length === 6 && q.added!.faces.flat().every(([face, end]) => face! > 20 && end! >= 18), JSON.stringify(q.added))
    c.cells.forEach((cell, b) => { for (let k = 0; k < cell.length; k += 2) { let t = cell[k]!; const l = lists[k ? 1 : 0]!; for (const n of c.patches[b]![k / 2] ?? []) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], more: number[] = []; for (const e = t + n; t < e; t++) { const v = l[t]!; if (v >= q.verts) { more.push(v); continue } for (const a of [0, 1, 2]) { lo[a] = Math.min(lo[a]!, pos[v * 3 + a]!); hi[a] = Math.max(hi[a]!, pos[v * 3 + a]!) } }
      for (const v of more) for (const a of [0, 1, 2]) { seen++; assert.ok(pos[v * 3 + a]! > lo[a]! - 0.006 && pos[v * 3 + a]! < hi[a]! + 0.006, `${room}, block ${b}: a patch grew`) } } } }); assert.ok(seen > 0) }
})
test('the tables say for which stone they were made, and only this pair is let through', { skip }, async () => {
  assert.equal(stoneName(man), K.now.name); const own = (n: string) => n.split(', ').filter((q) => !['terrain', ...ROOMS.map(([room]) => room)].some((room) => q.startsWith(room + ' '))); assert.deepEqual(own(K.was.name), own(K.now.name), 'another room differs')
  for (const h of [head('sight.bin'), head('rained-1024.bin'), head('rained-2048.bin'), rays as { stone: string; made?: { stone: string; by: string } }]) assert.deepEqual([h.stone, h.made], [K.now.name, { stone: K.was.name, by: BY, proof: PROOF }])
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'carried-')); for (const f of ['manifest.json', 'touch.bin', 'touch-first.bin', 'rained-1024.bin', 'rained-2048.bin', 'sight.bin']) fs.copyFileSync(W + f, path.join(dir, f))
  assert.deepEqual(await strange(dir, true), []); const b = zlib.gunzipSync(fs.readFileSync(W + 'sight.bin')), n = b.readUInt32LE(0), h = JSON.parse(b.toString('utf8', 4, 4 + n)) as object, put = (made: object) => { const t = Buffer.from(JSON.stringify({ ...h, made })), l = Buffer.alloc(4); l.writeUInt32LE(t.length); fs.writeFileSync(path.join(dir, 'sight.bin'), zlib.gzipSync(Buffer.concat([l, t, b.subarray(4 + n)]))) }
  for (const made of [{ stone: K.was.name.replace('stepwell ', 'stepwell 0'), by: BY }, { stone: K.was.name, by: 'somebody else' }]) { put(made); const bad = await strange(dir, true); assert.equal(bad.length, 1); assert.match(bad[0]!, /carried over from another stone/) }
  fs.rmSync(dir, { recursive: true })
})
