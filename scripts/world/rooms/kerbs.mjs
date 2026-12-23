/** Kerbs of rough blocks round the openings the light falls through, laid along the slope: they keep the rain out, and from the air one sees where the rooms are. */
import * as P from '../../../src/stone/world/plan.ts'
import { kerb } from '../kit/light.mjs'

const RAD = Math.PI / 180
export function carve(Z) {
  const c = Z.terrain, H = P.mountainY, S = P.STAR, A = P.ANTE, F = P.FRIEZE, turned = ([x, z], e, a) => { const n = [Math.sin(a), -Math.cos(a)], t = [-n[1], n[0]]; return [[-e, -e], [e, -e], [e, e], [-e, e]].map(([u, v]) => [x + t[0] * u + n[0] * v, z + t[1] * u + n[1] * v]) }
  for (const [x, z] of P.HALL.wells) kerb(c, turned([x, z], P.HALL.wellHalf, Math.atan2(x - P.CH[0], P.CH[1] - z)), H)
  const mid = (F.r0 + F.r1) / 2, bay = (F.a1 - F.a0) / F.bays, off = F.sky.rib / 2 / mid / RAD, on = (a) => [F.c[0] + mid * Math.sin(a * RAD), F.c[1] - mid * Math.cos(a * RAD)]
  for (let b = 0; b < F.bays; b++) { const p = on(F.a0 + b * bay + off), q = on(F.a0 + (b + 1) * bay - off), l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(-(q[1] - p[1]) / l) * F.sky.half, ((q[0] - p[0]) / l) * F.sky.half]; kerb(c, [[p[0] - n[0], p[1] - n[1]], [q[0] - n[0], q[1] - n[1]], [q[0] + n[0], q[1] + n[1]], [p[0] + n[0], p[1] + n[1]]], H, { wide: 0.5 }) }
  { const [w, e, n, s] = S.sky; kerb(c, [[S.x - w, S.zc - n], [S.x + e, S.zc - n], [S.x + e, S.zc + s], [S.x - w, S.zc + s]], H) }
  kerb(c, [...Array(12)].map((_, k) => { const a = (k * Math.PI) / 6; return [A.c[0] + A.mouth * Math.sin(a), A.c[1] - A.mouth * Math.cos(a)] }), H)
}
