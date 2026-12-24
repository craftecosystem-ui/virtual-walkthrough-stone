/**
 * Of the places voids.mjs names: which can be seen from where one walks in the same room, and from where best. Prints views for scripts/look/peek.mjs, the largest places first, spread over so many lines.
 *   npx tsx scripts/world/seen.mjs <world folder> <voids.json> [how many places, 25] [lines, 8]
 */
import fs from 'node:fs'
import path from 'node:path'
import { MeshoptDecoder } from 'meshoptimizer'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import * as P from '../../src/stone/world/plan.ts'
import { X } from './corners.mjs'
import { corners } from './stand.mjs'
await MeshoptDecoder.ready
const [dir, file, many = '25', lines = '8'] = process.argv.slice(2), man = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')), all = JSON.parse(fs.readFileSync(file, 'utf8')), found = [], ray = new THREE.Ray(), D = new THREE.Vector3(); let hidden = 0
for (const [k, places] of Object.entries(all)) { const c = man.chunks[k]; if (!places.length || (process.env.ROOMS && !process.env.ROOMS.split(',').includes(k.replace('+', ''))) || !fs.existsSync(path.join(dir, c.file))) continue; const room = k.replace('+', '')
  const glb = fs.readFileSync(path.join(dir, c.file)), { P: at, L, count } = corners(glb, fs.readFileSync(path.join(dir, c.corners))), n = glb.readUInt32LE(12), j = JSON.parse(glb.subarray(20, 20 + n)), body = glb.subarray(28 + n), a = j.accessors[j.meshes[0].primitives[0].indices], e = j.bufferViews[a.bufferView].extensions[X], raw = new Uint8Array(e.count * e.byteStride)
  MeshoptDecoder.decodeGltfBuffer(raw, e.count, e.byteStride, body.subarray(e.byteOffset, e.byteOffset + e.byteLength), e.mode, e.filter); const idx = Uint32Array.from((e.byteStride === 4 ? new Uint32Array(raw.buffer) : new Uint16Array(raw.buffer)).subarray(0, a.count))
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); const bvh = new MeshBVH(g, { indirect: true })
  for (const p of places) { const near = []; for (let v = 0; v < count; v++) { const o = v * 3; if (Math.abs(at[o] - p.at[0]) < 1 && Math.abs(at[o + 1] - p.at[1]) < 1 && Math.abs(at[o + 2] - p.at[2]) < 1 && L[v * 4] * 0.8 + L[v * 4 + 1] + L[v * 4 + 2] + L[v * 4 + 3] * 4 < 0.01) near.push(v) }
    const some = Array.from({ length: Math.min(30, near.length) }, (_, i) => near[Math.floor(((i + 0.5) * near.length) / Math.min(30, near.length))]); let best
    for (let x = p.at[0] - 14; x <= p.at[0] + 14; x += 1.4) for (let z = p.at[2] - 14; z <= p.at[2] + 14; z += 1.4) for (const y of P.floorsAt(x, z)) { const far = Math.hypot(x - p.at[0], z - p.at[2]); if (far < 1.5 || far > 14 || !P.walkable(x, z, y) || P.zoneIn(x, y + P.EYE, z) !== room) continue
      let seen = 0; for (const v of some) { ray.origin.set(x, y + P.EYE, z); D.fromArray(at, v * 3).sub(ray.origin); const l = D.length(); ray.direction.copy(D).divideScalar(l); const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (h && Math.abs(h.distance - l) < 0.04) seen++ }
      const worth = (seen / some.length) * Math.min(1, 5 / Math.max(far, 3)); if (seen >= 4 && seen / some.length > 0.2 && (!best || worth > best.worth)) best = { worth, share: seen / some.length, eye: [x, y + P.EYE, z] } }
    if (best) found.push({ room: k, ...p, ...best }); else hidden++ } }
found.sort((a, b) => b.cells * b.share - a.cells * a.share); console.log(`${found.length} places can be seen, ${hidden} cannot`)
const views = found.slice(0, Number(many)); for (const [i, v] of views.entries()) console.log(`${i + 1} ${v.room} ${v.at.join(',')} ${v.cells} pieces, ${(v.share * 100).toFixed(0)} % of it seen from ${v.eye.map((x) => x.toFixed(1)).join(',')} ${v.slot}`)
fs.writeFileSync('voids-views.txt', Array.from({ length: Number(lines) }, (_, l) => views.filter((_, i) => i % Number(lines) === l).map((v) => `${[...v.eye, ...v.at].map((x) => +x.toFixed(2)).join(',')}:day`).join(' ')).join('\n') + '\n'); fs.writeFileSync('voids-seen.json', JSON.stringify(found))
