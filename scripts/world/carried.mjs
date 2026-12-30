/**
 * On 29 December 2026, when the stone was lit and its tables were being made, the ends of the friezes on the Descent's crossing stairs were found to stand in one plane with the risers beside them, a finger's breadth each.
 * They now reach 3 mm past them, as the plain courses do (rooms/stepwell.mjs, PAST). In the finished file the same corners were moved; their number and order stayed, so the light stays, and the tables
 * (sight.bin, rained-*.bin, rays.json) were carried over: they say `stone` the new name, and `made` the old one and this script. carried.json names the one pair that may be, and holds the old places of the corners that moved.
 * On the same evening three more things were mended in the finished files, the light left as it is: the narrow pieces of wall behind the slabs' ends on those stairs the strip under the Quarry's wedge holes and the ends of the knocked walls beside the main stair, where they lap over the calm ones, lie a few millimetres behind the faces they
 * lapped over in one plane; and the sill beside the main stair, which stopped in the middle of a plain wall, goes on to the border of the creeper (sill). The proof goes from the stone the tables were made for to the one that is shown.
 *   npx tsx scripts/world/carried.mjs --mend <world folder> <manifest of the first stone>   mends the finished files anew from the first ones (the manifest of a3e1bb16 has their lists), writes carried.json and the new name into the tables
 *   ... --looks <world folder> [how many]      sends the looks through both files; tests/unit/stone-carried.test.ts does so with fewer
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
import { PAST, sides, tiers } from './rooms/stepwell.mjs'
import { carve } from './rooms/quarry.mjs'
import { Chunk } from './kit/chunk.mjs'

export const KEPT = path.join(import.meta.dirname, 'carried.json'), WAS = 0
/** How far a strip that laps over a face lies behind it now, where both stood in one plane: the walls behind the slabs' ends on the Descent's stairs, the strip under the Quarry's wedge holes. */
export const BEHIND = 0.003, LAP = 0.004
const sha = (b) => createHash('sha1').update(b).digest('hex').slice(0, 8)
/** The friezes as the carving lays them, before and after: `ends` [x, y, z, x, y, z] of the corners that move, `all` the places of every corner of a piece that has such a one. */
export function edges(room = 'stepwell') {
  const quarry = (lap) => { const l = [], Z = Object.fromEntries([...P.ZONES.map((q) => q.id), 'pillars', 'terrain'].map((q) => [q, new Chunk(q)])), c = Z.quarry, was = c.patch; c.patch = function (f, nu, nv, ...o) { const q = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) q.push(f(i / nu, j / nv, i, j)); l.push(q); return was.call(this, f, nu, nv, ...o) }; carve(Z, lap); return l }
  const laid = (past, behind) => { const l = []; const c = { floor: 0, patch: (f, nu, nv) => { const q = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) q.push(f(i / nu, j / nv, i, j)); l.push(q) }, quad: (...q) => l.push(q.slice(0, 4)) }; sides(c, past, behind); return l }
  // the walls of the five terraces, in which two lines meet
  const walls = (behind) => { const l = [], c = new Chunk('stepwell'), all = (f, nu, nv) => { const q = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) q.push(f(i / nu, j / nv, i, j)); l.push(q) }; c.patch = all; c.quad = (...q) => l.push(q.slice(0, 4)); tiers(c, behind); return l }
  const a = room === 'quarry' ? quarry(0) : [...laid(WAS, 0), ...walls(0)], b = room === 'quarry' ? quarry(LAP) : [...laid(PAST, BEHIND), ...walls(BEHIND)], ends = new Map(), all = new Map(), name = (p) => p.map((v) => v.toFixed(5)).join(); if (a.length !== b.length || a.some((q, k) => q.length !== b[k].length)) throw new Error('the carving laid another number of corners')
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
export function cured(file, chunk, room = 'stepwell') {
  const { ends, all } = edges(room), step = chunk.ext / 65535, near = 1.5 * step, { pos, lists } = opened(file, chunk), net = (l) => { const m = new Map(); for (const e of l) { const k = e.slice(0, 3).map((v) => Math.floor(v / 0.01)).join(); m.set(k, [...(m.get(k) ?? []), e]) } return m }, E = net(ends), A = net(all)
  const at = (m, p) => { let best = near, e = null; for (let k = 0; k < 27; k++) for (const q of m.get(p.map((x, a) => Math.floor(x / 0.01) + (Math.floor(k / 3 ** a) % 3) - 1).join()) ?? []) { const l = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (l < best) { best = l; e = q } } return e }
  // a corner of the wall beside it may stand at the same place: the frieze's own are those of faces that lie on the frieze with all three
  const P3 = (i) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], go = new Map(), mine = new Set(), others = new Set(); for (let i = 0; i < pos.length / 3; i++) { const e = at(E, P3(i)); if (e) go.set(i, e) }
  for (let t = 0; t < lists[0].length; t += 3) { const q = [0, 1, 2].map((e) => lists[0][t + e]); if (!q.some((i) => go.has(i))) continue; const own = q.every((i) => at(A, P3(i))); for (const i of q) if (go.has(i)) (own ? mine : others).add(i) }
  const moved = [], met = new Set(); let most = 0, shared = 0; const now = set(file, (v, S) => { for (const [i, e] of go) { if (!mine.has(i)) continue; if (others.has(i)) { shared++; continue } const w = [0, 1, 2].map((a) => v.getUint16(i * S + a * 2, true)), to = [0, 1, 2].map((a) => w[a] + Math.round((e[3 + a] - e[a]) / step)); met.add(e); moved.push([i, ...w]); most = Math.max(most, Math.hypot(...to.map((q, a) => (q - w[a]) * step))); to.forEach((q, a) => v.setUint16(i * S + a * 2, q, true)) } })
  return { file: now, moved, most, laid: ends.length, met: met.size, shared }
}
const read = (v, bin) => { const e = v.extensions[X], o = new Uint8Array(e.count * e.byteStride); MeshoptDecoder.decodeGltfBuffer(o, e.count, e.byteStride, bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter); return o }
/** A walls' file written anew from its corners and its lists of faces. */
function written(j, raw, lists) {
  const S = j.bufferViews[0].extensions[X].byteStride, N = raw.length / S, code = [Buffer.from(MeshoptEncoder.encodeGltfBuffer(raw, N, S, 'ATTRIBUTES')), ...lists.map((l) => Buffer.from(MeshoptEncoder.encodeGltfBuffer(new Uint8Array(l.buffer, l.byteOffset, l.byteLength), l.length, 4, 'TRIANGLES')))]; let to = 0, lies = 0
  const views = j.bufferViews.map((v, k) => { const e = v.extensions[X], n = k ? lists[k - 1].length : N, q = { ...v, byteLength: n * e.byteStride, ...(k ? { byteOffset: lies } : {}), extensions: { [X]: { ...e, byteOffset: to, byteLength: code[k].length, count: n } } }; delete q.extensions[X].filter; lies += n * e.byteStride; to += pad(code[k]).length; return q }), body = Buffer.concat(code.map((c) => pad(c)))
  return glbOf(pad(Buffer.from(JSON.stringify({ ...j, accessors: j.accessors.map((a) => (a.bufferView === 0 ? { ...a, count: N } : a.bufferView > 0 ? { ...a, count: lists[a.bufferView - 1].length } : a)), bufferViews: views, buffers: [{ byteLength: body.length }, { ...j.buffers[1], byteLength: lies }] })), 32), body)
}
/** The landings beside the main flight, whose sill went round the corner and stopped where the landing ends, in the middle of the plain wall under its stair. */
export const SILLS = P.CROSSINGS.filter((x) => x.tier <= 2 && (x.from === 'main' || (x.tier === 2 && x.from === 'corner' && (x.face === 6 || x.face === 9)))).map((x) => { const l = Math.hypot(x.q[0] - x.p[0], x.q[1] - x.p[1]), D = [(x.q[0] - x.p[0]) / l, (x.q[1] - x.p[1]) / l], fall = (x.y0 - x.y1) / l
  return { x, D, of: (p) => { const a = p[0] - x.p[0], b = p[2] - x.p[1]; return [a * D[0] + b * D[1], a * x.out[0] + b * x.out[1], p[1] - x.y0] }, to: ([s, o, y]) => [x.p[0] + D[0] * s + x.out[0] * o, y + x.y0, x.p[1] + D[1] * s + x.out[1] * o], till: (y) => (-0.115 - 0.38 - y) / fall /* there the border of the creeper under the steps begins */ } })
const END = P.FLIGHT.tread / 2, WALL = 0.645 // where the landing ends, and the face of its wall
/**
 * The sill goes on to that border. Its own faces are laid once more, mirrored at the landing's end, with the light, the shade and the stone they have there, so that nothing jumps where they meet; what would pass the border ends on it, and its cut end is
 * the old one, set along the border. The faces go in at the end of the patch that has those they mirror, in every list, so the patches keep their number and their order. No corner that was there moves, no face goes.
 */
export function sill(file, chunk) {
  const n = file.readUInt32LE(12), j = JSON.parse(file.subarray(20, 20 + n)), bin = file.subarray(28 + n), S = j.bufferViews[0].extensions[X].byteStride, raw = read(j.bufferViews[0], bin), V = new DataView(raw.buffer), { pos, lists } = opened(file, chunk), N = raw.length / S, step = chunk.ext / 65535, more = [], born = [], made = new Map(), cells = chunk.cells.map((c) => [...c]), patches = chunk.patches.map((c) => c.map((l) => (l ? [...l] : l))), laid = SILLS.map(() => lists.map(() => [0, 0]))
  const at = (v) => [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]], near = SILLS.map((q) => q.x.p), oN = 8, oT = 24
  const corner = (i, v, cap) => { const name = `${i} ${v} ${cap}`; if (made.has(name)) return made.get(name); const q = SILLS[i], [s, o, y] = q.of(at(v)), b = raw.slice(v * S, v * S + S), w = new DataView(b.buffer), joint = !cap && s > END - 0.003
    if (!joint) { const p = q.to([cap ? q.till(y) : Math.min(2 * END - s, q.till(y)), o, y]); p.forEach((c, a) => w.setUint16(a * 2, Math.round((c - chunk.lo[a]) / step), true)) }
    if (!cap) { for (const f of [oN, oT]) { const x = w.getInt8(f), z = w.getInt8(f + 2), k = 2 * (x * q.D[0] + z * q.D[1]); w.setInt8(f, Math.max(-127, Math.min(127, Math.round(x - k * q.D[0])))); w.setInt8(f + 2, Math.max(-127, Math.min(127, Math.round(z - k * q.D[1])))) } w.setInt8(oT + 3, -w.getInt8(oT + 3)) }
    const k = N + more.length; more.push(b); born.push(v); made.set(name, k); return k }
  const P2 = (k) => [0, 1, 2].map((a) => new DataView(more[k - N].buffer).getUint16(a * 2, true)), flat = (f) => { const [a, b, c] = f.map(P2), u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]); return !(Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) > 0) }
  /** Is it of a sill, and which part: its face, or the cut end? */
  const mine = (f) => { const p = at(f[0]), i = near.findIndex((c, k) => Math.hypot(p[0] - c[0], p[2] - c[1]) < 1.6 && Math.abs(p[1] - SILLS[k].x.y0 + 1.35) < 0.2); if (i < 0) return null; const q = f.map((v) => SILLS[i].of(at(v))); if (!q.every(([s, o, y]) => s > -1.2 && s < END + 0.004 && o > 0.62 && o < 0.73 && y > -1.472 && y < -1.246)) return null
    if (q.every(([s]) => s > END - 0.004)) return [i, true]; return q.every(([, o]) => o > WALL - 0.002) && q.some(([, o]) => o > WALL + 0.004) ? [i, false] : null }
  const fresh = lists.map((l, s) => { const ranges = cells.flatMap((c, b) => c.flatMap((_, k) => (k % 2 || (k ? 1 : 0) !== s || !c[k + 1] ? [] : [{ c, k, from: c[k], n: c[k + 1], was: chunk.patches[b][k / 2], count: patches[b][k / 2] }]))).sort((a, b) => a.from - b.from), to = []; let done = 0
    for (const r of ranges) { for (let t = done; t < r.from; t++) to.push(l[t]); const start = to.length; let t = r.from
      r.was.forEach((n, p) => { const add = []; for (const e = t + n; t < e; t += 3) { const f = [l[t], l[t + 1], l[t + 2]]; to.push(...f); const m = mine(f); if (!m) continue; const [i, cap] = m, q = f.map((v) => corner(i, v, cap)), g = cap ? q : [q[0], q[2], q[1]]; if (flat(g)) continue; add.push(...g); laid[i][s][cap ? 1 : 0]++ } to.push(...add); r.count[p] += add.length })
      if (t !== r.from + r.n) throw new Error('patches and lists do not fit'); done = t; r.c[r.k] = start; r.c[r.k + 1] = to.length - start }
    for (let t = done; t < l.length; t++) to.push(l[t]); return Uint32Array.from(to) })
  const all = new Uint8Array((N + more.length) * S); all.set(raw); more.forEach((b, k) => all.set(b, (N + k) * S)); void V
  return { file: written(j, all, fresh), verts: N + more.length, indices: fresh[0].length, cells, patches, born, laid }
}
/** The file without the faces that were added, those with a corner past `verts`, and with the moved corners back. */
export function before(file, verts, moved) {
  const n = file.readUInt32LE(12), j = JSON.parse(file.subarray(20, 20 + n)), bin = file.subarray(28 + n), S = j.bufferViews[0].extensions[X].byteStride, raw = read(j.bufferViews[0], bin).slice(0, verts * S), lists = j.bufferViews.slice(1).map((v) => { const l = new Uint32Array(read(v, bin).buffer), o = []; for (let t = 0; t < l.length; t += 3) { const k = (l[t] >= verts) + (l[t + 1] >= verts) + (l[t + 2] >= verts); if (k === 0) o.push(l[t], l[t + 1], l[t + 2]); else if (k !== 3) throw new Error('an added face hangs on an old corner') } return Uint32Array.from(o) })
  const v = new DataView(raw.buffer); for (const [i, x, y, z] of moved) [x, y, z].forEach((w, a) => v.setUint16(i * S + a * 2, w, true)); return written(j, raw, lists)
}
/** What must hold between the two files. Faults, a line each. */
export function compared(old, now, chunk, moved, verts = 0) {
  if (verts) now = before(now, verts, []) // what was added is taken away again: nothing else may differ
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
 * The same looks through the stone before and after. Only the room's own file is asked: no other file changed, so where it meets the same, the whole museum does. `same`: the same face, or one within 0.1 mm;
 * `frieze`: on a frieze's end, not more than 5 mm further on or nearer; `past`: a look that just passes the end now or did before, and meets the stone behind it: what it meets now lies within 5 mm of the old stone, and what it met then within 5 mm of the new, or it went by into the sky; `sill`: on the new end of a sill, before the wall behind it, also past an edge that lies back now, if the wall behind both is the same; `other`: anything else, which must not be.
 */
export function looks(old, now, chunk, moved, many = 200000, full = 10, room = 'stepwell', verts = Infinity) {
  const a = opened(old, chunk), b = opened(now, chunk), own = new Set(moved.map((m) => m[0])), tree = ({ pos, lists: [I] }) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(I.slice(), 1)); return new MeshBVH(g, { indirect: true }) }, A = tree(a), B = tree(b)
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, ray = new THREE.Ray(), out = {}, touched = (h, l) => [0, 1, 2].some((e) => own.has(l[h.faceIndex * 3 + e])), added = (h) => b.lists[0][h.faceIndex * 3] >= verts
  const ask = (set, o, d) => { const c = (out[set] ??= { n: 0, same: 0, frieze: 0, past: 0, sill: 0, stands: 0, other: 0, deepest: 0, reach: 0, eg: [] }); ray.origin.set(...o); ray.direction.set(...d).normalize(); c.n++
    const p = A.raycastFirst(ray, THREE.DoubleSide), q = B.raycastFirst(ray, THREE.DoubleSide); if (!p && !q) { c.same++; return }
    const off = p && q ? Math.abs(p.distance - q.distance) : Infinity, own2 = (p && touched(p, a.lists[0])) || (q && touched(q, b.lists[0])); if (off < 1e-4) { c.same++; return }
    // the sill's new end: it stands before stone that was met there before, never the other way round, and nowhere farther from the old stone than it is deep
    if (p && q && added(q) && q.distance < p.distance) { const m = A.closestPointToPoint(q.point, {}).distance; c.stands = Math.max(c.stands, m); if (m <= 0.08) { c.sill++; return } }
    // both at once: the look just passes an edge that lies back now, and lands on the sill's new end behind it. Nothing opens: behind the edge, and behind that end, both have the same closed wall
    if (p && q && added(q) && touched(p, a.lists[0]) && p.distance < q.distance) {
      const wall = (T, l, from) => T.raycast(ray, THREE.FrontSide).filter((h) => h.distance > from + 1e-6 && !(l === b.lists[0] && added(h))).sort((x, y) => x.distance - y.distance)[0], w = wall(A, a.lists[0], p.distance), v = wall(B, b.lists[0], q.distance), m = B.closestPointToPoint(p.point, {}).distance, d = A.closestPointToPoint(q.point, {}).distance
      if (m <= 0.005 && d <= 0.08 && w && v && w.distance > q.distance && Math.abs(w.distance - v.distance) < 1e-4) { c.sill++; c.stands = Math.max(c.stands, d); c.reach = Math.max(c.reach, m); return }
    }
    if (own2 && off <= 0.005) { c.frieze++; c.deepest = Math.max(c.deepest, off); return }
    if (own2 && p && q) { const m = Math.max(A.closestPointToPoint(q.point, {}).distance, B.closestPointToPoint(p.point, {}).distance); if (m <= 0.005) { c.past++; c.reach = Math.max(c.reach, m); return } }
    // past the outer edge into the open sky, and now onto the lip of the same edge. The other way round it would be an opening, and is a fault
    if (!p && touched(q, b.lists[0])) { const m = A.closestPointToPoint(q.point, {}).distance; if (m <= 0.005) { c.past++; c.reach = Math.max(c.reach, m); return } }
    c.other++; if (c.eg.length < 6) c.eg.push([...o, ...d].map((v) => +v.toFixed(3)).join() + ' ' + [p, q].map((h) => (h ? h.point.toArray().map((v) => v.toFixed(4)).join() + ' face ' + h.faceIndex : 'nothing')).join(' | ')) }
  const Q = room === 'quarry', near = Q ? moved.filter((_, k) => k % 40 === 0).map((m) => [0, 1, 2].map((q) => a.pos[m[0] * 3 + q])) : [], X = Q ? near.map((q) => [q[0], q[2]]) : P.CROSSINGS.map((x) => [(x.p[0] + x.q[0]) / 2, (x.p[1] + x.q[1]) / 2]), eyes = [], [x0, x1, z0, z1] = Q ? [Math.min(...X.map((q) => q[0])) - 8, Math.max(...X.map((q) => q[0])) + 8, Math.min(...X.map((q) => q[1])) - 8, Math.max(...X.map((q) => q[1])) + 8] : [-45, 45, -200, -108]; for (let x = x0; x <= x1; x += 0.5) for (let z = z0; z <= z1; z += 0.5) if (X.some((q) => Math.hypot(q[0] - x, q[1] - z) < 8)) for (const y of P.floorsAt(x, z)) if (P.walkable(x, z, y)) eyes.push([x, y + P.EYE, z])
  const on = () => { if (Q) return near[Math.floor(rnd() * near.length)].map((v) => v + (rnd() - 0.5) * 0.6); const x = P.CROSSINGS[Math.floor(rnd() * P.CROSSINGS.length)], t = rnd(), w = (rnd() - 0.5) * (x.w + 2 * P.FLIGHT.kerb + 0.6); return [x.p[0] + (x.q[0] - x.p[0]) * t + x.out[0] * w, x.y0 + (x.y1 - x.y0) * t + rnd() * 0.3 - 0.15, x.p[1] + (x.q[1] - x.p[1]) * t + x.out[1] * w] }
  for (let k = 0; k < many; k++) { const e = eyes[Math.floor(rnd() * eyes.length)], y = rnd() * 2 - 1, w = rnd() * Math.PI * 2, c = Math.sqrt(1 - y * y); ask('walking', e, [Math.cos(w) * c, y, Math.sin(w) * c]) }
  for (let k = 0; k < many; k++) { const e = eyes[Math.floor(rnd() * eyes.length)], t = on(); ask('at the treads', e, t.map((v, q) => v - e[q])) }
  for (let k = 0; k < full; k++) { const e = eyes[Math.floor(((k + 0.5) * eyes.length) / full)], N = 224; for (let f = 0; f < 6; f++) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const u = ((i + 0.5) / N) * 2 - 1, v = ((j + 0.5) / N) * 2 - 1; ask('all round', e, [[1, v, u], [-1, v, u], [u, 1, v], [u, -1, v], [u, v, 1], [u, v, -1]][f]) } }
  const wet = Q ? [] : P.POOLS.filter((p) => Math.abs(p.x) < 45 && p.z < -108 && p.z > -200); for (let k = 0, n = 0; wet.length && k < many * 40 && n < many / 2; k++) { const p = wet[k % wet.length], x = p.x + (rnd() - 0.5) * 2 * p.half, z = p.z + (rnd() - 0.5) * 2 * p.half; if (!p.inside(x, z)) continue; const t = on(); n++; ask('water', [x, p.y + 0.06, z], [t[0] - x, t[1] - p.y - 0.06, t[2] - z]) }
  for (const [name, S] of [['sun by day', P.SUN_DAY], ['sun in the evening', P.SUN_GOLD]]) for (let k = 0; k < many / 2; k++) { const t = on(); ask(name, t.map((v, q) => v + S[q] * 120), S.map((v) => -v)) }
  for (let k = 0; k < many / 2; k++) { const t = on(); ask('rain', [t[0], 60, t[2]], [0, -1, 0]) }
  // and at the ends themselves, where all of the change is
  for (let k = 0; k < many; k++) { const m = moved[Math.floor(rnd() * moved.length)][0] * 3, t = [0, 1, 2].map((q) => a.pos[m + q] + (rnd() - 0.5) * 0.12); let e = null; for (let q = 0; q < 60 && !e; q++) { const o = eyes[Math.floor(rnd() * eyes.length)]; if (Math.hypot(o[0] - t[0], o[2] - t[2]) < 12) e = o } if (e) ask('at the ends', e, t.map((v, q) => v - e[q])) }
  const ends = SILLS.filter(() => !Q); for (let k = 0; k < many && ends.length; k++) { const q = ends[k % ends.length], t = q.to([END + rnd() * 1.1 - 0.1, WALL + rnd() * 0.08, -1.24 - rnd() * 0.24]); let e = null; for (let w = 0; w < 60 && !e; w++) { const o = eyes[Math.floor(rnd() * eyes.length)]; if (Math.hypot(o[0] - t[0], o[2] - t[2]) < 14 && q.of(o)[1] > WALL + 0.1) e = o } if (e) ask('at the sills', e, t.map((v, i) => v - e[i])) }
  return out
}
/** What a table says of itself, changed; the rest as it was. */
const renamed = (file, how) => { const z = file[0] === 0x1f && file[1] === 0x8b, b = z ? zlib.gunzipSync(file) : file, n = b.readUInt32LE(0), t = Buffer.from(JSON.stringify(how(JSON.parse(b.toString('utf8', 4, 4 + n))))), len = Buffer.alloc(4); len.writeUInt32LE(t.length); const o = Buffer.concat([len, t, b.subarray(4 + n)]); return z ? zlib.gzipSync(o, { level: 9 }) : o }
export const BY = 'scripts/world/carried.mjs'
/** What was proved, written into every table that was carried. */
export const PROOF = 'taken back, the files are those the tables were made for, byte for byte; no corner moved more than 5 mm, no face turned over or went; what was added, the end of six sills, stands on closed wall, no box of a patch grew by it; looks from the floors and the water, sun and rain meet the same stone, or such a corner within 5 mm, or that sill before the wall behind it; in the mountain\'s skin only second faces, which stand behind a face of the rock, lie up to 2.2 cm from where they were (tests/unit/stone-carried.test.ts)'
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  await MeshoptDecoder.ready; await MeshoptEncoder.ready; const [how, dir] = process.argv.slice(2)
  const f = path.join(dir, 'manifest.json'), man = JSON.parse(fs.readFileSync(f, 'utf8')), k = JSON.parse(fs.readFileSync(KEPT, 'utf8'))
  if (how === '--mend') {
    const name0 = stoneName(man), rooms = {}, first = JSON.parse(fs.readFileSync(process.argv[4], 'utf8')).chunks; if (name0 !== k.now.name) throw new Error('this is not the stone that is to be mended'); const swap = (a, b) => { fs.unlinkSync(path.join(dir, a)); return [a, b] }, names = []
    for (const room of ['stepwell', 'quarry']) {
      const c = man.chunks[room], now = fs.readFileSync(path.join(dir, c.file)), h = k.rooms[room], old = before(now, h.verts, unpacked(h.corners)), was = `${room}-stone.${sha(old)}.glb`; const had = c.verts; { const { verts, indices, cells, patches } = first[room]; if (verts !== h.verts) throw new Error('that manifest is of another stone'); Object.assign(c, { verts, indices, cells, patches }) } const r = cured(old, c, room), verts = c.verts; let file = r.file, added = null
      if (room === 'stepwell') { const q = sill(file, c); file = q.file; added = { corners: q.born.length, faces: q.laid }
        // the light of the corners, for the photograph, in its own file: the new corners have that of those they mirror
        const L = 12, all = new Uint8Array(q.verts * L); const lit = new Uint8Array(had * L); MeshoptDecoder.decodeVertexBuffer(lit, had, L, fs.readFileSync(path.join(dir, c.corners))); all.set(lit.subarray(0, verts * L)); q.born.forEach((v, i) => all.copyWithin((verts + i) * L, v * L, v * L + L)); const body = Buffer.from(MeshoptEncoder.encodeVertexBuffer(all, q.verts, L)), to = `${room}-stone-corners.${sha(body)}.bin`; names.push([...swap(c.corners, to), body.length]); fs.writeFileSync(path.join(dir, to), body); Object.assign(c, { verts: q.verts, indices: q.indices, cells: q.cells, patches: q.patches }) }
      if (sha(before(file, verts, r.moved)) !== sha(old)) throw new Error(`${room}: taken back, it is not the old file`); const to = `${room}-stone.${sha(file)}.glb`; names.push([...swap(c.file, to), file.length]); fs.writeFileSync(path.join(dir, to), file)
      rooms[room] = { was, now: to, verts, moved: r.moved.length, most: +r.most.toFixed(4), corners: packed(r.moved), ...(added ? { added } : {}) }; console.log(room, was, '->', to, r.moved.length, 'corners moved,', (r.most * 1000).toFixed(2), 'mm at the most', added ? JSON.stringify(added) : '')
    }
    let text = JSON.stringify(man); for (const [a, b] of names) text = text.replaceAll(a, b); const m = JSON.parse(text); for (const q of Object.values(m.rooms)) for (const o of q.files) { const n = names.find((x) => x[1] === o.file); if (n) o.bytes = n[2] } fs.writeFileSync(f, JSON.stringify(m)); const now = stoneName(m); fs.writeFileSync(KEPT, JSON.stringify({ was: { name: k.was.name }, now: { name: now }, rooms, ...(k.skin ? { skin: k.skin } : {}) }) + '\n')
    const made = { stone: k.was.name, by: BY, proof: PROOF }, how2 = (h) => { if (h.stone !== name0) throw new Error(`a table is of another stone: ${h.stone}`); return { ...h, stone: now, made } }
    for (const t of ['sight.bin', 'rained-1024.bin', 'rained-2048.bin']) fs.writeFileSync(path.join(dir, t), renamed(fs.readFileSync(path.join(dir, t)), how2))
    const R = path.join(import.meta.dirname, '../../src/stone/engine/rays.json'), t = fs.readFileSync(R, 'utf8'), h = JSON.parse(t), put = (t, key, a, b) => { const l = `"${key}": ${JSON.stringify(a)}`; if (t.split(l).length !== 2) throw new Error(`rays.json has ${key} written another way`); return t.replace(l, () => `"${key}": ${JSON.stringify(b)}`) }; fs.writeFileSync(R, put(put(t, 'stone', h.stone, how2({ stone: h.stone }).stone), 'made', h.made, made)); console.log(now)
  }
  if (how === '--looks') for (const [room, q] of Object.entries(k.rooms)) {
    const c = man.chunks[room], now = fs.readFileSync(path.join(dir, q.now)), moved = unpacked(q.corners), old = before(now, q.verts, moved); if (q.was !== `${room}-stone.${sha(old)}.glb`) throw new Error('taken back, it is not the old file')
    const was = { ...c, verts: q.verts }, r = compared(old, now, was, moved, q.verts), l = looks(old, now, was, moved, Number(process.argv[4] ?? 200000), 10, room, q.verts); console.log(room, r); for (const [name, x] of Object.entries(l)) console.log(room, name.padEnd(20), JSON.stringify({ ...x, deepest: `${(x.deepest * 1000).toFixed(2)} mm`, reach: `${(x.reach * 1000).toFixed(2)} mm`, stands: `${(x.stands * 1000).toFixed(1)} mm` })); if (r.bad.length || r.turned.some(Boolean) || Object.values(l).some((x) => x.other)) process.exitCode = 1
  }
}
