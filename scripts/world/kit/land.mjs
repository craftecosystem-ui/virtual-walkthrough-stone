/** The mountain’s skin and the country round it. */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { MeshoptSimplifier } from 'meshoptimizer'
import * as P from '../../../src/stone/world/plan.ts'
import { land } from './stone.mjs'
import { skin, wild } from './skin.mjs'
import { add, cross, norm, smooth } from './vec.mjs'

const SURVEY = new Int16Array(zlib.gunzipSync(fs.readFileSync(path.join(import.meta.dirname, '../data/land.i16'))).buffer.slice(0)), SN = 1121, SP = 15.2
function survey(x, z) { const u = Math.min(SN - 2, Math.max(0, x / SP + 560)), v = Math.min(SN - 2, Math.max(0, (z + 60) / SP + 560)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, g = (p, q) => SURVEY[(j + q) * SN + i + p] / 20; return (g(0, 0) * (1 - a) + g(1, 0) * a) * (1 - b) + (g(0, 1) * (1 - a) + g(1, 1) * a) * b }
/** Where the skin over the rooms ends and the wide country takes over: past the last step anybody can take. */
export const SEAM = { x: 150, z0: P.COUNTRY.z0 - 8, z1: 160 }
/** The mountain near the palace, the surveyed canyon country beyond it. */
export function landY(x, z) { const out = Math.max(Math.abs(x) - 130, z - 135, -z - 214, 0), k = smooth(0, 150, out); return k === 0 ? P.mountainY(x, z) : P.mountainY(x, z) * (1 - k) + (survey(x, z) + 14 + 0.6 * Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2) * Math.cos(z * 0.13)) * k }
export function terrain(c, H, far) {
  const C = P.COURT, h = P.HALL, g = P.MARBLE, w = P.WELL, ch = P.cleftHalf(C.z), xe = g.domeX + Math.sqrt(g.domeR ** 2 - g.half ** 2)
  const holes = [[-C.x, -C.z, C.x, C.z], [-ch, C.z, ch, P.CLEFT.z0], [-w.half, w.zc - w.half, w.half, w.zc + w.half], ...h.wells.map(([x, z]) => [x - 3.2, z - 3.2, x + 3.2, z + 3.2]), [xe + 2.5, g.zc - 3.4, g.x0 - 3, g.zc + 3.4], [g.domeX - 3.3, g.zc - 3.3, g.domeX + 3.3, g.zc + 3.3], ...[-1, 1].map((s) => { const [x, l, , w] = P.SIDE.sky; return [s * x - l - 0.5, P.SIDE.zc - w, s * x + l + 0.5, P.SIDE.zc + w] }), [P.FRIEZE.sky[0] - P.FRIEZE.sky[1] - 0.6, P.FRIEZE.zc - P.FRIEZE.sky[3], P.FRIEZE.sky[0] + P.FRIEZE.sky[1] + 0.6, P.FRIEZE.zc + P.FRIEZE.sky[3]], [P.COLOSSUS.x0, P.COLOSSUS.zc - P.COLOSSUS.half, P.COLOSSUS.x1, P.COLOSSUS.zc + P.COLOSSUS.half], [P.STAR.x - P.STAR.sky[0], P.STAR.zc - P.STAR.sky[2], P.STAR.x + P.STAR.sky[1], P.STAR.zc + P.STAR.sky[3]]]
  const lines = (a, b, cuts) => { const s = [...new Set([a, b, ...cuts])].sort((x, y) => x - y), out = [s[0]]; for (let k = 1; k < s.length; k++) { const mid = Math.abs((s[k] + s[k - 1]) / 2), st = mid > 130 ? 12 : 4.2, n = Math.max(1, Math.round((s[k] - s[k - 1]) / st)); for (let q = 1; q <= n; q++) out.push(s[k - 1] + ((s[k] - s[k - 1]) * q) / n) } return out }
  const core = (a, b, cuts) => lines(a, b, cuts), grow = (v, end) => { const o = [], s = Math.sign(end - v); let st = 4.5; while ((end - v) * s > 0) { v += s * st; st = Math.max(st, Math.min(st * 1.07, 160)); o.push(v) } return o }
  const x0 = core(-150, 150, [-130, 130, ...[...Array(59)].map((_, k) => -w.half + (2 * w.half * k) / 58), ...holes.flatMap((q) => [q[0], q[2]])]), z0 = core(SEAM.z0, 160, [-190, -171.2, -172.6, -174, -176, -178, 150, ...holes.flatMap((q) => [q[1], q[3]])]), xs = [...grow(-150, -8200).reverse(), ...x0, ...grow(150, 8200)], zs = [...grow(SEAM.z0, -8200).reverse(), ...z0, ...grow(160, 8000)]
  const near = (i, j) => xs[i] > -151 && xs[i + 1] < 151 && zs[zs.length - 2 - j] > SEAM.z0 - 1 && zs[zs.length - 1 - j] < 161
  c.patch((_, __, i, j) => {
    const s = xs[i], z = zs[zs.length - 1 - j]; let x = s
    if (z > C.z && z <= P.CLEFT.z0 + 1e-6 && Math.abs(s) >= ch - 1e-6) { const sg = Math.sign(s), edge = P.cleftX(z) + sg * P.cleftHalf(z), f = Math.max(0, 1 - (Math.abs(s) - ch) / 30); x = s + (edge - sg * ch) * f * f * (3 - 2 * f) }
    return [x, landY(x, z), z]
  }, xs.length - 1, zs.length - 1, land, { skip: (i, j) => { if (near(i, j) === far) return true; const x = (xs[i] + xs[i + 1]) / 2, z = (zs[zs.length - 1 - j] + zs[zs.length - 2 - j]) / 2; return holes.some((q) => x > q[0] && x < q[2] && z > q[1] && z < q[3]) } })
  // an apron under the seam, seen from either side, so that no crack of sky opens between two meshes that do not share their points
  if (far) for (const [a, b] of [[[-150, SEAM.z0], [150, SEAM.z0]], [[150, SEAM.z0], [150, 160]], [[150, 160], [-150, 160]], [[-150, 160], [-150, SEAM.z0]]]) for (const flip of [false, true]) c.patch((u, v) => { const x = a[0] + (b[0] - a[0]) * u, z = a[1] + (b[1] - a[1]) * u; return [x, landY(x, z) - 0.03 - 1.5 * v, z] }, 100, 1, land, { flip })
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
    const next = []; let did = 0
    for (const t of tri) {
      const m = [half(t[0], t[1]), half(t[1], t[2]), half(t[2], t[0])], n = m.filter((v) => v >= 0).length; if (!n) { next.push(t); continue } did++
      if (n === 3) { next.push([t[0], m[0], m[2]], [m[0], t[1], m[1]], [m[2], m[1], t[2]], m); continue }
      const r = n === 1 ? m.findIndex((v) => v >= 0) : (m.findIndex((v) => v < 0) + 1) % 3, [a, b, d] = [t[r], t[(r + 1) % 3], t[(r + 2) % 3]], x = m[r], y = m[(r + 1) % 3] // one side is cut: two pieces; two: three
      if (n === 1) next.push([a, x, d], [x, b, d]); else next.push([x, b, y], [a, x, y], [a, y, d])
    }
    tri = next; if (!did) break
  }
  // round the terrace, where one stands and looks down on it, the rock stays finest; far from it and from the cliff over the well it may be coarser
  const T = P.RIM, A = Float32Array.from(p), off = src.map(([x, , z]) => Math.min(Math.hypot(Math.max(T.x0 - x, x - T.x1, 0), Math.max(T.z0 - z, z - T.z1, 0)), Math.abs(x) < 60 && z < P.FALL.z + 6 ? 20 : 99)), loose = (ix, within, e) => MeshoptSimplifier.simplifyWithAttributes(ix, A, 3, new Float32Array(A.length / 3), 1, [0], Uint8Array.from(off, (d) => (d < within ? 1 : 0)), 0, e, ['ErrorAbsolute', 'LockBorder'])[0]
  const rest = loose(loose(Uint32Array.from(tri.flat()), 42, error * 2.1), 13, error)
  const [J] = MeshoptSimplifier.simplify(rest, A, 3, 0, error * 0.4, ['ErrorAbsolute', 'LockBorder']), pos = (v) => [p[v * 3], p[v * 3 + 1], p[v * 3 + 2]]
  // each point takes the mean of the faces round it that look much the same way as the one it is asked for
  const faces = new Map(), face = [], CREASE = 0.74; for (let t = 0; t < J.length; t += 3) { const [a, b, d] = [pos(J[t]), pos(J[t + 1]), pos(J[t + 2])]; face.push(cross(add(b, a, -1), add(d, a, -1))); for (let k = 0; k < 3; k++) { const v = J[t + k]; if (!faces.has(v)) faces.set(v, []); faces.get(v).push(t / 3) } }
  const unit = face.map(norm), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], corner = new Map()
  for (const [v, fs] of faces) {
    const [x, y, z] = pos(v), put = (n) => { c.p.push(x, y, z); c.n.push(...n); c.m.push(land); return c.verts - 1 }
    if (!src[v][3]) { const a = P.mountainY(x - e, z) - P.mountainY(x + e, z), b = P.mountainY(x, z - e) - P.mountainY(x, z + e), k = put(norm([a, 2 * e, b])); for (const f of fs) corner.set(f * 4194304 + v, k); continue }
    const sets = []; for (const f of [...fs].sort((a, b) => dot(face[b], face[b]) - dot(face[a], face[a]))) { const s = sets.find((q) => dot(norm(q.n), unit[f]) > CREASE); if (s) { s.n = add(s.n, face[f]); s.f.push(f) } else sets.push({ n: face[f], f: [f] }) }
    for (const s of sets) { const k = put(norm(s.n)); for (const f of s.f) corner.set(f * 4194304 + v, k) }
  }
  for (let t = 0; t < J.length; t++) c.i.push(corner.get(Math.floor(t / 3) * 4194304 + J[t]))
}
