/**
 * Finds holes in the palace. The renderer draws front faces only, so a surface a visitor would meet from behind is a gap
 * to the sky. Looks from everywhere one can walk, and names the lines of rooms/ and kit/ that built each offender.
 *   npx tsx scripts/world/check.mjs [rays per room, default 60000]
 */
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
globalThis.TRACE_STONE = true
const { stones } = await import('./stones.mjs'), { strangers } = await import('./strangers.mjs'), P = await import('../../src/stone/world/plan.ts'), { Collider } = await import('../../src/stone/world/collide.ts'), { STEP, TALL, WIDE } = await import('../../src/stone/world/body.ts')
const rays = +(process.argv[2] ?? 60000), Z = await stones(), chunks = Z.Z ?? Z, pos = [], idx = [], own = []
for (const [k, c] of Object.entries(chunks)) {
  if (!Array.isArray(c?.p)) continue
  if (k === 'land' || k === 'plinth') continue
  const base = pos.length / 3, F = c.from ?? []; for (const v of c.p) pos.push(v); let f = 0
  for (let t = 0; t < c.i.length; t += 3) { while (f + 1 < F.length && F[f + 1][0] <= t) f++; idx.push(c.i[t] + base, c.i[t + 1] + base, c.i[t + 2] + base); own.push([k, F[f]?.[1] ?? []]) }
}
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1))
const all = new Set((process.argv.find((a) => a.startsWith('--all=')) ?? '--all=').slice(6).split(',')) /* rooms of which every look behind the stone is told, not three of each place */, spots = [], bvh = new MeshBVH(g, { indirect: true }), cells = {}, ray = new THREE.Ray(), found = new Map(), front = new Map(), seen = {}
for (let x = Math.floor(P.REACH.x0); x <= P.REACH.x1; x += 0.4) for (let z = Math.floor(P.REACH.z0); z <= P.REACH.z1; z += 0.4) for (const y of P.floorsAt(x, z)) if (P.MUSEUM.walkable(x, z, y) && !P.SHARED.some((s) => s.rounds.some((o) => Math.hypot(o.x - x, o.z - z) < o.r))) /* nobody's eye is within the slab or on the sill that several works share */ (cells[P.zoneAt(x, z, y + 1)] ??= []).push([x, y, z])
// no eye comes closer to stone than the body that carries it: the engine pushes whoever walks out of walls and posts
{ const body = new Collider(bvh); for (const [zone, cs] of Object.entries(cells)) { const open = cs.filter(([x, y, z]) => body.free(x, y, z, STEP, TALL, WIDE * 0.95)); console.log(`${zone}: ${open.length} of ${cs.length} places have room for a body`); if (open.length) cells[zone] = open } }
// what a visitor sees there instead, since backs are not drawn: the next stone that faces the eye and how far behind, or the sky
const instead = (from) => { let d = 0; for (let k = 0; k < 24; k++) { ray.origin.copy(from).addScaledVector(ray.direction, d + 1e-3); const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (!h) return 'SKY'; d += h.distance + 1e-3; if (h.face.normal.dot(ray.direction) <= 0) return `${own[h.faceIndex][0]} ${d.toFixed(2)} m on` } return 'SKY' }
let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647
for (const [zone, cs] of Object.entries(cells)) for (let n = 0; n < rays; n++) {
  const [x, f, z] = cs[Math.floor(rnd() * cs.length)], y = rnd() * 1.4 - 0.45, a = rnd() * Math.PI * 2, c = Math.sqrt(Math.max(0, 1 - y * y))
  ray.origin.set(x, f + P.EYE, z); ray.direction.set(Math.cos(a) * c, y, Math.sin(a) * c).normalize()
  const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (!h) continue
  const [k, lines] = own[h.faceIndex], key = `${k} line ${lines.join(' < ')}`; if (h.face.normal.dot(ray.direction) <= 0.02) { front.set(key, (front.get(key) ?? 0) + 1); continue }
  const e = found.get(key) ?? { n: 0, from: {}, at: h.point.toArray().map((v) => +v.toFixed(1)), eyes: [] }
  if (e.eyes.length < (all.has(k) ? 400 : 3)) e.eyes.push(`${zone} ${[x, f + P.EYE, z].map((v) => v.toFixed(1)).join(',')} to ${h.point.toArray().map((v) => v.toFixed(1)).join(',')} showing ${instead(h.point)}`); if (instead(h.point) === 'SKY') e.sky = (e.sky ?? 0) + 1
  if (k === 'terrain') spots.push(zone + ' ' + h.point.toArray().map((v) => Math.round(v)).join(',')); e.n++; e.from[zone] = (e.from[zone] ?? 0) + 1; found.set(key, e); seen[zone] = (seen[zone] ?? 0) + 1
}
for (const [k, e] of [...found].sort((a, b) => b[1].n - a[1].n).slice(0, 60)) console.log(String(e.n).padStart(5), 'behind,', String(front.get(k) ?? 0).padStart(5), 'in front:', k, JSON.stringify(e.from), 'e.g.', e.at.join(','))
// the same by the room whose stone it is, for whoever carves it: every place where more than one look goes behind it, from where to where
if (process.argv.includes('--rooms')) { const rooms = {}; for (const [k, e] of found) (rooms[k.split(' line ')[0]] ??= []).push([k.split(' line ')[1], e])
  for (const [k, list] of Object.entries(rooms).sort()) { console.log(`ROOM ${k}: ${list.reduce((n, [, e]) => n + e.n, 0)} looks behind its stone, ${list.reduce((n, [, e]) => n + (e.sky ?? 0), 0)} of them into the sky, ${list.length} places`); for (const [line, e] of list.sort((a, b) => b[1].n - a[1].n)) if (e.n > 1 || e.sky) console.log(`  ${e.n} (sky ${e.sky ?? 0}) ${line} | ${e.eyes.join(' | ')}`) } }
if (process.argv.includes('--terrain')) console.log(spots.slice(0, 40).join(' | '))
// a floor under every place one can walk: a look straight down that meets nothing, or only something far below, goes through a hole
{ const lost = {}, brink = []; let n = 0
  for (const [zone, cs] of Object.entries(cells)) for (const [x, f, z] of cs) {
    // at a brink one of five looks may pass the edge by a finger's breadth: only where most of them fall is the floor missing
    const five = [[0.013, 0.017], [0.06, 0.01], [-0.06, 0.01], [0.01, 0.06], [0.01, -0.06]].map(([a, b]) => { ray.origin.set(x + a, f + P.EYE, z + b); ray.direction.set(0, -1, 0); const h = bvh.raycastFirst(ray, THREE.DoubleSide); return [h ? h.distance - P.EYE : Infinity, h] }).sort((a, b) => a[0] - b[0]), [deep, h] = five[2]
    // where the stone under the very spot is there, at its height, and only the looks beside it fall, one stands on the side of a stair, nearer to its edge than those looks go: counted by itself
    if (deep > 0.35) { ray.origin.set(x, f + P.EYE, z); ray.direction.set(0, -1, 0); const under = bvh.raycastFirst(ray, THREE.DoubleSide); if (under && Math.abs(under.distance - P.EYE) < 0.35) { brink.push(`${zone} ${[x, f, z].map((v) => v.toFixed(1)).join(',')}`); continue }
      n++; (lost[zone] ??= []).push([x, f, z].map((v) => v.toFixed(1)).join(',') + (h ? ` ${deep.toFixed(1)} down to ${own[h.faceIndex][0]}` : ' nothing')) }
  }
  for (const [zone, all] of Object.entries(lost)) console.log(`no floor in ${zone}: ${all.length} of ${cells[zone].length} places, e.g.`, all.filter((_, i) => i % Math.ceil(all.length / 12) === 0).join(' | '))
  console.log(`${n} places without a floor; ${brink.length} more with floor under them and a fall within six centimetres`, brink.slice(0, 6).join(' | ')) }
for (const e of strangers(chunks, undefined, undefined, { bvh, own })) console.log(`STRANGER ${e.zone}: ${e.n} places have stone of ${e.of} over their floor, ${e.low.toFixed(2)} to ${e.high.toFixed(2)} m up, e.g. ${e.at.join(' | ')}`)
// hairline cracks: a look that goes on for more than a hand's breadth while the four beside it, a few millimetres off, all meet stone. On the screen each is a dot that comes and goes
const MORE = process.argv.find((a) => a.startsWith('--cracks')) /* --cracks=50: fifty times as many looks as elsewhere, four without a number */, looks = rays * (+MORE?.split('=')[1] || 4)
if (MORE) for (const [zone, cs] of Object.entries(cells)) {
  const o = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(), by = new Map(); let n = 0, sky = 0
  for (let k = 0; k < looks; k++) {
    const [x, f, z] = cs[Math.floor(rnd() * cs.length)], y = rnd() * 1.4 - 0.45, a = rnd() * Math.PI * 2, c = Math.sqrt(Math.max(0, 1 - y * y)); ray.origin.copy(o.set(x, f + P.EYE, z)); ray.direction.set(Math.cos(a) * c, y, Math.sin(a) * c).normalize()
    const h = bvh.raycastFirst(ray, THREE.FrontSide), d = h ? h.distance : 1e4; if (d < 2) continue; side.set(-Math.sin(a), 0, Math.cos(a)); up.crossVectors(side, ray.direction); const who = new Set(); let at = null, near = 0
    for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { ray.origin.copy(o).addScaledVector(side, p * 0.004).addScaledVector(up, q * 0.004); const g = bvh.raycastFirst(ray, THREE.FrontSide); if (!g || g.distance > d - 0.12) break; near++; at = g.point; const [zoneOf, lines] = own[g.faceIndex]; who.add(`${zoneOf} ${lines.slice(0, 3).join(' < ')}`) }
    if (near < 4) continue; n++; if (!h) sky++; const key = [...who].sort().join(' / '), e = by.get(key) ?? { n: 0, sky: 0, at: [] }; e.n++; if (!h) e.sky++; if (e.at.length < 3) e.at.push(at.toArray().map((v) => v.toFixed(2)).join(',') + (h ? ` ${(d - at.distanceTo(o)).toFixed(2)} m on` : ' SKY')); by.set(key, e)
  }
  console.log(`CRACKS from ${zone}: ${n} of ${looks}, ${sky} into the sky`); for (const [k, e] of [...by].sort((a, b) => b[1].sky - a[1].sky || b[1].n - a[1].n).slice(0, 12)) console.log(`  ${e.n} (sky ${e.sky}) ${k} | ${e.at.join(' | ')}`)
}
const total = Object.values(seen).reduce((a, b) => a + b, 0); console.log(`${total} of ${rays * Object.keys(cells).length} looks meet the back of a surface`)
// the boards beside doors and stairs: nothing before a plate, and the wall its pegs go into not far behind
const { BOARD, SIGNS } = await import('../../src/stone/world/signs.ts'); let bad = 0
for (const s of SIGNS) {
  const a = (s.yaw * Math.PI) / 180, R = [-Math.cos(a), -Math.sin(a)], F = [Math.sin(a), -Math.cos(a)], D = s.proud + 0.02, from = (q, y, d) => ray.origin.set(s.x + R[0] * q + F[0] * d, s.y + y, s.z + R[1] * q + F[1] * d); let hid = 0, behind = 0
  for (const u of [-0.45, -0.25, 0, 0.25, 0.45]) for (const v of [-0.35, 0, 0.35]) { from(u * BOARD.w, v * BOARD.h, D + 0.9); ray.direction.set(-F[0], 0, -F[1]); const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (h && h.distance < 0.85) hid++ }
  if (!s.post) for (const u of [-0.36, 0.36]) { from(u * BOARD.w, 0.09, s.proud - 0.06); ray.direction.set(-F[0], 0, -F[1]); behind = Math.max(behind, bvh.raycastFirst(ray, THREE.DoubleSide)?.distance ?? 9) }
  if (hid || behind > s.proud + 0.9) { bad++; console.log(`board ${s.id} in ${s.zone}: ${hid} of 15 places hidden, the wall ${behind.toFixed(2)} m behind it, at ${[s.x, s.y, s.z].map((v) => v.toFixed(1)).join(',')}`) }
}
console.log(`${bad} of ${SIGNS.length} boards hidden or hanging in the air`)
// two surfaces in one plane
const { twins, walked } = await import('./twins.mjs'), pairs = twins(chunks, walked()); for (const t of pairs.slice(0, 80)) console.log(String(t.n).padStart(5), 'twins:', t.a, '|', t.b, 'e.g.', t.at.join(','))
console.log(`${pairs.length} pairs of surfaces in one plane`)
// faces of the carving that show their back or look away from their own points: pale torn slivers for whoever stands beside them. None in what is cut after a sheet, in no room
const { folds } = await import('./folds.mjs'); let carved = 0
for (const [k, c] of Object.entries(chunks)) { if (!Array.isArray(c?.p) || k === 'land' || k === 'plinth') continue; const all = folds(c), cut = all.filter((f) => /kit\/(scans|doors)/.test(f.from.split(' < ')[0])); carved += cut.reduce((n, f) => n + f.n, 0); if (all.length) console.log(`FOLDS ${k}: ${all.reduce((n, f) => n + f.n, 0)} turned faces in ${all.length} places, ${cut.length} of them carved after a sheet`); for (const f of all.slice(0, 8)) console.log(`  ${f.n} (${(f.area * 1e4).toFixed(1)} cm2) ${f.from} e.g. ${f.at.join(',')}`) }
console.log(`${carved} turned faces in the carving`); if (carved) process.exitCode = 1
