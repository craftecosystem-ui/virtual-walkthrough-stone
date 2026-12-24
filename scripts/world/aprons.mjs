/**
 * Gaps with width. Where two pieces of stone end beside one another without touching, a look goes between them. From the open edge of one a narrow apron is laid on, a few centimetres wide, running in
 * behind the other: nothing that was there moves. Which edges, how wide and how far tilted back is looked for beforehand with rays (each apron is seen from nowhere but through the gap) and kept as a list.
 * An apron takes light, stone and leaning from the edge it hangs on. It goes into every list of faces of the block that has the edge.
 */
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import { glbOf, pad, X } from './corners.mjs'
const read = (v, bin) => { const e = v.extensions[X], out = new Uint8Array(e.count * e.byteStride); MeshoptDecoder.decodeGltfBuffer(out, e.count, e.byteStride, bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter); return out }
export const less = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((q) => q / l) }
/** The outer side of an apron on the edge a→b of a face with the middle direction n: `wide` metres, tilted back by `tilt` degrees out of the face's own plane. */
export const outer = (a, b, n, wide, tilt) => { const d = unit(cross(less(b, a), n)), t = (tilt * Math.PI) / 180, w = d.map((q, i) => (q * Math.cos(t) - n[i] * Math.sin(t)) * wide); return [a.map((q, i) => q + w[i]), b.map((q, i) => q + w[i])] }
/** `list`: [ax,ay,az,bx,by,bz (the file's steps, in the face's own order), wide in mm, tilt]. Gives back what the manifest needs, `born` as seams.mjs does, `laid` and `lost` (edges of the list that this stone has not). */
export function aproned(file, chunk, list) {
  const n0 = file.readUInt32LE(12), j = JSON.parse(file.subarray(20, 20 + n0)), bin = file.subarray(28 + n0), S = j.bufferViews[0].extensions[X].byteStride, raw = read(j.bufferViews[0], bin), old = new DataView(raw.buffer), lists = j.bufferViews.slice(1).map((v) => new Uint32Array(read(v, bin).buffer)), count = raw.length / S, oP = j.accessors[j.meshes[0].primitives[0].attributes.POSITION].byteOffset ?? 0, step = chunk.ext / 65535
  const at = (v) => [0, 2, 4].map((o) => old.getUint16(v * S + oP + o, true)), want = new Map(list.map((l) => [l.slice(0, 6).join(), l])), firsts = new Set(list.map((l) => l.slice(0, 3).join())), found = new Set(), more = [], born = [], cells = chunk.cells.map((c) => [...c]), patches = chunk.patches.map((c) => c.map((l) => (l ? [...l] : l))), made = new Map(); let added = [0, 0]
  const near = new Uint8Array(count); for (let v = 0; v < count; v++) if (firsts.has(at(v).join())) near[v] = 1
  const corner = (u, p) => { const q = p.map((x) => Math.max(0, Math.min(65535, Math.round(x)))), k = u + ' ' + q; let v = made.get(k); if (v !== undefined) return v; const b = raw.slice(u * S, u * S + S), w = new DataView(b.buffer); q.forEach((x, i) => w.setUint16(oP + i * 2, x, true)); v = count + more.length; more.push(b); born.push([u, u, 0]); made.set(k, v); return v }
  const fresh = lists.map((l, s) => { const ranges = cells.flatMap((c, b) => c.flatMap((_, k) => (k % 2 || (k ? 1 : 0) !== s || !c[k + 1] ? [] : [{ c, k, from: c[k], n: c[k + 1], was: chunk.patches[b][k / 2], count: patches[b][k / 2] }]))).sort((a, b) => a.from - b.from), to = []; let done = 0
    for (const r of ranges) { if (r.from < done) throw new Error('blocks lie over one another'); for (let t = done; t < r.from; t++) to.push(l[t]); const start = to.length; let patch = 0, last = r.was?.[0] ?? 0
      for (let t = r.from; t < r.from + r.n; t += 3) { while (r.was && t - r.from >= last) last += r.was[++patch]; const f = [l[t], l[t + 1], l[t + 2]]; to.push(...f)
        for (let q = 0; q < 3; q++) { if (!near[f[q]]) continue; const u = f[q], v = f[(q + 1) % 3], a = at(u), b = at(v), e = want.get([...a, ...b].join()); if (!e) continue; const c = at(f[(q + 2) % 3]), n = cross(less(b, a), less(c, a)); if (!Math.hypot(...n)) continue; found.add(e)
          // the face's last corner names its stone and cut, and so do both faces of the apron: all four corners are the edge's own two or copies of them
          const [A, B] = outer(a, b, unit(n), e[6] / 1000 / step, e[7]), A2 = corner(u, A), B2 = corner(v, B); to.push(v, u, A2, v, A2, B2); added[s] += 2; if (r.count) r.count[patch] += 6 } }
      done = r.from + r.n; r.c[r.k] = start; r.c[r.k + 1] = to.length - start }
    for (let t = done; t < l.length; t++) to.push(l[t]); return Uint32Array.from(to) })
  const verts = count + more.length, all = new Uint8Array(verts * S); all.set(raw); more.forEach((b, k) => all.set(b, (count + k) * S))
  const code = [Buffer.from(MeshoptEncoder.encodeGltfBuffer(all, verts, S, 'ATTRIBUTES')), ...fresh.map((l) => Buffer.from(MeshoptEncoder.encodeGltfBuffer(new Uint8Array(l.buffer), l.length, 4, 'TRIANGLES')))]; let to = 0, lies = 0
  const views = j.bufferViews.map((v, k) => { const e = v.extensions[X], n = k ? fresh[k - 1].length : verts, q = { ...v, byteLength: n * e.byteStride, ...(k ? { byteOffset: lies } : {}), extensions: { [X]: { ...e, byteOffset: to, byteLength: code[k].length, count: n } } }; delete q.extensions[X].filter; lies += n * e.byteStride; to += pad(code[k]).length; return q }), body = Buffer.concat(code.map((c) => pad(c))), P = j.meshes[0].primitives[0].attributes.POSITION, V = new DataView(all.buffer), lo = [65535, 65535, 65535], hi = [0, 0, 0]
  for (let v = 0; v < verts; v++) for (let i = 0; i < 3; i++) { const x = V.getUint16(v * S + oP + i * 2, true); if (x < lo[i]) lo[i] = x; if (x > hi[i]) hi[i] = x }
  return { file: glbOf(pad(Buffer.from(JSON.stringify({ ...j, accessors: j.accessors.map((a, k) => (a.bufferView === 0 ? { ...a, count: verts, ...(k === P && a.min ? { min: lo, max: hi } : {}) } : a.bufferView > 0 ? { ...a, count: fresh[a.bufferView - 1].length } : a)), bufferViews: views, buffers: [{ byteLength: body.length }, { ...j.buffers[1], byteLength: lies }] })), 32), body), verts, indices: fresh[0].length, cells, patches, born, more: added, laid: found.size, lost: list.length - found.size }
}
