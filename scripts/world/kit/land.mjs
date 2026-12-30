/** The mountain’s skin and the country round it. */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { MeshoptSimplifier } from 'meshoptimizer'
import { BufferAttribute, BufferGeometry, DoubleSide, Ray } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import * as P from '../../../src/stone/world/plan.ts'
import { outline } from '../../../src/stone/world/outline.ts'
import { land } from './stone.mjs'
import { fromWay, skin, standing, wild } from './skin.mjs'
import { add, cross, h2, hash, noise, norm, smooth } from './vec.mjs'

const SURVEY = new Int16Array(zlib.gunzipSync(fs.readFileSync(path.join(import.meta.dirname, '../data/land.i16'))).buffer.slice(0)), SN = 1121, SP = 15.2
function survey(x, z) { const u = Math.min(SN - 2, Math.max(0, x / SP + 560)), v = Math.min(SN - 2, Math.max(0, (z + 60) / SP + 560)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, g = (p, q) => SURVEY[(j + q) * SN + i + p] / 20; return (g(0, 0) * (1 - a) + g(1, 0) * a) * (1 - b) + (g(0, 1) * (1 - a) + g(1, 1) * a) * b }
/** Where the skin over the rooms ends and the wide country takes over: past the last step anybody can take. */
export const SEAM = { x: 150, z0: P.COUNTRY.z0 - 8, z1: 160 }
/** The cliff bands of the wide country, from below upwards: each a slope of scree with an upright face over it. */
const BANDS = (() => { const o = [-1600]; for (let k = 0; o.at(-1) < 1600; k++) o.push(o.at(-1) + 20 + 38 * hash(k * 5.7 + 2)); return o })()
/** What weather made of a hillside the survey, one height every fifteen metres, only knows as smooth: cliffs that break off over scree, ledges some have lost, gullies running down into the valleys. Metres higher or lower. `out`: how far beyond the palace's own mountain. */
function broken(x, z, h, out) {
  const m = smooth(70, 210, out) * (1 - smooth(4000, 5600, out)); if (m === 0) return 0
  const e = 26, gx = survey(x + e, z) - survey(x - e, z), gz = survey(x, z + e) - survey(x, z - e), s = Math.hypot(gx, gz) / (2 * e), steep = smooth(0.12, 0.42, s); if (steep === 0) return 0
  // where water runs: along lines on which a broad noise passes its middle, deep ones far apart and small ones between them, wandering
  const wx = x + 30 * (noise(x * 0.013, z * 0.013, 201) - 0.5), wz = z + 30 * (noise(x * 0.013 + 9, z * 0.013, 202) - 0.5), line = (f, k, w) => Math.max(0, 1 - Math.abs(noise(wx * f, wz * f, k) - 0.5) / w) ** 1.5
  const tall = 1 + 0.9 * Math.min(1.8, s) /* on a steep side the same bite is a matter of height */, cut = tall * (24 * line(0.0062, 203, 0.13) + 11 * line(0.0165, 204, 0.16) + 3.5 * line(0.05, 205, 0.2))
  // the beds lie nearly level, but no block ends at just the height of its neighbour
  const block = 22 * (noise(x * 0.009, z * 0.009, 206) - 0.5) + 9 * (h2(Math.floor(wx / 46), Math.floor(wz / 38), 207) - 0.5), y = h - cut * 0.55 + block, q = Math.max(0, BANDS.findIndex((b) => b > y) - 1), t = BANDS[q + 1] - BANDS[q], f = (y - BANDS[q]) / t
  const keeps = smooth(0.3, 0.62, noise(x * 0.004 + 4, z * 0.004, 208 + (q % 5))), up = f < 0.62 ? 0.3 * (f / 0.62) ** 1.2 : f < 0.74 ? 0.3 + 0.64 * ((f - 0.62) / 0.12) : 0.94 + 0.06 * ((f - 0.74) / 0.26)
  return steep * m * (keeps * 0.95 * tall * (up - f) * t - cut + 2.2 * (noise(x * 0.06, z * 0.06, 209) - 0.5) + 1.1 * (noise(x * 0.16, z * 0.16, 210) - 0.5))
}
const beyond = (x, z) => Math.max(Math.abs(x) - 130, z - 135, -z - 214, 0)
/** The mountain near the palace, the surveyed canyon country beyond it. */
export function landY(x, z) {
  const out = beyond(x, z), k = smooth(0, 150, out); if (k === 0) return P.mountainY(x, z)
  const h = survey(x, z), far = h + broken(x, z, h, out) + 14 + 0.6 * Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2) * Math.cos(z * 0.13); return k === 1 ? far : P.mountainY(x, z) * (1 - k) + far * k
}
/** Whether anybody on the mountain can see a place of the wide country: for every half degree round the Rim, how high the land before it has risen, mile by mile. A little hidden still counts, since one does not stand at one spot only. */
const inSight = (() => {
  let up = null; const E = [P.LOOKOUT.x, P.RIM.y + 2, P.LOOKOUT.z], N = 720, S = 40, M = 120
  return (x, z, y) => {
    if (!up) { up = new Float32Array(N * M); for (let a = 0; a < N; a++) { const t = (a * Math.PI * 2) / N; let top = -9; for (let k = 0; k < M; k++) { up[a * M + k] = top; const d = (k + 1) * S, X = E[0] + Math.sin(t) * d, Z = E[2] - Math.cos(t) * d; top = Math.max(top, ((beyond(X, Z) > 0 ? survey(X, Z) + 14 : P.mountainY(X, Z)) - 12 - E[1]) / d) } } }
    const dx = x - E[0], dz = z - E[2], d = Math.hypot(dx, dz), a = Math.round((Math.atan2(dx, -dz) / (Math.PI * 2) + 1) * N) % N, k = Math.min(M - 1, Math.floor(d / S)); return (y + 25 - E[1]) / d > up[a * M + k] - 0.012
  }
})()
/** The country's mesh, finer where it is broken: a side whose middle lies elsewhere than its ends say is halved, for both its neighbours alike, so that no crack opens. Its light needs no more. */
function refine(c, from) {
  const own = Array.from(c.i.slice(from * 3)), at = (v) => [c.p[v * 3], c.p[v * 3 + 1], c.p[v * 3 + 2]], uses = new Map(), key = (a, b) => (a < b ? `${a},${b}` : `${b},${a}`); let tri = []
  for (let t = 0; t < own.length; t += 3) tri.push([own[t], own[t + 1], own[t + 2]])
  const slope = (x, z, e) => norm([landY(x - e, z) - landY(x + e, z), 2 * e, landY(x, z - e) - landY(x, z + e)])
  for (let round = 0; round < 6; round++) {
    uses.clear(); for (const t of tri) for (let k = 0; k < 3; k++) { const q = key(t[k], t[(k + 1) % 3]); uses.set(q, (uses.get(q) ?? 0) + 1) }
    const cut = new Map(), half = (a, b) => { const q = key(a, b); let m = cut.get(q); if (m !== undefined) return m; m = -1; const A = at(a), B = at(b), x = (A[0] + B[0]) / 2, z = (A[2] + B[2]) / 2, out = beyond(x, z), l = Math.hypot(A[0] - B[0], A[2] - B[2]), seen = out + 90; if (uses.get(q) > 1 && out > 60 && out < 4600 && l > 9 + seen * 0.016 && inSight(x, z, Math.max(A[1], B[1]))) { const y = landY(x, z), e = l / 4, miss = Math.max(Math.abs(y - (A[1] + B[1]) / 2), 0.7 * Math.abs(landY(x + e, z + e) + landY(x - e, z - e) - 2 * y)); if (miss > 1 + seen * 0.0048) { m = c.verts; c.p.push(x, y, z); c.n.push(0, 1, 0); c.m.push(land) } } cut.set(q, m); return m }
    const next = split(tri, half); if (next.length === tri.length) break; tri = next
  }
  const done = new Set(); for (const v of tri.flat()) if (!done.has(v)) { done.add(v); const [x, , z] = at(v), out = beyond(x, z); if (out > 60) { const n = slope(x, z, Math.max(2.5, Math.min(12, (out + 90) * 0.012))); for (let k = 0; k < 3; k++) c.n[v * 3 + k] = n[k] } }
  c.i.length = from * 3; for (const t of tri) c.i.push(...t)
}
/** Triangles with their sides halved where `half` gives a point for them. */
function split(tri, half) {
  const next = []; for (const t of tri) {
    const m = [half(t[0], t[1]), half(t[1], t[2]), half(t[2], t[0])], n = m.filter((v) => v >= 0).length; if (!n) { next.push(t); continue }
    if (n === 3) { next.push([t[0], m[0], m[2]], [m[0], t[1], m[1]], [m[2], m[1], t[2]], m); continue }
    const r = n === 1 ? m.findIndex((v) => v >= 0) : (m.findIndex((v) => v < 0) + 1) % 3, [a, b, d] = [t[r], t[(r + 1) % 3], t[(r + 2) % 3]], x = m[r], y = m[(r + 1) % 3] // one side is cut: two pieces; two: three
    if (n === 1) next.push([a, x, d], [x, b, d]); else next.push([x, b, y], [a, x, y], [a, y, d])
  }
  return next
}
export function terrain(c, H, far) {
  const C = P.COURT, h = P.HALL, g = P.MARBLE, w = P.WELL, ch = P.cleftHalf(C.z), xe = g.domeX + Math.sqrt(g.domeR ** 2 - g.half ** 2)
  const holes = [[-C.x, -C.z, C.x, C.z], [-ch, C.z, ch, P.CLEFT.z0], [-w.half, w.zc - w.half, w.half, w.zc + w.half], ...h.wells.map(([x, z]) => [x - 3.2, z - 3.2, x + 3.2, z + 3.2]), [xe + 2.5, g.zc - 3.4, g.x0 - 3, g.zc + 3.4], [g.domeX - 3.3, g.zc - 3.3, g.domeX + 3.3, g.zc + 3.3], ...[-1, 1].map((s) => { const [x, l, , w] = P.SIDE.sky; return [s * x - l - 0.5, P.SIDE.zc - w, s * x + l + 0.5, P.SIDE.zc + w] }), [P.FRIEZE.sky[0] - P.FRIEZE.sky[1] - 0.6, P.FRIEZE.zc - P.FRIEZE.sky[3], P.FRIEZE.sky[0] + P.FRIEZE.sky[1] + 0.6, P.FRIEZE.zc + P.FRIEZE.sky[3]], [P.COLOSSUS.x0, P.COLOSSUS.zc - P.COLOSSUS.half, P.COLOSSUS.x1, P.COLOSSUS.zc + P.COLOSSUS.half], [P.STAR.x - P.STAR.sky[0], P.STAR.zc - P.STAR.sky[2], P.STAR.x + P.STAR.sky[1], P.STAR.zc + P.STAR.sky[3]]]
  const lines = (a, b, cuts) => { const s = [...new Set([a, b, ...cuts])].sort((x, y) => x - y), out = [s[0]]; for (let k = 1; k < s.length; k++) { const mid = Math.abs((s[k] + s[k - 1]) / 2), st = mid > 130 ? 12 : 4.2, n = Math.max(1, Math.round((s[k] - s[k - 1]) / st)); for (let q = 1; q <= n; q++) out.push(s[k - 1] + ((s[k] - s[k - 1]) * q) / n) } return out }
  const core = (a, b, cuts) => lines(a, b, cuts), grow = (v, end) => { const o = [], s = Math.sign(end - v); let st = 4.5; while ((end - v) * s > 0) { v += s * st; st = Math.max(st, Math.min(st * 1.07, 160)); o.push(v) } return o }
  const x0 = core(-150, 150, [-130, 130, ...[...Array(59)].map((_, k) => -w.half + (2 * w.half * k) / 58), ...holes.flatMap((q) => [q[0], q[2]])]), z0 = core(SEAM.z0, 160, [-190, -171.2, -172.6, -174, -176, -178, 150, ...holes.flatMap((q) => [q[1], q[3]])]), xs = [...grow(-150, -8200).reverse(), ...x0, ...grow(150, 8200)], zs = [...grow(SEAM.z0, -8200).reverse(), ...z0, ...grow(160, 8000)]
  const near = (i, j) => xs[i] > -151 && xs[i + 1] < 151 && zs[zs.length - 2 - j] > SEAM.z0 - 1 && zs[zs.length - 1 - j] < 161
  const from = c.i.length / 3
  c.patch((_, __, i, j) => {
    const s = xs[i], z = zs[zs.length - 1 - j]; let x = s
    if (z > C.z && z <= P.CLEFT.z0 + 1e-6 && Math.abs(s) >= ch - 1e-6) { const sg = Math.sign(s), edge = P.cleftX(z) + sg * P.cleftHalf(z), f = Math.max(0, 1 - (Math.abs(s) - ch) / 30); x = s + (edge - sg * ch) * f * f * (3 - 2 * f) }
    return [x, landY(x, z), z]
  }, xs.length - 1, zs.length - 1, land, { skip: (i, j) => { if (near(i, j) === far) return true; const x = (xs[i] + xs[i + 1]) / 2, z = (zs[zs.length - 1 - j] + zs[zs.length - 2 - j]) / 2; return holes.some((q) => x > q[0] && x < q[2] && z > q[1] && z < q[3]) } })
  if (far) refine(c, from)
  // an apron under the seam, seen from either side, so that no crack of sky opens between two meshes that do not share their points
  if (far) for (const [a, b] of [[[-150, SEAM.z0], [150, SEAM.z0]], [[150, SEAM.z0], [150, 160]], [[150, 160], [-150, 160]], [[-150, 160], [-150, SEAM.z0]]]) for (const flip of [false, true]) c.patch((u, v) => { const x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u; return [x, landY(x, z) - 0.03 - 1.5 * v, z] }, 100, 1, land, { flip })
}
/**
 * The upright faces round the way in as sandstone stands: the folds a height for every place leaves in them are smoothed away, and then each bed stands out or back with an edge
 * of its own, blocks between the joints have broken off it, and the soft seams between two beds are hollowed. Only from here does one see the mountain so near and so long.
 */
function weatheredFaces(plates, p, src) {
  const reach = 46, at = (v) => [p[v * 3], p[v * 3 + 1], p[v * 3 + 2]], key = (a, b) => (a < b ? a * 4194304 + b : b * 4194304 + a), way = (v) => fromWay(p[v * 3], p[v * 3 + 2])
  // fine only where somebody on the way in sees it: what is turned from the path stays as it is
  const eyes = [[1.6, 7.7, 129], [1.3, 7.7, 121], [-1.3, 7.2, 112]], upright = (t) => { const [a, b, d] = t.map(at), n = norm(cross(add(b, a, -1), add(d, a, -1))); return n[1] < 0.86 && eyes.some((e) => { const v = add(e, a, -1); return v[0] * n[0] + v[1] * n[1] + v[2] * n[2] > -0.2 * Math.hypot(...v) }) }
  for (let round = 0; round < 6; round++) {
    const steep = new Set(), cut = new Map(); for (const t of plates) if (Math.min(...t.map(way)) < reach && upright(t)) for (let k = 0; k < 3; k++) steep.add(key(t[k], t[(k + 1) % 3]))
    const next = split(plates, (a, b) => { const q = key(a, b); let m = cut.get(q); if (m !== undefined) return m; m = -1; const A = at(a), B = at(b), l = Math.hypot(...add(A, B, -1)); if (steep.has(q) && src[a][3] > 0 && src[b][3] > 0 && l > 0.27 + 0.011 * Math.min(way(a), way(b))) { m = src.length; const s = src[a].map((v, k) => (v + src[b][k]) / 2); src.push(s); p.push(...A.map((v, k) => (v + B[k]) / 2)) } cut.set(q, m); return m })
    if (next.length === plates.length) break; plates = next
  }
  const uses = new Map(), by = new Map(), near = plates.filter((t) => Math.min(...t.map(way)) < reach + 3)
  for (const t of near) for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3], q = key(a, b); uses.set(q, (uses.get(q) ?? 0) + 1); for (const [u, v] of [[a, b], [b, a]]) { if (!by.has(u)) by.set(u, new Set()); by.get(u).add(v) } }
  const held = new Set(); for (const t of near) for (let k = 0; k < 3; k++) if (uses.get(key(t[k], t[(k + 1) % 3])) === 1) { held.add(t[k]); held.add(t[(k + 1) % 3]) }
  const normals = () => { const n = new Map(); for (const t of near) { const [a, b, d] = t.map(at), f = cross(add(b, a, -1), add(d, a, -1)); for (const v of t) n.set(v, add(n.get(v) ?? [0, 0, 0], f)) } for (const [v, f] of n) n.set(v, norm(f)); return n }
  const free = [...by.keys()].filter((v) => !held.has(v) && src[v][3] > 0), much = (v, n) => src[v][3] * smooth(reach, reach - 10, way(v)) * smooth(0.95, 0.55, n[1])
  const old = new Map([...by.keys()].map((v) => [v, at(v)])), face = (t, q) => { const [a, b, d] = t.map(q); return cross(add(b, a, -1), add(d, a, -1)) }, were = near.map((t) => face(t, at))
  for (let round = 0; round < 4; round++) { const n = normals(), to = free.map((v) => { const o = [0, 0, 0], l = by.get(v); for (const w of l) for (let k = 0; k < 3; k++) o[k] += p[w * 3 + k] / l.size; return [v, o, 0.6 * much(v, n.get(v))] }); for (const [v, o, w] of to) for (let k = 0; k < 3; k++) p[v * 3 + k] += (o[k] - p[v * 3 + k]) * w }
  // which way is out, and how upright the whole face is: the mean over a stride or two, or a bed would lean with every small face, and a step no higher than a hand be torn as far as a cliff
  let n = normals(); for (let round = 0; round < 6; round++) { const m = new Map(); for (const [v, f] of n) { let o = f; for (const w of by.get(v)) o = add(o, n.get(w)); m.set(v, norm(o)) } n = m }
  for (const v of free) { const f = n.get(v), w = much(v, f); if (w <= 0) continue; const [x, y, z] = at(v), l = Math.hypot(f[0], f[2]) || 1, d = standing(x, y, z) * w; p[v * 3] += (f[0] / l) * d; p[v * 3 + 2] += (f[2] / l) * d }
  for (const [v, o, w] of (() => { const n = normals(); return free.map((v) => { const o = [0, 0, 0], l = by.get(v); for (const w of l) for (let k = 0; k < 3; k++) o[k] += p[w * 3 + k] / l.size; return [v, o, 0.08 * much(v, n.get(v))] }) })()) for (let k = 0; k < 3; k++) p[v * 3 + k] += (o[k] - p[v * 3 + k]) * w
  // where the stone was pushed so far that it folded over itself one would look at its back, and through it: there it is drawn back towards where it lay, until no face is turned over
  // nor may it run out thin, for rock breaks in beds and not in sheets: where a face and its neighbour lie nearly back to back both are drawn back too
  const loose_ = new Set(free), pairs = (() => { const one = new Map(), o = []; near.forEach((t, i) => { for (let k = 0; k < 3; k++) { const q = key(t[k], t[(k + 1) % 3]); if (one.has(q)) o.push([one.get(q), i]); else one.set(q, i) } }); return o })(), BLADE = -0.12; let turned = 0, thin = 0
  for (let round = 0; round < 40; round++) {
    const bad = new Set(), now = near.map((t) => face(t, at)), ones = now.map(norm); turned = thin = 0; for (const [i, j] of pairs) if (ones[i][0] * ones[j][0] + ones[i][1] * ones[j][1] + ones[i][2] * ones[j][2] < BLADE) { thin++; for (const v of [...near[i], ...near[j]]) if (loose_.has(v)) bad.add(v) }
    near.forEach((t, i) => { const f = now[i], w = were[i]; if (f[0] * w[0] + f[1] * w[1] + f[2] * w[2] < 0.2 * Math.hypot(...f) * Math.hypot(...w)) { turned++; for (const v of t) if (loose_.has(v)) bad.add(v) } }); if (!bad.size) break
    const to = [...bad].map((v) => { const l = by.get(v), q = old.get(v), o = [0, 0, 0]; for (const w of l) { const b = old.get(w); for (let k = 0; k < 3; k++) o[k] += (p[w * 3 + k] - b[k]) / l.size } return [v, q, o] })
    for (const [v, q, o] of to) for (let k = 0; k < 3; k++) p[v * 3 + k] = q[k] + 0.94 * (0.3 * (p[v * 3 + k] - q[k]) + 0.7 * o[k])
  }
  if (globalThis.TRACE_STONE) console.log('faces of the way in still turned over', turned, 'thin as a blade', thin, 'of', pairs.length)
  return plates
}
/**
 * What somebody on the way in or on the terrace would still see from behind, through a seam between two beds or past the end of one: it gets a face on that side too. Counted from where one
 * stands, for from below a height field shows its back at every fold, and nearly all of those lie behind stone.
 */
function backed(c) {
  if (globalThis.BARE_STONE && !globalThis.TRACE_STONE) return // it takes half a minute, and changes no form
  const CUTS = P.GREAT_CUTS.map((s) => outline(s))
  // eyes, each with how finely it looks round (degrees) and from where to where: finest where a visit begins
  const eyes = [], T = P.RIM, L = P.LOOKOUT, [X0, Z0] = P.ZONES[0].arrive; eyes.push([X0, 7.66, Z0, 0.1, 80, 280, -12, 38])
  for (let z = 126; z > 98; z -= 4) eyes.push([P.cleftX(z) + 0.3 * (z % 8 ? 1 : -1), (P.floorsAt(P.cleftX(z), z)[0] ?? 6) + 1.66, z, 0.3, 90, 270, -10, 55])
  for (const x of [T.x0 + 0.5, T.x1 - 0.5]) for (const z of [T.z0 + 0.5, (T.z0 + T.z1) / 2, T.z1 - 0.5]) eyes.push([x, T.y + 1.66, z, 0.45, 0, 360, -45, 6]); eyes.push([L.x, T.y + 1.66, L.z + 1, 0.4, 0, 360, -45, 6])
  // from the White Gallery and the Moon Room, up through their openings, past the edge of the rock into the sky: a small round about each such look
  for (const [x, y, z, X, Y, Z] of [[-53.6, 1.7, -37.4, -84.8, 16.8, -17.2], [-29.2, 1.7, -70.6, -19.3, 18.3, -66.2], [-28.8, 1.7, -97, -25.7, 18.2, -83.3]]) { const way = (Math.atan2(X - x, Z - z) * 180) / Math.PI, up = (Math.atan2(Y - y, Math.hypot(X - x, Z - z)) * 180) / Math.PI; eyes.push([x, y, z, 0.2, way - 6, way + 6, up - 4, up + 4, true]) }
  const g = new BufferGeometry(), at = (v) => [c.p[v * 3], c.p[v * 3 + 1], c.p[v * 3 + 2]], n = c.i.length / 3; g.setAttribute('position', new BufferAttribute(Float32Array.from(c.p), 3)); g.setIndex(Array.from(c.i)); const bvh = new MeshBVH(g, { indirect: true }), ray = new Ray(), seen = new Set(), R = Math.PI / 180
  // under ground: what one would see there is other rooms' stone; and from the terrace, whatever lies down in a cut. Kept for every half metre
  const ground = new Map(), lies = (x, z) => { const i = Math.round(x * 2), j = Math.round(z * 2), k = (i + 5000) * 10000 + j + 5000; let g = ground.get(k); if (!g) ground.set(k, (g = [Math.min(...[[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].map(([a, b]) => P.mountainY(i / 2 + a, j / 2 + b))) - 1, CUTS.some((s) => s.holds(i / 2, j / 2))])); return g }
  const deep = (x, y, z, high) => { const [g, cut] = lies(x, z); return y < g && (high || !cut) }, vain = new Map()
  for (const [x, y, z, fine_, from, to, low, high, through] of eyes) for (let up = low; up < high; up += fine_) for (let way = from; way < to; way += fine_ / Math.cos(up * R)) {
    ray.origin.set(x, y, z); ray.direction.set(Math.sin(way * R) * Math.cos(up * R), Math.sin(up * R), Math.cos(way * R) * Math.cos(up * R)); const h = bvh.raycastFirst(ray, DoubleSide, 0, 110); if (!h || h.face.normal.dot(ray.direction) <= 0 || seen.has(h.faceIndex) || (vain.get(h.faceIndex) ?? 0) > 12) continue
    let free = true; for (let r = 1; !through && r < h.distance - 4 && free; r += 1) free = !deep(x + ray.direction.x * r, y + ray.direction.y * r, z + ray.direction.z * r, y > 30); if (free) seen.add(h.faceIndex); else vain.set(h.faceIndex, (vain.get(h.faceIndex) ?? 0) + 1)
  }
  // and those that share an edge with them, for between two looks lies a hand's breadth
  const at_ = new Map(), id = (v) => { const k = at(v).map((q) => Math.round(q * 500)).join(); let i = at_.get(k); if (i === undefined) at_.set(k, (i = at_.size)); return i }, ids = Array.from({ length: c.verts }, (_, v) => id(v)), edge = (t, k) => { const a = ids[c.i[t * 3 + k]], b = ids[c.i[t * 3 + ((k + 1) % 3)]]; return a < b ? a * 4194304 + b : b * 4194304 + a }, first = seen.size
  for (let round = 0; round < 2; round++) { const sides = new Set(); for (const t of seen) for (let k = 0; k < 3; k++) sides.add(edge(t, k)); for (let t = 0; t < n; t++) if (!seen.has(t) && [0, 1, 2].some((k) => sides.has(edge(t, k)))) seen.add(t) }
  // 1.5 cm behind, so that no step of the file brings both into one plane: along the face's own way, for at a fold the way of its corners may be another. Where the rock is thin it keeps a step clear of the other side, but lies a step behind at the least; on built stone 2 mm, where twice.mjs looks for it
  const step = Math.max(...[0, 1, 2].map((k) => { let lo = 1e9, hi = -1e9; for (let q = k; q < c.p.length; q += 3) { lo = Math.min(lo, c.p[q]); hi = Math.max(hi, c.p[q]) } return hi - lo })) / 65535
  const behind = (t, v, q, f) => {
    if (v.some((w) => c.m[w] !== land)) return 0.002
    let free = 1; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8 - i; j++) {
      const w = [i, j, 8 - i - j].map((s) => (s + 0.05) / 8.15), o = [0, 1, 2].map((k) => q[0][k] * w[0] + q[1][k] * w[1] + q[2][k] * w[2] - 0.0003 * f[k]); let out = 0; ray.origin.set(...o); ray.direction.set(-f[0], -f[1], -f[2])
      for (const h of bvh.raycast(ray, DoubleSide, 0, 0.015 + step).filter((h) => h.faceIndex !== t).sort((a, b) => a.distance - b.distance)) if ((out += h.face.normal.dot(ray.direction) > 0 ? 1 : -1) > 0) { free = Math.min(free, h.distance); break }
    }
    return Math.max(step / Math.max(...f.map(Math.abs)), Math.min(0.015, free - step))
  }
  for (const t of seen) { const v = [0, 1, 2].map((k) => c.i[t * 3 + k]), [a, b, d] = v.map(at), f = norm(cross(add(b, a, -1), add(d, a, -1))), e = f.some(Boolean) ? behind(t, v, [a, b, d], f) : 0, w = c.verts; for (const q of v) { const n = [c.n[q * 3], c.n[q * 3 + 1], c.n[q * 3 + 2]], m = n[0] * f[0] + n[1] * f[1] + n[2] * f[2] > 0.3 ? n : f; c.p.push(...at(q).map((p, k) => p - e * f[k])); c.n.push(-m[0], -m[1], -m[2]); c.m.push(land) } c.i.push(w, w + 2, w + 1) }
  if (globalThis.TRACE_STONE) console.log('backs seen from the way in and the terrace', first, 'with neighbours', seen.size, 'of', n)
}
/**
 * The mountain's skin over the rooms, from the plan's own triangles (plain.ts), a metre apart and finer along every opening: raised to the weather's (skin.mjs) and split
 * where a side climbs more than `climb` or its middle is not where its ends say, then rid of the points that only repeat what their neighbours say. None that lies on an edge moves or goes. An edge sharper than some 40 degrees stays one.
 */
export function mountain(c, triangles, { error = 0.075, climb = 0.45, rounds = 3 } = {}) {
  const at = new Map(), src = [], p = [], e = 0.6; let tri = []
  const point = (x, y, z) => { const key = `${Math.round(x * 500)},${Math.round(y * 500)},${Math.round(z * 500)}`; let v = at.get(key); if (v === undefined) { at.set(key, (v = src.length)); const m = wild(x, z); src.push([x, y, z, m]); p.push(x, m ? y + skin(x, z) : y, z) } return v }
  for (const t of triangles) { const k = t.map((q) => point(...q)); if (k[0] !== k[1] && k[1] !== k[2] && k[2] !== k[0]) tri.push(k) }
  for (let round = 0; round < rounds; round++) {
    const cut = new Map(), half = (a, b) => { const k = a < b ? a * 4194304 + b : b * 4194304 + a; let m = cut.get(k); if (m === undefined) { const A = src[a], B = src[b], ya = p[a * 3 + 1], yb = p[b * 3 + 1]; m = -1; if (A[3] || B[3]) { const x = (A[0] + B[0]) / 2, z = (A[2] + B[2]) / 2, y = (A[1] + B[1]) / 2; if (Math.hypot(A[0] - B[0], A[2] - B[2]) > 0.3 && (Math.abs(ya - yb) > climb + Math.abs(A[1] - B[1]) || Math.abs(y + skin(x, z) - (ya + yb) / 2) > 0.12)) m = point(x, y, z) } cut.set(k, m) } return m }
    const next = split(tri, half); if (next.length === tri.length) break; tri = next
  }
  // round the terrace, where one stands and looks down on it, the rock stays finest; far from it and from the cliff over the well it may be coarser
  const T = P.RIM, A = Float32Array.from(p), off = src.map(([x, , z]) => Math.min(fromWay(x, z), Math.hypot(Math.max(T.x0 - x, x - T.x1, 0), Math.max(T.z0 - z, z - T.z1, 0)), Math.abs(x) < 60 && z < P.FALL.z + 6 ? 20 : 99)), loose = (ix, within, e) => MeshoptSimplifier.simplifyWithAttributes(ix, A, 3, new Float32Array(A.length / 3), 1, [0], Uint8Array.from(off, (d) => (d < within ? 1 : 0)), 0, e, ['ErrorAbsolute', 'LockBorder'])[0]
  const rest = loose(loose(Uint32Array.from(tri.flat()), 42, error * 2.1), 13, error)
  const [thin] = MeshoptSimplifier.simplify(rest, A, 3, 0, error * 0.4, ['ErrorAbsolute', 'LockBorder']); let plates = []; for (let t = 0; t < thin.length; t += 3) plates.push([thin[t], thin[t + 1], thin[t + 2]])
  // near the terrace no plate as clean as a cut one: long sides of what stands upright are broken in the middle and pushed out or in there, for both neighbours alike
  for (const long of [2.6, 1.7]) {
    const q3 = (v) => [p[v * 3], p[v * 3 + 1], p[v * 3 + 2]], key = (a, b) => (a < b ? a * 4194304 + b : b * 4194304 + a), sides = new Map(), cut = new Map(); for (const t of plates) { const n = norm(cross(add(q3(t[1]), q3(t[0]), -1), add(q3(t[2]), q3(t[0]), -1))); for (let k = 0; k < 3; k++) { const q = key(t[k], t[(k + 1) % 3]); if (!sides.has(q)) sides.set(q, []); sides.get(q).push(n) } }
    plates = split(plates, (a, b) => { const q = key(a, b); let m = cut.get(q); if (m !== undefined) return m; m = -1; const n = sides.get(q), A = q3(a), B = q3(b), l = Math.hypot(...add(A, B, -1)), way = fromWay(A[0], A[2]), near = way > 40 && Math.max(T.x0 - A[0], A[0] - T.x1, T.z0 - A[2], A[2] - T.z1) < 42; if (n.length === 2 && near && src[a][3] === 1 && src[b][3] === 1 && l > long && Math.min(n[0][1], n[1][1]) < 0.72) { const e = norm(add(n[0], n[1])), w = l * 0.13 * (noise(A[0] + B[0], A[2] + B[2] + A[1], 31) * 1.6 - 0.9), g = A.map((v, k) => (v + B[k]) / 2 + e[k] * w); m = src.length; src.push([g[0], g[1], g[2], 1]); p.push(...g) } cut.set(q, m); return m })
  }
  plates = weatheredFaces(plates, p, src)
  { const near = src.map(([x, , z, m]) => (m === 1 && fromWay(x, z) < 46 ? 0 : 1)), [few] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(plates.flat()), Float32Array.from(p), 3, new Float32Array(src.length), 1, [0], Uint8Array.from(near), 0, 0.028, ['ErrorAbsolute', 'LockBorder']); plates = []; for (let t = 0; t < few.length; t += 3) plates.push([few[t], few[t + 1], few[t + 2]]) } // what lies flat between two edges needs no small faces
  const J = plates.flat(), pos = (v) => [p[v * 3], p[v * 3 + 1], p[v * 3 + 2]]
  // each point takes the mean of the faces round it that go over into one another without a sharp edge between: face against mean instead would now and then leave one face alone with a normal of its own, and it would lie in the bank as a clean triangle of another stone
  const faces = new Map(), face = [], CREASE = 0.74; for (let t = 0; t < J.length; t += 3) { const [a, b, d] = [pos(J[t]), pos(J[t + 1]), pos(J[t + 2])]; face.push(cross(add(b, a, -1), add(d, a, -1))); for (let k = 0; k < 3; k++) { const v = J[t + k]; if (!faces.has(v)) faces.set(v, []); faces.get(v).push(t / 3) } }
  const unit = face.map(norm), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], corner = new Map()
  for (const [v, fs] of faces) {
    const [x, y, z] = pos(v), put = (n) => { c.p.push(x, y, z); c.n.push(...n); c.m.push(land); return c.verts - 1 }
    if (!src[v][3]) { const a = P.mountainY(x - e, z) - P.mountainY(x + e, z), b = P.mountainY(x, z - e) - P.mountainY(x, z + e), k = put(norm([a, 2 * e, b])); for (const f of fs) corner.set(f * 4194304 + v, k); continue }
    const group = new Map(fs.map((f) => [f, f])), root = (f) => { while (group.get(f) !== f) f = group.get(f); return f }, over = new Map()
    for (const f of fs) for (let k = 0; k < 3; k++) { const o = J[f * 3 + k]; if (o === v) continue; const g = over.get(o); if (g === undefined) over.set(o, f); else if (dot(unit[g], unit[f]) > CREASE) group.set(root(f), root(g)) }
    const sets = new Map(); for (const f of fs) { const r = root(f), s = sets.get(r); if (s) { s.n = add(s.n, face[f]); s.f.push(f) } else sets.set(r, { n: face[f], f: [f] }) }
    for (const s of sets.values()) { const k = put(norm(s.n)); for (const f of s.f) corner.set(f * 4194304 + v, k) }
  }
  for (let t = 0; t < J.length; t++) c.i.push(corner.get(Math.floor(t / 3) * 4194304 + J[t]))
  // round every opening the skin is turned down a hand's breadth into the rock, further where it climbs: a wall never ends on it to the hair, and between the two one would see the sky
  const seen = new Set(), key = (a, b) => a * 4194304 + b; for (let t = 0; t < J.length; t += 3) for (let k = 0; k < 3; k++) seen.add(key(J[t + k], J[t + ((k + 1) % 3)]))
  const hem = [], fold = new Map(); for (let t = 0; t < J.length; t += 3) for (let k = 0; k < 3; k++) {
    const a = J[t + k], b = J[t + ((k + 1) % 3)]; if (seen.has(key(b, a))) continue
    const A = pos(a), B = pos(b), l = Math.hypot(B[0] - A[0], B[2] - A[2]); if (l < 1e-4 || Math.abs(A[0]) > SEAM.x - 1 || A[2] > SEAM.z1 - 1 || A[2] < SEAM.z0 + 1) continue
    hem.push([a, b]); for (const v of [a, b]) { const f = fold.get(v) ?? { o: [0, 0, 0], down: 0 }; fold.set(v, f); f.o = add(f.o, [-(B[2] - A[2]), 0, B[0] - A[0]]); f.down = Math.max(f.down, 0.12 + Math.min(0.5, (0.5 * Math.abs(B[1] - A[1])) / l)) }
  }
  // one point for both its neighbours, so that the hem is one worn edge and no comb
  for (const f of fold.values()) f.o = norm(f.o)
  for (const [a, b] of hem) {
    const top = (v) => [pos(v), fold.get(v).o], low = (v) => { const [x, y, z] = pos(v), { o, down } = fold.get(v); return [[x - o[0] * 0.03, y - down, z - o[2] * 0.03], o] }, v = c.verts
    for (const [p, n] of [top(a), top(b), low(b), low(a)]) { c.p.push(...p); c.n.push(...n); c.m.push(land) } c.i.push(v, v + 2, v + 1, v, v + 3, v + 2)
  }
  backed(c)
}
