/**
 * The onion domes of the kiosks (kit/balconies.mjs, onion) were carved in eight rings: against the sky one saw their corners. Here they are rounded in the finished file, in height and round the
 * axis: new points on the curve the rings mean, each with the light of the two between which it lies. Twelve faint ribs, too shallow to be read as ribs, made the outline lumpy: above the lotus the dome is truly round, so the rings' own
 * points move there by up to a fiftieth of its radius. The lowest and the highest ring, where other stone begins, stay as they are.
 * New faces stay in the block and the patch of the one they divide, so every table that counts patches holds. Asked again it finds nothing more to do. For settle.mjs; with the next stone the kit gives them round.
 */
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import * as P from '../../src/stone/world/plan.ts'
import { glbOf, pad, X } from './corners.mjs'
import { MAT } from './kit/stone.mjs'

/** The rings, in parts of the dome's radius: how far out, how high. LOBE: the ribs as they were carved; SOFT: what is left of them, at the foot under the lotus and at the neck in its collar. */
export const RINGS = [[1.0, 0], [1.06, 0.1], [1.04, 0.35], [0.95, 0.62], [0.76, 0.9], [0.5, 1.12], [0.24, 1.28], [0.1, 1.38]], TOP = 2.05
const LAST = RINGS.length - 1, LOBE = (a) => 1 + 0.018 * Math.cos(a * 12), ease = (s) => { const q = Math.max(0, Math.min(1, s)); return q * q * (3 - 2 * q) }, SOFT = (a, t) => 1 + 0.018 * Math.cos(a * 12) * (ease(2 - t) + ease(t - LAST + 1)), gap = RINGS.slice(1).map((q, k) => Math.hypot(q[0] - RINGS[k][0], q[1] - RINGS[k][1]))
const lean = RINGS.map((q, k) => { const a = k ? [0, 1].map((i) => (q[i] - RINGS[k - 1][i]) / gap[k - 1]) : null, b = k < LAST ? [0, 1].map((i) => (RINGS[k + 1][i] - q[i]) / gap[k]) : null; return a && b ? [0, 1].map((i) => (a[i] * gap[k] + b[i] * gap[k - 1]) / (gap[k - 1] + gap[k])) : a ?? b })
/** The curve through all the rings, t counted in rings. */
export const curve = (t) => { const k = Math.min(LAST - 1, Math.max(0, Math.floor(t))), s = t - k, h = gap[k]; return [0, 1].map((i) => (2 * s ** 3 - 3 * s * s + 1) * RINGS[k][i] + (s ** 3 - 2 * s * s + s) * h * lean[k][i] + (3 * s * s - 2 * s ** 3) * RINGS[k + 1][i] + (s ** 3 - s * s) * h * lean[k + 1][i]) }
const spot = (d, a, t) => { const [r, y] = curve(t), q = r * d.r * SOFT(a, t); return [d.x + Math.sin(a) * q, d.y + y * d.r, d.z + Math.cos(a) * q] }
const facing = (d, a, t) => { const e = 1e-3, A = spot(d, a - e, t), B = spot(d, a + e, t), C = spot(d, a, t - e), D = spot(d, a, t + e), u = B.map((v, k) => v - A[k]), w = D.map((v, k) => v - C[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) * Math.sign(n[0] * Math.sin(a) + n[2] * Math.cos(a) || 1); return n.map((v) => v / l) }

/** Every dome of that make: x, z, its radius, and by how much a side may leave the curve, in metres; its height is read from the stone, at the tip of its finial. */
export const DOMES = [
  { chunk: 'terrain', x: (P.RIM.x0 + P.RIM.x1) / 2, z: P.RIM.z1 - 5, r: 2.7 * 0.92 * 0.9, off: 0.004 },
  ...[-1, 1].map((s) => ({ chunk: 'cleft', x: P.cleftX(P.CLEFT.z0) + s * 8.6, z: P.CLEFT.z0 - 0.7, r: 1.9 * 0.98, off: 0.012 })),
  ...[...Array(8)].map((_, i) => { const a = ((11.25 + 45 * i) * Math.PI) / 180; return { chunk: 'court', x: P.C1[0] + Math.sin(a) * 38.2, z: P.C1[1] - Math.cos(a) * 38.2, r: 1.15 * 0.98, off: 0.014 } }),
  ...[...Array(24).keys()].filter((k) => k * 15 >= 26 && k * 15 <= 334 && !(k % 2 && k % 3)).map((k) => { const a = (k * 15 * Math.PI) / 180; return { chunk: 'stepwell', x: P.C2[0] + Math.sin(a) * 38.4, z: P.C2[1] - Math.cos(a) * 38.4, r: (k % 3 ? 1.1 : 1.5) * 0.98, off: 0.014 } }),
]
const SIZE = { 5120: ['Int8', 1, 127], 5121: ['Uint8', 1, 255], 5122: ['Int16', 2, 32767], 5123: ['Uint16', 2, 65535], 5126: ['Float32', 4, 0] }, WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }
const read = (v, bin) => { const e = v.extensions[X], out = new Uint8Array(e.count * e.byteStride); MeshoptDecoder.decodeGltfBuffer(out, e.count, e.byteStride, bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter); return out }
/** Gives back the file and what the manifest has to say of it (`verts`, `indices`, `cells`, `patches`); `born`: the two points between which each new one lies; `found`: domes standing there, `split`: faces that were divided, `more`: faces won. */
export function rounded(file, chunk, domes) {
  const n0 = file.readUInt32LE(12), j = JSON.parse(file.subarray(20, 20 + n0)), out = { file, verts: chunk.verts, indices: chunk.indices, cells: chunk.cells, patches: chunk.patches, born: [], found: 0, split: 0, more: 0 }; if (!domes.length) return out
  const bin = file.subarray(28 + n0), S = j.bufferViews[0].extensions[X].byteStride, raw = read(j.bufferViews[0], bin), lists = j.bufferViews.slice(1).map((v) => new Uint32Array(read(v, bin).buffer)), at = j.meshes[0].primitives[0].attributes, count = raw.length / S, old = new DataView(raw.buffer)
  const part = (k) => { const a = j.accessors[at[k]], [kind, size, full] = SIZE[a.componentType]; return { name: k, off: a.byteOffset ?? 0, kind, size, full, n: WIDE[a.type] } }, parts = Object.keys(at).map(part), by = (k) => parts.find((q) => q.name === k), oP = by('POSITION').off, oN = by('NORMAL'), oS = by('_SURFACE').off, STEP = chunk.ext / 65535
  const pos = (v) => [0, 1, 2].map((a) => chunk.lo[a] + old.getUint16(v * S + oP + a * 2, true) * STEP), stone = (v) => raw[v * S + oS], where = new Map()
  // which points stand on the rings of a dome, and where: the dome, the way round, the ring
  const tips = domes.map(() => -1e9); for (let v = 0; v < count; v++) { const p = pos(v); domes.forEach((d, i) => { if (Math.hypot(p[0] - d.x, p[2] - d.z) < 0.02 * d.r + 2 * STEP && stone(v) === MAT.gold) tips[i] = Math.max(tips[i], p[1]) }) }
  const here = domes.flatMap((d, i) => (tips[i] < -1e8 ? [] : [{ ...d, y: tips[i] - TOP * d.r }])); out.found = here.length; if (!here.length) return out
  for (let v = 0; v < count; v++) { if (stone(v) === MAT.gold) continue; const p = pos(v); for (const d of here) { const x = p[0] - d.x, z = p[2] - d.z, q = Math.hypot(x, z); if (q > 1.2 * d.r) continue; const a = Math.atan2(x, z), t = RINGS.findIndex(([r, y]) => Math.abs(d.y + y * d.r - p[1]) < 2.5 * STEP && Math.abs(r * d.r * LOBE(a) - q) < 2.5 * STEP); if (t >= 0) where.set(v, { d, a, t, p }) } }
  // one that has points on the curve between its rings is round already
  const between = new Map(); for (let v = 0; v < count; v++) { if (stone(v) === MAT.gold) continue; const p = pos(v); for (const d of here) { const q = Math.hypot(p[0] - d.x, p[2] - d.z); if (q > 1.1 * d.r || where.has(v)) continue; for (let k = 2; k < 6; k++) { const [r, y] = curve(k + 0.5); if (Math.abs(d.y + y * d.r - p[1]) < 2 * STEP && Math.abs(r * d.r - q) < 2 * STEP) between.set(d, (between.get(d) ?? 0) + 1) } } }
  for (const [v, q] of where) if (between.get(q.d) >= 12) where.delete(v)
  const own = new Set(); for (const l of lists) for (let t = 0; t < l.length; t += 3) { const w = [0, 1, 2].map((k) => where.get(l[t + k])); if (w.every((q) => q && q.d === w[0].d)) for (let k = 0; k < 3; k++) own.add(l[t + k]) }
  for (const [v, q] of where) { if (!own.has(v)) where.delete(v); else if (q.t > 0 && q.t < LAST) q.p = spot(q.d, q.a, q.t) }
  const more = [], half = new Map(), bent = new Set(), get = (v) => (v < count ? { d: old, o: v * S } : { d: more[v - count].view, o: 0 }), F = 2 ** -20
  const middle = (u, w) => { const key = u < w ? u * 4194304 + w : w * 4194304 + u; let m = half.get(key); if (m !== undefined) return m; const [A, B] = u < w ? [where.get(u), where.get(w)] : [where.get(w), where.get(u)]
    let turn = B.a - A.a; while (turn > Math.PI + F) turn -= 2 * Math.PI; while (turn < -Math.PI - F) turn += 2 * Math.PI; const a = A.a + turn / 2, t = (A.t + B.t) / 2, p = spot(A.d, a, t), off = Math.hypot(...p.map((q, k) => q - (A.p[k] + B.p[k]) / 2)); m = { d: A.d, a, t, p, off, id: -1, u, w }; if ((A.t === 0 && B.t === 0) || (A.t === LAST && B.t === LAST)) m.off = 0; half.set(key, m); return m }
  const point = (m) => { if (m.id >= 0) return m.id; const view = new DataView(new ArrayBuffer(S)), A = get(m.u), B = get(m.w), n = facing(m.d, m.a, m.t)
    for (const q of parts) for (let k = 0; k < q.n; k++) { const o = q.off + k * q.size, a = A.d[`get${q.kind}`](A.o + o, true), b = B.d[`get${q.kind}`](B.o + o, true); let v = (a + b) / 2; if (q.name === 'POSITION') v = Math.max(0, Math.min(65535, k < 3 ? (m.p[k] - chunk.lo[k]) / STEP : v)); else if (q.name === 'NORMAL') v = k < 3 ? n[k] * (q.full || 1) : v; else if (q.name === '_SURFACE' && k === 0) v = a; else if (q.name === '_TAN' && k === 3) v = a; view[`set${q.kind}`](o, q.full ? Math.round(v) : v, true) }
    m.id = count + more.length; more.push({ view }); out.born.push([m.u, m.w]); where.set(m.id, m); return m.id }
  // a face is divided along each side that leaves its curve by more than is allowed; its neighbour asks the same of the same side, so no joint opens
  const divide = (face, off, deep = 0) => { const m = [0, 1, 2].map((k) => middle(face[k], face[(k + 1) % 3])), cut = m.map((q) => q.off > off && deep < 5), n = cut.filter(Boolean).length; if (!n) return [face]
    const [a, b, c] = face, id = m.map((q, k) => (cut[k] ? point(q) : -1)); let to; if (n === 3) to = [[a, id[0], id[2]], [id[0], b, id[1]], [id[2], id[1], c], [id[0], id[1], id[2]]]
    else { const k = n === 1 ? cut.indexOf(true) : (cut.indexOf(false) + 1) % 3, [A, B, C] = [face[k], face[(k + 1) % 3], face[(k + 2) % 3]], M = id[k], N = id[(k + 1) % 3]; to = n === 1 ? [[A, M, C], [M, B, C]] : [[M, B, N], [A, M, N], [A, N, C]] }
    return to.flatMap((f) => divide(f, off, deep + 1)) }
  const cells = chunk.cells?.map((c) => [...c]) ?? [[0, lists[0].length]], patches = chunk.patches?.map((c) => c.map((l) => (l ? [...l] : l))), far = chunk.far ?? []
  const was = (r, p) => chunk.patches[cells.indexOf(r.c)][r.k / 2][p]
  const fresh = lists.map((l, s) => { const ranges = cells.flatMap((c, b) => c.flatMap((_, k) => (k % 2 || (k ? 1 : 0) !== s || !c[k + 1] ? [] : [{ c, k, from: c[k], n: c[k + 1], count: patches?.[b][k / 2] }]))).sort((a, b) => a.from - b.from), to = []; let done = 0
    const copy = (a, b) => { for (let t = a; t < b; t++) to.push(l[t]) }
    for (const r of ranges) { if (r.from < done) throw new Error('blocks lie over one another'); copy(done, r.from); const start = to.length, err = r.k ? far[r.k / 2 - 1] * 0.5 : 0; let patch = 0, ends = r.count?.[0] ?? 0
      for (let t = r.from; t < r.from + r.n; t += 3) { while (r.count && t - r.from >= ends) ends += was(r, ++patch); const f = [l[t], l[t + 1], l[t + 2]], w = f.map((v) => where.get(v)); if (f[0] === f[1] || w.some((q) => !q || q.d !== w[0].d)) { to.push(...f); continue }
        if (stone(f[0]) === MAT.land) { to.push(f[0], f[0], f[0]); continue } // a second face against dark backs (kit/land.mjs): the dome is closed, and in its hollow neck it would now stand before the curve
        const q = divide(f, Math.max(w[0].d.off, err)); if (q.length > 1) { out.split++; out.more += q.length - 1; for (const v of q.flat()) bent.add(v) } for (const g of q) to.push(...g); if (r.count) r.count[patch] += (q.length - 1) * 3 }
      done = r.from + r.n; r.c[r.k] = start; r.c[r.k + 1] = to.length - start }
    copy(done, l.length); return Uint32Array.from(to) })
  if (!out.split) return out
  out.verts = count + more.length; out.indices = fresh[0].length; if (chunk.cells) out.cells = cells; if (patches) out.patches = patches; const all = new Uint8Array(out.verts * S), dw = new DataView(all.buffer); all.set(raw); more.forEach((q, k) => all.set(new Uint8Array(q.view.buffer), (count + k) * S))
  for (const [v, q] of where) if (v < count && bent.has(v) && q.t > 0 && q.t < LAST) { q.p.forEach((x, k) => dw.setUint16(v * S + oP + k * 2, Math.max(0, Math.min(65535, Math.round((x - chunk.lo[k]) / STEP))), true)); facing(q.d, q.a, q.t).forEach((x, k) => dw[`set${oN.kind}`](v * S + oN.off + k * oN.size, oN.full ? Math.round(x * oN.full) : x, true)) }
  const code = [Buffer.from(MeshoptEncoder.encodeGltfBuffer(all, out.verts, S, 'ATTRIBUTES')), ...fresh.map((l) => Buffer.from(MeshoptEncoder.encodeGltfBuffer(new Uint8Array(l.buffer), l.length, 4, 'TRIANGLES')))]; let to = 0, lies = 0
  const views = j.bufferViews.map((v, k) => { const e = v.extensions[X], n = k ? fresh[k - 1].length : out.verts, q = { ...v, byteLength: n * e.byteStride, ...(k ? { byteOffset: lies } : {}), extensions: { [X]: { ...e, byteOffset: to, byteLength: code[k].length, count: n } } }; lies += n * e.byteStride; to += pad(code[k]).length; return q }), body = Buffer.concat(code.map((c) => pad(c)))
  out.file = glbOf(pad(Buffer.from(JSON.stringify({ ...j, accessors: j.accessors.map((a) => (a.bufferView === 0 ? { ...a, count: out.verts } : a.bufferView > 0 ? { ...a, count: fresh[a.bufferView - 1].length } : a)), bufferViews: views, buffers: [{ byteLength: body.length }, { ...j.buffers[1], byteLength: lies }] })), 32), body); return out
}
