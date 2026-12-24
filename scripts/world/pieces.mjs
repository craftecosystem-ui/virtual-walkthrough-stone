/**
 * Gives every patch of a room's walls (patches.mjs) coarser lists of faces of its own, over the same corners, in place of those a whole block had: a block is as wide as twenty-six metres and was
 * drawn whole as soon as one end of it was near. The rim of a patch keeps every corner, so patches of different fineness meet without a crack. A list that would save little is left out: the one before serves.
 * On finished files, after everything else that touches their faces: no new light, no new corner.
 *   npx tsx scripts/world/pieces.mjs [folder] [room …]
 */
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { glbOf, pad, X } from './corners.mjs'
import { mixed, opened } from './patches.mjs'

// faces in the order the chip likes best, still by their old numbers
const tidy = (ix) => { const l = new Uint32Array(ix), [to] = MeshoptEncoder.reorderMesh(l, true, false), was = []; to.forEach((x, v) => { if (x !== 0xffffffff) was[x] = v }); return Array.from(l, (x) => was[x]) }
/** Metres off at most, list by list. */
export const FAR = [0.01, 0.02, 0.04, 0.08]
const FLAGS = ['ErrorAbsolute', 'LockBorder', ...(process.env.FLAGS ? process.env.FLAGS.split(',') : [])]
/** What a corner's facing and its place on the light map weigh, in metres: as light.mjs has it. */
const WEIGHS = Number(process.env.WEIGHS ?? 0.1)
/** The edges that only one face has, by the places of their ends: the rim, where another patch goes on. Places that lie together count as one. */
export function rimOf(ix, P) {
  const same = new Map(), id = (v) => { const k = `${P[v * 3]},${P[v * 3 + 1]},${P[v * 3 + 2]}`; let n = same.get(k); if (n === undefined) same.set(k, (n = k)); return n }, edges = new Map()
  for (let t = 0; t < ix.length; t += 3) for (let a = 0; a < 3; a++) { const p = id(ix[t + a]), q = id(ix[t + ((a + 1) % 3)]); if (p === q) continue; const k = p < q ? `${p}|${q}` : `${q}|${p}`; edges.set(k, (edges.get(k) ?? 0) + 1) }
  return new Set([...edges].filter(([, n]) => n === 1).map(([k]) => k))
}
/** Gives back the file with its new coarser lists, and the blocks and patches that go with it. */
export function pieces(file, chunk, errors = FAR) {
  const { j, bin, pos, lists: [near] } = opened(file, chunk), v0 = j.bufferViews[0], e = v0.extensions[X], S = e.byteStride, raw = new Uint8Array(e.count * S); MeshoptDecoder.decodeGltfBuffer(raw, e.count, S, bin.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter)
  const at = j.meshes[0].primitives[0].attributes, of = (n) => j.accessors[at[n]].byteOffset ?? 0, N = of('NORMAL'), M = at._MAP === undefined ? -1 : of('_MAP'), D = new DataView(raw.buffer), like = (v) => [0, 1, 2].map((a) => D.getInt8(v * S + N + a) / 127).concat(M < 0 ? [0, 0] : [0, 2].map((a) => D.getUint16(v * S + M + a, true) / 65535))
  // the first corner of a face and its last must name the same stone: a face turned round until they do (patches.mjs, mixed)
  const said = [at._SURFACE, at._TAN].filter((k) => k !== undefined).map((k, i) => (j.accessors[k].byteOffset ?? 0) + (i ? 3 : 0)), same = (a, b) => said.every((o) => raw[a * S + o] === raw[b * S + o])
  const far = [], cells = [], patches = []; let split = 0, kept = 0
  chunk.cells.forEach((c, block) => {
    const sets = chunk.patches[block], n = sets[0].length, made = errors.map(() => []), count = errors.map(() => new Array(n).fill(0)); let from = c[0]
    for (let q = 0; q < n; q++) { const l = near.subarray(from, from + sets[0][q]); from += sets[0][q]; if (l.length < 90) continue
      const to = new Map(), back = [], ix = new Uint32Array(l.length); l.forEach((v, i) => { let k = to.get(v); if (k === undefined) { to.set(v, (k = back.length)); back.push(v) } ix[i] = k })
      const P = new Float32Array(back.length * 3), A = new Float32Array(back.length * 5); back.forEach((v, k) => { P.set(pos.subarray(v * 3, v * 3 + 3), k * 3); A.set(like(v), k * 5) }); let last = l.length, rim = null
      errors.forEach((err, k) => { const [r] = MeshoptSimplifier.simplifyWithAttributes(ix, P, 3, A, 5, [WEIGHS, WEIGHS, WEIGHS, WEIGHS, WEIGHS], null, 0, err, FLAGS); if (!r.length || r.length > last * 0.85) return; if (!rim) rim = rimOf(ix, P); const now = rimOf(r, P); if ([...rim].some((e) => !now.has(e))) { kept++; return } // its rim has changed, a crack could open there: the list before serves
        const f = tidy(r).map((i) => back[i]); for (let t = 0; t < f.length; t += 3) for (let turn = 0; turn < 3 && !same(f[t], f[t + 2]); turn++) { const x = f[t]; f[t] = f[t + 1]; f[t + 1] = f[t + 2]; f[t + 2] = x; if (turn === 2) split++ }
        last = f.length; count[k][q] = f.length; for (const x of f) made[k].push(x) }) }
    const cell = [c[0], c[1]]; made.forEach((m) => { if (!m.length) return cell.push(0, 0); cell.push(far.length, m.length); for (const x of m) far.push(x) }); cells.push(cell); patches.push([sets[0], ...count.map((x, k) => (made[k].length ? x : null))]) })
  if (split) throw new Error(`${split} faces of two stones`)
  const parts = [pad(Buffer.from(bin.subarray(0, e.byteLength)))], views = [{ ...v0, extensions: { [X]: { ...e, byteOffset: 0 } } }]; let to = parts[0].length, whole = v0.byteLength; if (e.byteOffset) throw new Error('the corners do not come first')
  j.bufferViews.slice(1).forEach((v, i) => { const l = i ? Uint32Array.from(far) : near, code = Buffer.from(MeshoptEncoder.encodeGltfBuffer(new Uint8Array(l.buffer, l.byteOffset, l.byteLength), l.length, 4, 'TRIANGLES')); parts.push(pad(code)); views.push({ ...v, byteOffset: whole, byteLength: l.byteLength, extensions: { [X]: { ...v.extensions[X], byteOffset: to, byteLength: code.length, count: l.length } } }); whole += l.byteLength; to += parts.at(-1).length })
  const accessors = j.accessors.map((a) => (a.bufferView === 2 ? { ...a, count: far.length } : a)), body = Buffer.concat(parts), out = glbOf(pad(Buffer.from(JSON.stringify({ ...j, accessors, bufferViews: views, buffers: [{ byteLength: body.length }, { ...j.buffers[1], byteLength: whole }] })), 32), body)
  const { bad } = mixed(out); if (bad) throw new Error(`${bad} faces of two stones`); return { file: out, cells, patches, far: errors, kept }
}
/** Faces of a chunk when every patch is as coarse as list k allows; by patches or, as before, by blocks. */
export const faces = (c, k) => c.patches.reduce((s, sets) => s + sets[0].reduce((n, first, q) => { let m = first; for (let l = 1; l <= k; l++) if (sets[l] && (c.pieces ? sets[l][q] : 1)) m = sets[l][q]; return n + m }, 0), 0) / 3

if (process.argv[1]?.endsWith('pieces.mjs')) {
  await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready
  const dir = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, '../../public/world')), MAN = path.join(dir, 'manifest.json'), man = JSON.parse(fs.readFileSync(MAN, 'utf8')), only = process.argv.slice(3), sum = [0, 0]
  for (const [k, c] of Object.entries(man.chunks)) { const room = man.rooms?.[k]; if (!room || !c.patches || c.pieces || (only.length && !only.includes(k))) continue
    const f = path.join(dir, c.file), old = fs.readFileSync(f), was = c.far.concat(0).map((_, q) => Math.round(faces(c, q) / 1e3)), r = pieces(old, c), name = `${c.file.split('.')[0]}.${createHash('sha1').update(r.file).digest('hex').slice(0, 8)}.glb`
    Object.assign(c, { file: name, cells: r.cells, patches: r.patches, far: r.far, pieces: true }); room.files = room.files.map((x) => (x.file === path.basename(f) ? { ...x, file: name, bytes: r.file.length } : x)); fs.unlinkSync(f); fs.writeFileSync(path.join(dir, name), r.file); sum[0] += old.length; sum[1] += r.file.length
    console.log(`${k.padEnd(9)} thousand faces by list: ${was.join(' ')} > ${[0, ...r.far].map((_, q) => Math.round(faces(c, q) / 1e3)).join(' ')}; ${(old.length / 1e6).toFixed(2)} > ${(r.file.length / 1e6).toFixed(2)} MB${r.kept ? `; ${r.kept} lists left out for their rim` : ''}`) }
  fs.writeFileSync(MAN, JSON.stringify(man)); console.log(`walls ${(sum[0] / 1e6).toFixed(1)} > ${(sum[1] / 1e6).toFixed(1)} MB`)
}
