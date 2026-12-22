import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { KEY_DIR, RIM_DIR } from '../../src/stone/world/lights.ts'
const G = Math.PI * (3 - Math.sqrt(5))

/** Bakes COLOR_0: r occlusion, g key light visibility, b rim light visibility. Normals are rebuilt, smooth across texture seams. */
export function light(d, h, { ao = 56, key: KR = 12, rim: RR = 8 } = {}) {
    // one soup of every primitive for tracing; normals smoothed across texture seams by position
    const prims = d.getRoot().listMeshes().flatMap((m) => m.listPrimitives()), off = []; let nP = 0, nI = 0; for (const p of prims) { off.push(nP); nP += p.getAttribute('POSITION').getCount(); nI += p.getIndices().getCount() }
    const pos = new Float32Array(nP * 3), idx = new Uint32Array(nI); { let i3 = 0, k = 0; prims.forEach((p, q) => { const a = p.getAttribute('POSITION'), ix = p.getIndices().getArray(), e = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, e); pos[i3++] = e[0]; pos[i3++] = e[1]; pos[i3++] = e[2] } for (let i = 0; i < ix.length; i++) idx[k++] = ix[i] + off[q] }) }
    const gridK = Math.max(5e3, 4e4 / h), N = new Float32Array(pos.length), key = new Map(), gid = new Int32Array(pos.length / 3)
    for (let i = 0; i < gid.length; i++) { const k = `${Math.round(pos[i * 3] * gridK)},${Math.round(pos[i * 3 + 1] * gridK)},${Math.round(pos[i * 3 + 2] * gridK)}`; let g = key.get(k); if (g === undefined) key.set(k, (g = i)); gid[i] = g }
    const a = new THREE.Vector3(), bb = new THREE.Vector3(), c = new THREE.Vector3()
    for (let t = 0; t < idx.length; t += 3) { a.fromArray(pos, idx[t] * 3); bb.fromArray(pos, idx[t + 1] * 3); c.fromArray(pos, idx[t + 2] * 3); bb.sub(a); c.sub(a); bb.cross(c); for (let q = 0; q < 3; q++) { const g = gid[idx[t + q]] * 3; N[g] += bb.x; N[g + 1] += bb.y; N[g + 2] += bb.z } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx.slice(), 1)); const bvh = new MeshBVH(g, { maxLeafTris: 6 }), ray = new THREE.Ray(), n = new THREE.Vector3(), T = new THREE.Vector3(), B = new THREE.Vector3(), O = new THREE.Vector3(), eps = h * 0.004, col = new Float32Array(pos.length)
    const shadow = (dir, spread, rays) => { let k = 0; for (let r = 0; r < rays; r++) { const f = spread * Math.sqrt((r + 0.5) / rays), an = r * G; ray.origin.copy(O); ray.direction.set(dir[0] + Math.cos(an) * f, dir[1] + Math.sin(an) * f * 0.6, dir[2] + Math.sin(an) * f).normalize(); if (!bvh.raycastFirst(ray, THREE.DoubleSide)) k++ } return k / rays }
    for (let i = 0; i < gid.length; i++) {
      if (gid[i] !== i) continue
      n.set(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]).normalize(); N[i * 3] = n.x; N[i * 3 + 1] = n.y; N[i * 3 + 2] = n.z
      T.set(Math.abs(n.y) < 0.9 ? 0 : 1, Math.abs(n.y) < 0.9 ? 1 : 0, 0).cross(n).normalize(); B.crossVectors(n, T); O.fromArray(pos, i * 3).addScaledVector(n, eps)
      let oc = 0; const R = ao
      for (let r = 0; r < R; r++) { const u = (r + 0.5) / R, q = Math.sqrt(u), z = Math.sqrt(1 - u), an = r * G + i; ray.origin.copy(O); ray.direction.set(0, 0, 0).addScaledVector(T, Math.cos(an) * q).addScaledVector(B, Math.sin(an) * q).addScaledVector(n, z); if (ray.direction.y < 0 && O.y + ray.direction.y * h * 0.5 < 0) { oc += 0.45; continue } const hit = bvh.raycastFirst(ray, THREE.DoubleSide); if (hit) oc += 1 - Math.min(1, hit.distance / (h * 0.6)) * 0.7 }
      col[i * 3] = 1 - oc / R; col[i * 3 + 1] = n.dot(T.set(...KEY_DIR)) > -0.15 ? shadow(KEY_DIR, 0.09, KR) : 0; col[i * 3 + 2] = n.dot(T.set(...RIM_DIR)) > -0.15 ? shadow(RIM_DIR, 0.12, RR) : 0
    }
    const buf = d.getRoot().listBuffers()[0]
    prims.forEach((p, k) => { const cnt = p.getAttribute('POSITION').getCount(), nn = new Float32Array(cnt * 3), cc = new Uint8Array(cnt * 4); for (let i = 0; i < cnt; i++) { const q = gid[i + off[k]]; for (let e = 0; e < 3; e++) { nn[i * 3 + e] = N[q * 3 + e]; cc[i * 4 + e] = Math.round(col[q * 3 + e] * 255) } cc[i * 4 + 3] = 255 } p.setAttribute('NORMAL', d.createAccessor().setType('VEC3').setArray(nn).setBuffer(buf)); p.setAttribute('COLOR_0', d.createAccessor().setType('VEC4').setArray(cc).setNormalized(true).setBuffer(buf)) })
  }
