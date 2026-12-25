/**
 * Cuts the stone round the way in out of public/world/touch.bin -> touch-first.bin, every triangle as it is there, so that the doors need not wait for the walls of far rooms.
 *   npx tsx scripts/world/touch-first.mjs            after collide.mjs (the release's own check says so if it was forgotten)
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { PART, unpacked } from '../../src/stone/world/collide.ts'
import { packed } from './touch.mjs'

export async function first(world = path.resolve(import.meta.dirname, '../../public/world')) {
  const file = fs.readFileSync(path.join(world, 'touch.bin')), r = zlib.gunzipSync(file), h = JSON.parse(r.subarray(4, 4 + r.readUInt32LE(0)))
  const { pos, idx } = await unpacked(file.buffer.slice(file.byteOffset, file.byteOffset + file.length)), some = []
  for (let t = 0; t < idx.length; t += 3) {
    const v = [0, 1, 2].map((e) => idx[t + e] * 3), x = v.map((k) => pos[k]), z = v.map((k) => pos[k + 2])
    if (Math.min(...x) < PART.x && Math.max(...x) > -PART.x && Math.min(...z) < PART.z1 && Math.max(...z) > PART.z0) some.push(idx[t], idx[t + 1], idx[t + 2])
  }
  const q = Uint16Array.from(pos, (v, i) => Math.round(((v - h.lo[i % 3]) / h.ext) * 65535)), P = Float32Array.from(q, (v, i) => h.lo[i % 3] + (v / 65535) * h.ext)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(Uint32Array.from(some), 1))
  const s = MeshBVH.serialize(new MeshBVH(g, { maxLeafTris: 8 }), { cloneBuffers: false }); if (s.roots.length !== 1) throw new Error('expected one tree')
  const out = await packed({ lo: h.lo, ext: h.ext, version: s.version, stone: h.stone, by: h.by }, q, new Uint32Array(s.index), s.roots[0])
  fs.writeFileSync(path.join(world, 'touch-first.bin'), out); console.log(`touch-first.bin: ${some.length / 3} of ${idx.length / 3} triangles, ${(out.length / 1e6).toFixed(2)} MB`)
}
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) await first()
