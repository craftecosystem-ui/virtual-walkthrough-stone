/**
 * Over the ten narrower doors of the great court the passage's ceiling followed the star's point inwards, while the arch hangs on the line across the point's mouth: between the two a triangle of open sky stood over
 * the arch. It is closed with one face at the height of the ceiling, on three corners which the ceiling has already, so that stone, light and place on the sheet run on. The face goes in as the last
 * of the patch that has the ceiling's own, in every list of its block: the patches keep their number and their order, and shows.mjs --carry finds the new one. For settle.mjs; a second time, or where the ceiling was built as far as the arch (courtwall.mjs), there is nothing to do.
 */
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import * as P from '../../src/stone/world/plan.ts'
import { glbOf, pad, X } from './corners.mjs'
/** The ceiling's corners at each door: one side of the point's mouth, the tip, the other side. */
export const MOUTHS = P.OPEN_POINTS.filter((az) => az % 90).map((az) => { const { w, h } = P.portal(az), a = (az * Math.PI) / 180, D = [Math.sin(a), -Math.cos(a)], T = [Math.cos(a), Math.sin(a)], at = (r, q) => [P.C1[0] + D[0] * r + T[0] * q, h, P.C1[1] + D[1] * r + T[1] * q]; return { az, at: [at(P.COURT.r - w / 2, -w / 2), at(P.COURT.r, 0), at(P.COURT.r - w / 2, w / 2)] } })
const NEAR = 0.006
export function browed(file, chunk) {
  const n0 = file.readUInt32LE(12), j = JSON.parse(file.subarray(20, 20 + n0)), bin = file.subarray(28 + n0), read = (v) => { const e = v.extensions[X], out = new Uint8Array(e.count * e.byteStride); MeshoptDecoder.decodeGltfBuffer(out, e.count, e.byteStride, bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter); return out }
  const S = j.bufferViews[0].extensions[X].byteStride, raw = read(j.bufferViews[0]), V = new DataView(raw.buffer), lists = j.bufferViews.slice(1).map((v) => new Uint32Array(read(v).buffer)), step = chunk.ext / 65535, N = raw.length / S, A = j.meshes[0].primitives[0].attributes, off = (k) => j.accessors[A[k]].byteOffset ?? 0, oP = off('POSITION'), oN = off('NORMAL')
  const kind = new Map(), ends = MOUTHS.map(() => [[], [], []]); for (let v = 0; v < N; v++) { if (V.getInt8(v * S + oN + 1) > -120) continue; const p = [0, 2, 4].map((o, i) => V.getUint16(v * S + oP + o, true) * step + chunk.lo[i]); MOUTHS.forEach((m, i) => m.at.forEach((c, k) => { if (Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) < NEAR) { kind.set(v, [i, k]); ends[i][k].push(v) } })) }
  const cells = chunk.cells.map((c) => [...c]), patches = chunk.patches.map((c) => c.map((l) => (l ? [...l] : l))), laid = MOUTHS.map(() => [0, 0, 0, 0]), done = MOUTHS.map(() => [0, 0, 0, 0])
  const fresh = lists.map((l, s) => { const ranges = cells.flatMap((c, b) => c.flatMap((_, k) => (k % 2 || (k ? 1 : 0) !== s || !c[k + 1] ? [] : [{ c, k, from: c[k], n: c[k + 1], was: chunk.patches[b][k / 2], count: patches[b][k / 2] }]))).sort((a, b) => a.from - b.from), to = []; let at = 0
    // a mouth that is closed already, in this list and at this coarseness
    for (const r of ranges) for (let t = r.from; t < r.from + r.n; t += 3) { const q = [kind.get(l[t]), kind.get(l[t + 1]), kind.get(l[t + 2])]; if (q[0] && q[1] && q[2] && new Set(q.map((x) => x[1])).size === 3) done[q[0][0]][r.k / 2]++ }
    for (const r of ranges) { for (let t = at; t < r.from; t++) to.push(l[t]); const start = to.length, L = r.k / 2; let patch = 0, last = r.was?.[0] ?? r.n, more = []
      for (let t = r.from; t < r.from + r.n; t += 3) { to.push(l[t], l[t + 1], l[t + 2])
        for (let q = 0; q < 3; q++) { const u = l[t + q], v = l[t + ((q + 1) % 3)], a = kind.get(u), b = kind.get(v); if (!a || !b || a[1] === b[1] || (a[1] !== 1 && b[1] !== 1) || laid[a[0]][L] || done[a[0]][L]) continue; more.push(v, u, ends[a[0]][a[1] + b[1] === 1 ? 2 : 0][0]); laid[a[0]][L]++ }
        while (t + 3 - r.from >= last && patch < (r.was?.length ?? 1)) { to.push(...more); if (r.count) r.count[patch] += more.length; more = []; last += r.was?.[++patch] ?? Infinity } }
      at = r.from + r.n; r.c[r.k] = start; r.c[r.k + 1] = to.length - start }
    for (let t = at; t < l.length; t++) to.push(l[t]); return Uint32Array.from(to) })
  const levels = Math.max(...cells.map((c) => c.length / 2)), sum = (q) => q.reduce((n, x) => n + x, 0), count = laid.reduce((n, q) => n + sum(q), 0), left = MOUTHS.filter((_, i) => ends[i][1].length && sum(laid[i]) + sum(done[i]) !== levels).map((m) => m.az); if (!count) return { file, laid: 0, left }
  const was = chunk.patches.flatMap((c) => c[0]), grown = patches.flatMap((c) => c[0]).flatMap((n, p) => (n === was[p] ? [] : [p])) // counted through all blocks, as the lists of what the pools mirror do
  // where the new faces lie on the light map, and the ceiling's faces beside them there: for browlight.mjs
  const oM = off('_MAP'), on = (v) => [V.getUint16(v * S + oM, true) / 65535, V.getUint16(v * S + oM + 2, true) / 65535], name = (v) => V.getUint32(v * S + oM, true), pieces = MOUTHS.flatMap((_, i) => { if (!laid[i][0]) return []; const face = [0, 1, 2].map((k) => on(ends[i][k][0])), near = [], own = new Set([0, 1, 2].map((k) => name(ends[i][k][0]))), [u0, v0] = face[1], l = lists[0]
    for (let t = 0; t < l.length; t += 3) if (Math.abs(on(l[t])[0] - u0) < 0.04 && Math.abs(on(l[t])[1] - v0) < 0.05) near.push([l[t], l[t + 1], l[t + 2]])
    const ceiling = new Set(); for (let more = true; more;) { more = false; for (const f of near) if (!ceiling.has(f) && f.some((v) => own.has(name(v)))) { ceiling.add(f); f.forEach((v) => own.add(name(v))); more = true } } return [{ face, ceiling: [...ceiling].map((f) => f.map(on)) }] })
  const code = [Buffer.from(MeshoptEncoder.encodeGltfBuffer(raw, N, S, 'ATTRIBUTES')), ...fresh.map((l) => Buffer.from(MeshoptEncoder.encodeGltfBuffer(new Uint8Array(l.buffer), l.length, 4, 'TRIANGLES')))]; let to = 0, lies = 0
  const views = j.bufferViews.map((v, k) => { const e = v.extensions[X], n = k ? fresh[k - 1].length : N, q = { ...v, byteLength: n * e.byteStride, ...(k ? { byteOffset: lies } : {}), extensions: { [X]: { ...e, byteOffset: to, byteLength: code[k].length, count: n } } }; delete q.extensions[X].filter; lies += n * e.byteStride; to += pad(code[k]).length; return q }), body = Buffer.concat(code.map((c) => pad(c)))
  return { file: glbOf(pad(Buffer.from(JSON.stringify({ ...j, accessors: j.accessors.map((a) => (a.bufferView > 0 ? { ...a, count: fresh[a.bufferView - 1].length } : a)), bufferViews: views, buffers: [{ byteLength: body.length }, { ...j.buffers[1], byteLength: lies }] })), 32), body), indices: fresh[0].length, cells, patches, laid: count, left, pieces, grown }
}
