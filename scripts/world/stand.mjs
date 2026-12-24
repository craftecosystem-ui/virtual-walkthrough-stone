/**
 * The light in which each loose stone, plant and thing stands (scatter.json), read from the finished stone round its foot: sky, bounced day sun, bounced evening sun, lamps. Without it all things of a
 * set shared one guess, and a stone in deep shade was as bright as one under the open sky. Goes into the manifest as `stands`; the open country keeps the guess, which is right there.
 *   npx tsx scripts/world/stand.mjs [folder]
 */
import fs from 'node:fs'
import path from 'node:path'
import { MeshoptDecoder } from 'meshoptimizer'
import { X } from './corners.mjs'

/** How far round a foot the stone is asked, in metres; one that finds nothing there keeps the guess. */
const NEAR = 1.6
/** Every corner of a room: where it is, and its light as the shader reads it. */
export function corners(glb, bin) {
  const n = glb.readUInt32LE(12), j = JSON.parse(glb.subarray(20, 20 + n)), body = glb.subarray(28 + n), at = j.meshes[0].primitives[0].attributes, a = j.accessors[at.POSITION], c = j.bufferViews[a.bufferView].extensions[X], S = c.byteStride, all = new Uint8Array(c.count * S), light = new Uint8Array(c.count * 12)
  MeshoptDecoder.decodeGltfBuffer(all, c.count, S, body.subarray(c.byteOffset, c.byteOffset + c.byteLength), c.mode, c.filter); MeshoptDecoder.decodeVertexBuffer(light, c.count, 12, bin)
  if (a.componentType !== 5123 || !a.normalized) throw new Error('corners are not written as expected'); const { translation: lo, scale: [ext] } = j.nodes.find((q) => q.mesh === 0), v = new DataView(all.buffer), P = new Float32Array(c.count * 3), L = new Float32Array(c.count * 4), sq = (x) => (x / 255) ** 2
  for (let i = 0; i < c.count; i++) { for (let k = 0; k < 3; k++) P[i * 3 + k] = lo[k] + (v.getUint16(i * S + (a.byteOffset ?? 0) + k * 2, true) / 65535) * ext; const o = i * 12; L.set([sq(light[o + 4]) + sq(light[o + 3 + 8]), sq(light[o + 5]) * 0.5, sq(light[o + 6]) * 0.5, sq(light[o + 7]) * 1.6], i * 4) }
  return { P, L, count: c.count }
}
/** The light at each of these feet; null where no stone is near, or only stone that no light reaches. */
export function standing(feet, rooms) {
  const cell = (x, y, z) => `${Math.floor(x / NEAR)},${Math.floor(y / NEAR)},${Math.floor(z / NEAR)}`, near = new Map(); feet.forEach(([x, y, z], i) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const k = cell(x + a * NEAR, y + b * NEAR, z + c * NEAR); near.set(k, [...(near.get(k) ?? []), i]) } })
  const sum = feet.map(() => [0, 0, 0, 0, 0]); for (const { P, L, count } of rooms) for (let v = 0; v < count; v++) { const x = P[v * 3], y = P[v * 3 + 1], z = P[v * 3 + 2], l = near.get(cell(x, y, z)); if (!l || L[v * 4] + L[v * 4 + 1] + L[v * 4 + 2] + L[v * 4 + 3] < 1e-5) continue
    for (const i of l) { const d = (feet[i][0] - x) ** 2 + (feet[i][1] - y) ** 2 + (feet[i][2] - z) ** 2; if (d > NEAR * NEAR) continue; const w = 1 / (d + 0.04), s = sum[i]; s[4] += w; for (let k = 0; k < 4; k++) s[k] += w * L[v * 4 + k] } }
  return sum.map((s) => (s[4] ? s.slice(0, 4).map((x) => +(x / s[4]).toFixed(4)) : null))
}
if (process.argv[1]?.endsWith('stand.mjs')) {
  await MeshoptDecoder.ready; const dir = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, '../../public/world')), MAN = path.join(dir, 'manifest.json'), man = JSON.parse(fs.readFileSync(MAN, 'utf8')), own = path.join(dir, 'scatter.json'), scatter = JSON.parse(fs.readFileSync(fs.existsSync(own) ? own : path.join(import.meta.dirname, '../../public/world/scatter.json'), 'utf8')), feet = [], who = []
  for (const [name, d] of Object.entries(scatter)) for (const [set, v] of Object.entries(d.at)) if (set !== 'out') for (let i = 0; i < Math.floor(v.length / 7); i++) { feet.push(v.slice(i * 7, i * 7 + 3)); who.push([name, set]) }
  const rooms = []; for (const [k, c] of Object.entries(man.chunks)) { const f = path.join(dir, c.file); if (!c.corners || k === 'pillars' || !fs.existsSync(f)) continue; const r = corners(fs.readFileSync(f), fs.readFileSync(path.join(dir, c.corners))); rooms.push(r) }
  const got = standing(feet, rooms), stands = {}; got.forEach((g, i) => { const [name, set] = who[i]; ((stands[name] ??= {})[set] ??= []).push(...(g ?? [-1, 0, 0, 0])) }); man.stands = stands; fs.writeFileSync(MAN, JSON.stringify(man))
  for (const set of new Set(who.map((w) => w[1]))) { const l = got.filter((g, i) => who[i][1] === set), k = l.filter(Boolean), mid = (c) => k.map((g) => g[c]).sort((a, b) => a - b); console.log(`${set}: ${k.length} of ${l.length} stand by stone; sky ${[0.05, 0.5, 0.95].map((q) => mid(0)[Math.floor(q * k.length)]?.toFixed(3)).join(' / ')}, lamps ${mid(3)[k.length >> 1]?.toFixed(3)}`) }
}
