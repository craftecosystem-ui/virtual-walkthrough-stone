/**
 * Places where the stored light breaks off though nothing stands there: corners of the finished stone that have next to no light of any kind, while those round them that face the same way have plenty.
 * True shade in a corner fades towards its edge and lies in a fold; a block that the bake believed in and the museum does not have leaves a whole piece of open wall or floor dark.
 *   npx tsx scripts/world/voids.mjs [folder] [out.json]
 */
import fs from 'node:fs'
import path from 'node:path'
import { MeshoptDecoder } from 'meshoptimizer'
import { bedOf } from '../../src/stone/world/beds.ts'
import * as P from '../../src/stone/world/plan.ts'
import { X } from './corners.mjs'
import { corners } from './stand.mjs'
await MeshoptDecoder.ready
const dir = path.resolve(process.argv[2] ?? path.join(import.meta.dirname, '../../public/world')), man = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')), out = {}, Q = 0.4, FAR = 2.4
for (const [k, c] of Object.entries(man.chunks)) { if (!c.corners || k === 'pillars' || !fs.existsSync(path.join(dir, c.file))) continue; const glb = fs.readFileSync(path.join(dir, c.file)), { P: at, L, count } = corners(glb, fs.readFileSync(path.join(dir, c.corners)))
  const n = glb.readUInt32LE(12), j = JSON.parse(glb.subarray(20, 20 + n)), a = j.accessors[j.meshes[0].primitives[0].attributes.NORMAL], e = j.bufferViews[a.bufferView].extensions[X], S = e.byteStride, raw = new Uint8Array(e.count * S), body = glb.subarray(28 + n); MeshoptDecoder.decodeGltfBuffer(raw, e.count, S, body.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter); const v8 = new Int8Array(raw.buffer)
  const face = (v) => { const o = v * S + (a.byteOffset ?? 0), l = [v8[o], v8[o + 1], v8[o + 2]], m = l.map(Math.abs), q = m.indexOf(Math.max(...m)); return q * 2 + (l[q] < 0 ? 1 : 0) }
  // the light of each handbreadth of stone that faces one way, its middle value; walked on or within reach of the eye only
  const cell = new Map(); for (let v = 0; v < count; v++) { const [x, y, z] = [0, 1, 2].map((q) => at[v * 3 + q]), id = `${Math.floor(x / Q)},${Math.floor(y / Q)},${Math.floor(z / Q)},${face(v)}`, t = L[v * 4] * 0.8 + L[v * 4 + 1] + L[v * 4 + 2] + L[v * 4 + 3] * 4; const l = cell.get(id); if (l) l.push(t); else cell.set(id, [t]) }
  const mid = new Map([...cell].map(([id, l]) => [id, l.sort((a, b) => a - b)[Math.floor(l.length * 0.6)]])), bad = new Set()
  for (const [id, t] of mid) { const [x, y, z, f] = id.split(',').map(Number), near = [], R = Math.round(FAR / Q); for (let i = -R; i <= R; i++) for (let u = -R; u <= R; u++) for (let w = -1; w <= 1; w++) { const d = f < 2 ? [w, i, u] : f < 4 ? [i, w, u] : [i, u, w]; if (Math.hypot(...d) < 2) continue; const q = mid.get(`${x + d[0]},${y + d[1]},${z + d[2]},${f}`); if (q !== undefined) near.push(q) } if (near.length < 8) continue; near.sort((a, b) => a - b); if (near[near.length >> 1] > 0.03 && t < near[near.length >> 1] / 8) bad.add(id) }
  // what hangs together counts as one place
  const left = new Set(bad), places = []; for (const id of bad) { if (!left.delete(id)) continue; const own = [id]; for (let q = 0; q < own.length; q++) { const [x, y, z, f] = own[q].split(',').map(Number); for (let i = -1; i < 2; i++) for (let u = -1; u < 2; u++) for (let w = -1; w < 2; w++) for (let g = 0; g < 6; g++) { const o = `${x + i},${y + u},${z + w},${g}`; if (left.delete(o)) own.push(o) } void f } if (own.length < 5) continue
    const m = [0, 1, 2].map((q) => own.reduce((s, o) => s + Number(o.split(',')[q]), 0) / own.length * Q + Q / 2), slot = P.SLOTS.filter((s) => Math.hypot(s.x - m[0], s.z - m[2]) < s.r + 0.8 && Math.abs(s.y - m[1]) < 2)[0]; places.push({ at: m.map((x) => +x.toFixed(1)), cells: own.length, floor: own.filter((o) => o.endsWith(',2')).length, slot: slot ? slot.id + (bedOf(slot.id) ? ' (no stand)' : '') : '' }) }
  places.sort((a, b) => b.cells - a.cells); out[k] = places; console.log(`${k}: ${places.length} places, ${bad.size} of ${mid.size} pieces`); for (const p of places.slice(0, 12)) console.log(`   ${p.at.join(',')}  ${p.cells} pieces (${p.floor} of floor) ${p.slot}`) }
if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(out))
