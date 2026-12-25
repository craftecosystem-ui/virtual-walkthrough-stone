/**
 * Joints without any width. Two pieces of stone share an edge, but each is divided at other places along it: no look goes through, and yet the graphics card, which rounds every edge by itself, leaves
 * single points empty there, and the sky or another room shows as a row of bright dots. In the finished file every edge on which a corner of another piece lies is divided at that corner, on both
 * sides, in every list of faces: then both run through the very same places. No corner that was there moves; a new one gets light, leaning and place on the maps by its share of the edge.
 * A face is divided into the fullest triangles its corners allow. A needle, metres long and a hair high, would be worse than the open joint: the chip works out light and stone wrongly on it and it
 * stands there as a row of bright dots. So no new face is slimmer than THIN, or than the one it came from; a corner that would force one is left out, on both sides of the joint.
 * New faces stay in the block and the patch of the one they divide. For settle.mjs, after whatever moves corners; a second time it finds nothing left to divide.
 */
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import { glbOf, pad, X } from './corners.mjs'

const SIZE = { 5120: ['Int8', 1], 5121: ['Uint8', 1], 5122: ['Int16', 2], 5123: ['Uint16', 2], 5126: ['Float32', 4] }, WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }, B = 4194304
/** Where it is done: rooms, and in them the place (metres, from and to), as long as that is not everywhere. On the Nave's floor it is not: there the faces run on for fifty metres behind one's back, and dividing them put new rows of points into the picture. */
export const SEAMS = [{ chunk: 'workshop', what: 'its rough walls and vault' }, { chunk: 'colossus', what: 'the steps of the pool', box: [57, -0.55, -120, 82, 0.06, -106] }]
/** Height to length of the slimmest face that may come into being. */
export const THIN = 1 / 2000
const read = (v, bin) => { const e = v.extensions[X], out = new Uint8Array(e.count * e.byteStride); MeshoptDecoder.decodeGltfBuffer(out, e.count, e.byteStride, bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter); return out }

/** A new corner may itself lie on a third piece's edge: asked again, but always against the edge as it was before anything was divided. Else a straight edge that meets a finely divided bow would be drawn onto it, one corner after another. */
export function seamed(file, chunk, { box, near = 1.5 } = {}) {
  const lines = new Map(), barred = new Set(); let out = { file, verts: chunk.verts, indices: chunk.indices, cells: chunk.cells, patches: chunk.patches, split: 0, more: [0, 0], born: [], left: 0 }
  for (let k = 0; k < 8; k++) { const r = once(out.file, { ...chunk, cells: out.cells, patches: out.patches }, near, lines, barred, box); if (!r.split) return { ...out, left: barred.size }; out = { ...r, split: out.split + r.split, more: out.more.map((n, q) => n + r.more[q]), born: [...out.born, ...r.born] } }
  throw new Error('no end to dividing')
}
/** Gives back the file and what the manifest has to say of it (`verts`, `indices`, `cells`, `patches`); `born`: for each new corner the two between which it lies and its share of the second; `split`: faces divided, `more`: faces won, in the fine list and in the coarser ones. `near`: how many of the file's steps a corner may lie beside the edge. */
function once(file, chunk, near, lines, barred, box) {
  const n0 = file.readUInt32LE(12), j = JSON.parse(file.subarray(20, 20 + n0)), bin = file.subarray(28 + n0), S = j.bufferViews[0].extensions[X].byteStride, raw = read(j.bufferViews[0], bin), old = new DataView(raw.buffer), lists = j.bufferViews.slice(1).map((v) => new Uint32Array(read(v, bin).buffer)), at = j.meshes[0].primitives[0].attributes, count = raw.length / S
  const parts = Object.keys(at).map((k) => { const a = j.accessors[at[k]], [kind, size] = SIZE[a.componentType]; return { name: k, off: a.byteOffset ?? 0, kind, size, n: WIDE[a.type] } }), oP = parts.find((q) => q.name === 'POSITION').off, out = { file, verts: count, indices: lists[0].length, cells: chunk.cells, patches: chunk.patches, born: [], split: 0, more: [0, 0] }
  // every place once
  const id = new Uint32Array(count), P = [], ids = new Map(); for (let v = 0; v < count; v++) { const o = v * S + oP, x = old.getUint16(o, true), y = old.getUint16(o + 2, true), z = old.getUint16(o + 4, true), k = (x * 65536 + y) * 65536 + z; let i = ids.get(k); if (i === undefined) { ids.set(k, (i = P.length / 3)); P.push(x, y, z) } id[v] = i } ids.clear()
  const cells = chunk.cells?.map((c) => [...c]) ?? [[0, lists[0].length]], patches = chunk.patches?.map((c) => c.map((l) => (l ? [...l] : l))), name = (a, b) => (a < b ? a * B + b : b * B + a)
  // the edges that no second face of the same list shares, of every block and every list
  const free = new Set(), ends = new Set()
  for (const c of cells) for (let k = 0; k < c.length; k += 2) { if (!c[k + 1]) continue; const l = lists[k ? 1 : 0], m = new Map(); for (let t = c[k]; t < c[k] + c[k + 1]; t += 3) { const f = [id[l[t]], id[l[t + 1]], id[l[t + 2]]]; if (f[0] === f[1] || f[1] === f[2] || f[2] === f[0]) continue; for (let q = 0; q < 3; q++) { const e = name(f[q], f[(q + 1) % 3]); m.set(e, m.has(e)) } } for (const [e, shared] of m) if (!shared) { free.add(e); ends.add(Math.floor(e / B)); ends.add(e % B) } }
  // which corners lie on them, in order from the edge's first place to its second
  const G = Math.max(64, Math.round((0.12 / chunk.ext) * 65535)), cell = (x, y, z) => (Math.floor(x / G) * 2048 + Math.floor(y / G)) * 2048 + Math.floor(z / G), grid = new Map(), on = new Map(); for (const i of ends) { const k = cell(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), l = grid.get(k); if (l) l.push(i); else grid.set(k, [i]) }
  const word = (v) => `${P[v * 3]},${P[v * 3 + 1]},${P[v * 3 + 2]}`, say = (a, b) => { const x = word(a), y = word(b); return x < y ? x + ' ' + y : y + ' ' + x }, beside = (v, [A, d]) => { const p = [0, 1, 2].map((k) => P[v * 3 + k] - A[k]), s = (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2); return Math.hypot(...p.map((q, k) => q - s * d[k])) }
  for (const e of free) { const a = Math.floor(e / B), b = e % B, A = [P[a * 3], P[a * 3 + 1], P[a * 3 + 2]], d = [P[b * 3] - A[0], P[b * 3 + 1] - A[1], P[b * 3 + 2] - A[2]], L2 = d[0] ** 2 + d[1] ** 2 + d[2] ** 2, L = Math.sqrt(L2), M = Math.ceil(L / G) + 1, seen = new Set(), l = [], whole = lines.get(say(a, b))
    for (let s = 0; s <= M; s++) for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) { const k = cell(A[0] + (d[0] * s) / M + x * G, A[1] + (d[1] * s) / M + y * G, A[2] + (d[2] * s) / M + z * G); if (seen.has(k)) continue; seen.add(k)
      for (const v of grid.get(k) ?? []) { if (v === a || v === b || (box && [0, 1, 2].some((k) => { const m = chunk.lo[k] + (P[v * 3 + k] * chunk.ext) / 65535; return m < box[k] || m > box[k + 3] }))) continue; const p = [P[v * 3] - A[0], P[v * 3 + 1] - A[1], P[v * 3 + 2] - A[2]], w = (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / L2; if (w * L < 2 * near || (1 - w) * L < 2 * near) continue; if (p[0] ** 2 + p[1] ** 2 + p[2] ** 2 - w * w * L2 <= near * near && (!whole || beside(v, whole) <= near) && !barred.has(`${whole?.[2] ?? say(a, b)}|${word(v)}`)) l.push([w, v]) } }
    if (l.length) { on.set(e, l.sort((p, q) => p[0] - q[0])) } }
  if (!on.size) return out
  const more = [], made = new Map(), get = (v) => (v < count ? { d: old, o: v * S } : { d: more[v - count], o: 0 }), place = (v) => (v < count ? id[v] : more[v - count].place)
  const point = (u, w, share, v) => { if (u > w) [u, w, share] = [w, u, 1 - share]; const key = `${u} ${w} ${v}`; let q = made.get(key); if (q !== undefined) return q; const view = new DataView(new ArrayBuffer(S)), a = get(u), b = get(w)
    for (const p of parts) for (let k = 0; k < p.n; k++) { const o = p.off + k * p.size, x = a.d[`get${p.kind}`](a.o + o, true), y = b.d[`get${p.kind}`](b.o + o, true), whole = (p.name === '_SURFACE' && k === 0) || (p.name === '_TAN' && k === 3); view[`set${p.kind}`](o, p.name === 'POSITION' ? (k < 3 ? P[v * 3 + k] : x) : whole ? x : p.kind === 'Float32' ? x + (y - x) * share : Math.round(x + (y - x) * share), true) }
    q = count + more.length; view.place = v; more.push(view); made.set(key, q); out.born.push([u, w, share]); return q }
  const at3 = (i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], less = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  /** twice the area as a direction, and height to length */
  const shape = (a, b, c) => { const u = less(b, a), v = less(c, a), n = cross(u, v), w = less(c, b); return [n, Math.sqrt(dot(n, n)) / Math.max(dot(u, u), dot(v, v), dot(w, w))] }
  const sides = (i) => [0, 1, 2].map((q) => { const a = i[q], b = i[(q + 1) % 3], x = (on.get(name(a, b)) ?? []).map((o) => o[1]).filter((v) => v !== i[(q + 2) % 3]); return a < b ? x : x.reverse() })
  /** The rim of a face with all its corners, and the fullest triangles over it (least sum of (length / height)²): [triangles as places on the rim, null when none will do]. */
  const fullest = (i, todo) => { const rim = [], side = []; todo.forEach((l, q) => { rim.push(i[q], ...l); side.push(1 << q | 1 << (q + 2) % 3, ...l.map(() => 1 << q)) }); const n = rim.length, p = rim.map(at3), [N, was] = shape(at3(i[0]), at3(i[1]), at3(i[2])), least = Math.min(THIN, was * 0.999), cost = new Float64Array(n * n), by = new Int32Array(n * n)
    for (let w = 2; w < n; w++) for (let a = 0; a + w < n; a++) { const b = a + w; let best = Infinity, m = -1; for (let k = a + 1; k < b; k++) { const c = cost[a * n + k] + cost[k * n + b]; if (c >= best || side[a] & side[k] & side[b]) continue; const [d, r] = shape(p[a], p[k], p[b]); if (r < least || dot(d, N) <= 0) continue; const all = c + 1 / (r * r); if (all < best) { best = all; m = k } } cost[a * n + b] = best; by[a * n + b] = m }
    if (cost[n - 1] === Infinity) return null; const to = [], walk = (a, b) => { if (b - a < 2) return; const k = by[a * n + b]; to.push([a, k, b]); walk(a, k); walk(k, b) }; walk(0, n - 1); return to }
  // corners that only needles could reach are left out, for every face on that edge, until all the others will do
  const faces = new Map(); lists.forEach((l, s) => { for (const c of cells) for (let k = s ? 2 : 0; k < (s ? c.length : 2); k += 2) for (let t = c[k]; t < c[k] + (c[k + 1] ?? 0); t += 3) { const i = [id[l[t]], id[l[t + 1]], id[l[t + 2]]]; if (i[0] === i[1] || i[1] === i[2] || i[2] === i[0]) continue; if (sides(i).some((q) => q.length)) faces.set(i.join(), i) } })
  const cuts = new Map(), wait = new Set(faces.keys()), users = new Map(); for (const [k, i] of faces) for (let q = 0; q < 3; q++) { const e = name(i[q], i[(q + 1) % 3]); if (on.has(e)) users.set(e, [...(users.get(e) ?? []), k]) }
  const bar = (e, v) => { const a = Math.floor(e / B), b = e % B, l = on.get(e).filter((o) => o[1] !== v); barred.add(`${lines.get(say(a, b))?.[2] ?? say(a, b)}|${word(v)}`); if (l.length) on.set(e, l); else on.delete(e); for (const k of users.get(e)) wait.add(k) }
  while (wait.size) for (const k of [...wait]) { wait.delete(k); const i = faces.get(k), todo = sides(i); if (!todo.some((l) => l.length)) { cuts.delete(k); continue } const c = fullest(i, todo); if (c) { cuts.set(k, c); continue }
    // the corner that lies nearest to another one on its side goes first
    let worst; todo.forEach((l, q) => { const all = [i[q], ...l, i[(q + 1) % 3]].map(at3), gap = (x, y) => { const d = less(all[x], all[y]); return dot(d, d) }; l.forEach((v, m) => { const g = Math.min(gap(m, m + 1), gap(m + 1, m + 2)); if (!worst || g < worst[0]) worst = [g, name(i[q], i[(q + 1) % 3]), v] }) }); bar(worst[1], worst[2]) }
  if (!on.size) return out
  for (const [e, l] of on) { const a = Math.floor(e / B), b = e % B, key = say(a, b), line = lines.get(key) ?? [at3(a), less(at3(b), at3(a)), key], all = [a, ...l.map((q) => q[1]), b]; for (let k = 1; k < all.length; k++) lines.set(say(all[k - 1], all[k]), line) }
  const share = (v, a, b) => { const A = at3(a), d = less(at3(b), A); return Math.max(0, Math.min(1, dot(less(at3(v), A), d) / dot(d, d))) }
  const divide = (f, i, c) => { const rim = []; sides(i).forEach((l, q) => { const g = (q + 1) % 3; rim.push(f[q], ...l.map((v) => point(f[q], f[g], share(v, i[q], i[g]), v))) }); return c.map((t) => t.map((k) => rim[k])) }
  const fresh = lists.map((l, s) => { const ranges = cells.flatMap((c, b) => c.flatMap((_, k) => (k % 2 || (k ? 1 : 0) !== s || !c[k + 1] ? [] : [{ c, k, from: c[k], n: c[k + 1], was: chunk.patches?.[b][k / 2], count: patches?.[b][k / 2] }]))).sort((a, b) => a.from - b.from), to = []; let done = 0
    for (const r of ranges) { if (r.from < done) throw new Error('blocks lie over one another'); for (let t = done; t < r.from; t++) to.push(l[t]); const start = to.length; let patch = 0, last = r.was?.[0] ?? 0
      for (let t = r.from; t < r.from + r.n; t += 3) { while (r.was && t - r.from >= last) last += r.was[++patch]; const f = [l[t], l[t + 1], l[t + 2]], i = f.map(place); if (i[0] === i[1] || i[1] === i[2] || i[2] === i[0]) { to.push(...f); continue }
        const cut = cuts.get(i.join()), g = cut ? divide(f, i, cut) : [f]
        if (g.length > 1) { out.split++; out.more[s] += g.length - 1; if (r.count) r.count[patch] += (g.length - 1) * 3 } for (const q of g) to.push(...q) }
      done = r.from + r.n; r.c[r.k] = start; r.c[r.k + 1] = to.length - start }
    for (let t = done; t < l.length; t++) to.push(l[t]); return Uint32Array.from(to) })
  out.verts = count + more.length; out.indices = fresh[0].length; if (chunk.cells) out.cells = cells; if (patches) out.patches = patches; const all = new Uint8Array(out.verts * S); all.set(raw); more.forEach((q, k) => all.set(new Uint8Array(q.buffer), (count + k) * S))
  const code = [Buffer.from(MeshoptEncoder.encodeGltfBuffer(all, out.verts, S, 'ATTRIBUTES')), ...fresh.map((l) => Buffer.from(MeshoptEncoder.encodeGltfBuffer(new Uint8Array(l.buffer), l.length, 4, 'TRIANGLES')))]; let to = 0, lies = 0
  const views = j.bufferViews.map((v, k) => { const e = v.extensions[X], n = k ? fresh[k - 1].length : out.verts, q = { ...v, byteLength: n * e.byteStride, ...(k ? { byteOffset: lies } : {}), extensions: { [X]: { ...e, byteOffset: to, byteLength: code[k].length, count: n } } }; delete q.extensions[X].filter; lies += n * e.byteStride; to += pad(code[k]).length; return q }), body = Buffer.concat(code.map((c) => pad(c)))
  out.file = glbOf(pad(Buffer.from(JSON.stringify({ ...j, accessors: j.accessors.map((a) => (a.bufferView === 0 ? { ...a, count: out.verts } : a.bufferView > 0 ? { ...a, count: fresh[a.bufferView - 1].length } : a)), bufferViews: views, buffers: [{ byteLength: body.length }, { ...j.buffers[1], byteLength: lies }] })), 32), body); return out
}
