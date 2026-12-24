import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
// @ts-expect-error a script without types
import { glbOf, pad, X } from '../../scripts/world/corners.mjs'
// @ts-expect-error a script without types
import { opened } from '../../scripts/world/patches.mjs'
// @ts-expect-error a script without types
import { curve, DOMES, RINGS, rounded, TOP } from '../../scripts/world/round.mjs'

const S = 36, EXT = 12, LO = [-6, 0, -6], D = { chunk: 'x', x: 0, z: 0, r: 2, off: 0.009 }, SEG = 24
/** A dome in rings as the kit carves it, with its light on a map, a finial's tip, and one face of other stone beside it: as light.mjs writes a room. */
function carved() {
  const v: number[][] = [], fine: number[] = [], put = (p: number[], stone: number, u: number, w: number) => { v.push([...p, stone, u, w]); return v.length - 1 }
  const at = RINGS.map(([r, y]: number[], j: number) => [...Array(SEG + 1)].map((_, i) => { const a = (i / SEG) * 2 * Math.PI, q = r * D.r * (1 + 0.018 * Math.cos(a * 12)); return put([Math.sin(a) * q, 1 + y * D.r, Math.cos(a) * q], 3, i / SEG, j / 7) })) as number[][]
  for (let j = 0; j < 7; j++) for (let i = 0; i < SEG; i++) fine.push(at[j][i], at[j][i + 1], at[j + 1][i + 1], at[j][i], at[j + 1][i + 1], at[j + 1][i])
  const tip = [0, 1, 2].map((k) => put([k ? 0.3 : 0.01, 1 + TOP * D.r - (k ? 0.6 : 0), k === 2 ? 0.3 : 0], 9, 0, 0)), other = [0, 1, 2].map((k) => put([4 + (k === 1 ? 1 : 0), 1, k === 2 ? 1 : 0], 1, 0, 0)); fine.push(...tip, ...other)
  const raw = new Uint8Array(v.length * S), d = new DataView(raw.buffer); v.forEach(([x, y, z, m, u, w], k) => { const o = k * S; [x, y, z].forEach((q, a) => d.setUint16(o + a * 2, Math.round(((q - LO[a]) / EXT) * 65535), true)); d.setInt8(o + 8, 127); raw.set([m, 200, 9, 0], o + 12); raw.set([Math.round(w * 200), 10, 20, 30], o + 16); d.setUint16(o + 24, Math.round(u * 60000), true); d.setUint16(o + 26, Math.round(w * 60000), true); d.setInt8(o + 35, -5) })
  const far = Uint32Array.from(fine.slice(0, -6)), list = Uint32Array.from(fine), code = [Buffer.from(MeshoptEncoder.encodeGltfBuffer(raw, v.length, S, 'ATTRIBUTES')), ...[list, far].map((l) => Buffer.from(MeshoptEncoder.encodeGltfBuffer(new Uint8Array(l.buffer), l.length, 4, 'TRIANGLES')))]; let to = 0
  const views = code.map((c, k) => { const q = { buffer: 1, byteLength: 0, extensions: { [X]: { buffer: 0, byteOffset: to, byteLength: c.length, byteStride: k ? 4 : S, mode: k ? 'TRIANGLES' : 'ATTRIBUTES', count: [v.length, list.length, far.length][k] } } }; to += pad(c).length; return q }), body = Buffer.concat(code.map((c) => pad(c))), A = (byteOffset: number, componentType: number, type: string) => ({ bufferView: 0, byteOffset, componentType, type, count: v.length })
  const j = { accessors: [A(0, 5123, 'VEC3'), A(8, 5120, 'VEC3'), A(12, 5121, 'VEC4'), A(16, 5121, 'VEC4'), A(20, 5121, 'VEC4'), A(24, 5123, 'VEC4'), A(32, 5120, 'VEC4'), { bufferView: 1, componentType: 5125, type: 'SCALAR', count: list.length }], meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, _SURFACE: 2, _LIGHT: 3, _TINT: 4, _MAP: 5, _TAN: 6 }, indices: 7 }] }], bufferViews: views, buffers: [{ byteLength: body.length }, { byteLength: 0 }] }
  return { file: glbOf(pad(Buffer.from(JSON.stringify(j)), 32), body) as Buffer, chunk: { lo: LO, ext: EXT, verts: v.length, indices: list.length, far: [0.05], cells: [[0, list.length, 0, far.length]], patches: [[[300, list.length - 306, 6], [far.length]]] }, count: v.length, fine: list }
}
test('a dome of eight rings is made round, tight, with its borders and all other stone left alone, and asked again nothing changes', async () => {
  await MeshoptDecoder.ready; await MeshoptEncoder.ready
  const { file, chunk, count, fine } = carved(), r = rounded(file, chunk, [D]), o = opened(r.file, chunk), was = opened(file, chunk), next = { ...chunk, verts: r.verts, indices: r.indices, cells: r.cells, patches: r.patches }
  assert.equal(r.found, 1); assert.ok(r.split > 200); 
  for (let i = 0; i < count; i++) { const [x, y, z] = [0, 1, 2].map((k) => o.pos[i * 3 + k]), k = Math.hypot(x - was.pos[i * 3], y - was.pos[i * 3 + 1], z - was.pos[i * 3 + 2]), ring = i < 8 * (SEG + 1) ? Math.floor(i / (SEG + 1)) : -1; if (ring < 2 || ring > 6) assert.equal(k, 0); else { assert.ok(k < 0.019 * 1.06 * D.r + 0.001); assert.ok(Math.abs(Math.hypot(x, z) - RINGS[ring][0] * D.r) < 0.001) } } // the points of the rings go to the round, and no others
  assert.equal(o.lists[0].length, r.indices); assert.deepEqual(r.cells, [[0, o.lists[0].length, 0, o.lists[1].length]]); assert.deepEqual([...o.lists[0].slice(-6)], [...fine.slice(-6)])
  const [near, off] = r.patches[0] as number[][]; assert.equal(near.length, 3); assert.equal(near[2], 6); assert.equal(near[0] + near[1] + 6, r.indices); assert.equal(off[0], o.lists[1].length) // as many patches as before, each with its own
  const side = (t: number) => { const m = [0, 2].map((a) => [0, 1, 2].reduce((q, k) => q + o.pos[o.lists[0][t + k] * 3 + a], 0)); return Math.floor((((Math.atan2(m[0], m[1]) / 2 / Math.PI) % 1) + 1) % 1 * SEG) }; assert.deepEqual([side(near[0] - 3), side(near[0])], [1, 2]) // and the second begins where it began: with the hundredth face
  assert.equal(r.born.length, r.verts - count)
  const P = (i: number) => [o.pos[i * 3], o.pos[i * 3 + 1], o.pos[i * 3 + 2]], sides = new Map<string, number>(); let worst = 0
  for (let t = 0; t < o.lists[0].length - 6; t += 3) { const q = [0, 1, 2].map((k) => P(o.lists[0][t + k])), id = q.map((p) => p.map((x) => Math.round(x * 2000)).join()); for (let k = 0; k < 3; k++) { const e = [id[k], id[(k + 1) % 3]].sort().join('|'); sides.set(e, (sides.get(e) ?? 0) + 1) } }
  const open = [...sides].filter(([, n]) => n === 1).map(([e]) => Number(e.split('|')[0].split(',')[1]) / 2000 - 1); assert.equal(open.length, 2 * SEG); assert.ok(open.every((y) => y < 0.01 || y > 1.37 * D.r)) // open at its two borders alone, and those not divided
  for (let i = count; i < r.verts; i++) { const [x, y, z] = P(i), q = Math.hypot(x, z); if (y - 1 < 0.35 * D.r || y - 1 > 1.27 * D.r) continue; let best = 9; for (let t = 0; t <= 7; t += 0.02) { const [R, Y] = curve(t); best = Math.min(best, Math.hypot(R * D.r - q, 1 + Y * D.r - y)) } worst = Math.max(worst, best) } assert.ok(worst < 0.012, String(worst))
  const again = rounded(r.file, next, [D]); assert.equal(again.file, r.file); assert.equal(again.split, 0)
})
test('every kiosk with such a dome is on the list once', () => { assert.deepEqual(['terrain', 'cleft', 'court', 'stepwell'].map((k) => DOMES.filter((d: { chunk: string }) => d.chunk === k).length), [1, 2, 8, 15]); assert.equal(new Set(DOMES.map((d: { x: number; z: number }) => `${d.x.toFixed(2)} ${d.z.toFixed(2)}`)).size, DOMES.length) })
