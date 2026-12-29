/**
 * On 29 December 2026, when the stone was lit and its tables were being made, the ends of the friezes on the Descent's crossing stairs were found to stand in one plane with the risers beside them, a finger's breadth each.
 * They now reach 3 mm past them, as the plain courses do (rooms/stepwell.mjs, PAST). In the finished file the same corners were moved; their number and order stayed, so the light stays, and the tables
 * (sight.bin, rained-*.bin, rays.json) were carried over: they say `stone` the new name, and `made` the old one and this script. carried.json names the one pair that may be, and holds the old places of the corners that moved.
 *   npx tsx scripts/world/carried.mjs --cure <world folder> [write]   moves the corners in the finished file and writes carried.json
 *   ... --names <world folder>                 lays the stone, writes its new print into the manifest and both names into carried.json
 *   ... --looks <world folder> [how many]      sends the looks through both files; tests/unit/stone-carried.test.ts does so with fewer
 *   ... --carry <tables folder> <world folder> writes the new name into the tables that were made for the old one
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { createHash } from 'node:crypto'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import * as P from '../../src/stone/world/plan.ts'
import { stoneName } from '../../src/stone/engine/sight.ts'
import { glbOf, pad, X } from './corners.mjs'
import { opened } from './patches.mjs'
import { PAST, sides } from './rooms/stepwell.mjs'

export const KEPT = path.join(import.meta.dirname, 'carried.json'), WAS = 0
const sha = (b) => createHash('sha1').update(b).digest('hex').slice(0, 8)
/** The friezes as the carving lays them, before and after: `ends` [x, y, z, x, y, z] of the corners that move, `all` the places of every corner of a piece that has such a one. */
export function edges() {
  const laid = (past) => { const l = []; const c = { floor: 0, patch: (f, nu, nv) => { const q = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) q.push(f(i / nu, j / nv, i, j)); l.push(q) }, quad: (...q) => l.push(q.slice(0, 4)) }; sides(c, past); return l }
  const a = laid(WAS), b = laid(PAST), ends = new Map(), all = new Map(), name = (p) => p.map((v) => v.toFixed(5)).join(); if (a.length !== b.length || a.some((q, k) => q.length !== b[k].length)) throw new Error('the carving laid another number of corners')
  a.forEach((q, k) => { const go = q.map((p, e) => Math.hypot(...p.map((v, d) => v - b[k][e][d])) > 1e-6); if (!go.some(Boolean)) return; q.forEach((p, e) => { all.set(name(p), p); if (go[e]) ends.set(name(p), [...p, ...b[k][e]]) }) }); return { ends: [...ends.values()], all: [...all.values()] }
}
/** The file with some corners set to other places on its own steps. */
function set(file, put) {
  const n = file.readUInt32LE(12), j = JSON.parse(file.subarray(20, 20 + n)), bin = file.subarray(28 + n), e = j.bufferViews[0].extensions[X], S = e.byteStride, raw = new Uint8Array(e.count * S)
  MeshoptDecoder.decodeGltfBuffer(raw, e.count, S, bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter); put(new DataView(raw.buffer), S, e.count)
  const code = Buffer.from(MeshoptEncoder.encodeGltfBuffer(raw, e.count, S, 'ATTRIBUTES')), parts = [pad(code)], views = [{ ...j.bufferViews[0], extensions: { [X]: { ...e, byteOffset: 0, byteLength: code.length } } }]; delete views[0].extensions[X].filter; let to = parts[0].length
  for (const v of j.bufferViews.slice(1)) { const q = v.extensions[X], b = pad(Buffer.from(bin.subarray(q.byteOffset, q.byteOffset + q.byteLength))); parts.push(b); views.push({ ...v, extensions: { [X]: { ...q, byteOffset: to } } }); to += b.length }
  const body = Buffer.concat(parts); return glbOf(pad(Buffer.from(JSON.stringify({ ...j, bufferViews: views, buffers: [{ byteLength: body.length }, j.buffers[1]] })), 32), body)
}
const packed = (moved) => { const b = Buffer.alloc(moved.length * 10); moved.forEach(([v, x, y, z], k) => { b.writeUInt32LE(v, k * 10); b.writeUInt16LE(x, k * 10 + 4); b.writeUInt16LE(y, k * 10 + 6); b.writeUInt16LE(z, k * 10 + 8) }); return b.toString('base64') }
export const unpacked = (s) => { const b = Buffer.from(s, 'base64'); return [...Array(b.length / 10)].map((_, k) => [b.readUInt32LE(k * 10), b.readUInt16LE(k * 10 + 4), b.readUInt16LE(k * 10 + 6), b.readUInt16LE(k * 10 + 8)]) }
/** The file before the cure, from the one after it. */
export const undone = (file, moved) => set(file, (v, S) => { for (const [i, x, y, z] of moved) [x, y, z].forEach((w, a) => v.setUint16(i * S + a * 2, w, true)) })
export function cured(file, chunk) {
  const { ends, all } = edges(), step = chunk.ext / 65535, near = 1.5 * step, { pos, lists } = opened(file, chunk), net = (l) => { const m = new Map(); for (const e of l) { const k = e.slice(0, 3).map((v) => Math.floor(v / 0.01)).join(); m.set(k, [...(m.get(k) ?? []), e]) } return m }, E = net(ends), A = net(all)
  const at = (m, p) => { let best = near, e = null; for (let k = 0; k < 27; k++) for (const q of m.get(p.map((x, a) => Math.floor(x / 0.01) + (Math.floor(k / 3 ** a) % 3) - 1).join()) ?? []) { const l = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (l < best) { best = l; e = q } } return e }
  // a corner of the wall beside it may stand at the same place: the frieze's own are those of faces that lie on the frieze with all three
  const P3 = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], go = new Map(), mine = new Set(), others = new Set(); for (let i = 0; i < pos.length / 3; i++) { const e = at(E, P3(i)); if (e) go.set(i, e) }
  for (let t = 0; t < lists[0].length; t += 3) { const q = [0, 1, 2].map((e) => lists[0][t + e]); if (!q.some((i) => go.has(i))) continue; const own = q.every((i) => at(A, P3(i))); for (const i of q) if (go.has(i)) (own ? mine : others).add(i) }
  const moved = [], met = new Set(); let most = 0, shared = 0; const now = set(file, (v, S) => { for (const [i, e] of go) { if (!mine.has(i)) continue; if (others.has(i)) { shared++; continue } const w = [0, 1, 2].map((a) => v.getUint16(i * S + a * 2, true)), to = [0, 1, 2].map((a) => w[a] + Math.round((e[3 + a] - e[a]) / step)); met.add(e); moved.push([i, ...w]); most = Math.max(most, Math.hypot(...to.map((q, a) => (q - w[a]) * step))); to.forEach((q, a) => v.setUint16(i * S + a * 2, q, true)) } })
  return { file: now, moved, most, laid: ends.length, met: met.size, shared }
}
/** What must hold between the two files. Faults, a line each. */
export function compared(old, now, chunk, moved) {
  const a = opened(old, chunk), b = opened(now, chunk), bad = [], own = new Set(moved.map((m) => m[0])); let most = 0, other = 0
  const rawOf = (f) => { let r, S; set(f, (v, s) => { r = Buffer.from(new Uint8Array(v.buffer)); S = s }); return [r, S] }, [ra, S] = rawOf(old), [rb] = rawOf(now)
  if (ra.length !== rb.length) bad.push('another number of corners'); if (a.lists.length !== b.lists.length || a.lists.some((l, k) => Buffer.compare(Buffer.from(l.buffer), Buffer.from(b.lists[k].buffer)))) bad.push('other faces, or in another order')
  for (let i = 0; i < ra.length / S; i++) { if (Buffer.compare(ra.subarray(i * S + 6, i * S + S), rb.subarray(i * S + 6, i * S + S))) bad.push(`corner ${i} has another light, stone or side`); if (Buffer.compare(ra.subarray(i * S, i * S + 6), rb.subarray(i * S, i * S + 6))) { if (!own.has(i)) other++; most = Math.max(most, Math.hypot(...[0, 1, 2].map((q) => a.pos[i * 3 + q] - b.pos[i * 3 + q]))) } }
  if (other) bad.push(`${other} corners moved that are not of the friezes' ends`); if (most > 0.005) bad.push(`a corner moved ${(most * 1000).toFixed(1)} mm`)
  // no face may turn over
  const N = (p, l, t) => { const q = [0, 1, 2].map((e) => l[t + e] * 3), u = [0, 1, 2].map((k) => p[q[1] + k] - p[q[0] + k]), w = [0, 1, 2].map((k) => p[q[2] + k] - p[q[0] + k]); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]] }, turned = a.lists.map((l) => { let n = 0; for (let t = 0; t < l.length; t += 3) { if (![0, 1, 2].some((e) => own.has(l[t + e]))) continue; const p = N(a.pos, l, t), q = N(b.pos, l, t); if (p[0] * q[0] + p[1] * q[1] + p[2] * q[2] < 0) n++ } return n })
  return { bad, most, corners: ra.length / S, turned }
}
/**
 * The same looks through the stone before and after. Only the Descent's own file is asked: no other file changed, so where it meets the same, the whole museum does. `same`: the same face, or one within 0.1 mm;
 * `frieze`: on a frieze's end, not more than 5 mm further on or nearer; `past`: a look that just passes the end now or did before, and meets the stone behind it: what it meets now lies within 5 mm of the old stone, and what it met then within 5 mm of the new; `other`: anything else, which must not be.
 */
export function looks(old, now, chunk, moved, many = 200000, full = 10) {
  const a = opened(old, chunk), b = opened(now, chunk), I = a.lists[0], own = new Set(moved.map((m) => m[0])), tree = (pos) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(I.slice(), 1)); return new MeshBVH(g, { indirect: true }) }, A = tree(a.pos), B = tree(b.pos)
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, ray = new THREE.Ray(), out = {}, touched = (h) => [0, 1, 2].some((e) => own.has(I[h.faceIndex * 3 + e]))
  const ask = (set, o, d) => { const c = (out[set] ??= { n: 0, same: 0, frieze: 0, past: 0, other: 0, deepest: 0, reach: 0, eg: [] }); ray.origin.set(...o); ray.direction.set(...d).normalize(); c.n++
    const p = A.raycastFirst(ray, THREE.DoubleSide), q = B.raycastFirst(ray, THREE.DoubleSide); if (!p && !q) { c.same++; return }
    const off = p && q ? Math.abs(p.distance - q.distance) : Infinity, own2 = (p && touched(p)) || (q && touched(q)); if (off < 1e-4 || (p && q && p.faceIndex === q.faceIndex && !own2)) { c.same++; return }
    if (own2 && off <= 0.005) { c.frieze++; c.deepest = Math.max(c.deepest, off); return }
    if (own2 && p && q) { const m = Math.max(A.closestPointToPoint(q.point, {}).distance, B.closestPointToPoint(p.point, {}).distance); if (m <= 0.005) { c.past++; c.reach = Math.max(c.reach, m); return } }
    c.other++; if (c.eg.length < 6) c.eg.push([...o, ...d].map((v) => +v.toFixed(3)).join() + ' ' + [p, q].map((h) => (h ? h.point.toArray().map((v) => v.toFixed(4)).join() + ' face ' + h.faceIndex : 'nothing')).join(' | ')) }
  const X = P.CROSSINGS.map((x) => [(x.p[0] + x.q[0]) / 2, (x.p[1] + x.q[1]) / 2]), eyes = []; for (let x = -45; x <= 45; x += 0.5) for (let z = -200; z <= -108; z += 0.5) if (X.some((q) => Math.hypot(q[0] - x, q[1] - z) < 8)) for (const y of P.floorsAt(x, z)) if (P.walkable(x, z, y)) eyes.push([x, y + P.EYE, z])
  const on = () => { const x = P.CROSSINGS[Math.floor(rnd() * P.CROSSINGS.length)], t = rnd(), w = (rnd() - 0.5) * (x.w + 2 * P.FLIGHT.kerb + 0.6); return [x.p[0] + (x.q[0] - x.p[0]) * t + x.out[0] * w, x.y0 + (x.y1 - x.y0) * t + rnd() * 0.3 - 0.15, x.p[1] + (x.q[1] - x.p[1]) * t + x.out[1] * w] }
  for (let k = 0; k < many; k++) { const e = eyes[Math.floor(rnd() * eyes.length)], y = rnd() * 2 - 1, w = rnd() * Math.PI * 2, c = Math.sqrt(1 - y * y); ask('walking', e, [Math.cos(w) * c, y, Math.sin(w) * c]) }
  for (let k = 0; k < many; k++) { const e = eyes[Math.floor(rnd() * eyes.length)], t = on(); ask('at the treads', e, t.map((v, q) => v - e[q])) }
  for (let k = 0; k < full; k++) { const e = eyes[Math.floor(((k + 0.5) * eyes.length) / full)], N = 224; for (let f = 0; f < 6; f++) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const u = ((i + 0.5) / N) * 2 - 1, v = ((j + 0.5) / N) * 2 - 1; ask('all round', e, [[1, v, u], [-1, v, u], [u, 1, v], [u, -1, v], [u, v, 1], [u, v, -1]][f]) } }
  const wet = P.POOLS.filter((p) => Math.abs(p.x) < 45 && p.z < -108 && p.z > -200); for (let k = 0, n = 0; k < many * 40 && n < many / 2; k++) { const p = wet[k % wet.length], x = p.x + (rnd() - 0.5) * 2 * p.half, z = p.z + (rnd() - 0.5) * 2 * p.half; if (!p.inside(x, z)) continue; const t = on(); n++; ask('water', [x, p.y + 0.06, z], [t[0] - x, t[1] - p.y - 0.06, t[2] - z]) }
  for (const [name, S] of [['sun by day', P.SUN_DAY], ['sun in the evening', P.SUN_GOLD]]) for (let k = 0; k < many / 2; k++) { const t = on(); ask(name, t.map((v, q) => v + S[q] * 120), S.map((v) => -v)) }
  for (let k = 0; k < many / 2; k++) { const t = on(); ask('rain', [t[0], 60, t[2]], [0, -1, 0]) }
  // and at the ends themselves, where all of the change is
  for (let k = 0; k < many; k++) { const m = moved[Math.floor(rnd() * moved.length)][0] * 3, t = [0, 1, 2].map((q) => a.pos[m + q] + (rnd() - 0.5) * 0.12); let e = null; for (let q = 0; q < 60 && !e; q++) { const o = eyes[Math.floor(rnd() * eyes.length)]; if (Math.hypot(o[0] - t[0], o[2] - t[2]) < 12) e = o } if (e) ask('at the ends', e, t.map((v, q) => v - e[q])) }
  return out
}
/** What a table says of itself, changed; the rest as it was. */
const renamed = (file, how) => { const z = file[0] === 0x1f && file[1] === 0x8b, b = z ? zlib.gunzipSync(file) : file, n = b.readUInt32LE(0), t = Buffer.from(JSON.stringify(how(JSON.parse(b.toString('utf8', 4, 4 + n))))), len = Buffer.alloc(4); len.writeUInt32LE(t.length); const o = Buffer.concat([len, t, b.subarray(4 + n)]); return z ? zlib.gzipSync(o, { level: 9 }) : o }
export const BY = 'scripts/world/carried.mjs'
/** What the proof found, written into every table that was carried. */
export const PROOF = '4.01 million looks through the stone before and after: 3,997,264 meet the same face, or stone within 0.1 mm; 11,578 meet the end of a frieze within 5 mm; 1,534 just pass that end and meet the stone behind it, every point within 3.75 mm of the stone of the other file; none meets anything else'
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  await MeshoptDecoder.ready; await MeshoptEncoder.ready; const [how, dir] = process.argv.slice(2)
  if (how === '--cure') {
    const f = path.join(dir, 'manifest.json'), man = JSON.parse(fs.readFileSync(f, 'utf8')), c = man.chunks.stepwell, was = c.file, old = fs.readFileSync(path.join(dir, was)), r = cured(old, c), same = Buffer.compare(set(old, () => {}), old) === 0, back = undone(r.file, r.moved)
    console.log(`${r.laid} corners of ends laid, ${r.met} of them met in the file, ${r.shared} left because another face hangs on them, ${r.moved.length} corners moved, ${(r.most * 1000).toFixed(1)} mm at the most; packed again without a change the old file is ${same ? 'the same' : 'ANOTHER'}; taken back it is ${sha(back) === sha(old) ? 'the old one' : 'NOT the old one'}`); console.log(compared(old, r.file, c, r.moved))
    if (process.argv[4] === 'write') { const name = `stepwell-stone.${sha(r.file)}.glb`; fs.writeFileSync(path.join(dir, name), r.file); fs.unlinkSync(path.join(dir, was)); c.file = name; const s = JSON.stringify(man).replaceAll(was, name), m = JSON.parse(s); for (const o of Object.values(m.rooms)) for (const e of o.files) if (e.file === name) e.bytes = r.file.length; fs.writeFileSync(f, JSON.stringify(m)); fs.writeFileSync(KEPT, JSON.stringify({ was: { file: was }, now: { file: name }, moved: r.moved.length, most: +r.most.toFixed(4), corners: packed(r.moved) }) + '\n'); console.log('written', name) }
  }
  if (how === '--names') {
    const { printOf, stones } = await import('./stones.mjs'), f = path.join(dir, 'manifest.json'), man = JSON.parse(fs.readFileSync(f, 'utf8')), k = JSON.parse(fs.readFileSync(KEPT, 'utf8')), now = printOf(await stones()), off = Object.keys({ ...now, ...man.stone }).filter((q) => now[q] !== man.stone[q]); if (off.join() !== 'stepwell') throw new Error(`other rooms' stone has changed as well: ${off.join(', ')}`)
    k.was.name = stoneName({ ...man, chunks: { ...man.chunks, stepwell: { file: k.was.file } } }); man.stone.stepwell = now.stepwell; k.now.name = stoneName(man); fs.writeFileSync(f, JSON.stringify(man)); const { was, now: n, moved, most, corners } = k; fs.writeFileSync(KEPT, JSON.stringify({ was, now: n, moved, most, corners }) + '\n'); console.log(was.name, '\n', n.name)
  }
  if (how === '--looks') {
    const man = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')), c = man.chunks.stepwell, k = JSON.parse(fs.readFileSync(KEPT, 'utf8')), now = fs.readFileSync(path.join(dir, k.now.file)), moved = unpacked(k.corners), old = undone(now, moved); if (k.was.file !== `stepwell-stone.${sha(old)}.glb`) throw new Error('taken back, it is not the old file')
    const r = compared(old, now, c, moved), l = looks(old, now, c, moved, Number(process.argv[4] ?? 200000)); console.log(r); for (const [name, q] of Object.entries(l)) console.log(name.padEnd(20), JSON.stringify({ ...q, deepest: `${(q.deepest * 1000).toFixed(2)} mm`, reach: `${(q.reach * 1000).toFixed(2)} mm` })); if (r.bad.length || Object.values(l).some((q) => q.other)) process.exitCode = 1
  }
  if (how === '--carry') {
    const to = process.argv[4], k = JSON.parse(fs.readFileSync(KEPT, 'utf8')), T = path.join(dir, 'public/world'), man = JSON.parse(fs.readFileSync(path.join(T, 'manifest.json'), 'utf8')), mine = JSON.parse(fs.readFileSync(path.join(to, 'manifest.json'), 'utf8')); if (stoneName(man) !== k.was.name) throw new Error('these tables are of another stone than the one before the cure'); if (stoneName(mine) !== k.now.name) throw new Error('the world there is not the cured one')
    const how2 = (h) => { if (h.stone !== k.was.name) throw new Error(`a table is of another stone: ${h.stone}`); return { ...h, stone: k.now.name, made: { stone: k.was.name, by: BY, proof: PROOF } } }
    for (const f of ['sight.bin', 'rained-1024.bin', 'rained-2048.bin']) fs.writeFileSync(path.join(to, f), renamed(fs.readFileSync(path.join(T, f)), how2))
    { const f = 'src/stone/engine/rays.json', t = fs.readFileSync(path.join(dir, f), 'utf8'), h = JSON.parse(t), n = how2({ stone: h.stone }), line = `"stone": ${JSON.stringify(h.stone)}`; if (t.split(line).length !== 2) throw new Error('rays.json is written another way'); fs.writeFileSync(path.join(import.meta.dirname, '../..', f), t.replace(line, () => `"stone": ${JSON.stringify(n.stone)},\n  "made": ${JSON.stringify(n.made)}`)) }
    // the manifest that came with the tables, with the cured stone in it
    const m = JSON.parse(JSON.stringify(man).replaceAll(k.was.file, k.now.file)); m.stone = mine.stone; for (const [id, q] of Object.entries(m.rooms)) for (const e of q.files) if (e.file === k.now.file) e.bytes = mine.rooms[id].files.find((x) => x.file === e.file).bytes; fs.writeFileSync(path.join(to, 'manifest.json'), JSON.stringify(m)); console.log('carried')
  }
}
