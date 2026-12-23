/** The Court of the Monolith, its tower and the Sanctum in it. */
import { ShapeUtils, Vector2 } from 'three'
import { MAP, onWall, PARTNERS, PLACES, project } from '../../../src/stone/world/atlas.ts'
import { indiaRings } from '../../../src/stone/world/indiaGeometry.ts'
import * as P from '../../../src/stone/world/plan.ts'
import { arch, cusp, tunnel } from '../kit/arches.mjs'
import { chhatri, corbel, jharokha, merlon, shrine } from '../kit/balconies.mjs'
import { lamp, lotus, pillar } from '../kit/pillars.mjs'
import { ratha } from '../kit/plans.mjs'
import { ashlar, basalt, gold, granite, inlay, marble, paving, sandstone } from '../kit/stone.mjs'
import { quarry } from '../kit/vec.mjs'

const H = P.mountainY
export function carve(Z) {
  const c = Z.court, C = P.COURT, M = P.MONO, W = C.wall, ch = P.cleftHalf(C.z), N = P.NAVE, G = P.MARBLE, D = P.SIDE
  const wall = (o, U, holes) => c.plane(o, U, [0, W, 0], ashlar, 1.5, { holes, disp: quarry(0.3), top: (p) => H(p[0], p[2]) })
  wall([C.x, 0, C.z], [-2 * C.x, 0, 0], [[C.x - ch, 0, C.x + ch, W]]) // south, faces north
  wall([-C.x, 0, -C.z], [2 * C.x, 0, 0], [[C.x - 5, 0, C.x + 5, 8]]) // north, faces south
  const w = 4.6
  wall([C.x, 0, -C.z], [0, 0, 2 * C.z], [[C.z + N.zc - 2, 0, C.z + N.zc + 2, 5], [C.z + N.zc - w, N.windowY - w, C.z + N.zc + w, N.windowY + w], [C.z + D.zc - D.door, 0, C.z + D.zc + D.door, D.doorH]]) // east
  wall([-C.x, 0, C.z], [0, 0, -2 * C.z], [[C.z - G.zc - 3, 0, C.z - G.zc + 3, 7], [C.z - D.zc - D.door, 0, C.z - D.zc + D.door, D.doorH]]) // west
  // the horseshoe window: a ring from the square cut in to the circle, proud of the wall
  const ring = (x, r0, r1sq, face) => c.patch((u, v) => { const a = u * Math.PI * 2, s = Math.sin(a), k = Math.cos(a), sq = r1sq / Math.max(Math.abs(s), Math.abs(k)), r = r0 + (sq - r0) * v; return [x - face * 0.5 * Math.sin(Math.PI * v), N.windowY + k * r, N.zc + s * r] }, 64, 6, sandstone, { flip: face < 0 })
  ring(C.x, N.windowR, w, 1)
  c.patch((u, v) => { const a = u * Math.PI * 2; return [C.x + (N.x0 - C.x) * v, N.windowY + Math.cos(a) * N.windowR, N.zc + Math.sin(a) * N.windowR] }, 48, 5, sandstone, { flip: true })
  // floor, moat, bridge
  const mo = M.moatOut, mi = M.moatIn
  c.plane([-C.x, 0, C.z], [2 * C.x, 0, 0], [0, 0, -2 * C.z], paving, 1, { holes: [[C.x - mo, C.z - M.z - mo, C.x + mo, C.z - M.z + mo]] })
  c.plane([-mi, -0.012, M.z + mi], [2 * mi, 0, 0], [0, 0, -2 * mi], inlay, 0.7)
  c.box(-M.bridge, M.bed, M.z + mi, M.bridge, 0, M.z + mo, paving, 0.8, 'x-x+y+')
  for (const s of [-1, 1]) { // moat walls
    c.plane([s * mo, M.bed, M.z - s * mo], [0, 0, s * 2 * mo], [0, -M.bed, 0], sandstone, 1.2)
    c.plane([s * mo, M.bed, M.z + s * mo], [-s * 2 * mo, 0, 0], [0, -M.bed, 0], sandstone, 1.2)
    c.plane([s * mi, M.bed, M.z + s * mi], [0, 0, -s * 2 * mi], [0, -M.bed, 0], sandstone, 1.2)
    c.plane([-s * mi, M.bed, M.z + s * mi], [s * 2 * mi, 0, 0], [0, -M.bed, 0], sandstone, 1.2)
  }
  c.plane([-mo, M.bed, M.z + mo], [2 * mo, 0, 0], [0, 0, -2 * mo], basalt, 2)
  // cloister along both sides
  for (const s of [-1, 1]) for (const [a, b] of [[-C.z, N.zc - 5.2], [N.zc + 5.2, C.z]]) {
    const x0 = s > 0 ? C.x - 6 : -C.x - 1.2, x1 = s > 0 ? C.x + 1.2 : -C.x + 6
    c.box(x0, 6.2, a, x1, 7.4, b, sandstone, 1.2, (s > 0 ? 'x-' : 'x+') + 'y+y-z-z+')
    const e = s > 0 ? x0 : x1; c.box(e - 0.35, 7.4, a, e + 0.35, 8.1, b, sandstone, 1.4, 'x-x+y+y-z-z+')
  }
  for (const [x, z] of P.CLOISTER) pillar(c, x, z, 6.2, 0.62, sandstone, 0.7)
  // ledges and pilasters give the walls their scale
  for (const [y, d] of [[13, 0.7], [21, 0.55], [29, 0.45]]) for (const s of [-1, 1]) {
    const x = s * C.x
    for (const [a, b] of y === 13 ? [[-C.z, N.zc - w - 0.4], [N.zc + w + 0.4, C.z]] : [[-C.z, C.z]]) c.box(s > 0 ? x - d : x - 1, y, a, s > 0 ? x + 1 : x + d, y + 0.7, b, sandstone, 1.8, (s > 0 ? 'x-' : 'x+') + 'y+y-z-z+')
    for (const [a, b] of s > 0 ? [[-C.x, -ch - 1.5], [ch + 1.5, C.x]] : [[-C.x, C.x]]) c.box(a, y, s > 0 ? C.z - d : -C.z - 1, b, y + 0.7, s > 0 ? C.z + 1 : -C.z + d, sandstone, 1.8, (s > 0 ? 'z-' : 'z+') + 'y+y-x-x+')
  }
  for (const s of [-1, 1]) for (let z = -36; z <= 36; z += 8) if (Math.abs(z - N.zc) > 5.6) c.box(s > 0 ? C.x - 0.5 : -C.x - 1, 8, z - 0.55, s > 0 ? C.x + 1 : -C.x + 0.5, 13, z + 0.55, sandstone, 1.6, (s > 0 ? 'x-' : 'x+') + 'z-z+')
  for (let x = -30; x <= 30; x += 7.5) if (Math.abs(x) > 6) c.box(x - 0.55, 0, -C.z - 1, x + 0.55, 13, -C.z + 0.6, sandstone, 1.6, 'z+x-x+')
  // THE PALACE. Ground floor: cusped arcades closing the cloister bays; above them two storeys of balconies; chhatris on the skyline
  for (const s of [-1, 1]) {
    const xs = s * (C.x - 5.45), col = P.CLOISTER.filter(([x]) => Math.sign(x) === s).map(([, z]) => z).sort((a, b) => a - b)
    for (let k = 0; k < col.length - 1; k++) { const g = col[k + 1] - col[k]; if (g > 7) continue; cusp(c, [xs, 0, (col[k] + col[k + 1]) / 2], [0, s > 0 ? 1 : -1].map((v) => v), [-s, 0], g - 0.9, 6.2, g - 1.9, 3.1, 0.5, sandstone, { y0: 3.0 }) }
    for (let z = -32; z <= 32; z += 8) if (Math.abs(z - N.zc) > 7) { cusp(c, [s * (C.x - 0.45), 8.1, z], [0, s], [-s, 0], 6.9, 4.9, 4.6, 1.9, 1.6, sandstone, { foils: 9 }) }
    for (let z = -32; z <= 32; z += 8) if (Math.abs(z - N.zc) > 7) jharokha(c, [s * (C.x - 0.1), 15.6, z], [0, s], [-s, 0], 1.5, sandstone)
    for (let z = -36; z <= 36; z += 8) jharokha(c, [s * (C.x - 0.1), 23.4, z], [0, s], [-s, 0], 1.15, sandstone)
    for (let z = -36; z <= 36; z += 12) chhatri(c, s * (C.x + 2.6), H(s * (C.x + 2.6), z) - 0.4, z, 1.7, sandstone)
    for (const z of [-C.z - 2.8, C.z + 2.8]) chhatri(c, s * (C.x + 2.8), H(s * (C.x + 2.8), z) - 0.5, z, 3.1, sandstone, marble, 8)
  }
  for (let x = -26.25; x <= 26.25; x += 7.5) if (Math.abs(x) > 7.6) { cusp(c, [x, 0, -C.z + 0.55], [1, 0], [0, 1], 6.3, 7.4, 4.4, 3.6, 1.6, sandstone, { foils: 9 }); jharokha(c, [x, 15.6, -C.z + 0.1], [1, 0], [0, 1], 1.5, sandstone); jharokha(c, [x, 23.4, -C.z + 0.1], [1, 0], [0, 1], 1.15, sandstone) }
  for (let x = -28; x <= 28; x += 8) if (Math.abs(x) > 5) { if (x !== -12 && x !== -20) cusp(c, [x, 0, C.z - 0.45], [-1, 0], [0, -1], 7, 7.4, 4.6, 3.6, 1.6, sandstone, { foils: 9 }); jharokha(c, [x, 15.6, C.z - 0.1], [-1, 0], [0, -1], 1.5, sandstone); jharokha(c, [x, 23.4, C.z - 0.1], [-1, 0], [0, -1], 1.15, sandstone) }
  for (let x = -24; x <= 24; x += 12) { chhatri(c, x, H(x, -C.z - 2.6) - 0.4, -C.z - 2.6, 1.7, sandstone); if (x < -6) chhatri(c, x, H(x, C.z + 2.6) - 0.4, C.z + 2.6, 1.7, sandstone) }
  // the map wall: two slabs of white marble under one eave, and India raised in red stone on the greater
  { const z = C.z, slab = (p) => { const l = p.x - p.w / 2, r = p.x + p.w / 2, b = p.bottom, t = b + p.h; c.box(l - 0.03, b - 0.03, p.z + 0.02, r + 0.03, t + 0.03, z + 0.3, marble, 0.8, 'x-x+z-y+y-')
      for (const [x0, y0, x1, y1] of [[l - 0.16, b - 0.16, r + 0.16, b], [l - 0.16, t, r + 0.16, t + 0.16], [l - 0.16, b, l, t], [r, b, r + 0.16, t]]) c.box(x0, y0, p.z - 0.09, x1, y1, z + 0.3, sandstone, 0.5, 'x-x+y-y+z-'); for (const [x0, y0, x1, y1] of [[l, b, r, b + 0.03], [l, t - 0.03, r, t], [l, b, l + 0.03, t], [r - 0.03, b, r, t]]) c.box(x0, y0, p.z - 0.03, x1, y1, p.z + 0.03, gold, 0.8, 'x-x+y-y+z-') }
    slab(MAP); slab(PARTNERS)
    for (const x of [-23.4, -12.5, -8.6]) { c.box(x - 0.42, 0, z - 0.6, x + 0.42, 7, z + 0.3, sandstone, 0.6, 'x-x+z-'); corbel(c, [x, 7, z - 0.55], [-1, 0], [0, -1], 0.36, 0.95, 0.8, sandstone) }
    c.box(-24.1, 7, z - 1.45, -7.9, 7.28, z + 0.3, sandstone, 0.7, 'x-x+y-y+z-'); for (let x = -23.7; x < -8; x += 0.78) if (![-23.4, -12.5, -8.6].some((q) => Math.abs(q - x) < 0.5)) corbel(c, [x, 7, z - 0.05], [-1, 0], [0, -1], 0.13, 0.6, 0.9, sandstone); c.box(-23.9, 0, z - 0.5, -8.1, 0.4, z + 0.3, granite, 0.6, 'x-x+y+z-')
    const side = (ring, hole) => { for (let i = 0; i < ring.length - 1; i++) { const a = project(...ring[i]), b = project(...ring[i + 1]); c.quad(onWall(...a, -0.01), onWall(...b, -0.01), onWall(...b, MAP.relief), onWall(...a, MAP.relief), sandstone, hole) } }
    for (const [outer, ...inner] of indiaRings()) { const flat = (r) => r.slice(0, -1).map((p) => new Vector2(...project(...p))), turn = (r, ccw) => (ShapeUtils.isClockWise(flat(r)) === ccw ? [...r].reverse() : r), o = turn(outer, true), h = inner.map((r) => turn(r, false)), pts = [...flat(o), ...h.flatMap(flat)], base = c.verts
      for (const p of pts) { c.p.push(...onWall(p.x, p.y, MAP.relief)); c.n.push(0, 0, -1); c.m.push(sandstone) } c.trace(); for (const t of ShapeUtils.triangulateShape(flat(o), h.map(flat))) c.i.push(...t.map((i) => base + i)); side(o, false); for (const r of h) side(r, false) }
    for (const p of PLACES) { const [x, y] = project(...p.at), tip = onWall(x, y, MAP.relief + 0.055), n = 12, at = (k) => { const a = (k / n) * Math.PI * 2; return onWall(x + Math.cos(a) * 0.042, y + Math.sin(a) * 0.042, MAP.relief - 0.002) }; for (let k = 0; k < n; k++) c.quad(at(k), at(k + 1), tip, tip, gold) } }
  // two bowls that take the thin falls
  for (const f of P.COURT_FALLS) { c.lathe(f.x, f.z, [[f.r + 0.3, 0], [f.r + 0.3, 0.12], [f.r + 0.1, 0.2], [f.r - 0.1, 0.5], [f.r + 0.12, 0.62], [f.r + 0.12, 0.74], [f.r - 0.08, 0.76], [f.r - 0.16, 0.6], [f.r - 0.3, 0.25], [0, 0.2]], 40, granite, { rad: (a) => 1 + 0.02 * Math.cos(a * 16) }); c.box(f.x - 0.8, C.wall - 1.1, -C.z + 0.1, f.x + 0.8, C.wall - 0.7, -C.z + 1.0, sandstone, 0.5, 'x-x+y+z+y-') }
  // bracket courses under every ledge, blind niches between the balconies, a battlement of pointed merlons
  for (const [o, T, F, half, gap] of [[[C.x, 0], [0, 1], [-1, 0], C.z, (q, y) => y < 20 && Math.abs(q - N.zc) < w + 1.2], [[-C.x, 0], [0, -1], [1, 0], C.z, () => false], [[0, -C.z], [1, 0], [0, 1], C.x, (q, y) => y < 21 && Math.abs(q) < 6], [[0, C.z], [-1, 0], [0, -1], C.x, (q) => Math.abs(q) < ch + 1.6]]) {
    const at = (q, y, d) => [o[0] + T[0] * q + F[0] * d, y, o[1] + T[1] * q + F[1] * d], n = Math.floor((2 * half) / 1.35)
    for (let k = 0; k <= n; k++) { const q = -half + 0.4 + (k * (2 * half - 0.8)) / n, zq = T[0] ? q * T[0] : q * T[1]; for (const [y, d] of [[13, 0.62], [21, 0.5], [29, 0.42]]) if (!gap(zq, y)) corbel(c, at(q, y, -0.05), T, F, 0.2, 0.95, d, sandstone) }
    const m = Math.floor((2 * half) / 1.5); for (let k = 0; k <= m; k++) { const q = -half + 0.7 + (k * (2 * half - 1.4)) / m, p = at(q, 0, -0.35), zq = T[0] ? q * T[0] : q * T[1]; if (gap(zq, 40) || (o[1] > 0 && !o[0] && at(q, 0, 0)[0] > P.RIM.x0 - 1 && at(q, 0, 0)[0] < P.RIM.x1 + 1)) continue; merlon(c, [p[0], H(at(q, 0, -0.6)[0], at(q, 0, -0.6)[2]) - 0.35, p[2]], T, F, 1.12, 2.0, 0.55, sandstone) }
    for (let q = -half + 4; q <= half - 4 + 0.01; q += 4) { const zq = T[0] ? q * T[0] : q * T[1]; if (gap(zq, 14) || gap(zq, 21.5)) continue; if (T[1] ? Math.abs((((zq % 8) + 8) % 8) - 4) < 0.5 : false) { cusp(c, at(q, 13.9, 0.22), T, F, 2.2, 5.8, 1.5, 3.7, 0.5, sandstone, { foils: 7 }); } if (T[1] && Math.abs(((zq % 8) + 8) % 8) < 0.5) cusp(c, at(q, 22, 0.2), T, F, 2.6, 6.2, 1.8, 4, 0.5, sandstone, { foils: 7 }) }
  }
  cusp(c, [0, 10.8, -C.z + 1.0], [1, 0], [0, 1], 9.5, 8.6, 6.6, 3.4, 2.2, sandstone, { foils: 11 }); jharokha(c, [0, 20.6, -C.z + 0.1], [1, 0], [0, 1], 2.2, sandstone)
  P.lampsIn('court').forEach((l) => lamp(c, l))
  // inlaid border round the water, and a carpet of it from the cleft to the bridge
  // the great north portal: two giant pillars and a stepped lintel
  for (const s of [-1, 1]) pillar(c, s * 3.1, -C.z + 1.2, 8, 0.75, sandstone, 0.9)
  for (const [k, y] of [8, 9, 10].entries()) c.box(-6.6 + k * 0.9, y, -C.z - 1, 6.6 - k * 0.9, y + 0.8, -C.z + 1.9 - k * 0.45, sandstone, 1, 'z+x-x+y+y-')
  tunnel(c, -5, 5, 0, 8, P.HALL.z0, -C.z, 'z', sandstone)
  tunnel(c, N.zc - 2, N.zc + 2, 0, 5, C.x, N.x0, 'x', sandstone)
  tunnel(c, G.zc - 3, G.zc + 3, 0, 7, G.x0, -C.x, 'x', marble)
  tunnel(c, D.zc - D.door, D.zc + D.door, 0, D.doorH, C.x, D.x0, 'x', sandstone); tunnel(c, D.zc - D.door, D.zc + D.door, 0, D.doorH, -D.x0, -C.x, 'x', sandstone)
  for (const s of [-1, 1]) for (const [x, f] of [[C.x + 0.3, -s], [D.x0 - 0.3, s]]) cusp(c, [s * x, 0, D.zc], [0, -f], [f, 0], 2 * D.door, D.doorH, 3.1, 2.4, 0.5, sandstone, { foils: 9, both: true })

  // the older doors to the White Gallery and the Nave wear the same arch, stone to the court and the room's own stone within
  for (const [x, f, m] of [[-C.x - 0.3, 1, sandstone], [G.x0 + 0.3, -1, marble]]) cusp(c, [x, 0, G.zc], [0, -f], [f, 0], 6, 7, 5.0, 3.9, 0.5, m, { foils: 11, both: true })
  for (const [x, f] of [[C.x + 0.3, -1], [N.x0 - 0.3, 1]]) cusp(c, [x, 0, N.zc], [0, -f], [f, 0], 4, 5, 3.2, 2.6, 0.5, sandstone, { foils: 9, both: true })

  // THE MONOLITH
  const pl = ratha(M.half), front = pl.findIndex((a, i) => { const b = pl[(i + 1) % pl.length]; return a[1] > M.half * 0.99 && b[1] > M.half * 0.99 })
  const body = [[1, 0], [1, 0.9], [0.965, 1.15], [0.965, 1.5], [0.94, 1.75], [0.94, 5.9], [1.0, 6.4], [1.03, 6.9], [1.0, 7.3]]
  c.poly(0, M.z, pl, body, sandstone, 0.9, { skipEdge: (e) => e === front })
  const fx = M.half * 0.36
  c.plane([-fx, 0, M.z + M.half], [2 * fx, 0, 0], [0, 7.3, 0], sandstone, 0.6, { holes: [[fx - M.doorW, 0, fx + M.doorW, M.doorH]] })
  // the porch stands proud of the mouldings beside it, so it has cheeks; and a ledge closes the base under the first tier
  { const zf = M.z + M.half, zb = M.z + M.half * 0.8; c.plane([fx, 0, zf], [0, 0, zb - zf], [0, 7.3, 0], sandstone, 0.6); c.plane([-fx, 0, zb], [0, 0, zf - zb], [0, 7.3, 0], sandstone, 0.6) }
  c.poly(0, M.z, pl, [[1.0, 7.3], [0.9, 7.3]], sandstone, 0.9)
  for (const [k, d] of [0.28, 0.16].entries()) { const o = M.doorW + 0.35 + k * 0.45; for (const s of [-1, 1]) c.box(s * o - 0.2, 0, M.z + M.half, s * o + 0.2, M.doorH + 0.35 + k * 0.5, M.z + M.half + d, sandstone, 0.6, 'x-x+z+y+'); c.box(-o - 0.2, M.doorH + 0.1 + k * 0.5, M.z + M.half, o + 0.2, M.doorH + 0.5 + k * 0.5, M.z + M.half + d + 0.05, sandstone, 0.6, 'x-x+z+y+y-') }
  let y = 7.3, n = 12
  for (let k = 0; k < n; k++) {
    const t = k / (n - 1), s = 0.97 * Math.pow(1 - t * 0.86, 0.72), hh = 2.35 - 1.15 * t, s1 = 0.97 * Math.pow(1 - ((k + 1) / (n - 1)) * 0.86, 0.72)
    const nx = k === n - 1 ? 0.16 : s1
    c.poly(0, M.z, pl, [[s, y], [s, y + hh * 0.42], [s * 1.035, y + hh * 0.5], [s * 1.045, y + hh * 0.62], [s * 0.95, y + hh * 0.72], [s * 0.93, y + hh], [Math.min(nx, s * 0.93), y + hh]], sandstone, 1.0)
    if (k < 9) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) shrine(c, a * s * M.half * 0.72, y + hh * 0.72, M.z + b * s * M.half * 0.72, s * 0.95, hh * 0.95)
    if (k < 10) for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) arch(c, a, b, s * M.half * 1.0, y + hh * 0.05, M.z, s * 1.6, hh)
    y += hh
  }
  const am = (a) => 1 + 0.06 * Math.cos(a * 32)
  c.lathe(0, M.z, [[1.0, y], [1.0, y + 0.5], [1.9, y + 0.75], [2.25, y + 1.2], [1.9, y + 1.65], [0.9, y + 1.85], [0.9, y + 2.0]], 128, sandstone, { rad: am })
  c.lathe(0, M.z, [[0.5, y + 2.0], [0.95, y + 2.4], [0.8, y + 2.9], [0.3, y + 3.1], [0.45, y + 3.35], [0.02, y + 4.3]], 24, gold)
  Z.towerTop = y + 4.3

  const s = Z.sanctum, a = M.cella
  s.plane([-a, 0, M.z + a], [2 * a, 0, 0], [0, 0, -2 * a], granite, 0.35)
  s.plane([-a, M.cellaH, M.z - a], [2 * a, 0, 0], [0, 0, 2 * a], basalt, 0.5)
  s.plane([a, 0, M.z + a], [-2 * a, 0, 0], [0, M.cellaH, 0], basalt, 0.4, { holes: [[a - M.doorW, 0, a + M.doorW, M.doorH]] })
  s.plane([-a, 0, M.z - a], [2 * a, 0, 0], [0, M.cellaH, 0], basalt, 0.35)
  s.plane([a, 0, M.z - a], [0, 0, 2 * a], [0, M.cellaH, 0], basalt, 0.4)
  s.plane([-a, 0, M.z + a], [0, 0, -2 * a], [0, M.cellaH, 0], basalt, 0.4)
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pillar(s, x * (a - 0.45), M.z + z * (a - 0.45), M.cellaH, 0.3, basalt, 0.5)
  lotus(s, 0, M.cellaH, M.z, 2.2, basalt); lamp(s, P.LAMPS[0]); for (const k of []) s.box(-a + 0.0 + k * 0.5, M.cellaH - 0.35 - 0.0, M.z - a, -a + 0.35 + k * 0.5, M.cellaH, M.z + a, basalt, 0.8, 'x+y-')
  tunnel(s, -M.doorW, M.doorW, 0, M.doorH, M.z + a, M.z + M.half, 'z', basalt, 0.4)
}
