/**
 * Bakes the museum: every room of the plan (stones.mjs) + multi-bounce light -> public/world/*.glb + manifest.json
 *   npx tsx scripts/world/bake.mjs [--rays 128] [--draft] [--only ring,upper: a trial. Those rooms are lit and written; the others only stand in the light's way, and throw none back]
 *   A room lit point by point (light.mjs) is baked again after this: until then it is shown with its vertices' light.
 *   node scripts/world/bake.mjs --probes      only the light where things stand, after a new place was added to plan.ts
 * Per vertex, four light transports are stored apart, so the hour can change at run time for free:
 *   sky (all bounces) · day sun (indirect) · evening sun (indirect) · lamps (direct + indirect), plus near occlusion.
 * Direct sun is not baked: the browser draws one shadow map once per hour. Rays are traced once and their hits kept,
 * so every extra bounce is a table look-up, not another trace.
 */
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import * as THREE from 'three'
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import { ALBEDO } from './geometry.mjs'
import { SKIN, skinned } from './kit/blocks.mjs'
import { rind } from './kit/skin.mjs'
import { beneath, BULBS, bvhOf, fades, frame, G, inWindow, jaliAt, skinOf } from './rays.mjs'
import * as P from '../../src/stone/world/plan.ts'

const OUT = path.resolve(import.meta.dirname, '../../public/world')
const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? Number(argv[i + 1]) : d }
const DRAFT = argv.includes('--draft')

/** The corners go to threads and machines by turns, a strip each, so that all have as much to do: lane [k, of] gets every of-th strip from the k-th on. */
const STRIP = 2048, strips = function* (start, end, [k, of]) { for (let a = start + k * STRIP; a < end; a += of * STRIP) yield [a, Math.min(end, a + STRIP)] }

if (!isMainThread) {
  const { pos, nor, idx, rays, start, end, hit, dir, slots, lidx, land, tidx, own, first, faces, lane } = workerData
  const bvh = bvhOf(new Float32Array(pos), new Uint32Array(idx)), p = new Float32Array(pos), n = new Float32Array(nor), H = new Int32Array(hit), D = new Float32Array(dir), I = new Uint32Array(idx)
  const under = beneath(skinOf(new Float32Array(pos), new Uint32Array(tidx))) // the skin's own points stand on it, not beneath
  const lb = bvhOf(new Float32Array(pos), new Uint32Array(lidx))
  const ray = new THREE.Ray(), org = ray.origin, d = ray.direction
  const nearest = (h) => { let b = 0, bd = 1e9; for (let k = 0; k < 3; k++) { const v = I[h.faceIndex * 3 + k] * 3, q = (p[v] - h.point.x) ** 2 + (p[v + 1] - h.point.y) ** 2 + (p[v + 2] - h.point.z) ** 2; if (q < bd) { bd = q; b = v / 3 } } return b }
  const suns = [P.SUN_DAY, P.SUN_GOLD], F0 = new Uint32Array(first), F1 = new Uint32Array(faces), at = (v) => [p[v * 3], p[v * 3 + 1], p[v * 3 + 2]]
  /** Whether a place looks mostly at the backs of other stone, by a few looks. */
  const shut = (O, N, T, B) => { let b = 0; for (let k = 0; k < 24; k++) { const u = (k + 0.5) / 24, a = 2 * Math.PI * k * G, r = Math.sqrt(u), z = Math.sqrt(1 - u), x = Math.cos(a) * r, y = Math.sin(a) * r; org.set(...O); d.set(T[0] * x + B[0] * y + N[0] * z, T[1] * x + B[1] * y + N[1] * z, T[2] * x + B[2] * y + N[2] * z); const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (h) { const w = nearest(h); if (n[w * 3] * d.x + n[w * 3 + 1] * d.y + n[w * 3 + 2] * d.z > 0.25) b++ } else if (d.y > -0.02 && under(ray)) b++; if (b > 5) return true } return false }
  /** A corner sunk into other stone looks round from the nearest open place on its own faces: a panel all of whose corners are sunk would else stay black. */
  const risen = (v, N, T, B) => { const V = at(v), l = []
    for (let i = F0[v]; i < F0[v + 1]; i++) { const f = F1[i] * 3, k = [0, 1, 2].find((q) => I[f + q] === v), P1 = at(I[f + ((k + 1) % 3)]), P2 = at(I[f + ((k + 2) % 3)]), e = P1.map((x, q) => x - V[q]), g = P2.map((x, q) => x - V[q]), m = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], len = Math.hypot(...m); if (len < 1e-10 || Math.abs(m[0] * N[0] + m[1] * N[1] + m[2] * N[2]) < 0.6 * len) continue
      for (const t of [0.03, 0.08, 0.16, 0.28, 0.42, 0.58, 0.76, 0.95]) for (const u of [0.06, 0.28, 0.5, 0.72, 0.94]) { const q = V.map((x, c) => x + e[c] * t * (1 - u) + g[c] * t * u); l.push([Math.hypot(q[0] - V[0], q[1] - V[1], q[2] - V[2]), q.map((x, c) => x + N[c] * 0.03)]) } }
    l.sort((a, b) => a[0] - b[0]); for (const [, O] of l) if (!shut(O, N, T, B)) return O; return null }
  for (const [from, to] of strips(start, end, lane)) for (let v = from; v < to; v++) {
    const N = [n[v * 3], n[v * 3 + 1], n[v * 3 + 2]], [T, B] = frame(N); let O = [p[v * 3] + N[0] * 0.03, p[v * 3 + 1] + N[1] * 0.03, p[v * 3 + 2] + N[2] * 0.03]
    if (v >= land[0] && v < land[1]) { let open = 0; O[1] += 1; for (let k = 0; k < 12; k++) { const u = (k + 0.5) / 12, a = 2 * Math.PI * k * G, r = Math.sqrt(u), z = Math.sqrt(1 - u), x = Math.cos(a) * r, y = Math.sin(a) * r; org.set(...O); d.set(T[0] * x + B[0] * y + N[0] * z, T[1] * x + B[1] * y + N[1] * z, T[2] * x + B[2] * y + N[2] * z); if (!lb.raycastFirst(ray, THREE.DoubleSide)) open++; H[v * rays + k] = -2 } for (let k = 12; k < rays; k++) H[v * rays + k] = -2
      for (let q = 0; q < 2; q++) { let l = 0; for (let k = 0; k < 4; k++) { org.set(...O); d.set(suns[q][0] + (k & 1 ? 0.01 : -0.01), suns[q][1] + (k & 2 ? 0.01 : -0.01), suns[q][2]).normalize(); if (!lb.raycastFirst(ray, THREE.DoubleSide)) l += 0.25 } D[v * 6 + q] = l } D[v * 6 + 5] = open / 12; continue }
    const rot = ((v * 0.7548776662) % 1) * Math.PI * 2, inside = v < own[0] || v >= own[1]; let ao = 0, bad = 0, up = false
    for (let k = 0; k < rays; k++) {
      const u = (k + 0.5) / rays, a = 2 * Math.PI * k * G + rot, r = Math.sqrt(u), z = Math.sqrt(1 - u), x = Math.cos(a) * r, y = Math.sin(a) * r
      org.set(...O); d.set(T[0] * x + B[0] * y + N[0] * z, T[1] * x + B[1] * y + N[1] * z, T[2] * x + B[2] * y + N[2] * z)
      const h = bvh.raycastFirst(ray, THREE.DoubleSide)
      if (h) {
        const w = nearest(h), back = n[w * 3] * d.x + n[w * 3 + 1] * d.y + n[w * 3 + 2] * d.z > 0.25
        H[v * rays + k] = back ? -2 : w; if (back) bad++; if (h.distance < 1.4) ao += 1 - h.distance / 1.4
      } else if (d.y <= -0.02) H[v * rays + k] = -2
      else if (inside && under(ray)) { H[v * rays + k] = -2; bad++ } else H[v * rays + k] = -1
      if (k === rays - 1 && inside && !up && bad / rays > 0.22) { up = true; const q = risen(v, N, T, B); if (q) { O = q; ao = bad = 0; k = -1; D[v * 6 + 4] = 1 } }
    }
    D[v * 6 + 5] = 1 - ao / rays; D[v * 6 + 3] = bad / rays > 0.22 ? 1 : 0 // stands inside other stone: borrows its light from neighbours that do not
    for (let q = 0; q < 2; q++) { const S = suns[q], c = N[0] * S[0] + N[1] * S[1] + N[2] * S[2]; if (c > 0) { org.set(...O); d.set(...S); if (!bvh.raycastFirst(ray, THREE.DoubleSide) && !(inside && under(ray))) D[v * 6 + q] = c } }
    { const S = P.NAVE_BEAM, c = N[0] * S[0] + N[1] * S[1] + N[2] * S[2]; if (c > 0 && O[0] > P.NAVE.x0 && inWindow(O, S)) D[v * 6 + 1] += c }
    for (const { way, k } of jaliAt(O)) { const c = N[0] * way[0] + N[1] * way[1] + N[2] * way[2]; if (c > 0) { D[v * 6] += k * c; D[v * 6 + 1] += k * c * 0.7 } }
    let L = 0
    for (const lp of BULBS) { const e = [lp.p[0] - O[0], lp.p[1] - O[1], lp.p[2] - O[2]], q = Math.hypot(...e); if (q > (lp.reach ?? 26)) continue; const c = (N[0] * e[0] + N[1] * e[1] + N[2] * e[2]) / q; if (c <= 0) continue; org.set(...O); d.set(e[0] / q, e[1] / q, e[2] / q); const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (!h || h.distance > q - 0.25) L += ((lp.power * c) / (4 * Math.PI * (q * q + 0.3))) * fades(lp, q) }
    for (const y of P.DIYAS) { const ez = y[2] - O[2]; if (ez > 3.5 || ez < -3.5) continue; const ex = y[0] - O[0], ey = y[1] + 0.2 - O[1], q2 = ex * ex + ey * ey + ez * ez; if (q2 > 12) continue; const c = (N[0] * ex + N[1] * ey + N[2] * ez) / Math.sqrt(q2); if (c > 0) L += ((y[3] ?? 1.5) * c) / (4 * Math.PI * (q2 + 0.12)) * (1 - q2 / 12) }
    D[v * 6 + 2] = L
    if (v % 4000 === 0) parentPort.postMessage(4000)
  }
  if (slots) { // light probes where pieces stand: six directions each
    const out = []
    for (const s of slots) { const row = []; for (const N of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const [T, B] = frame(N), hs = []; for (let k = 0; k < 192; k++) { const u = (k + 0.5) / 192, a = 2 * Math.PI * k * G, r = Math.sqrt(u), z = Math.sqrt(1 - u), x = Math.cos(a) * r, y = Math.sin(a) * r; org.set(...s); d.set(T[0] * x + B[0] * y + N[0] * z, T[1] * x + B[1] * y + N[1] * z, T[2] * x + B[2] * y + N[2] * z); const h = bvh.raycastFirst(ray, THREE.DoubleSide); hs.push(h ? nearest(h) : d.y > -0.02 ? -1 : -2) }
      let L = 0; for (const lp of BULBS) { const e = [lp.p[0] - s[0], lp.p[1] - s[1], lp.p[2] - s[2]], q = Math.hypot(...e); const c = (N[0] * e[0] + N[1] * e[1] + N[2] * e[2]) / q; if (q > (lp.reach ?? 26) || c <= 0) continue; org.set(...s); d.set(e[0] / q, e[1] / q, e[2] / q); const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (!h || h.distance > q - 0.25) L += ((lp.power * c) / (4 * Math.PI * (q * q + 0.3))) * fades(lp, q) }
      row.push({ hs, L }) } out.push(row) }
    parentPort.postMessage({ slots: out })
  }
  parentPort.postMessage('done')
} else {
  const t0 = Date.now(), rays = arg('--rays', DRAFT ? 32 : 128), { chunksOf, printed, printOf, stones } = await import('./stones.mjs'), Z = await stones(), stone = printOf(Z), some = argv.includes('--only') ? argv[argv.indexOf('--only') + 1].split(',') : null, mine = chunksOf(Z).filter((k) => !some || some.includes(k)), names = [...mine, ...chunksOf(Z).filter((k) => !mine.includes(k))]
  if (some) for (const k of some) if (!mine.includes(k)) throw new Error(`the plan has no ${k}`)
  // the mountain's skin casts nothing, rooms are closed by their own rock; it only tells who looks out from inside the rock (rays.mjs, beneath)
  let nv = 0, ni = 0; for (const k of names) { nv += Z[k].verts; ni += Z[k].i.length }
  const sab = (n) => new SharedArrayBuffer(n), pos = sab(nv * 12), nor = sab(nv * 12), P0 = new Float32Array(pos), N0 = new Float32Array(nor), mat = new Uint8Array(nv), all = [], cast = []; let o = 0; const range = {}
  for (const k of names) { const c = Z[k]; P0.set(c.p, o * 3); N0.set(c.n, o * 3); mat.set(c.m, o); range[k] = [o, c.verts]; for (const i of c.i) { all.push(i + o); if (k !== 'terrain' && k !== 'land') cast.push(i + o) } o += c.verts }
  const idx = sab(cast.length * 4); new Uint32Array(idx).set(cast)
  const lc = [...Z.land.i.map((i) => i + range.land[0]), ...Z.terrain.i.map((i) => i + range.terrain[0])], lidx = sab(lc.length * 4), tidx = sab(Z.terrain.i.length * 4), land = [range.land[0], range.land[0] + range.land[1]]; new Uint32Array(lidx).set(lc); new Uint32Array(tidx).set(Array.from(Z.terrain.i, (i) => i + range.terrain[0]))
  const first = sab((nv + 1) * 4), faces = sab(cast.length * 4); { const a = new Uint32Array(first), b = new Uint32Array(faces); for (const v of cast) a[v + 1]++; for (let v = 0; v < nv; v++) a[v + 1] += a[v]; const to = a.slice(); for (let i = 0; i < cast.length; i++) b[to[cast[i]]++] = (i / 3) | 0 } // which faces meet in a corner
  const hit = sab(nv * rays * 4), dir = sab(nv * 24), threads = os.availableParallelism() > 6 ? Math.min(8, os.availableParallelism() - 2) : os.availableParallelism(), nl = mine.reduce((n, k) => n + range[k][1], 0); let done = 0, slotRows
  // --slice 2/8: only looks round, for an eighth of all corners, and writes what it met to out/corners-2.bin; --join <folder>: takes what all slices met, and goes on as if one machine had looked
  const word = (k) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null), slice = word('--slice')?.split('/').map(Number) ?? null, joined = word('--join'), mark = `${printed(stone)} ${nv} ${nl} ${rays}`
  const spots = [...P.SLOTS.map((s) => [s.id, s.x, s.y + 0.7, s.z]), ...P.STATIONS.map((s) => [s.id, s.x, s.y + P.STATION_TOP[s.kind] + (s.kind === 'making' ? 1.1 : 0.5), s.z])], probes = spots.map((s) => s.slice(1))
  if (joined) slotRows = collect(joined, mark, nl, rays, hit, dir)
  else if (argv.includes('--bare')) { new Int32Array(hit).fill(-1); slotRows = spots.map(() => []) } // only the shape of the stone, for the table of what can be seen: nobody looks round, all is under open sky
  else await Promise.all([...Array(threads)].map((_, t) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { pos, nor, idx, lidx, land, tidx, own: [range.terrain[0], range.terrain[0] + range.terrain[1]], first, faces, rays, hit, dir, start: 0, end: nl, lane: slice ? [(slice[0] - 1) * threads + t, slice[1] * threads] : [t, threads], slots: t === 0 && (!slice || slice[0] === 1) ? probes : null } }); w.on('message', (m) => { if (m === 'done') ok(); else if (m.slots) slotRows = m.slots; else done += m }); w.on('error', no) })))
  if (slice) { keep(slice, mark, nl, rays, hit, dir, threads, slotRows); console.log(`slice ${slice.join(' of ')}: ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(0) }
  const tTrace = Date.now() - t0, H = new Int32Array(hit).fill(-2, nl * rays), D = new Float32Array(dir)
  // gather in colour: 0 open sky; 1-3 sky light bounced; 4-6 day sun; 7-9 evening sun; 10-12 lamps. radiosity B = albedo * (direct + gathered)
  const CH = 13; let E = new Float32Array(nv * CH), prev = new Float32Array(nv * CH); const open = new Float32Array(nv)
  for (let v = 0; v < nv; v++) { if (v >= land[0] && v < land[1]) { open[v] = D[v * 6 + 5]; continue } let s = 0; for (let k = 0; k < rays; k++) if (H[v * rays + k] === -1) s++; open[v] = s / rays }
  const out = (w, a, B) => { const o = w * CH, d = w * 6; for (let c = 0; c < 3; c++) { const r = a[c]; B[o + 1 + c] = r * (open[w] + prev[o + 1 + c]); B[o + 4 + c] = r * (D[d] + prev[o + 4 + c]); B[o + 7 + c] = r * (D[d + 1] + prev[o + 7 + c]); B[o + 10 + c] = r * (D[d + 2] + prev[o + 10 + c]) } }, B = new Float32Array(nv * CH)
  for (let b = 0; b < 6; b++) {
    for (let v = 0; v < nv; v++) out(v, ALBEDO[mat[v]], B)
    for (let v = 0; v < nv; v++) { if (v >= land[0] && v < land[1]) continue; const o = v * CH; let a1 = 0, a2 = 0, a3 = 0, a4 = 0, a5 = 0, a6 = 0, a7 = 0, a8 = 0, a9 = 0, a10 = 0, a11 = 0, a12 = 0; for (let k = v * rays, e = k + rays; k < e; k++) { let w = H[k]; if (w < 0) continue; w *= CH; a1 += B[w + 1]; a2 += B[w + 2]; a3 += B[w + 3]; a4 += B[w + 4]; a5 += B[w + 5]; a6 += B[w + 6]; a7 += B[w + 7]; a8 += B[w + 8]; a9 += B[w + 9]; a10 += B[w + 10]; a11 += B[w + 11]; a12 += B[w + 12] } const q = 1 / rays; E[o] = open[v]; E[o + 1] = a1 * q; E[o + 2] = a2 * q; E[o + 3] = a3 * q; E[o + 4] = a4 * q; E[o + 5] = a5 * q; E[o + 6] = a6 * q; E[o + 7] = a7 * q; E[o + 8] = a8 * q; E[o + 9] = a9 * q; E[o + 10] = a10 * q; E[o + 11] = a11 * q; E[o + 12] = a12 * q }
    ;[E, prev] = [prev, E]
  }
  for (let v = 0; v < nv; v++) out(v, ALBEDO[mat[v]], B)
  E = prev
  { let n = 0, risen = 0, near = 0, deep = 0; for (let v = 0; v < nl; v++) risen += D[v * 6 + 4]
    for (const k of mine) { if (k === 'land') continue; const [b, c] = range[k], I = Z[k].i, ok = new Uint8Array(c); for (let v = 0; v < c; v++) { ok[v] = D[(b + v) * 6 + 3] ? 0 : 1; if (!ok[v]) n++ }
      for (let it = 0; it < 10; it++) { const add = new Map(), give = (v, w) => { if (ok[v] || !ok[w]) return; let a = add.get(v); if (!a) add.set(v, (a = new Float64Array(CH + 4))); const o = (b + w) * CH; for (let q = 0; q < CH; q++) a[q] += E[o + q]; a[CH] += open[b + w]; a[CH + 1] += D[(b + w) * 6 + 5]; a[CH + 2] += D[(b + w) * 6 + 2]; a[CH + 3]++ }
        for (let q = 0; q < I.length; q += 3) { const [x, y, z] = [I[q], I[q + 1], I[q + 2]]; give(x, y); give(x, z); give(y, x); give(y, z); give(z, x); give(z, y) }
        if (!add.size) break; for (const [v, a] of add) { const o = (b + v) * CH; for (let q = 0; q < CH; q++) E[o + q] = a[q] / a[CH + 3]; open[b + v] = a[CH] / a[CH + 3]; D[(b + v) * 6 + 5] = a[CH + 1] / a[CH + 3]; D[(b + v) * 6 + 2] = a[CH + 2] / a[CH + 3]; ok[v] = 1 } }
      // whole faces inside other stone: the nearest lit corner that faces much the same way, or else the room's middling light; never black
      const Q = 0.4, bin = new Map(), key = (x, y, z) => (x + 2000) * 16777216 + (y + 2000) * 4096 + z + 2000, idx = (v) => [0, 1, 2].map((q) => Math.floor(P0[(b + v) * 3 + q] / Q)), left = []; for (let v = 0; v < c; v++) if (!ok[v]) left.push(v)
      if (left.length) { const mean = new Float64Array(CH + 3); let m = 0; for (let v = 0; v < c; v++) if (ok[v]) { const o = key(...idx(v)), l = bin.get(o); if (l) { if (l.length < 40) l.push(v) } else bin.set(o, [v]); for (let q = 0; q < CH; q++) mean[q] += E[(b + v) * CH + q]; mean[CH] += open[b + v]; mean[CH + 1] += D[(b + v) * 6 + 5]; mean[CH + 2] += D[(b + v) * 6 + 2]; m++ }
        for (const v of left) { const [X, Y, Z2] = idx(v), i = (b + v) * 3; let best = -1, far = 1e9; for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) for (const w of bin.get(key(X + x, Y + y, Z2 + z)) ?? []) { const j = (b + w) * 3, e = Math.hypot(P0[i] - P0[j], P0[i + 1] - P0[j + 1], P0[i + 2] - P0[j + 2]) + 0.8 * (1 - N0[i] * N0[j] - N0[i + 1] * N0[j + 1] - N0[i + 2] * N0[j + 2]); if (e < far) { far = e; best = w } }
          const o = (b + v) * CH; if (best >= 0) { near++; for (let q = 0; q < CH; q++) E[o + q] = E[(b + best) * CH + q]; open[b + v] = open[b + best]; for (const q of [2, 5]) D[(b + v) * 6 + q] = D[(b + best) * 6 + q] } else { deep++; for (let q = 0; q < CH; q++) E[o + q] = mean[q] / m; open[b + v] = mean[CH] / m; D[(b + v) * 6 + 5] = mean[CH + 1] / m; D[(b + v) * 6 + 2] = mean[CH + 2] / m } } } }
    console.log(`${risen} sunk corners looked round from an open place on their own faces; ${n} on faces all sunk took their neighbours' light, ${near} of them the nearest corner's, ${deep} the room's`) }
  // a few rays a point leave a mottle; light on stone is smooth, so points share with neighbours facing the same way
  const calm = Float32Array.from({ length: nv }, (_, v) => D[v * 6 + 5])
  for (const k of mine) { if (k === 'land') continue; const [b, c] = range[k], I = Z[k].i, N0 = new Float32Array(nor), W = CH + 2
    const all2 = new Float64Array(I.length); for (let q = 0; q < I.length; q += 3) for (let e = 0; e < 3; e++) { const x = I[q + e], y = I[q + ((e + 1) % 3)]; all2[q + e] = x < y ? x * c + y : y * c + x }
    all2.sort(); const ex = new Uint32Array(I.length), ey = new Uint32Array(I.length); let ne = 0
    for (let q = 0; q < all2.length; q++) { if (q && all2[q] === all2[q - 1]) continue; const x = Math.floor(all2[q] / c), y = all2[q] % c, p = (b + x) * 3, r = (b + y) * 3; if (N0[p] * N0[r] + N0[p + 1] * N0[r + 1] + N0[p + 2] * N0[r + 2] > 0.8) { ex[ne] = x; ey[ne++] = y } }
    // blocks that touch share one light, or every joint of a pillar shows as a hard edge
    const keyOf = new Float64Array(c), order = new Uint32Array(c); for (let v = 0; v < c; v++) { const o = (b + v) * 3; keyOf[v] = (Math.round(P0[o] * 200) + 8e4) * 2 ** 34 + (Math.round(P0[o + 1] * 200) + 3e4) * 2 ** 17 + (Math.round(P0[o + 2] * 200) + 6e4); order[v] = v }
    order.sort((x, y) => keyOf[x] - keyOf[y])
    const row = new Float64Array(W), join = () => {
      const E1 = new Float32Array(c * W); let moved = 0; const got = new Uint8Array(c)
      for (let i = 0; i < c; ) { let j = i + 1; while (j < c && keyOf[order[j]] === keyOf[order[i]]) j++
        if (j - i > 1) for (let x = i; x < j; x++) { const v = order[x], p = (b + v) * 3; let n = 0; row.fill(0)
          for (let y = i; y < j; y++) { const w = order[y], r = (b + w) * 3; if (w !== v && N0[p] * N0[r] + N0[p + 1] * N0[r + 1] + N0[p + 2] * N0[r + 2] <= 0.86) continue; const o = (b + w) * CH; for (let q = 0; q < CH; q++) row[q] += E[o + q]; row[CH] += open[b + w]; row[CH + 1] += calm[b + w]; n++ }
          if (n > 1) { got[v] = 1; moved++; for (let q = 0; q < W; q++) E1[v * W + q] = row[q] / n } }
        i = j }
      for (let v = 0; v < c; v++) if (got[v]) { const o = (b + v) * CH; for (let q = 0; q < CH; q++) E[o + q] = E1[v * W + q]; open[b + v] = E1[v * W + CH]; calm[b + v] = E1[v * W + CH + 1] }
      return moved }
    for (let it = 0; it < 4; it++) { join(); const S = new Float32Array(c * W), cnt = new Float32Array(c); for (let z = 0; z < ne * 2; z++) { const t = z & 1 ? ey[z >> 1] : ex[z >> 1], f = z & 1 ? ex[z >> 1] : ey[z >> 1]; const o = (b + f) * CH; for (let q = 0; q < CH; q++) S[t * W + q] += E[o + q]; S[t * W + CH] += open[b + f]; S[t * W + CH + 1] += calm[b + f]; cnt[t]++ }
      for (let v = 0; v < c; v++) if (cnt[v]) { const o = (b + v) * CH, m = 0.62 / cnt[v]; for (let q = 0; q < CH; q++) E[o + q] = E[o + q] * 0.38 + S[v * W + q] * m; open[b + v] = open[b + v] * 0.38 + S[v * W + CH] * m; if (it < 1) calm[b + v] = calm[b + v] * 0.38 + S[v * W + CH + 1] * m } }
    join() }
  for (let v = 0; v < nv; v++) D[v * 6 + 5] = calm[v]
  const LUM = [0.3, 0.55, 0.15], lum = (a, o) => a[o] * LUM[0] + a[o + 1] * LUM[1] + a[o + 2] * LUM[2]
  /** 13 channels -> open sky, four strengths, one shared tint (they are lit by the same rock, so one colour is enough). */
  const pack = (a, o, sky) => { const t = [0, 1, 2].map((c) => a[o + 1 + c] * 0.6 + a[o + 4 + c] * 4 + a[o + 7 + c] * 4 + a[o + 10 + c] * 2 + 1e-5), m = Math.max(...t), T = t.map((x) => x / m), l = lum(T, 0); return { v: [sky, lum(a, o + 1) / l, lum(a, o + 4) / l, lum(a, o + 7) / l, lum(a, o + 10) / l], T } }
  const probeOut = slotRows.map((r) => r.map(({ hs, L }) => { const a = new Float32Array(CH); let sky = 0; for (const w of hs) { if (w === -1) sky += 1 / hs.length; else if (w >= 0) for (let c = 1; c < CH; c++) a[c] += B[w * CH + c] / hs.length } const q = pack(a, 0, sky); return [...q.v.slice(0, 4), q.v[4] + L, ...q.T].map((x) => +x.toFixed(4)) }))
  if (argv.includes('--probes')) { const f = path.join(OUT, 'manifest.json'), m = JSON.parse(fs.readFileSync(f, 'utf8')), was = Object.keys(m.probes).length; m.probes = { ...Object.fromEntries(spots.map((s, i) => [s[0], probeOut[i]])), ...m.probes }; fs.writeFileSync(f, JSON.stringify(m)); console.log(`${was} places had light, ${Object.keys(m.probes).length} have it now, ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(0) }
  // write one GLB per room: 16-bit positions, 8-bit normals, _SURFACE = stone and near occlusion, _LIGHT = the four transports (square-root coded)
  await MeshoptEncoder.ready; fs.mkdirSync(OUT, { recursive: true })
  // how much light a room has on the whole: by this kept.mjs tells whether a room's finer light still holds
  const mean = Object.fromEntries(mine.map((k) => { const [b, n] = range[k], a = new Float64Array(5); for (let v = b; v < b + n; v++) { const o = v * CH; a[0] += open[v]; for (let c = 0; c < 4; c++) a[c + 1] += lum(E, o + 1 + c * 3); a[4] += D[v * 6 + 2] } return [k, [...a].map((x) => +(x / n).toPrecision(5))] }))
  const sqrt8 = (x) => Math.min(255, Math.max(0, Math.round(Math.sqrt(x) * 255))), man = { version: 3, stone, light: mean, albedo: ALBEDO.map((a) => a.map((x) => +x.toFixed(4))), tower: Z.towerTop, chunks: {}, probes: Object.fromEntries(spots.map((s, i) => [s[0], probeOut[i]])) }; let bytes = 0
  const write = (k, n, px, nx, mt, ao, lt, index, far) => { // far: blocks and their coarser faces (kit/blocks.mjs); lt -> [bounced sky, open sky, day, gold, lamp, r, g, b] as bytes
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let v = 0; v < n; v++) for (let q = 0; q < 3; q++) { lo[q] = Math.min(lo[q], px(v, q)); hi[q] = Math.max(hi[q], px(v, q)) }
    const ext = Math.max(...hi.map((x, q) => x - lo[q])), S = 24, raw = new Uint8Array(n * S), dv = new DataView(raw.buffer)
    for (let v = 0; v < n; v++) { for (let q = 0; q < 3; q++) { dv.setUint16(v * S + q * 2, Math.round(((px(v, q) - lo[q]) / ext) * 65535), true); dv.setInt8(v * S + 8 + q, Math.round(nx(v, q) * 127)) } dv.setUint8(v * S + 12, mt(v)); dv.setUint8(v * S + 13, Math.round(ao(v) * 255)); const l = lt(v); dv.setUint8(v * S + 14, l[0]); dv.setUint8(v * S + 15, Math.round(255 * rind(mt(v), px(v, 0), px(v, 1), px(v, 2)))); for (let q = 0; q < 4; q++) dv.setUint8(v * S + 16 + q, l[1 + q]); for (let q = 0; q < 3; q++) dv.setUint8(v * S + 20 + q, l[5 + q]) }
    let ix = new Uint32Array(index), remap, uniq = 0; if (far) { remap = new Uint32Array(n).fill(0xffffffff); ix = Uint32Array.from(far.near, (v) => (remap[v] === 0xffffffff ? (remap[v] = uniq++) : remap[v])) } else [remap, uniq] = MeshoptEncoder.reorderMesh(ix, true, true)
    const fx = far?.far.length ? Uint32Array.from(far.far, (v) => remap[v]) : null, sorted = new Uint8Array(uniq * S)
    for (let v = 0; v < n; v++) if (remap[v] !== 0xffffffff) sorted.set(raw.subarray(v * S, v * S + S), remap[v] * S)
    const pad = (u) => { const o = Buffer.alloc((u.length + 3) & ~3); o.set(u); return o }
    const vb = MeshoptEncoder.encodeGltfBuffer(sorted, uniq, S, 'ATTRIBUTES'), ib = MeshoptEncoder.encodeGltfBuffer(new Uint8Array(ix.buffer), ix.length, 4, 'TRIANGLES'), vp = pad(vb), ip = pad(ib), fb = fx && MeshoptEncoder.encodeGltfBuffer(new Uint8Array(fx.buffer), fx.length, 4, 'TRIANGLES'), bin = Buffer.concat([vp, ip, ...(fb ? [pad(fb)] : [])]), M = 'EXT_meshopt_compression', rel = (q) => Math.round(((hi[q] - lo[q]) / ext) * 65535), acc = (byteOffset, componentType, type, normalized, extra = {}) => ({ bufferView: 0, byteOffset, componentType, count: uniq, type, ...(normalized ? { normalized } : {}), ...extra })
    const json = { asset: { version: '2.0', generator: 'virtual-walkthrough-stone bake' }, extensionsUsed: ['KHR_mesh_quantization', M], extensionsRequired: ['KHR_mesh_quantization', M], scene: 0, scenes: [{ nodes: fx ? [0, 1] : [0] }], nodes: [k, ...(fx ? ['far'] : [])].map((name, mesh) => ({ name, mesh, translation: lo, scale: [ext, ext, ext] })), materials: [{ name: 'stone', pbrMetallicRoughness: { metallicFactor: 0 } }],
      meshes: [5, ...(fx ? [6] : [])].map((indices) => ({ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, _SURFACE: 2, _LIGHT: 3, _TINT: 4 }, indices, material: 0 }] })), accessors: [acc(0, 5123, 'VEC3', true, { min: [0, 0, 0], max: [rel(0), rel(1), rel(2)] }), acc(8, 5120, 'VEC3', true), acc(12, 5121, 'VEC4', false), acc(16, 5121, 'VEC4', true), acc(20, 5121, 'VEC4', true), { bufferView: 1, componentType: 5125, count: ix.length, type: 'SCALAR' }, ...(fx ? [{ bufferView: 2, componentType: 5125, count: fx.length, type: 'SCALAR' }] : [])],
      bufferViews: [{ buffer: 1, byteLength: uniq * S, byteStride: S, target: 34962, extensions: { [M]: { buffer: 0, byteOffset: 0, byteLength: vb.length, byteStride: S, mode: 'ATTRIBUTES', count: uniq } } }, { buffer: 1, byteOffset: uniq * S, byteLength: ix.length * 4, target: 34963, extensions: { [M]: { buffer: 0, byteOffset: vp.length, byteLength: ib.length, byteStride: 4, mode: 'TRIANGLES', count: ix.length } } }, ...(fx ? [{ buffer: 1, byteOffset: uniq * S + ix.length * 4, byteLength: fx.length * 4, target: 34963, extensions: { [M]: { buffer: 0, byteOffset: vp.length + ip.length, byteLength: fb.length, byteStride: 4, mode: 'TRIANGLES', count: fx.length } } }] : [])], buffers: [{ byteLength: bin.length }, { byteLength: uniq * S + (ix.length + (fx?.length ?? 0)) * 4, extensions: { [M]: { fallback: true } } }] }
    let js = Buffer.from(JSON.stringify(json)); js = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 32)])
    const head = Buffer.alloc(20), bh = Buffer.alloc(8); head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + js.length + bin.length, 8); head.writeUInt32LE(js.length, 12); head.writeUInt32LE(0x4e4f534a, 16); bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004e4942, 4)
    const glb = Buffer.concat([head, js, bh, bin]), file = `${k}.${createHash('sha1').update(glb).digest('hex').slice(0, 8)}.glb`
    for (const f of fs.readdirSync(OUT)) if (f.startsWith(k + '.') && f !== file) fs.unlinkSync(path.join(OUT, f))
    fs.writeFileSync(path.join(OUT, file), glb); bytes += glb.length; man.chunks[k] = { ...(far ? { far: SKIN, cells: far.cells } : {}), file, verts: uniq, indices: ix.length, lo, ext, hi }
  }
  await MeshoptSimplifier.ready
  for (const k of mine) { const [b, n] = range[k]; write(k, n, (v, q) => P0[(b + v) * 3 + q], (v, q) => N0[(b + v) * 3 + q], (v) => (k === 'land' ? 11 : mat[b + v]), (v) => D[(b + v) * 6 + 5], (v) => { const w = b + v; if (k === 'land') return [0, sqrt8(open[w]), Math.round(255 * D[w * 6]), Math.round(255 * D[w * 6 + 1]), 0, 255, 255, 255]; const q = pack(E, w * CH, open[w]); return [sqrt8(q.v[1]), sqrt8(q.v[0]), sqrt8(q.v[2] * 2), sqrt8(q.v[3] * 2), sqrt8((q.v[4] + D[w * 6 + 2]) / 1.6), ...q.T.map((x) => Math.round(Math.sqrt(x) * 255))] }, Z[k].i, k === 'terrain' ? skinned(Z[k]) : undefined) }
  { const c = Z.plinth; write('plinth', c.verts, (v, q) => c.p[v * 3 + q], (v, q) => c.n[v * 3 + q], (v) => c.m[v], () => 1, () => [0, 0, 0, 0, 0, 255, 255, 255], c.i) }
  fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(man))
  for (const k of mine) { const [b, n] = range[k], a = new Float32Array(CH); for (let v = b; v < b + n; v++) for (let c = 0; c < CH; c++) a[c] += (c ? E[v * CH + c] : open[v]) / n; console.log(k.padEnd(9), 'open', a[0].toFixed(3), 'bounced', [...a.slice(1, 4)].map((x) => x.toFixed(3)).join(), 'day', lum(a, 4).toFixed(4), 'gold', lum(a, 7).toFixed(4), 'lamp', lum(a, 10).toFixed(4)) }
  console.log(`${nl} vertices, ${rays} rays, ${threads} threads: trace ${(tTrace / 1000).toFixed(1)} s, total ${((Date.now() - t0) / 1000).toFixed(1)} s, ${(bytes / 1e6).toFixed(2)} MB`)
}

/** What one slice met: a line that says of what stone, then strip by strip which corner each look ended on and the six numbers of each corner. */
function keep([k, of], mark, nl, rays, hit, dir, threads, slots) {
  fs.mkdirSync('out', { recursive: true }); const f = fs.openSync(`out/corners-${k}.bin`, 'w'), head = Buffer.from(JSON.stringify({ mark, slice: [k, of], threads, slots: slots ?? null })), len = Buffer.alloc(4); len.writeUInt32LE(head.length); fs.writeSync(f, len); fs.writeSync(f, head)
  const all = (b) => { for (let o = 0; o < b.length; ) o += fs.writeSync(f, b, o) }
  for (let t = 0; t < threads; t++) for (const [a, b] of strips(0, nl, [(k - 1) * threads + t, of * threads])) { all(new Uint8Array(hit, a * rays * 4, (b - a) * rays * 4)); all(new Uint8Array(dir, a * 24, (b - a) * 24)) }
  fs.closeSync(f)
}
/** All slices together; stops when one is missing, was made for other stone, or is short. */
function collect(folder, mark, nl, rays, hit, dir) {
  const files = fs.readdirSync(folder, { recursive: true }).map(String).filter((f) => /corners-\d+\.bin$/.test(f)), had = new Set(); let slots = null, met = 0
  for (const name of files) {
    const f = fs.openSync(path.join(folder, name), 'r'), into = (b) => { for (let o = 0; o < b.length; ) { const n = fs.readSync(f, b, o, b.length - o); if (!n) throw new Error(`${name} is short`); o += n } return b }
    const h = JSON.parse(into(Buffer.alloc(into(Buffer.alloc(4)).readUInt32LE(0))).toString('utf8')), [k, of] = h.slice; if (h.mark !== mark) throw new Error(`${name} was made for other stone: ${h.mark}, not ${mark}`); if (of !== files.length || had.has(k)) throw new Error(`${files.length} slices of ${of} are there`); had.add(k); slots ??= h.slots
    for (let t = 0; t < h.threads; t++) for (const [a, b] of strips(0, nl, [(k - 1) * h.threads + t, of * h.threads])) { into(new Uint8Array(hit, a * rays * 4, (b - a) * rays * 4)); into(new Uint8Array(dir, a * 24, (b - a) * 24)); met += b - a }
    fs.closeSync(f)
  }
  if (met !== nl || !slots) throw new Error(`${met} of ${nl} corners have looked round`); console.log(`${files.length} slices put together`); return slots
}
