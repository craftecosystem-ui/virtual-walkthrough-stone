/** The mountain’s skin and the country round it. */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { MeshoptSimplifier } from 'meshoptimizer'
import * as P from '../../../src/stone/world/plan.ts'
import { land } from './stone.mjs'
import { smooth } from './vec.mjs'

const SURVEY = new Int16Array(zlib.gunzipSync(fs.readFileSync(path.join(import.meta.dirname, '../data/land.i16'))).buffer.slice(0)), SN = 1121, SP = 15.2
function survey(x, z) { const u = Math.min(SN - 2, Math.max(0, x / SP + 560)), v = Math.min(SN - 2, Math.max(0, (z + 60) / SP + 560)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, g = (p, q) => SURVEY[(j + q) * SN + i + p] / 20; return (g(0, 0) * (1 - a) + g(1, 0) * a) * (1 - b) + (g(0, 1) * (1 - a) + g(1, 1) * a) * b }
/** Where the skin over the rooms ends and the wide country takes over: past the last step anybody can take. */
export const SEAM = { x: 150, z0: P.COUNTRY.z0 - 8, z1: 160 }
/** The mountain near the palace, the surveyed canyon country beyond it. */
export function landY(x, z) { const out = Math.max(Math.abs(x) - 130, z - 135, -z - 205, 0), k = smooth(0, 150, out); return k === 0 ? P.mountainY(x, z) : P.mountainY(x, z) * (1 - k) + (survey(x, z) + 14 + 0.6 * Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2) * Math.cos(z * 0.13)) * k }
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
 * The mountain's skin over the rooms, from the plan's own triangles (plain.ts), a metre apart and finer along every opening: points that only repeat what their neighbours say are
 * left out, none that lies on an edge, and each faces the way the mountain faces there and not the way its triangle does.
 */
export function mountain(c, triangles, error = 0.03) {
  const at = new Map(), p = [], ix = [], n = [], e = 0.6
  for (const t of triangles) { const k = t.map((q) => { const key = q.map((v) => Math.round(v * 500)).join(); let v = at.get(key); if (v === undefined) { at.set(key, (v = p.length / 3)); p.push(...q) } return v }); if (k[0] !== k[1] && k[1] !== k[2] && k[2] !== k[0]) ix.push(...k) }
  const [J] = MeshoptSimplifier.simplify(Uint32Array.from(ix), Float32Array.from(p), 3, 0, error, ['ErrorAbsolute', 'LockBorder']), to = new Map(), base = c.verts
  for (const v of J) { let k = to.get(v); if (k === undefined) { to.set(v, (k = base + to.size)); const [x, y, z] = p.slice(v * 3, v * 3 + 3), a = P.mountainY(x - e, z) - P.mountainY(x + e, z), b = P.mountainY(x, z - e) - P.mountainY(x, z + e), l = Math.hypot(a, 2 * e, b); n.push(a / l, (2 * e) / l, b / l); c.p.push(x, y, z); c.m.push(land) } c.i.push(k) }
  for (const v of n) c.n.push(v)
}
