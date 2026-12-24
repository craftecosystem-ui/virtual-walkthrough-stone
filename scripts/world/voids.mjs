/**
 * Places where the stored light of a room breaks off though nothing stands there. Every room is lit twice: roughly, at the corners of its stone, with nothing in the way but stone (bake.mjs), and finely,
 * point by point, with the works' stands in the way (light.mjs). Where the first finds plenty and the second next to nothing, the second believed in something. True shade is dark in both.
 *   npx tsx scripts/world/voids.mjs <world folder> <folder of the run's artifact "corners"> [out.json]
 */
import fs from 'node:fs'
import path from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'
import { bedOf } from '../../src/stone/world/beds.ts'
import * as P from '../../src/stone/world/plan.ts'
import { X } from './corners.mjs'
import { corners } from './stand.mjs'
await MeshoptDecoder.ready
const [dir, rough, file] = process.argv.slice(2), read = (d) => JSON.parse(fs.readFileSync(path.join(d, 'manifest.json'), 'utf8')), man = read(dir), old = read(rough), out = {}, Q = 0.4, io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder })
const axis = (l) => { const m = l.map(Math.abs), q = m.indexOf(Math.max(...m)); return q * 2 + (l[q] < 0 ? 1 : 0) }, sum = (a, b, c, d) => a * 0.8 + b + c + d * 4, into = (m, x, y, z, f, t) => { const id = `${Math.floor(x / Q)},${Math.floor(y / Q)},${Math.floor(z / Q)},${f}`, l = m.get(id); if (l) l.push(t); else m.set(id, [t]) }, middle = (m) => new Map([...m].map(([id, l]) => [id, l.sort((a, b) => a - b)[l.length >> 1]]))
for (const [k, c] of Object.entries(man.chunks)) { if (!c.corners || k === 'pillars' || !fs.existsSync(path.join(dir, c.file)) || !old.chunks[k]) continue
  const fine = new Map(), glb = fs.readFileSync(path.join(dir, c.file)), { P: at, L, count } = corners(glb, fs.readFileSync(path.join(dir, c.corners))), n = glb.readUInt32LE(12), j = JSON.parse(glb.subarray(20, 20 + n)), a = j.accessors[j.meshes[0].primitives[0].attributes.NORMAL], e = j.bufferViews[a.bufferView].extensions[X], S = e.byteStride, raw = new Uint8Array(e.count * S), body = glb.subarray(28 + n)
  MeshoptDecoder.decodeGltfBuffer(raw, e.count, S, body.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter); const v8 = new Int8Array(raw.buffer)
  for (let v = 0; v < count; v++) { const o = v * S + (a.byteOffset ?? 0); into(fine, at[v * 3], at[v * 3 + 1], at[v * 3 + 2], axis([v8[o], v8[o + 1], v8[o + 2]]), sum(...L.subarray(v * 4, v * 4 + 4))) }
  const first = new Map(), pr = (await io.read(path.join(rough, old.chunks[k].file))).getRoot().listMeshes()[0], node = pr.listPrimitives()[0], A = (n) => node.getAttribute(n), p = A('POSITION'), N = A('NORMAL'), G = A('_LIGHT').getArray(), O = old.chunks[k], sq = (x) => (x / 255) ** 2, u = [], w = []
  for (let v = 0; v < p.getCount(); v++) { p.getElement(v, u); N.getElement(v, w); into(first, O.lo[0] + u[0] * O.ext, O.lo[1] + u[1] * O.ext, O.lo[2] + u[2] * O.ext, axis(w), sum(sq(G[v * 4]), sq(G[v * 4 + 1]) * 0.5, sq(G[v * 4 + 2]) * 0.5, sq(G[v * 4 + 3]) * 1.6)) }
  const now = middle(fine), was = middle(first), bad = [...now].filter(([id, t]) => was.get(id) > 0.03 && t < was.get(id) / 8).map(([id]) => id), both = [...now.keys()].filter((id) => was.has(id)), left = new Set(bad), places = []
  // what hangs together counts as one place
  for (const id of bad) { if (!left.delete(id)) continue; const own = [id]; for (let q = 0; q < own.length; q++) { const [x, y, z, f] = own[q].split(',').map(Number); for (let i = -1; i < 2; i++) for (let u = -1; u < 2; u++) for (let w = -1; w < 2; w++) for (let g = 0; g < 6; g++) { const o = `${x + i},${y + u},${z + w},${g}`; if (left.delete(o)) own.push(o) } void f } if (own.length < 5) continue
    const m = [0, 1, 2].map((q) => own.reduce((s, o) => s + Number(o.split(',')[q]), 0) / own.length * Q + Q / 2), slot = P.SLOTS.filter((s) => Math.hypot(s.x - m[0], s.z - m[2]) < s.r + 0.8 && Math.abs(s.y - m[1]) < 2)[0]; places.push({ at: m.map((x) => +x.toFixed(1)), cells: own.length, floor: own.filter((o) => o.endsWith(',2')).length, slot: slot ? slot.id + (bedOf(slot.id) ? ' (no stand)' : '') : '' }) }
  places.sort((a, b) => b.cells - a.cells); out[k] = places; console.log(`${k}: ${places.length} places, ${bad.length} of ${both.length} pieces`); for (const p of places.slice(0, 12)) console.log(`   ${p.at.join(',')}  ${p.cells} pieces (${p.floor} of floor) ${p.slot}`) }
if (file) fs.writeFileSync(file, JSON.stringify(out))
