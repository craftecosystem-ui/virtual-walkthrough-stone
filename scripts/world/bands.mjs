/**
 * A band of carving that runs once round a body must close on itself: it has to be a whole number of its sheet's lengths long, or a hard upright seam stands where its end meets its beginning. In the
 * finished file its place along the sheet is stretched to the nearest whole number. And the upper strip of the railings' sheet has two hard steps where a slab of the scanned railing stands back, which
 * showed as dark gaps: the band that ran along it takes the lower strip, the same railing without a step, moved on a little so that the two bands do not stand post over post. Only those places change; corners, faces and the light map stay. For settle.mjs; a second time there is nothing to do.
 */
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import { glbOf, pad, X } from './corners.mjs'
import * as P from '../../src/stone/world/plan.ts'

/** `at`: the body's axis; `within`: how far from it the bands lie, and how high; `most`: more corners than this is another stone than was looked at. */
export const BANDS = [{ chunk: 'nave', what: 'the two railings round the stupa', at: [P.STUPA.x, P.STUPA.z], within: P.STUPA.r, high: [0.3, 1.8], most: 700, strip: { above: 0.5, down: 0.51, on: 0.37 } }]

export function closed(file, chunk, rule) {
  const n = file.readUInt32LE(12), j = JSON.parse(file.subarray(20, 20 + n)), bin = file.subarray(28 + n), at = j.meshes[0].primitives[0].attributes, e = j.bufferViews[0].extensions[X], S = e.byteStride, off = (k) => j.accessors[at[k]].byteOffset ?? 0; if (at._MAP === undefined) return { file, moved: 0 }
  const raw = new Uint8Array(e.count * S); MeshoptDecoder.decodeGltfBuffer(raw, e.count, S, bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter); const v = new DataView(raw.buffer), rows = new Map(), p = (i, a) => chunk.lo[a] + (v.getUint16(i * S + off('POSITION') + a * 2, true) / 65535) * chunk.ext
  for (let i = 0; i < e.count; i++) { const sheet = Math.floor(Math.abs(v.getInt8(i * S + off('_TAN') + 3)) / 5 + 0.5) - 1; if (sheet < 0) continue; const y = p(i, 1); if (y < rule.high[0] || y > rule.high[1] || Math.hypot(p(i, 0) - rule.at[0], p(i, 2) - rule.at[1]) > rule.within) continue; const w = v.getUint16(i * S + off('_MAP') + 6, true), k = y.toFixed(1) + ' ' + w, l = rows.get(k) ?? []; l.push(i); rows.set(k, l) }
  let moved = 0, found = 0; const told = [], z = (i) => i * S + off('_MAP') + 4; for (const [key, l] of rows) { const w = +key.split(' ')[1], most = l.reduce((m, i) => Math.max(m, v.getUint16(z(i), true)), 0), least = l.reduce((m, i) => Math.min(m, v.getUint16(z(i), true)), 65535), long = ((most - least) * 32) / 65535; if (l.length < 60 || long < 1) continue; found += l.length
    const to = Math.round((Math.round(long) * 65535) / 32), high = (w * 3) / 65535 - 1, q = rule.strip, turn = high > q.above; if (to === most - least && !turn) continue; const first = turn ? Math.round((q.on * 65535) / 32) : least, row = turn ? Math.round(((high - q.down + 1) * 65535) / 3) : w; told.push(`${long.toFixed(2)} to ${Math.round(long)}${turn ? ', on the lower strip' : ''}`)
    for (const i of l) { v.setUint16(z(i), first + Math.round(((v.getUint16(z(i), true) - least) * to) / (most - least)), true); v.setUint16(z(i) + 2, row, true); moved++ } }
  if (!moved) return { file, moved, found }; if (moved > rule.most) return { file, moved: 0, left: moved }
  const code = Buffer.from(MeshoptEncoder.encodeGltfBuffer(raw, e.count, S, 'ATTRIBUTES')), parts = [pad(code)], views = [{ ...j.bufferViews[0], extensions: { [X]: { ...e, byteOffset: 0, byteLength: code.length } } }]; delete views[0].extensions[X].filter; let to = parts[0].length
  for (const w of j.bufferViews.slice(1)) { const q = w.extensions[X], b = pad(Buffer.from(bin.subarray(q.byteOffset, q.byteOffset + q.byteLength))); parts.push(b); views.push({ ...w, extensions: { [X]: { ...q, byteOffset: to } } }); to += b.length }
  const body = Buffer.concat(parts); return { file: glbOf(pad(Buffer.from(JSON.stringify({ ...j, bufferViews: views, buffers: [{ byteLength: body.length }, j.buffers[1]] })), 32), body), moved, found, told }
}
