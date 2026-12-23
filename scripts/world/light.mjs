/**
 * Lights one room after another point by point: public/world/<room>* and their entries in manifest.json. Runs after bake.mjs, which lights every room at the
 * corners of its stone: that light shines in from the other rooms here, so rooms can be made in any order and on different machines.
 *   npx tsx scripts/world/light.mjs hall [star …] [--texel 7] [--rays 192]        needs python (numpy, scipy, pillow) and Khronos' ktx on the path
 *   … --rays 0        no light is worked out: the map is filled from the stone's corners, to see in a minute how a room is laid out and what it will weigh
 *   npx tsx scripts/world/light.mjs --groups 6        the rooms of the plan shared out among six machines, evenly by their work (for light.yml)
 *   npx tsx scripts/world/light.mjs --gather <folder …>        puts together what several machines made, and says what each room weighs
 * First the room is cut into small faces and light goes round among them until it settles; the other rooms shine in with the light they already have.
 * Then every point of the light map, a few centimetres apart, looks out once more. Kept apart as before: sky, day sun, evening sun, lamps; new is from
 * which side most of it comes, so that carving finer than a point is lit from the right side.
 * All files of a room carry its name and are listed with their sizes, so that a room can be fetched and shown whole.
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { fine } from './pillar.mjs'
import { BULBS, frame, G, inWindow, jaliAt } from './rays.mjs'
import * as P from '../../src/stone/world/plan.ts'

const CH = 13, OUTS = 20, FR = 128, AIR = 0.02 // 13: open sky, then sky, day, evening, lamps in three colours; and near stone, clear distance, two leanings of two
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l) }

if (!isMainThread) {
  const W = workerData, pos = new Float32Array(W.pos), fn = new Float32Array(W.fn), fc = new Float32Array(W.fc), D = new Float32Array(W.D), H = new Int32Array(W.H), B = new Float32Array(W.B), at = new Float32Array(W.at), near = new Float32Array(W.near), chart = new Int32Array(W.chart), buf = [new Float32Array(W.out), new Float32Array(W.tmp)], rays = W.rays
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const bvh = MeshBVH.deserialize(W.tree, g, { setIndex: true })
  const ray = new THREE.Ray(), org = ray.origin, d = ray.direction, suns = [P.SUN_DAY, P.SUN_GOLD]
  /** The first stone in the way: its face, or -1 for none, -2 for the back of something. A skin just behind the point is passed through. */
  let far = 0; const look = () => { let gone = 0; for (let k = 0; k < 3; k++) { const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (!h) { far = 1e3; return d.y > -0.02 ? -1 : -2 } const f = h.faceIndex; far = gone + h.distance; if (fn[f * 3] * d.x + fn[f * 3 + 1] * d.y + fn[f * 3 + 2] * d.z <= 0) return f; if (far > 0.1) return -2; gone = far + 1e-3; org.addScaledVector(d, h.distance + 1e-3) } return -2 }
  const clear = (q) => { const h = bvh.raycastFirst(ray, THREE.DoubleSide); return !h || h.distance > q }
  /** Lamps and the rows of small flames, straight; `into` gathers from which side. */
  const lamps = (O, N, T, U, soft, into) => { let L = 0
    for (const lp of BULBS) for (let j = 0; j < soft; j++) { const a = j * 2.4, e = [lp.p[0] - O[0] + (soft > 1 ? 0.09 * Math.cos(a) : 0), lp.p[1] - O[1] + (soft > 1 ? 0.09 * (j / (soft - 1) - 0.5) * 2 : 0), lp.p[2] - O[2] + (soft > 1 ? 0.09 * Math.sin(a) : 0)], q = Math.hypot(...e); if (q > 26) break; const c = (N[0] * e[0] + N[1] * e[1] + N[2] * e[2]) / q; if (c <= 0) continue; org.set(...O); d.set(e[0] / q, e[1] / q, e[2] / q); if (clear(q - 0.25)) { const w = (lp.power * c) / (4 * Math.PI * (q * q + 0.3)) / soft; L += w; if (into) { const i = w / Math.max(c, 0.25) / q; into[0] += i * (T[0] * e[0] + T[1] * e[1] + T[2] * e[2]); into[1] += i * (U[0] * e[0] + U[1] * e[1] + U[2] * e[2]) } } }
    for (const y of P.DIYAS) { const ez = y[2] - O[2]; if (ez > 3.5 || ez < -3.5) continue; const ex = y[0] - O[0], ey = y[1] + 0.2 - O[1], q2 = ex * ex + ey * ey + ez * ez; if (q2 > 12) continue; const c = (N[0] * ex + N[1] * ey + N[2] * ez) / Math.sqrt(q2); if (c > 0) L += (1.5 * c) / (4 * Math.PI * (q2 + 0.12)) * (1 - q2 / 12) }
    return L }
  const jobs = {
    faces(a, b) { for (let f = a; f < b; f++) {
      const N = [fn[f * 3], fn[f * 3 + 1], fn[f * 3 + 2]], O = [0, 1, 2].map((k) => fc[f * 3 + k] + N[k] * AIR)
      for (let q = 0; q < 2; q++) { const S = suns[q], c = N[0] * S[0] + N[1] * S[1] + N[2] * S[2]; if (c > 0) { org.set(...O); d.set(...S); if (clear(1e9)) D[f * 3 + q] = c } }
      { const S = P.NAVE_BEAM, c = N[0] * S[0] + N[1] * S[1] + N[2] * S[2]; if (c > 0 && O[0] > P.NAVE.x0 && inWindow(O, S)) D[f * 3 + 1] += c }
      { const s = Math.sign(O[0]), l = Math.hypot(1, P.JALI.slope), c = (N[0] * s + N[1] * P.JALI.slope) / l; if (c > 0) { const j = jaliAt(O) * c; D[f * 3] += j; D[f * 3 + 1] += j * 0.7 } }
      if (f >= W.own) continue
      const [T, U] = frame(N), rot = ((f * 0.7548776662) % 1) * 2 * Math.PI; D[f * 3 + 2] = lamps(O, N, T, U, 1, null)
      for (let k = 0; k < FR; k++) { const u = (k + 0.5) / FR, a2 = 2 * Math.PI * k * G + rot, r = Math.sqrt(u), z = Math.sqrt(1 - u), x = Math.cos(a2) * r, y = Math.sin(a2) * r; org.set(...O); d.set(T[0] * x + U[0] * y + N[0] * z, T[1] * x + U[1] * y + N[1] * z, T[2] * x + U[2] * y + N[2] * z); H[f * FR + k] = look() }
    } },
    points(a, b) { const out = buf[0], e = new Float64Array(CH); for (let v = a; v < b; v++) {
      if (chart[v] < 0) continue; const i = v * 9, o = v * OUTS, N = [at[i + 3], at[i + 4], at[i + 5]], T = [at[i + 6], at[i + 7], at[i + 8]], U = cross(N, T), O = [at[i] + N[0] * AIR, at[i + 1] + N[1] * AIR, at[i + 2] + N[2] * AIR], px = v % W.w, py = (v / W.w) | 0
      const rot = ((px * 0.7548776662 + py * 0.569840291) % 1) * 2 * Math.PI; let ao = 0, inv = 0, bad = 0, s0 = 0, s1 = 0, l0 = 0, l1 = 0, sw = 1e-6, lw = 1e-6; e.fill(0)
      for (let k = 0; k < rays; k++) { const u = (k + 0.5) / rays, a2 = 2 * Math.PI * k * G + rot, r = Math.sqrt(u), z = Math.sqrt(1 - u), x = Math.cos(a2) * r, y = Math.sin(a2) * r; org.set(...O); d.set(T[0] * x + U[0] * y + N[0] * z, T[1] * x + U[1] * y + N[1] * z, T[2] * x + U[2] * y + N[2] * z)
        const f = look(); inv += 1 / Math.max(far, 0.05); if (far < 1.4) ao += 1 - far / 1.4; let w = 0, l = 0
        if (f === -1) { e[0]++; w = 1 } else if (f === -2) { if (far < 900) bad++ } else { const q = f * CH; for (let c = 1; c < CH; c++) e[c] += B[q + c]; w = 0.6 * (B[q + 1] * 0.3 + B[q + 2] * 0.55 + B[q + 3] * 0.15) + 4 * (B[q + 4] * 0.3 + B[q + 5] * 0.55 + B[q + 6] * 0.15) + 4 * (B[q + 7] * 0.3 + B[q + 8] * 0.55 + B[q + 9] * 0.15); l = B[q + 10] * 0.3 + B[q + 11] * 0.55 + B[q + 12] * 0.15 }
        const zz = Math.max(z, 0.25); sw += w; s0 += (w * x) / zz; s1 += (w * y) / zz; lw += l; l0 += (l * x) / zz; l1 += (l * y) / zz }
      if (bad / rays > 0.22) { near[v] = -1; continue } // inside other stone: borrows from its neighbours
      const into = [0, 0], L = lamps(O, N, T, U, 4, into); near[v] = rays / inv
      for (let c = 0; c < CH; c++) out[o + c] = e[c] / rays; out[o + 13] = L; out[o + 14] = 1 - ao / rays; out[o + 15] = s0 / sw; out[o + 16] = s1 / sw; const all = L + lw / rays; out[o + 17] = (into[0] + l0 / rays) / all; out[o + 18] = (into[1] + l1 / rays) / all
    } },
    /** A few hundred looks leave a mottle. Neighbours on the same stone facing the same way share, the less the nearer other stone stands. */
    calm(a, b, pass) { const src = buf[pass & 1], dst = buf[1 - (pass & 1)], st = pass + 1, w = W.w, n = at.length / 9, s = new Float64Array(OUTS), K = [1, 0.66, 0.18]
      for (let v = a; v < b; v++) { const o = v * OUTS; if (chart[v] < 0 || near[v] < 0) { for (let c = 0; c < OUTS; c++) dst[o + c] = src[o + c]; continue } const i = v * 9, reach = 1 / (0.35 * Math.min(0.9, Math.max(0.06, near[v]))) ** 2; s.fill(0); let sw = 0
        for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) { const q = v + (y * w + x) * st; if (q < 0 || q >= n || chart[q] !== chart[v] || near[q] < 0) continue; const j = q * 9, c = at[i + 3] * at[j + 3] + at[i + 4] * at[j + 4] + at[i + 5] * at[j + 5]; if (c < 0.9) continue; const r = (at[i] - at[j]) ** 2 + (at[i + 1] - at[j + 1]) ** 2 + (at[i + 2] - at[j + 2]) ** 2, k = K[Math.abs(x)] * K[Math.abs(y)] * Math.exp(-r * reach) * (c - 0.9) * 10; sw += k; for (let e = 0; e < OUTS; e++) s[e] += src[q * OUTS + e] * k }
        for (let e = 0; e < OUTS; e++) dst[o + e] = sw > 0 ? s[e] / sw : src[o + e] } },
  }
  parentPort.on('message', ({ job, a, b, pass }) => { if (!job) process.exit(0); jobs[job](a, b, pass); parentPort.postMessage(0) }); parentPort.postMessage(0)
} else {
  const { NodeIO } = await import('@gltf-transform/core'), { ALL_EXTENSIONS } = await import('@gltf-transform/extensions'), { MeshoptDecoder, MeshoptEncoder } = await import('meshoptimizer'), sharp = (await import('sharp')).default
  const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? Number(argv[i + 1]) : d }, asked = argv.slice(0, (argv.findIndex((a) => a.startsWith('--')) + 1 || argv.length + 1) - 1), texel = arg('--texel', 7) / 100, rays = arg('--rays', 192), t0 = Date.now(), said = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(0).padStart(5)} s  ${s}`)
  const OUT = path.resolve(import.meta.dirname, '../../public/world'), TMP = path.resolve(import.meta.dirname, '../out/relief'), MAN = path.join(OUT, 'manifest.json'), man = JSON.parse(fs.readFileSync(MAN, 'utf8')); fs.mkdirSync(TMP, { recursive: true })
  if (argv[0] === '--gather') { gather(argv.slice(1)); process.exit(0) }
  const { ALBEDO } = await import('./geometry.mjs'), { chunksOf, repeatsOf, standIn, stones } = await import('./stones.mjs'), { charted } = await import('./charts.mjs'), { drawn, MARKS, SLAB, swung } = await import('./pillar.mjs'), px = (m) => Math.max(2, Math.ceil(m / texel) + 1), up4 = (x) => (x + 3) & ~3
  /** How much of the map a piece takes; the smallest, a chip of ornament, need less round them. */
  const room4 = (s) => (s.w <= 2 && s.h <= 2 ? 2 : 4)
  const cast = await stones(), ROOMS = chunksOf(cast).filter((k) => !['terrain', 'land', 'pillars'].includes(k) && !k.endsWith('+')), levels = (id) => [0, ...P.LAYOUT.rooms.filter((r) => r.zone === id && typeof r.y === 'number').map((r) => r.y)]
  if (argv[0] === '--groups') {
    const work = ROOMS.map((k) => { const c = charted(cast[k], levels(k)); return { k, n: c.map.charts.reduce((n, [a, b]) => n + px(a) * px(b), 0) + repeatsOf(cast, k).reduce((n, r) => n + r.standing.length * px(r.chart.w) * px(r.chart.h), 0) + 4e5 } }).sort((a, b) => b.n - a.n), sets = Array.from({ length: arg('--groups', 6) }, () => ({ n: 0, k: [] }))
    for (const q of work) { const s = sets.reduce((a, b) => (b.n < a.n ? b : a)); s.n += q.n; s.k.push(q.k) } console.log(JSON.stringify(sets.filter((s) => s.k.length).map((s) => s.k.join(' ')))); process.exit(0)
  }
  for (const k of asked) if (!ROOMS.includes(k)) throw new Error(`the plan has no ${k}`)
  if (!asked.length) throw new Error('which room?')
  for (const room of asked) await light(room)

  async function light(room) {
  const kinds = repeatsOf(cast, room), standing = kinds.flatMap((r) => r.standing.map((s) => ({ r, s }))), chartOf = (v) => (M.charts.length <= v ? standing[v - M.charts.length].r.chart : null), shell = charted(cast[room], levels(room)), M = shell.map; said(`${room}: ${M.charts.length} pieces`)
  // the sheets of carving this room lays on, out of all there are, and how its points and repeated stones name them from here on
  const laid = new Set(); for (let v = 2; v < M.orn.length; v += 4) if (M.orn[v] >= 0) laid.add(M.orn[v]); for (const r of kinds) for (const k of r.sheets) laid.add(k)
  const list = [...laid].filter((k) => k < SLAB).sort((a, b) => a - b), marked = laid.size > 0, local = (k) => (k < 0 ? -1 : k === SLAB ? 22 : k === MARKS ? 23 : list.indexOf(k)); if (list.length > 22) throw new Error(`${room} lays on ${list.length} sheets of carving; 22 go together`)
  drawn(list); if (list.length) said(`sheets of carving ${list.join(' ')}`)
  /* ------------------------------------------------ the stones that stand in light's way */
  const tri = [], alb = [], given = []; let own = 0
  const cut = (a, b, c, m) => { const l = [Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]), Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2])], k = l.indexOf(Math.max(...l)); if (l[k] < 0.7) { tri.push(...a, ...b, ...c); alb.push(m); return } const [p, q, r] = k === 0 ? [a, b, c] : k === 1 ? [b, c, a] : [c, a, b], h = [0, 1, 2].map((i) => (p[i] + q[i]) / 2); cut(p, h, r, m); cut(h, q, r, m) }
  for (let t = 0; t < shell.i.length; t += 3) { const v = [0, 1, 2].map((k) => shell.i[t + k]); cut(...v.map((i) => shell.p.slice(i * 3, i * 3 + 3)), ALBEDO[shell.m[v[0]]]) }
  for (const r of kinds) { const body = await r.make({ col: 0.12, row: 0.1, error: 0.004, carve: false }); for (const [x, z, q] of r.standing) for (let t = 0; t < body.i.length; t += 3) cut(...[0, 1, 2].map((k) => { const i = body.i[t + k] * 3, [a, b] = swung(body.p[i], body.p[i + 2], q); return [a + x, body.p[i + 1], b + z] }), ALBEDO[1]) }
  for (const s of P.SLOTS) if (s.zone === room) { const r = s.r * 0.97, a = (-s.yaw * Math.PI) / 180, C = [[-r, -r], [r, -r], [r, r], [-r, r]].map(([x, z]) => [s.x + x * Math.cos(a) + z * Math.sin(a), s.z - x * Math.sin(a) + z * Math.cos(a)]), m = ALBEDO[5], foot = P.groundY(s.x, s.z, s.y), pt = (k, y) => [C[k % 4][0], y, C[k % 4][1]]; for (let k = 0; k < 4; k++) { cut(pt(k + 1, foot), pt(k, foot), pt(k, s.y), m); cut(pt(k + 1, foot), pt(k, s.y), pt(k + 1, s.y), m) } cut(pt(0, s.y), pt(2, s.y), pt(1, s.y), m); cut(pt(0, s.y), pt(3, s.y), pt(2, s.y), m) }
  own = alb.length
  { await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }), sq = (x) => (x / 255) ** 2
    for (const [k, c] of Object.entries(man.chunks)) { if ([room, 'plinth', 'terrain', 'land'].includes(k) || (k === standIn(room) && standing.length)) continue; const pr = (await io.read(path.join(OUT, c.file))).getRoot().listMeshes()[0].listPrimitives()[0], A = (n) => pr.getAttribute(n).getArray(), p = A('POSITION'), S = A('_SURFACE'), L = A('_LIGHT'), T = A('_TINT'), I = pr.getIndices().getArray()
      for (let t = 0; t < I.length; t += 3) { const e = new Float32Array(CH); for (let v = 0; v < 3; v++) { const i = I[t + v]; tri.push(c.lo[0] + (p[i * 3] / 65535) * c.ext, c.lo[1] + (p[i * 3 + 1] / 65535) * c.ext, c.lo[2] + (p[i * 3 + 2] / 65535) * c.ext); e[0] += sq(L[i * 4]) / 3; const s = [sq(S[i * 4 + 2]), sq(L[i * 4 + 1]) / 2, sq(L[i * 4 + 2]) / 2, sq(L[i * 4 + 3]) * 1.6]; for (let q = 0; q < 4; q++) for (let r = 0; r < 3; r++) e[1 + q * 3 + r] += (s[q] * sq(T[i * 4 + r])) / 3 } alb.push(ALBEDO[S[I[t] * 4]] ?? ALBEDO[0]); given.push(e) } } }
  const nf = alb.length, sab = (n) => new SharedArrayBuffer(n), pos = sab(nf * 36), PP = new Float32Array(pos), fn = sab(nf * 12), FN = new Float32Array(fn), fc = sab(nf * 12), FC = new Float32Array(fc); for (let i = 0; i < tri.length; i++) PP[i] = tri[i]; tri.length = 0
  for (let f = 0; f < nf; f++) { const o = f * 9, a = [PP[o], PP[o + 1], PP[o + 2]], b = [PP[o + 3], PP[o + 4], PP[o + 5]], c = [PP[o + 6], PP[o + 7], PP[o + 8]], n = unit(cross(b.map((x, k) => x - a[k]), c.map((x, k) => x - a[k]))); for (let k = 0; k < 3; k++) { FN[f * 3 + k] = n[k]; FC[f * 3 + k] = (a[k] + b[k] + c[k]) / 3 } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(PP, 3)); geo.setIndex(new THREE.BufferAttribute(new Uint32Array(nf * 3).map((_, i) => i), 1)); const tree = MeshBVH.serialize(new MeshBVH(geo, { maxLeafTris: 6, indirect: true })); said(`${own} faces of its own, ${nf - own} of other rooms`)
  /* ------------------------------------------------ where every patch lies on the map */
  const spots = M.charts.map(([a, b], id) => ({ id, w: px(a), h: px(b) })); for (let k = 0; k < standing.length; k++) spots.push({ id: M.charts.length + k, w: px(standing[k].r.chart.w), h: px(standing[k].r.chart.h) })
  // tallest first, each set down where the ground built so far is lowest
  const lay = (w) => { let foot = 0; const where = [], sky = new Int32Array(w / 4); for (const s of [...spots].sort((a, b) => b.h - a.h || b.w - a.w)) { const e = room4(s), a = up4(s.w + e) / 4, b = up4(s.h + e); let bx = 0, by = 1e9; for (let x = 0; x + a <= sky.length; x++) { let y = 0; for (let k = x; k < x + a && y < by; k++) y = Math.max(y, sky[k]); if (y < by) { by = y; bx = x } } sky.fill(by + b, bx, bx + a); foot = Math.max(foot, by + b); where[s.id] = { x: bx * 4 + e / 2, y: by + e / 2, w: s.w, h: s.h } } return { w, h: (foot + 15) & ~15, where } }
  let map = lay(2048); if (map.h > 4096) map = lay(4096) // no side longer than any graphics chip takes
  const { w, h, where } = map, n = w * h, at = sab(n * 36), AT = new Float32Array(at), chart = sab(n * 4), CT = new Int32Array(chart).fill(-1), near = sab(n * 4), NR = new Float32Array(near); if (h > 4096) throw new Error(`the map of ${room} is ${h} high: give it its own, coarser texel`)
  /** Fills the points under one triangle; q: its corners on the map, V: place, facing and way across, nine numbers each. */
  const fill = (id, q, V, put) => { const [[ax, ay], [bx, by], [cx, cy]] = q, D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (Math.abs(D) < 1e-9) return; const e = -1e-3; for (let y = Math.ceil(Math.min(ay, by, cy) - 1e-3); y <= Math.max(ay, by, cy) + 1e-3; y++) for (let x = Math.ceil(Math.min(ax, bx, cx) - 1e-3); x <= Math.max(ax, bx, cx) + 1e-3; x++) { const b = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / D, c = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / D, a = 1 - b - c; if (a < e || b < e || c < e) continue; put(id, x, y, V[0].map((_, k) => V[0][k] * a + V[1][k] * b + V[2][k] * c)) } }
  let twice = 0; const store = (v, id, a) => { if (CT[v] === id && Math.hypot(a[0] - AT[v * 9], a[1] - AT[v * 9 + 1], a[2] - AT[v * 9 + 2]) > 0.3) twice++; const N = unit(a.slice(3, 6)); let T = a.slice(6, 9); const c = T[0] * N[0] + T[1] * N[1] + T[2] * N[2]; T = unit(T.map((x, k) => x - N[k] * c)); AT.set([a[0], a[1], a[2], ...N, ...T], v * 9); CT[v] = id }
  const spot = (v) => { const id = M.of[v], c = M.charts[id], s = where[id]; return [(M.uv[v * 2] / (c[0] || 1)) * (s.w - 1), (M.uv[v * 2 + 1] / (c[1] || 1)) * (s.h - 1)] }
  for (let t = 0; t < shell.i.length; t += 3) { const v = [0, 1, 2].map((k) => shell.i[t + k]), id = M.of[v[0]], s = where[id]; fill(id, v.map(spot), v.map((i) => [...shell.p.slice(i * 3, i * 3 + 3), ...shell.n.slice(i * 3, i * 3 + 3), ...M.tan.slice(i * 3, i * 3 + 3)]), (_, x, y, a) => store((s.y + y) * w + s.x + x, id, a)) }
  // a chip smaller than the gap between points would have none, and stay black: every point up to one step outside a face stands for the nearest place on it
  { const nearest = new Float32Array(n).fill(9), on = (px, py, [ax, ay], [bx, by]) => { const dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1))); return [t, Math.hypot(px - ax - dx * t, py - ay - dy * t)] }
    for (let t = 0; t < shell.i.length; t += 3) { const v = [0, 1, 2].map((k) => shell.i[t + k]), id = M.of[v[0]], s = where[id], q = v.map(spot); let V = null
      for (let y = Math.max(0, Math.floor(Math.min(q[0][1], q[1][1], q[2][1])) - 1); y <= Math.min(s.h - 1, Math.ceil(Math.max(q[0][1], q[1][1], q[2][1])) + 1); y++) for (let x = Math.max(0, Math.floor(Math.min(q[0][0], q[1][0], q[2][0])) - 1); x <= Math.min(s.w - 1, Math.ceil(Math.max(q[0][0], q[1][0], q[2][0])) + 1); x++) {
        const c = (s.y + y) * w + s.x + x; if (CT[c] >= 0 && nearest[c] === 9) continue
        for (let k = 0; k < 3; k++) { const l = (k + 1) % 3, [u, d] = on(x, y, q[k], q[l]); if (d >= 1.45 || d >= nearest[c]) continue; V ??= v.map((i) => [...shell.p.slice(i * 3, i * 3 + 3), ...shell.n.slice(i * 3, i * 3 + 3), ...M.tan.slice(i * 3, i * 3 + 3)]); CT[c] = -1; store(c, id, V[k].map((_, m) => V[k][m] * (1 - u) + V[l][m] * u)); nearest[c] = d } } } }
  { let first = 0; for (const r of kinds) { const CHART = r.chart, s = where[M.charts.length + first], full = await r.make({ col: 0.1, row: 0.05, error: 0, carve: false }), pts = new Map(); for (let t = 0; t < full.i.length; t += 3) { const v = [0, 1, 2].map((k) => full.i[t + k]); fill(0, v.map((i) => [(full.uv[i * 2] / CHART.w) * (s.w - 1), (full.uv[i * 2 + 1] / CHART.h) * (s.h - 1)]), v.map((i) => [...full.p.slice(i * 3, i * 3 + 3), ...full.n.slice(i * 3, i * 3 + 3), ...full.tan.slice(i * 3, i * 3 + 3)]), (_, x, y, a) => pts.set(y * 4096 + x, a)) }
    r.standing.forEach(([x, z, q], j) => { const k = first + j, o = where[M.charts.length + k]; for (const [key, a] of pts) { const p = swung(a[0], a[2], q), N = swung(a[3], a[5], q), T = swung(a[6], a[8], q); store((o.y + Math.floor(key / 4096)) * w + o.x + (key % 4096), M.charts.length + k, [p[0] + x, a[1], p[1] + z, N[0], a[4], N[1], T[0], a[7], T[1]]) } }); first += r.standing.length } }
  let used = 0; for (let v = 0; v < n; v++) if (CT[v] >= 0) used++; said(`map ${w} x ${h}, ${(used / 1e6).toFixed(2)} million points, ${((used / n) * 100).toFixed(0)} % in use`); if (twice) console.log(`      ${twice} points stand for two places at once: a piece folds over itself (charts.mjs)`)
  /* ------------------------------------------------ light */
  const D = sab(nf * 12), H = sab(own * FR * 4), B = sab(nf * CH * 4), out = sab(n * OUTS * 4), tmp = sab(n * OUTS * 4), crew = [...Array(os.availableParallelism())].map(() => new Worker(new URL(import.meta.url), { workerData: { pos, fn, fc, D, H, B, at, chart, near, out, tmp, tree, own, w, rays } }))
  await Promise.all(crew.map((c) => new Promise((ok, no) => { c.once('message', ok); c.once('error', no) })))
  if (!rays) { crew.forEach((c) => c.postMessage({})); await corners() } else {
  const all = (job, count, step, pass) => { let next = 0; return Promise.all(crew.map((c) => new Promise((ok, no) => { const give = () => { if (next >= count) { c.off('message', give); return ok() } const a = next; next = Math.min(count, a + step); c.postMessage({ job, a, b: next, pass }) }; c.on('message', give); c.once('error', no); give() }))) }
  await all('faces', nf, 4000); said('faces have looked round')
  { const d = new Float32Array(D), hit = new Int32Array(H), b = new Float32Array(B); let E = new Float32Array(own * CH); const open = new Float32Array(own); for (let f = 0; f < own; f++) { let s = 0; for (let k = 0; k < FR; k++) if (hit[f * FR + k] === -1) s++; open[f] = s / FR }
    const shine = (f, e, o, op) => { for (let c = 0; c < 3; c++) { const r = alb[f][c]; b[f * CH + 1 + c] = r * (op + e[o + 1 + c]); b[f * CH + 4 + c] = r * (d[f * 3] + e[o + 4 + c]); b[f * CH + 7 + c] = r * (d[f * 3 + 1] + e[o + 7 + c]); b[f * CH + 10 + c] = r * (d[f * 3 + 2] + e[o + 10 + c]) } }
    for (let f = own; f < nf; f++) shine(f, given[f - own], 0, given[f - own][0])
    for (let it = 0; it < 8; it++) { for (let f = 0; f < own; f++) shine(f, E, f * CH, open[f]); const F = new Float32Array(own * CH); for (let f = 0; f < own; f++) { const o = f * CH; for (let k = f * FR; k < f * FR + FR; k++) { const q = hit[k] * CH; if (q >= 0) for (let c = 1; c < CH; c++) F[o + c] += b[q + c] } for (let c = 1; c < CH; c++) F[o + c] /= FR } E = F }
    for (let f = 0; f < own; f++) shine(f, E, f * CH, open[f]) }
  said('light has settled'); const t1 = Date.now(); await all('points', n, 4096); said(`points have looked round, ${rays} rays each, in ${((Date.now() - t1) / 60000).toFixed(1)} min on ${crew.length} threads`)
  await all('calm', n, 16384, 0); await all('calm', n, 16384, 1); crew.forEach((c) => c.postMessage({})) }
  /** The light bake.mjs gave the corners of the same stone, spread over the map. */
  async function corners() {
    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }), sq = (x) => (x / 255) ** 2, bin = new Map(), Q = 0.06, key = (p) => p.map((x) => Math.floor(x / Q)).join(), have = [], o = new Float32Array(out)
    for (const k of [room, ...(standing.length ? [standIn(room)] : [])]) { const c = man.chunks[k]; if (!c) continue; const pr = (await io.read(path.join(OUT, c.file))).getRoot().listMeshes()[0].listPrimitives()[0], A = (n) => pr.getAttribute(n).getArray(), p = A('POSITION'), N = A('NORMAL'), nz = N.length / (p.length / 3), S = A('_SURFACE'), L = A('_LIGHT'), T = A('_TINT')
      for (let v = 0; v < p.length / 3; v++) { const e = new Float32Array(OUTS); e[0] = sq(L[v * 4]); const s = [sq(S[v * 4 + 2]), sq(L[v * 4 + 1]) / 2, sq(L[v * 4 + 2]) / 2, sq(L[v * 4 + 3]) * 1.6]; for (let q = 0; q < 4; q++) for (let r = 0; r < 3; r++) e[1 + q * 3 + r] = s[q] * sq(T[v * 4 + r]); e[14] = S[v * 4 + 1] / 255; const at = [0, 1, 2].map((q) => c.lo[q] + (p[v * 3 + q] / 65535) * c.ext), q = key(at); have.push({ at, n: unit([N[v * nz], N[v * nz + 1], N[v * nz + 2]]), e }); const b = bin.get(q); if (b) b.push(have.length - 1); else bin.set(q, [have.length - 1]) } }
    let lost = 0; const of = (p, n) => { let best = null, m = 1e9; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const i of bin.get(key([p[0] + x * Q, p[1] + y * Q, p[2] + z * Q])) ?? []) { const h = have[i], d = Math.hypot(h.at[0] - p[0], h.at[1] - p[1], h.at[2] - p[2]) + 0.1 * (1 - h.n[0] * n[0] - h.n[1] * n[1] - h.n[2] * n[2]); if (d < m) { m = d; best = h.e } } if (!best) lost++; return best }
    const E = []; for (let v = 0; v < shell.verts; v++) E.push(of(shell.p.slice(v * 3, v * 3 + 3), shell.n.slice(v * 3, v * 3 + 3)))
    NR.fill(-1); for (let t = 0; t < shell.i.length; t += 3) { const v = [0, 1, 2].map((k) => shell.i[t + k]), s = where[M.of[v[0]]]; if (v.some((i) => !E[i])) continue; fill(0, v.map(spot), v.map((i) => Array.from(E[i])), (_, x, y, a) => { const q = (s.y + y) * w + s.x + x; o.set(a, q * OUTS); NR[q] = 1 }) }
    for (let v = 0; v < n; v++) if (CT[v] >= M.charts.length) { const e = of([AT[v * 9], AT[v * 9 + 1], AT[v * 9 + 2]], [AT[v * 9 + 3], AT[v * 9 + 4], AT[v * 9 + 5]]); if (e) { o.set(e, v * OUTS); NR[v] = 1 } }
    said(`${lost} corners not found among ${have.length}`)
  }
  /* ------------------------------------------------ and on to the picture */
  const O = new Float32Array(out), S = new Float32Array(n * 12), LUM = [0.3, 0.55, 0.15], ok = new Uint8Array(n), top = [1e-4, 1e-4, 1e-4, 1e-4]
  for (let v = 0; v < n; v++) { if (CT[v] < 0 || NR[v] < 0) continue; ok[v] = 1; const o = v * OUTS, T = [0, 1, 2].map((c) => O[o + 1 + c] * 0.6 + O[o + 4 + c] * 4 + O[o + 7 + c] * 4 + O[o + 10 + c] * 2 + 1e-5), m = Math.max(...T), l = (T[0] * LUM[0] + T[1] * LUM[1] + T[2] * LUM[2]) / m, sum = T[0] + T[1] + T[2], lum = (k) => (O[o + k] * LUM[0] + O[o + k + 1] * LUM[1] + O[o + k + 2] * LUM[2]) / l
    S.set([O[o], lum(1), lum(4), lum(7), T[0] / sum, T[1] / sum, lum(10) + O[o + 13], O[o + 14], O[o + 15], O[o + 16], O[o + 17], O[o + 18]], v * 12) }
  // the brightest hundredth of a percent may clip, or one point beside a flame would coarsen all the rest
  for (const [k, c] of [[0, 1], [1, 2], [2, 3], [3, 6]]) { const a = []; for (let v = 0; v < n; v += 7) if (ok[v]) a.push(S[v * 12 + c]); a.sort((x, y) => x - y); top[k] = Math.max(1e-4, a[Math.floor(a.length * 0.9999)] * 1.05) }
  // where two pieces meet on the stone they share one light, or the cut between them would show
  { const cell = (texel / fine(9)) * 0.75, bin = new Map(), key = (x, y, z) => `${x},${y},${z}`, rim = [], idx = (v) => [0, 1, 2].map((k) => Math.floor(AT[v * 9 + k] / cell))
    for (let v = 0; v < n; v++) if (CT[v] >= 0 && ok[v]) { const x = v % w; if ((x > 0 && CT[v - 1] === CT[v]) && (x < w - 1 && CT[v + 1] === CT[v]) && (v >= w && CT[v - w] === CT[v]) && (v < n - w && CT[v + w] === CT[v])) continue; rim.push(v); const k = key(...idx(v)); const b = bin.get(k); if (b) b.push(v); else bin.set(k, [v]) }
    const mean = new Float32Array(rim.length * 8); let met = 0
    rim.forEach((v, i) => { const [X, Y, Z] = idx(v), a = v * 9, r = (0.75 * texel) / fine(AT[a + 1]); let k = 1; const e = Array.from(S.subarray(v * 12, v * 12 + 8)); for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const q of bin.get(key(X + x, Y + y, Z + z)) ?? []) { if (CT[q] === CT[v]) continue; const b = q * 9; if (Math.hypot(AT[a] - AT[b], AT[a + 1] - AT[b + 1], AT[a + 2] - AT[b + 2]) > r || AT[a + 3] * AT[b + 3] + AT[a + 4] * AT[b + 4] + AT[a + 5] * AT[b + 5] < 0.9) continue; k++; for (let c = 0; c < 8; c++) e[c] += S[q * 12 + c] } if (k > 1) met++; for (let c = 0; c < 8; c++) mean[i * 8 + c] = e[c] / k })
    rim.forEach((v, i) => S.set(mean.subarray(i * 8, i * 8 + 8), v * 12)); said(`${met} of ${rim.length} points on the rims meet a neighbour`) }
  for (let it = 0; it < 24; it++) { const add = []; for (let v = 0; v < n; v++) { if (ok[v]) continue; let k = 0; const a = new Float32Array(12); for (const q of [v - 1, v + 1, v - w, v + w]) if (q >= 0 && q < n && ok[q] && (CT[v] < 0 ? it < 6 : CT[q] === CT[v])) { k++; for (let c = 0; c < 12; c++) a[c] += S[q * 12 + c] } if (k) add.push([v, a.map((x) => x / k)]) } if (!add.length) break; for (const [v, a] of add) { S.set(a, v * 12); ok[v] = 1 } }
  // what looks only into other stone and has no lit neighbour on its own piece takes the light of the nearest place that faces much the same way: looked for
  // within a metre or so, then within some twenty; deeper in the rock than that nobody will ever see it, and it takes the room's middling light
  { const lit = [], mean = new Float64Array(12); let dark = [], had = 0; for (let v = 0; v < n; v++) if (CT[v] >= 0) { if (!ok[v]) dark.push(v); else if (NR[v] >= 0) { lit.push(v); for (let c = 0; c < 12; c++) mean[c] += S[v * 12 + c] } } had = dark.length
    if (had && !lit.length) throw new Error(`no light at all in ${room}`)
    for (const [Q, far, every] of [[0.35, 3, 1], [4, 5, 7]]) { if (!dark.length) break
      const bin = new Map(), key = (x, y, z) => (x + 2000) * 16777216 + (y + 2000) * 4096 + z + 2000, idx = (v) => [0, 1, 2].map((k) => Math.floor(AT[v * 9 + k] / Q)), left = []
      for (let q = 0; q < lit.length; q += every) { const v = lit[q], k = key(...idx(v)), b = bin.get(k); if (b) { if (b.length < 24) b.push(v) } else bin.set(k, [v]) }
      for (const v of dark) { const [X, Y, Z] = idx(v), a = v * 9; let best = -1, m = 1e9; for (let r = 1; r <= far && best < 0; r += 2) for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) for (const q of bin.get(key(X + x, Y + y, Z + z)) ?? []) { const b = q * 9, d = Math.hypot(AT[a] - AT[b], AT[a + 1] - AT[b + 1], AT[a + 2] - AT[b + 2]) + 0.8 * (1 - AT[a + 3] * AT[b + 3] - AT[a + 4] * AT[b + 4] - AT[a + 5] * AT[b + 5]); if (d < m) { m = d; best = q } } if (best < 0) { left.push(v); continue } S.copyWithin(v * 12, best * 12, best * 12 + 12); ok[v] = 1 }
      dark = left }
    for (const v of dark) { for (let c = 0; c < 12; c++) S[v * 12 + c] = mean[c] / lit.length; ok[v] = 1 }
    if (had) said(`${had} points saw no light of their own and took the nearest; ${dark.length} lie deep in the rock`)
    let bare = 0; for (let v = 0; v < shell.verts; v++) { const s = where[M.of[v]], [x, y] = spot(v); if (!ok[(s.y + Math.min(s.h - 1, Math.round(y))) * w + s.x + Math.min(s.w - 1, Math.round(x))]) bare++ } if (bare > shell.verts * 0.001) throw new Error(`${bare} corners of ${room} would be black`) }
  const code = (v) => { const o = v * 12, r = (x) => Math.sqrt(Math.max(0, x)); return [r(S[o]), r(S[o + 1] / top[0]), r(S[o + 2] / top[1]), r(S[o + 3] / top[2]), S[o + 4], S[o + 5], r(S[o + 6] / top[3]), S[o + 7], ...[8, 9, 10, 11].map((k) => 0.5 + S[o + k] / 4)] }
  const sheets = [0, 1, 2].map(() => new Uint8Array(n * 4)); for (let v = 0; v < n; v++) { const c = code(v), e = (((v % w) * 0.7548776662 + ((v / w) | 0) * 0.569840291) % 1) - 0.5; for (let k = 0; k < 12; k++) sheets[k >> 2][v * 4 + (k & 3)] = Math.max(0, Math.min(255, Math.round(c[k] * 255 + e * 0.9))) }
  const half = (d, a, b) => { const o = new Uint8Array((a * b)); for (let y = 0; y < b / 2; y++) for (let x = 0; x < a / 2; x++) for (let c = 0; c < 4; c++) { const i = (y * 2 * a + x * 2) * 4 + c; o[(y * (a / 2) + x) * 4 + c] = (d[i] + d[i + 4] + d[i + a * 4] + d[i + a * 4 + 4] + 2) >> 2 } return o }
  for (const f of fs.readdirSync(OUT)) if (f.startsWith(room + '-') || f.startsWith(room + '.') || (standing.length && f.startsWith(standIn(room) + '.'))) fs.unlinkSync(path.join(OUT, f))
  const files = [], keep = (name, ext, data) => { const file = `${name.startsWith('relief') ? '' : room + '-'}${name}.${createHash('sha1').update(data).digest('hex').slice(0, 8)}.${ext}`; fs.writeFileSync(path.join(OUT, file), data); files.push({ file, bytes: data.length }); said(`${file} ${(data.length / 1e6).toFixed(2)} MB`); return file }
  /** Packed for the graphics chip: a byte a point there, and smaller still on the way. */
  const pack = async (name, layers, a, b, levels, rdo) => { const src = []; for (const [k, d] of layers.entries()) { const f = path.join(TMP, `layer-${name}-${k}.png`); await sharp(d, { raw: { width: a, height: b, channels: 4 } }).png({ compressionLevel: 1 }).toFile(f); src.push(f) } const f = path.join(TMP, `${name}.ktx2`); execFileSync('ktx', ['create', '--format', 'R8G8B8A8_UNORM', '--assign-tf', 'linear', '--layers', String(layers.length), '--generate-mipmap', ...(levels ? ['--levels', String(levels)] : []), '--encode', 'uastc', '--uastc-quality', '2', '--uastc-rdo', '--uastc-rdo-l', String(rdo), '--zstd', '19', ...src, f], { stdio: 'inherit' }); return keep(name, 'ktx2', fs.readFileSync(f)) }
  const light = await pack('light', sheets, w, h, 3, 0.5), lightHalf = await pack('light-small', sheets.map((d) => half(d, w, h)), w / 2, h / 2, 2, 0.5)
  // the sheets of carving are the same for every room that uses them, and lie there once
  let relief, reliefHalf; if (list.length) { const cuts = []; for (const k of list) cuts.push(new Uint8Array((await sharp(path.join(TMP, `relief-${k}.png`)).ensureAlpha().raw().toBuffer()).buffer.slice(0)))
  relief = await pack('relief', cuts, 1024, 1024, 0, 0.75); reliefHalf = await pack('relief-small', cuts.map((d) => half(d, 1024, 1024)), 512, 512, 0, 0.75) }
  /* ------------------------------------------------ the stones themselves */
  await MeshoptEncoder.ready; const STRIDE = 36, b8 = (x) => Math.max(0, Math.min(255, Math.round(x * 255)))
  /** o: places, facings, ways across, place on the map (0..1) and on the carving, stone, faces. `lit` gives a vertex the light of its point, for the photograph's rays. */
  const glb = (o, box, lit) => { const n = o.p.length / 3, [lo, hi] = box, ext = Math.max(...hi.map((x, q) => x - lo[q])), raw = new Uint8Array(n * STRIDE), dv = new DataView(raw.buffer), u16 = (x) => Math.max(0, Math.min(65535, Math.round(x * 65535)))
    for (let v = 0; v < n; v++) { const s = v * STRIDE; for (let q = 0; q < 3; q++) { dv.setUint16(s + q * 2, u16((o.p[v * 3 + q] - lo[q]) / ext), true); dv.setInt8(s + 8 + q, Math.round(o.n[v * 3 + q] * 127)); dv.setInt8(s + 32 + q, Math.round(o.tan[v * 3 + q] * 127)) } dv.setInt8(s + 35, o.orn[v * 4 + 3] * (local(o.orn[v * 4 + 2]) + 1) * 5); raw.set(lit(v), s + 12); dv.setUint16(s + 24, u16(o.uv[v * 2]), true); dv.setUint16(s + 26, u16(o.uv[v * 2 + 1]), true); dv.setUint16(s + 28, u16(o.orn[v * 4] / 32), true); dv.setUint16(s + 30, u16((o.orn[v * 4 + 1] + 1) / 3), true) }
    const ix = new Uint32Array(o.i), [remap, uniq] = MeshoptEncoder.reorderMesh(ix, true, true), sorted = new Uint8Array(uniq * STRIDE); for (let v = 0; v < n; v++) if (remap[v] !== 0xffffffff) sorted.set(raw.subarray(v * STRIDE, v * STRIDE + STRIDE), remap[v] * STRIDE)
    const pad = (u) => { const x = Buffer.alloc((u.length + 3) & ~3); x.set(u); return x }, vb = MeshoptEncoder.encodeGltfBuffer(sorted, uniq, STRIDE, 'ATTRIBUTES'), ib = MeshoptEncoder.encodeGltfBuffer(new Uint8Array(ix.buffer), ix.length, 4, 'TRIANGLES'), vp = pad(vb), bin = Buffer.concat([vp, pad(ib)]), X = 'EXT_meshopt_compression', rel = (q) => Math.round(((hi[q] - lo[q]) / ext) * 65535), acc = (byteOffset, componentType, type, normalized, extra = {}) => ({ bufferView: 0, byteOffset, componentType, count: uniq, type, ...(normalized ? { normalized } : {}), ...extra })
    let js = Buffer.from(JSON.stringify({ asset: { version: '2.0', generator: 'virtual-walkthrough-stone light' }, extensionsUsed: ['KHR_mesh_quantization', X], extensionsRequired: ['KHR_mesh_quantization', X], scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, translation: lo, scale: [ext, ext, ext] }], materials: [{ name: 'stone' }], meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, _SURFACE: 2, _LIGHT: 3, _TINT: 4, _MAP: 5, _TAN: 6 }, indices: 7, material: 0 }] }],
      accessors: [acc(0, 5123, 'VEC3', true, { min: [0, 0, 0], max: [rel(0), rel(1), rel(2)] }), acc(8, 5120, 'VEC3', true), acc(12, 5121, 'VEC4', false), acc(16, 5121, 'VEC4', true), acc(20, 5121, 'VEC4', true), acc(24, 5123, 'VEC4', true), acc(32, 5120, 'VEC4', true), { bufferView: 1, componentType: 5125, count: ix.length, type: 'SCALAR' }],
      bufferViews: [{ buffer: 1, byteLength: uniq * STRIDE, byteStride: STRIDE, target: 34962, extensions: { [X]: { buffer: 0, byteOffset: 0, byteLength: vb.length, byteStride: STRIDE, mode: 'ATTRIBUTES', count: uniq } } }, { buffer: 1, byteOffset: uniq * STRIDE, byteLength: ix.length * 4, target: 34963, extensions: { [X]: { buffer: 0, byteOffset: vp.length, byteLength: ib.length, byteStride: 4, mode: 'TRIANGLES', count: ix.length } } }], buffers: [{ byteLength: bin.length }, { byteLength: uniq * STRIDE + ix.length * 4, extensions: { [X]: { fallback: true } } }] }))
    js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 32)]); const head = Buffer.alloc(20), bh = Buffer.alloc(8); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + bin.length, 8); head.writeUInt32LE(js.length, 12); head.writeUInt32LE(0x4e4f534a, 16); bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004e4942, 4)
    return { data: Buffer.concat([head, js, bh, bin]), verts: uniq, indices: ix.length, lo, hi, ext } }
  const boxOf = (p) => { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i++) { const k = i % 3; if (p[i] < lo[k]) lo[k] = p[i]; if (p[i] > hi[k]) hi[k] = p[i] } return [lo, hi] }
  const old = (mt, x, y) => { const v = Math.round(y) * w + Math.round(x), o = v * 12, T = [S[o + 4], S[o + 5], 1 - S[o + 4] - S[o + 5]], m = Math.max(...T, 1e-4), r = (a) => b8(Math.sqrt(Math.max(0, a))); return ok[v] ? [mt, b8(S[o + 7]), r(S[o + 1]), 0, r(S[o]), r(S[o + 2] * 2), r(S[o + 3] * 2), r(S[o + 6] / 1.6), r(T[0] / m), r(T[1] / m), r(T[2] / m), 0] : [mt, 255, 0, 0, 0, 0, 0, 0, 255, 255, 255, 0] }
  const place = (id, a, b) => { const s = where[id]; return [s.x + a, s.y + b] }, chunk = (k, name, o, lit) => { const g = glb(o, boxOf(o.p), lit); man.chunks[k] = { file: keep(name, 'glb', g.data), verts: g.verts, indices: g.indices, lo: g.lo, ext: g.ext, hi: g.hi } }
  { const xy = []; for (let v = 0; v < shell.verts; v++) xy.push(place(M.of[v], ...spot(v))); chunk(room, 'stone', { p: shell.p, n: shell.n, tan: M.tan, orn: M.orn, i: shell.i, uv: xy.flatMap(([x, y]) => [(x + 0.5) / w, (y + 0.5) / h]) }, (v) => old(shell.m[v], ...xy[v])) }
  if (standing.length) { const q = cast[standIn(room)], xy = []; for (let v = 0; v < q.verts; v++) { const id = M.charts.length + q.map.of[v], s = where[id], CHART = chartOf(id); xy.push(place(id, (q.map.uv[v * 2] / CHART.w) * (s.w - 1), (q.map.uv[v * 2 + 1] / CHART.h) * (s.h - 1))) } chunk(standIn(room), 'plain', { p: q.p, n: q.n, tan: q.map.tan, orn: q.map.orn, i: q.i, uv: xy.flatMap(([x, y]) => [(x + 0.5) / w, (y + 0.5) / h]) }, (v) => old(q.m?.[v] ?? 1, ...xy[v])) }
  const repeats = []; { let first = M.charts.length; for (const r of kinds) { const { chart } = r, copies = [], s0 = where[first]; let wide = 0
    for (const [k, q] of [{ col: 0.02, row: 0.022, error: 0.005 }, { col: 0.04, row: 0.045, error: 0.012 }, { col: 0.08, row: 0.08, error: 0.02 }].entries()) { const o = await r.make(q); for (let v = 0; v < o.p.length; v += 3) wide = Math.max(wide, Math.hypot(o.p[v], o.p[v + 2])); o.uv = o.uv.map((x, i) => x / (i & 1 ? chart.h : chart.w)); o.orn = Array.from({ length: o.p.length / 3 }, (_, v) => [o.orn[v * 3], o.orn[v * 3 + 1], o.orn[v * 3 + 2], 1]).flat(); const g = glb(o, [r.lo, r.hi], () => [1, 255, 0, 0, 0, 0, 0, 0, 255, 255, 255, 0]); copies.push({ file: keep(`${r.name}${k}`, 'glb', g.data), triangles: g.indices / 3, lo: g.lo, ext: g.ext }) }
    repeats.push({ name: r.name, copies, wide: +wide.toFixed(3), tall: [r.lo[1], r.hi[1]], span: [(s0.w - 1) / w, (s0.h - 1) / h], standing: r.standing.map(([x, z, q], k) => { const s = where[first + k]; return [x, z, +Math.sin(q).toFixed(7), +Math.cos(q).toFixed(7), +((s.x + 0.5) / w).toFixed(7), +((s.y + 0.5) / h).toFixed(7)] }) }); first += r.standing.length } }
  man.rooms = { ...man.rooms, [room]: { files, texel, size: [w, h], light, lightSmall: lightHalf, cut: marked, ...(relief ? { relief, reliefSmall: reliefHalf } : {}), most: top.map((x) => +x.toFixed(5)), repeats } }
  fs.writeFileSync(MAN, JSON.stringify(man)); said(`${(files.reduce((a, f) => a + f.bytes, 0) / 1e6).toFixed(2)} MB written; strongest light ${top.map((x) => x.toFixed(3)).join(' ')}`)
  }
}

/** Every folder holds the manifest of one machine and the rooms it made. */
function gather(dirs) {
  const OUT = path.resolve(import.meta.dirname, '../../public/world'), MAN = path.join(OUT, 'manifest.json'), man = JSON.parse(fs.readFileSync(MAN, 'utf8')); man.rooms = {}
  for (const d of dirs) { const m = JSON.parse(fs.readFileSync(path.join(d, 'manifest.json'), 'utf8')); for (const [room, r] of Object.entries(m.rooms ?? {})) {
    const names = r.files.map((f) => f.file); if (!names.every((f) => fs.existsSync(path.join(d, f)))) continue // made elsewhere
    man.rooms[room] = r; for (const k of [room, room === 'hall' ? 'pillars' : room + '+']) if (m.chunks[k] && r.files.some((f) => f.file === m.chunks[k].file)) man.chunks[k] = m.chunks[k]
    for (const f of names) fs.copyFileSync(path.join(d, f), path.join(OUT, f)) } }
  const live = new Set([...Object.values(man.chunks).map((c) => c.file), ...Object.values(man.rooms).flatMap((r) => r.files.map((f) => f.file))])
  for (const f of fs.readdirSync(OUT)) if (!live.has(f) && (/^relief[-.]/.test(f) || Object.keys(man.chunks).some((k) => f.startsWith(k + '.') || f.startsWith(k + '-')))) fs.unlinkSync(path.join(OUT, f))
  fs.writeFileSync(MAN, JSON.stringify(man)); const mb = (n) => (n / 1e6).toFixed(2).padStart(8), sum = [0, 0, 0], size = (f) => fs.statSync(path.join(OUT, f)).size
  console.log('room        light   small   stone   map'); for (const [k, r] of Object.entries(man.rooms)) { const a = size(r.light), b = size(r.lightSmall), c = r.files.reduce((n, f) => n + (/light|relief/.test(f.file) ? 0 : f.bytes), 0); sum[0] += a; sum[1] += b; sum[2] += c; console.log(k.padEnd(9) + mb(a) + mb(b) + mb(c) + '   ' + r.size.join(' x ')) }
  console.log('in all   ' + sum.map(mb).join('')); const all = fs.readdirSync(OUT).reduce((n, f) => n + size(f), 0), small = [...new Set(Object.values(man.rooms).flatMap((r) => [r.lightSmall, r.reliefSmall ?? []].flat()))].reduce((n, f) => n + size(f), 0)
  console.log(`the folder: ${mb(all)} MB, of which ${mb(small)} MB are the small set, fetched by nobody who fetches the large one`); if (all / 1e6 > 170) { console.error('over the plan\'s 170 MB'); process.exitCode = 1 }
}
