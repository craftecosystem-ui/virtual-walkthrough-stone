/** The White Gallery and its rotunda. */
import * as P from '../../../src/stone/world/plan.ts'
import { cusp, funnel } from '../kit/arches.mjs'
import { lamp } from '../kit/pillars.mjs'
import { gold, inlay, marble } from '../kit/stone.mjs'

const H = P.mountainY
export function carve(Z) {
  const c = Z.marble, g = P.MARBLE, R = g.domeR, xe = g.domeX + Math.sqrt(R * R - g.half * g.half), L = g.x0 - xe, zN = g.zc - g.half, zS = g.zc + g.half
  c.plane([xe, 0, zS], [L, 0, 0], [0, 0, -2 * g.half], inlay, 0.7)
  c.plane([g.x0, 0, zS], [-L, 0, 0], [0, g.h, 0], marble, 0.5); c.plane([xe, 0, zN], [L, 0, 0], [0, g.h, 0], marble, 0.5)
  c.plane([g.x0, 0, zN], [0, 0, 2 * g.half], [0, g.h, 0], marble, 0.8, { holes: [[g.half - 3, 0, g.half + 3, 7]] })
  c.plane([xe, g.h, zN], [L, 0, 0], [0, 0, 2 * g.half], marble, 1, { holes: [[2.5, g.half - g.slot, L - 3, g.half + g.slot]] })
  funnel(c, (xe + 2.5 + g.x0 - 3) / 2, g.zc, (L - 5.5) / 2, g.slot, (L - 5.5) / 2, 3.4, g.h, H, marble)
  for (let i = 0; i <= 7; i++) { const x = g.x0 - 1 - i * 8; if (x - 0.4 < xe) continue; for (const s of [-1, 1]) { const z = s > 0 ? zS : zN
    c.box(x - 0.42, 0, s > 0 ? z - 0.4 : z, x + 0.42, g.h - 1, s > 0 ? z : z + 0.4, marble, 0.9, (s > 0 ? 'z-' : 'z+') + 'x-x+'); c.box(x - 0.6, g.h - 1.5, s > 0 ? z - 0.55 : z, x + 0.6, g.h - 1, s > 0 ? z : z + 0.55, marble, 0.6, (s > 0 ? 'z-' : 'z+') + 'x-x+y-') } }
  for (const s of [-1, 1]) { const z = s > 0 ? zS : zN; c.box(xe, g.h - 1, s > 0 ? z - 0.65 : z, g.x0, g.h - 0.3, s > 0 ? z : z + 0.65, marble, 1, (s > 0 ? 'z-' : 'z+') + 'y-y+'); c.box(xe, 0, s > 0 ? z - 0.12 : z, g.x0, 0.45, s > 0 ? z : z + 0.12, marble, 1, (s > 0 ? 'z-' : 'z+') + 'y+') }
  // a cusped niche with a gilt edge behind every piece
  for (let i = 0; i < 7; i++) { const x = g.x0 - 5 - i * 8; for (const s of [-1, 1]) cusp(c, [x, 0.45, s > 0 ? zS - 0.32 : zN + 0.32], [-s, 0], [0, -s], 7.1, g.h - 1.5, 4.3, 3.7, 0.32, marble, { foils: 9 }) }
  for (const s of [-1, 1]) c.box(xe, g.h - 0.3, s > 0 ? zS - 0.7 : zN, g.x0, g.h - 0.22, s > 0 ? zS : zN + 0.7, gold, 1, (s > 0 ? 'z-' : 'z+') + 'y-')
  P.lampsIn('marble').forEach((l) => lamp(c, l))
  // the rotunda
  const gap = Math.asin(g.half / R), D = g.domeX
  for (let k = 0; k < 7; k++) { const a = Math.PI / 2 + gap + ((k + 0.5) / 7) * (2 * Math.PI - 2 * gap), F = [-Math.sin(a), -Math.cos(a)], T = [-F[1], F[0]].map((v) => -v), q = R * Math.cos(Math.PI / 7 * 0.76) - 0.12; cusp(c, [D + Math.sin(a) * q, 0, g.zc + Math.cos(a) * q], T, F, 4.9, 8.6, 3.5, 4.2, 0.5, marble, { foils: 9 }) }
  c.lathe(D, g.zc, [[R, g.h - 0.25], [R - 0.35, g.h - 0.2], [R - 0.35, g.h], [R, g.h + 0.02]], 72, gold, { flip: true })
  c.lathe(D, g.zc, [...[...Array(17)].map((_, k) => [R, (g.h * k) / 16])], 120, marble, { a0: Math.PI / 2 + gap, a1: Math.PI * 2.5 - gap, flip: true })
  c.patch((u, v) => { const a = u * Math.PI * 2, k = R * v; return [D + Math.sin(a) * k, 0, g.zc + Math.cos(a) * k] }, 72, 14, inlay, { flip: true })
  const cof = 28
  c.patch((u, v, i, j) => { const a = u * Math.PI * 2, e = v * 1.32, inC = i % 4 > 0 && j % 4 > 0 && j < 19 ? 0.28 : 0, k = (R + inC) * Math.cos(e); return [D + Math.sin(a) * k, g.h + (Math.sin(e) * 6.6) + inC * 0.5, g.zc + Math.cos(a) * k] }, cof * 4, 20, marble, { flip: true })
  const r0 = R * Math.cos(1.32), y0 = g.h + Math.sin(1.32) * 6.6
  c.patch((u, v) => { const a = u * Math.PI * 2, x = D + Math.sin(a) * (r0 + v * 0.8), z = g.zc + Math.cos(a) * (r0 + v * 0.8); return [x, y0 + (H(x, z) + 0.2 - y0) * v, z] }, 48, 3, marble)
  c.patch((u, v) => { const t = (u * 2 - 1) * gap, y = v, zz = Math.sin(t) * R, top = g.h; void y; return [D + Math.cos(t) * R, top + 0.0 + v * 0.0, g.zc + zz] }, 2, 1, marble)
}
