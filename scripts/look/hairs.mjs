/**
 * Hairs in the Workshop's vault that show the sky: looks from below through every long free edge up there, and from all over the floor at the vault, without and with the stone the engine lays behind (engine/behind.ts). A look that
 * goes out between two that are stopped three centimetres to either side has found a hair. And whether that stone itself stands in the open anywhere: a look that meets it, and so do its four neighbours six millimetres off.
 *   npx tsx scripts/look/hairs.mjs [folder with the baked world: public/world]
 */
import fs from 'node:fs'
import path from 'node:path'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { extra } from '../../src/stone/engine/behind.ts'
import * as P from '../../src/stone/world/plan.ts'
const dir = process.argv[2] ?? 'public/world', m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')).chunks.workshop, b = fs.readFileSync(path.join(dir, m.file)), glb = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), '')
const load = async (f) => { const b = fs.readFileSync(path.join(dir, f)); return (await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), '')).scene }
const g = glb.scene.getObjectByProperty('isMesh', true).geometry, job = extra('workshop', { g, lo: m.lo, ext: m.ext }); let step = job.next(), longest = 0, whole = 0; while (!step.done) { const t = performance.now(); step = job.next(); const d = performance.now() - t; whole += d; longest = Math.max(longest, d) }
const more = step.value.geometry, base = g.index.count / 3; console.log(`${m.file}: ${whole.toFixed(0)} ms in all, longest step ${longest.toFixed(0)} ms, ${base} faces; laid behind ${more.index.count / 3} faces, ${more.getAttribute('position').count} corners`)
const p = [], ix = []; for (const x of [g, more]) { const a = x.getAttribute('position'), o = p.length / 3; for (let i = 0; i < a.count; i++) p.push(m.lo[0] + a.getX(i) * m.ext, m.lo[1] + a.getY(i) * m.ext, m.lo[2] + a.getZ(i) * m.ext); for (let i = 0; i < x.index.count; i++) ix.push(x.index.getX(i) + o) }
// the mountain round the room, whose skin is drawn from both sides: what goes out to it ends in the dark and not in the sky
const rock = ix.length / 3, land = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')).chunks.terrain; { const x = (await load(land.file)).getObjectByProperty('isMesh', true).geometry, a = x.getAttribute('position'), to = new Map(), at = (i, c) => land.lo[c] + a.getComponent(i, c) * land.ext
  for (const [from, n] of land.cells) for (let k = from; k < from + n; k += 3) { const v = [0, 1, 2].map((c) => x.index.getX(k + c)); if (!v.every((i) => at(i, 0) > m.lo[0] - 12 && at(i, 0) < m.hi[0] + 12 && at(i, 2) > m.lo[2] - 12 && at(i, 2) < m.hi[2] + 12)) continue; for (const i of v) { if (!to.has(i)) { to.set(i, p.length / 3); p.push(at(i, 0), at(i, 1), at(i, 2)) } ix.push(to.get(i)) } } }
console.log(`the mountain round it: ${ix.length / 3 - rock} faces`)
const all = new THREE.BufferGeometry(); all.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); all.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); const t = new MeshBVH(all, { indirect: true }), ray = new THREE.Ray(), hit = (o, q) => { ray.origin.copy(o); ray.direction.copy(q).sub(o).normalize(); return t.raycastFirst(ray, THREE.DoubleSide) }
/** Whether one can stand there: under the eye lies the room's floor. */
const stands = (o) => { ray.origin.copy(o); ray.direction.set(0, -1, 0); const h = t.raycastFirst(ray, THREE.DoubleSide); return h && h.faceIndex < base && h.face.normal.y > 0.3 }
/** Out into the sky from `o` through `q`? [without the stone behind, with it] */
const out = (o, q) => { let bare = true, h = hit(o, q); for (let k = 0; h && k < 40; k++) { if (h.faceIndex >= rock) return [false, false]; if (h.faceIndex >= base) bare = false; else if (h.face.normal.dot(ray.direction) < 0) return [false, false]; ray.origin.addScaledVector(ray.direction, h.distance + 1e-4); h = t.raycastFirst(ray, THREE.DoubleSide) } return h ? [false, false] : [true, bare] }
const V = (i) => new THREE.Vector3(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]), key = (v) => v.toArray().map((x) => Math.round(x * 1e4)).join(), E = new Map()
for (let f = 0; f < base; f++) { if (new Set([0, 1, 2].map((c) => key(V(ix[f * 3 + c])))).size < 3) continue; for (let c = 0; c < 3; c++) { const i = ix[f * 3 + c], j = ix[f * 3 + ((c + 1) % 3)]; if (p[i * 3 + 1] < 2.2 || p[j * 3 + 1] < 2.2 || Math.hypot(p[i * 3] - p[j * 3], p[i * 3 + 1] - p[j * 3 + 1], p[i * 3 + 2] - p[j * 3 + 2]) < 0.15) continue; const a = V(i), e = V(j), k = [key(a), key(e)].sort().join(' '); E.set(k, E.has(k) ? null : [a, e]) } }
const free = [...E.values()].filter(Boolean), o = new THREE.Vector3(), q = new THREE.Vector3(), left = []; let looks = 0, was = 0, now = 0
for (const [a, e] of free) { const L = a.distanceTo(e), n = Math.min(6, Math.ceil(L / 0.2)), along = e.clone().sub(a).normalize(); for (let k = 0; k < n; k++) { const c = a.clone().lerp(e, (k + 0.5) / n)
  for (const [dx, dz] of [[2, 0.6], [-2, -0.6], [0.6, -2], [-0.6, 2]]) { o.set(c.x + dx, Math.min(P.EYE, c.y - 1), c.z + dz); if (!stands(o)) continue; const h = hit(o, c); if (h && h.distance < c.distanceTo(o) - 0.05) continue; const w = c.clone().sub(o).normalize(), v = new THREE.Vector3().crossVectors(w, along).normalize()
    for (let j = -6; j <= 6; j++) { looks++; q.copy(c).addScaledVector(v, (j + 0.37) * 0.00075 /* never at the very edge that two faces share: such a look slips through between them */); const [x, y] = out(o, q); if (!x) continue; const s = q.clone(); if (out(o, q.copy(s).addScaledVector(v, 0.03))[0] || out(o, q.copy(s).addScaledVector(v, -0.03))[0]) continue; was++; if (y) { now++; left.push(`${c.toArray().map((r) => r.toFixed(2)).join()}`) } } } } }
const places = new Map(); for (const l of left) places.set(l, (places.get(l) ?? 0) + 1)
console.log(`${free.length} free edges: ${was} of ${looks} looks go out through a hair without the stone behind, ${now} with it`, [...places].sort((x, y) => y[1] - x[1]).slice(0, 40).map(([l, n]) => `${n} at ${l}`).join(' | '))
let s = 7, met = 0, open = 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, at = [], mp = more.getAttribute('position'), mx = more.index, Q = (k) => V(g.getAttribute('position').count + mx.getX(k)), mine = (h) => h && h.faceIndex >= base && h.faceIndex < rock
for (let n = 0; n < 400000; n++) { const f = Math.floor(rnd() * (mx.count / 3)) * 3, u = rnd(), v = rnd() * (1 - u), c = Q(f).multiplyScalar(1 - u - v).addScaledVector(Q(f + 1), u).addScaledVector(Q(f + 2), v), a = rnd() * 6.283, d = 0.3 + 6 * rnd(); o.set(c.x + d * Math.sin(a), Math.min(P.EYE, c.y - 0.6), c.z + d * Math.cos(a)); if (!mine(hit(o, c)) || !stands(o)) continue; met++
  const w = c.clone().sub(o).normalize(), x = new THREE.Vector3(0, 1, 0).addScaledVector(w, -w.y).normalize(), y = new THREE.Vector3().crossVectors(w, x); if ([[x, 1], [x, -1], [y, 1], [y, -1]].every(([e, k]) => mine(hit(o, q.copy(c).addScaledVector(e, k * 0.006))))) { open++; const T = Q(f + 1).sub(Q(f)).cross(Q(f + 2).sub(Q(f))).normalize(); if (at.length < 24) at.push(`${T.y < -0.5 ? 'ceiling' : 'upright'} ${c.toArray().map((r) => r.toFixed(2)).join()} from ${o.toArray().map((r) => r.toFixed(1)).join()}`) } }
console.log(`${met} of 400000 looks aimed at the stone behind (${mp.count} corners) meet it, ${open} see it standing in the open`, at.join(' | '))
console.log(open ? '✖ the stone behind stands in the open' : 'ok: the stone behind is seen through joints alone'); process.exit(open ? 1 : 0)
