/**
 * Whether one can look out of the White Gallery through the joints over its niches and over its bands of flowers: straight looks at the baked stone, a look every 2 cm along each wall and every quarter of
 * a millimetre in height, from 2.5 and from 4 metres, straight and aslant, as the renderer sees it: backs are not drawn. Without and with the stone the engine lays behind the joints (engine/behind.ts).
 * --open: only whether the stone behind itself stands in the open anywhere.
 *   npx tsx scripts/look/joints.mjs [folder of the baked world, default public/world] [metres between two looks, default 0.02]
 */
import fs from 'node:fs'
import path from 'node:path'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { MeshBVH } from 'three-mesh-bvh'
import { extra } from '../../src/stone/engine/behind.ts'
import * as P from '../../src/stone/world/plan.ts'
const [dir = 'public/world', every = '0.02'] = process.argv.slice(2).filter((a) => !a.startsWith('--')), m = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')).chunks.marble, b = fs.readFileSync(path.join(dir, m.file)), glb = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), '')
const g = glb.scene.getObjectByProperty('isMesh', true).geometry, job = extra('marble', { g, lo: m.lo, ext: m.ext }), G = P.MARBLE, [CX, CZ] = P.C1, RAD = Math.PI / 180; let step = job.next(), longest = 0; while (!step.done) { const t = performance.now(); step = job.next(); longest = Math.max(longest, performance.now() - t) }
const more = step.value.geometry
console.log(`${m.file}: longest step ${longest.toFixed(0)} ms, ${g.index.count / 3} faces; laid behind the joints ${more.index.count / 3} faces, ${more.getAttribute('position').count} corners`)
const tree = (list) => { const p = [], ix = []; for (const x of list) { const a = x.getAttribute('position'), o = p.length / 3; for (let i = 0; i < a.count; i++) p.push(m.lo[0] + a.getX(i) * m.ext, m.lo[1] + a.getY(i) * m.ext, m.lo[2] + a.getZ(i) * m.ext); for (let i = 0; i < x.index.count; i++) ix.push(x.index.getX(i) + o) } const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); t.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); return new MeshBVH(t, { indirect: true }) }
/** From the middle of each round wall: [name, x, z, radius, from, to in degrees, 1 where one stands within it and -1 where one stands outside]. */
const walls = [['outer wall', CX, CZ, G.r1, G.a0, G.a1, 1], ['inner wall', CX, CZ, G.r0, G.a0, G.a1, -1], ['rotunda', G.domeX, G.domeZ, G.domeR, 0, 360, 1]], ray = new THREE.Ray(), to = new THREE.Vector3()
const out = (t) => { const o = ray.origin.clone(); let d = 0; for (let k = 0; k < 24; k++) { ray.origin.copy(o).addScaledVector(ray.direction, d + 1e-4); const h = t.raycastFirst(ray, THREE.DoubleSide); if (!h) return true; d += h.distance + 1e-4; if (h.face.normal.dot(ray.direction) < 0) return false } return true }
const look = (t) => { let all = 0; for (const [name, x, z, r, a0, a1, side] of walls) for (const y of [6.09, 6.59, 6.91]) { let looks = 0, sky = 0, open = 0, places = 0, widest = 0; const turn = +every / r / RAD
  for (let a = a0 + turn; a < a1; a += turn) { places++; let most = 0; for (const e of [2.5, 4]) for (const s of [0, 25, -50]) { const p = (q, w, h) => [x + q * Math.sin(w * RAD), h, z - q * Math.cos(w * RAD)], away = (Math.tan(s * RAD) * e) / r / RAD; let n = 0
    for (let k = -20; k <= 20; k++) { ray.origin.set(...p(r - side * e, a + away, P.EYE)); to.set(...p(r, a, y + k * 0.00025)); ray.direction.copy(to).sub(ray.origin).normalize(); looks++; if (out(t)) { n++; sky++ } } most = Math.max(most, n) } if (most) open++; widest = Math.max(widest, most * 0.25) }
  all += sky; console.log(`  ${name} at ${y} m: ${sky} of ${looks} looks go out into the sky; open at ${open} of ${places} places, up to ${widest} mm`) } return all }
/** Whether the stone behind stands in the open anywhere: looks from all over the room at its walls; one that meets that stone, and whose four neighbours six millimetres off across the line of sight meet it too, sees more than a joint. */
const showing = (t) => { let s = 7, met = 0, open = 0; const at = [], rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, base = g.index.count / 3, eye = new THREE.Vector3(), meets = () => { ray.origin.copy(eye); ray.direction.copy(to).sub(eye).normalize(); const h = t.raycastFirst(ray, THREE.DoubleSide); return h && h.faceIndex >= base }
  for (let n = 0; n < 1200000; n++) { const [, x, z, r, a0, a1, side] = walls[n % 3], a = (a0 + (a1 - a0) * rnd()) * RAD, e = 0.4 + 7 * rnd() * (r > 20 ? 1 : 0.9), lean = a + ((rnd() - 0.5) * 6) / r, b = r > 20 ? Math.min(a1 * RAD - 0.5 / r, Math.max(a0 * RAD + 0.5 / r, lean)) : lean /* within the hall's two ends */, y = 0.2 + 7.6 * rnd(), p = (q, w, h) => [x + q * Math.sin(w), h, z - q * Math.cos(w)]
    eye.set(...p(r - side * e, b, P.EYE)); to.set(...p(r, a, y)); if (!meets()) continue; met++; const mid = to.clone(), way = ray.direction.clone(), up = new THREE.Vector3(0, 1, 0).addScaledVector(way, -way.y).normalize(), over = new THREE.Vector3().crossVectors(way, up); if ([[over, 1], [over, -1], [up, 1], [up, -1]].every(([d, k]) => { to.copy(mid).addScaledVector(d, k * 0.006); return meets() })) { open++; if (at.length < 12) at.push(p(r, a, y).map((v) => v.toFixed(2)).join(',')) } }
  console.log(`  ${met} of 1200000 looks meet the stone behind through a joint, ${open} see it standing in the open`, at.join(' | ')); return open }
console.log('as baked'); const was = process.argv.includes('--open') ? 0 : look(tree([g])); console.log('with the stone behind'); const both = tree([g, more]), bare = showing(both), now = process.argv.includes('--open') ? 0 : look(both); if (!process.argv.includes('--open')) console.log(now ? `✖ ${now} looks still go out (${was} without)` : `ok: none goes out (${was} without)`); console.log(bare ? `✖ the stone behind stands in the open` : 'ok: the stone behind is seen through joints alone'); process.exit(now || bare ? 1 : 0)
