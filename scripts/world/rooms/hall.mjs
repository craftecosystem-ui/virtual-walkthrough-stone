/** The Hall of Pillars. */
import * as P from '../../../src/stone/world/plan.ts'
import { proud, STANDING, TILE, turned } from '../pillar.mjs'
import { cusp, funnel, lattice, tunnel } from '../kit/arches.mjs'
import { lamp, plainPillar } from '../kit/pillars.mjs'
import { inlay, limestone, paving, sandstone } from '../kit/stone.mjs'
import { norm, quarry } from '../kit/vec.mjs'

const H = P.mountainY
export function carve(Z) {
  const c = Z.hall.mapped(), h = P.HALL, L = h.z0 - h.z1, soft = 0.025
  /** Half the width and the height of the way out at one end, as the plan has it. */
  const way = (z) => { const e = P.LAYOUT.doors.flatMap((d) => [[d.a, d.p, d], [d.b, d.q, d]]).filter(([id]) => id === 'hall').sort((a, b) => Math.abs(a[1][1] - z) - Math.abs(b[1][1] - z))[0][2]; return [e.w / 2, e.h] }, [nw, nh] = way(h.z0), [sw, sh] = way(h.z1)
  /** A line of [out, up] points with its corners worn round: [out, up, and the way the stone faces]. The stone lies to the left of the line's way. */
  const worn = (pts, r = soft) => { const out = []; for (let k = 0; k < pts.length; k++) { const p = pts[k], a = pts[k - 1], b = pts[k + 1], d = (q, w) => { const x = w[0] - q[0], y = w[1] - q[1], l = Math.hypot(x, y); return [x / l, y / l, l] }, D = a && d(a, p), E = b && d(p, b), n1 = D && [D[1], -D[0]], n2 = E && [E[1], -E[0]]; if (!D) { out.push([...p, ...n2]); continue } if (!E) { out.push([...p, ...n1]); continue }
    const turn = Math.atan2(D[0] * E[1] - D[1] * E[0], D[0] * E[0] + D[1] * E[1]), q = Math.min(r * Math.tan(Math.abs(turn) / 2), D[2] * 0.45, E[2] * 0.45), rr = q / Math.tan(Math.abs(turn) / 2); for (const t of [0, 0.33, 0.67, 1]) { let n = [n1[0] * (1 - t) + n2[0] * t, n1[1] * (1 - t) + n2[1] * t]; const l = Math.hypot(...n); n = [n[0] / l, n[1] / l]; const s = Math.sign(turn), cx = p[0] - D[0] * q - n1[0] * rr * s, cy = p[1] - D[1] * q - n1[1] * rr * s; out.push([cx + n[0] * rr * s, cy + n[1] * rr * s, ...n]) } } return out }
  /** Draws such a line along the hall. o: start; T: which way it runs; A, B: what `out` and `up` mean here. `cut` = [from up, to up, sheet]: carved between. */
  const run = (o, T, A, B, long, line, step = 1.2, mat = sandstone, cut = null) => { const n = Math.max(1, Math.round(long / step)), at = (u, q) => [0, 1, 2].map((k) => o[k] + T[k] * long * u + A[k] * q[0] + B[k] * q[1]); c.patch((u, _, __, j) => at(u, line[j]), n, line.length - 1, mat, { normal: (_, j) => norm([0, 1, 2].map((k) => A[k] * line[j][2] + B[k] * line[j][3])), orn: cut ? (i, j) => { const y = line[j][1], tall = cut[1] - cut[0], N = [0, 1, 2].map((k) => A[k] * line[j][2] + B[k] * line[j][3]), U = [N[1] * T[2] - N[2] * T[1], N[2] * T[0] - N[0] * T[2], N[0] * T[1] - N[1] * T[0]]; return [((i / n) * long) / (TILE[cut[2]][0] * (tall / TILE[cut[2]][1])), Math.max(-0.9, Math.min(1.9, (y - cut[0]) / tall)), cut[2], U[0] * B[0] + U[1] * B[1] + U[2] * B[2] < 0 ? -1 : 1] } : null }) }
  const X = [1, 0, 0], Y = [0, 1, 0], Zz = [0, 0, 1], minus = (v) => v.map((x) => -x)
  for (const [a, b, m] of [[-h.x, -2.1, paving], [-2.1, 2.1, inlay], [2.1, h.x, paving]]) c.plane([a, 0, h.z0], [b - a, 0, 0], [0, 0, -L], m, 1.5)
  c.plane([-h.x, h.h, h.z1], [2 * h.x, 0, 0], [0, 0, L], sandstone, 1.5, { holes: h.wells.map(([x, z]) => [x + h.x - h.wellHalf, z - h.z1 - h.wellHalf, x + h.x + h.wellHalf, z - h.z1 + h.wellHalf]) })
  for (const [x, z] of h.wells) { funnel(c, x, z, h.wellHalf, h.wellHalf, 3.2, 3.2, h.h, H, sandstone); for (const [T, A] of [[X, Zz], [minus(X), minus(Zz)], [Zz, minus(X)], [minus(Zz), X]]) run([x - T[0] * 1.75 + A[0] * h.wellHalf, h.h, z - T[2] * 1.75 + A[2] * h.wellHalf], T, A, Y, 3.5, worn([[0, 0.12], [0, -0.14], [0.25, -0.14], [0.25, 0.02]], 0.03)) }
  c.plane([h.x, 0, h.z0], [-2 * h.x, 0, 0], [0, h.h, 0], sandstone, 1.2, { holes: [[h.x - nw, 0, h.x + nw, nh]], disp: quarry(0.16) })
  c.plane([-h.x, 0, h.z1], [2 * h.x, 0, 0], [0, h.h, 0], sandstone, 1.2, { holes: [[h.x - sw, 0, h.x + sw, sh]], disp: quarry(0.16) })
  // a foot, a carved band at the height of a raised hand and a cornice run round the walls and stop at the doors and screens
  const FOOT = worn([[0, 0], [0.13, 0], [0.13, 0.30], [0.09, 0.36], [0.09, 0.42], [0.05, 0.47], [-0.02, 0.47]], 0.02).slice(1), BAND = worn([[-0.02, 3.28], [0.055, 3.30], [0.055, 4.02], [-0.02, 4.05]], 0.02), CROWN = worn([[-0.02, 9.42], [0.06, 9.46], [0.06, 9.58], [0.13, 9.66], [0.13, 10.16], [0.2, 10.2], [0.2, 10.32], [-0.02, 10.34]], 0.02)
  const round_ = (from, T, F, gaps, long) => { for (const [line, y0, y1, cut] of [[FOOT, 0, 0.47, null], [BAND, 3.28, 4.05, [3.32, 4.0, 7]], [CROWN, 9.4, 10.4, [9.68, 10.14, 7]]]) { let a = 0; for (const [g0, g1, b0, b1] of [...gaps, [long, long, 0, 99]]) { if (y1 < b0 || y0 > b1) continue; if (g0 - a > 0.05) run([from[0] + T[0] * a, 0, from[2] + T[2] * a], T, F, Y, g0 - a, line, 1.5, sandstone, cut); a = g1 } } }
  round_([h.x, 0, h.z0], minus(X), minus(Zz), [[h.x - nw - 0.75, h.x + nw + 0.75, 0, nh + 0.8]], 2 * h.x); round_([-h.x, 0, h.z1], X, Zz, [[h.x - sw - 0.75, h.x + sw + 0.75, 0, sh + 0.8]], 2 * h.x)
  // the doors' own frames: jambs and a carved lintel, a hand's breadth proud
  for (const [w, y, z, F] of [[nw, nh, h.z0, minus(Zz)], [sw, sh, h.z1, Zz]]) { const J = worn([[-0.05, 0.0], [0.17, 0.0], [0.17, 0.52], [0.12, 0.56], [0.12, 0.74], [-0.02, 0.76]], 0.022); for (const s of [-1, 1]) run([s * w, 0, z], Y, F, [s, 0, 0], y + 0.76, J, 1.2); run([-w, y, z], X, F, Y, 2 * w, J, 1.2, sandstone, [0.03, 0.5, 7]) }
  const J = P.JALI
  for (const s of [-1, 1]) {
    const hol = J.z.map((z) => (s > 0 ? [z - J.half - h.z1, J.y0, z + J.half - h.z1, J.y1] : [h.z0 - z - J.half, J.y0, h.z0 - z + J.half, J.y1]))
    c.plane([s * h.x, 0, s > 0 ? h.z1 : h.z0], [0, 0, s * L], [0, h.h, 0], sandstone, 1.0, { holes: hol, disp: quarry(0.16) })
    { const T = s > 0 ? Zz : minus(Zz), e = J.half + 0.42, g = J.z.map((z) => (s > 0 ? z - h.z1 : h.z0 - z)).sort((a, b) => a - b).map((m) => [m - e, m + e, J.y0 - 0.42, J.y1 + 0.42]); round_([s * h.x, 0, s > 0 ? h.z1 : h.z0], T, [-s, 0, 0], g, L) }
    for (const z of J.z) {
      const x0 = s > 0 ? h.x : -h.x - 0.8, x1 = s > 0 ? h.x + 0.8 : -h.x
      c.plane([x0, J.y0, z + J.half], [0.8, 0, 0], [0, 0, -2 * J.half], sandstone, 0.6); c.plane([x0, J.y1, z - J.half], [0.8, 0, 0], [0, 0, 2 * J.half], sandstone, 0.6)
      c.plane([x0, J.y0, z - J.half], [0.8, 0, 0], [0, J.y1 - J.y0, 0], sandstone, 0.7); c.plane([x1, J.y0, z + J.half], [-0.8, 0, 0], [0, J.y1 - J.y0, 0], sandstone, 0.7)
      lattice(c, s * (h.x + 0.35), z, J, s)
      // a frame of three steps, its edges rubbed
      const F = [-s, 0, 0], K = worn([[-0.1, 0], [0.2, 0], [0.2, 0.2], [0.15, 0.24], [0.15, 0.33], [0.09, 0.4], [-0.02, 0.42]], 0.02), T = J.y1 - J.y0
      for (const q of [-1, 1]) run([s * h.x, J.y0 - 0.42, z + q * J.half], Y, F, [0, 0, q], T + 0.84, K, 1.0)
      run([s * h.x, J.y1, z - J.half], Zz, F, Y, 2 * J.half, K, 1.0); run([s * h.x, J.y0, z - J.half], Zz, F, minus(Y), 2 * J.half, K, 1.0)
    }
  }
  // beams: a stepped belly, the carved band along both sides
  const BEAM = worn([[0.55, 1], [0.55, 0.26], [0.5, 0.21], [0.5, 0.08], [0.44, 0.02], [-0.44, 0.02], [-0.5, 0.08], [-0.5, 0.21], [-0.55, 0.26], [-0.55, 1]].map(([a, b]) => [a, b - 0.0]).reverse(), 0.022)
  for (let j = 0; j < 8; j++) run([-h.x, h.h - 0.82, h.z0 - 6 - j * h.pitch], X, Zz, Y, 2 * h.x, BEAM, 2, sandstone, [0.28, 0.8, 7])
  // the ceiling between them: a lotus in every bay that no light well opens
  for (let i = -4; i <= 4; i++) for (let j = 0; j < 9; j++) { const x = i * h.pitch, z = h.z0 - 3 - j * h.pitch; if (h.wells.some(([a, b]) => Math.hypot(a - x, b - z) < 3.6) || z < h.z1 + 1) continue; const n = 26, w = Math.min(4.4, i === 0 ? 4.4 : 4.4, Math.abs(i) === 4 ? 4.4 : 9), d = 4.6; c.patch((u, v, a, b) => { const e = a === 0 || b === 0 || a === n || b === n; return [x + (u - 0.5) * w, e ? h.h + 0.01 : h.h - 0.07 - proud(6, u, v, 0.16) * 1.25, z + (v - 0.5) * d] }, n, n, sandstone, { normal: () => [0, -1, 0], orn: (a, b) => (a === 0 || b === 0 || a === n || b === n ? [a / n, b / n, 6] : [a / n, b / n, 6]) }) }
  for (const s of [-1, 1]) for (let j = 0; j < 7; j++) { const z0 = h.z0 - 6 - j * h.pitch; cusp(c, [s * 3, 0, z0 - h.pitch / 2], [0, s], [-s, 0], h.pitch - 1.9, h.h - 0.8, h.pitch - 2.3, 6.4, 0.45, sandstone, { foils: 9, y0: 6.3, rim: sandstone }); cusp(c, [s * 3 + s * 0.45, 0, z0 - h.pitch / 2], [0, -s], [s, 0], h.pitch - 1.9, h.h - 0.8, h.pitch - 2.3, 6.4, 0.45, sandstone, { foils: 9, y0: 6.3, rim: sandstone }) }
  P.lampsIn('hall').forEach((l) => lamp(c, l))
  tunnel(c, -sw, sw, 0, sh, P.WELL.zc + P.WELL.half, h.z1, 'z', limestone)
  // the pillars, plain: what walking, shadows and the photograph need of them (the ones that are seen are drawn from pillar.mjs)
  const q = Z.pillars.mapped(), one = plainPillar; for (const [x, z, t] of STANDING) { const b = q.verts, id = q.map.charts.push(null) - 1; for (let v = 0; v < one.p.length; v += 3) { const [a, d] = turned(one.p[v], one.p[v + 2], t), [e, f] = turned(one.n[v], one.n[v + 2], t), [g, k] = turned(one.tan[v], one.tan[v + 2], t); q.p.push(a + x, one.p[v + 1], d + z); q.n.push(e, one.n[v + 1], f); q.m.push(sandstone); q.map.of.push(id); q.map.uv.push(one.uv[(v / 3) * 2], one.uv[(v / 3) * 2 + 1]); q.map.tan.push(g, 0, k); q.map.orn.push(0, 0, -1, 1) } for (const i of one.i) q.i.push(i + b) }
}
