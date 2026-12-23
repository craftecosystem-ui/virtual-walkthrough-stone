/** The Nave. */
import * as P from '../../../src/stone/world/plan.ts'
import { lamp } from '../kit/pillars.mjs'
import { basalt, gold, granite, limestone } from '../kit/stone.mjs'
import { quarry } from '../kit/vec.mjs'

export function carve(Z) {
  const c = Z.nave, n = P.NAVE, L = n.x1 - n.x0, ax = n.x1 - n.col, ya = 7.2
  c.plane([n.x0, 0, n.zc + n.half], [L, 0, 0], [0, 0, -2 * n.half], granite, 0.6)
  for (const s of [-1, 1]) {
    c.plane([s > 0 ? n.x1 : n.x0, 0, n.zc + s * n.half], [-s * L, 0, 0], [0, ya, 0], basalt, 0.9, { disp: quarry(0.25) })
    const z0 = s > 0 ? n.zc + n.col : n.zc - n.half
    c.plane([n.x0, ya, z0], [L, 0, 0], [0, 0, n.half - n.col], basalt, 1.1)
    c.plane([s > 0 ? ax : n.x0, ya, n.zc + s * n.col], [-s * (ax - n.x0), 0, 0], [0, n.spring - ya, 0], basalt, 0.7)
    c.box(n.x0, n.spring - 0.25, s > 0 ? n.zc + n.col - 0.25 : n.zc - n.col, ax, n.spring, s > 0 ? n.zc + n.col : n.zc - n.col + 0.25, basalt, 1.2, (s > 0 ? 'z-' : 'z+') + 'y-y+')
  }
  const vault = (r, x, u) => [x, n.spring + Math.sin(u * Math.PI) * r, n.zc - Math.cos(u * Math.PI) * r]
  c.patch((u, v) => vault(n.col, n.x0 + (ax - n.x0) * v, u), 26, 70, basalt, { flip: true })
  for (let x = n.x0 + 0.9; x < ax; x += 1.85) { const r1 = n.col - 0.32, w = 0.13
    c.patch((u, v) => vault(r1, x - w + 2 * w * v, u), 22, 1, basalt, { flip: true }); c.patch((u, v) => vault(r1 + 0.4 * v, x - w, u), 22, 1, basalt); c.patch((u, v) => vault(r1 + 0.4 * v, x + w, u), 22, 1, basalt, { flip: true }) }
  P.lampsIn('nave').forEach((l) => lamp(c, l))
  for (const s of [-1, 1]) c.box(n.x0, n.spring - 0.02, s > 0 ? n.zc + n.col - 0.3 : n.zc - n.col, ax, n.spring + 0.05, s > 0 ? n.zc + n.col : n.zc - n.col + 0.3, gold, 1.2, (s > 0 ? 'z-' : 'z+') + 'y-y+')
  // apse: half dome on a half drum
  const ap = (u, yy, r) => [ax + Math.sin(u * Math.PI) * r, yy, n.zc - Math.cos(u * Math.PI) * r]
  c.patch((u, v) => { const e = (v * Math.PI) / 2, p = ap(u, 0, n.col * Math.cos(e)); return [p[0], n.spring + Math.sin(e) * n.col, p[2]] }, 26, 12, basalt)
  c.patch((u, v) => ap(u, ya + (n.spring - ya) * v, n.col), 26, 2, basalt)
  c.patch((u, v) => { const p = ap(u, ya, n.col), q = [Math.min(n.x1, ax + Math.sin(u * Math.PI) * 9), ya, Math.max(n.zc - n.half, Math.min(n.zc + n.half, n.zc - Math.cos(u * Math.PI) * 9))]; return [p[0] + (q[0] - p[0]) * v, ya, p[2] + (q[2] - p[2]) * v] }, 26, 2, basalt, { flip: true })
  c.plane([n.x1, 0, n.zc - n.half], [0, 0, 2 * n.half], [0, ya, 0], basalt, 0.8, { disp: quarry(0.25) })
  // west wall: door and window
  const w = 4.6
  c.plane([n.x0, 0, n.zc + n.half], [0, 0, -2 * n.half], [0, n.windowY + w + 0.4, 0], basalt, 0.8, { holes: [[n.half - 2, 0, n.half + 2, 5], [n.half - w, n.windowY - w, n.half + w, n.windowY + w]] })
  c.patch((u, v) => { const a = u * Math.PI * 2, s = Math.sin(a), k = Math.cos(a), sq = w / Math.max(Math.abs(s), Math.abs(k)), r = n.windowR + (sq - n.windowR) * v; return [n.x0, n.windowY + k * r, n.zc + s * r] }, 64, 5, basalt, { flip: true })
  for (const [x, z] of P.NAVE_COLS) if (Math.hypot(x - P.STUPA.x, z - P.STUPA.z) > 3) {
    c.box(x - 0.6, 0, z - 0.6, x + 0.6, 0.3, z + 0.6, basalt, 0.6)
    c.lathe(x, z, [[0.5, 0.3], [0.62, 0.55], [0.6, 0.85], [0.42, 1.1], [0.4, 1.2]], 16, basalt)
    c.lathe(x, z, [[0.4, 1.2], [0.385, 3], [0.36, 5.1]], 8, basalt, { flat: true, step: 0.5 })
    c.lathe(x, z, [[0.36, 5.1], [0.46, 5.25], [0.62, 5.55], [0.5, 5.85], [0.36, 5.95], [0.36, 6.1]], 16, basalt)
    c.box(x - 0.55, 6.1, z - 0.55, x + 0.55, 6.4, z + 0.55, basalt, 0.15, 'x-x+z-z+y-'); c.box(x - 0.95, 6.4, z - 0.5, x + 0.95, ya, z + 0.5, basalt, 0.27, 'x-x+z-z+y-')
  }
  const S = P.STUPA, r = S.r, dome = [...Array(13)].map((_, k) => { const a = (k / 12) * Math.PI * 0.48; return [Math.cos(a) * r * 0.86, 2.5 + Math.sin(a) * r * 0.95] })
  c.lathe(S.x, S.z, [[r, 0], [r, 0.4], [r * 0.95, 0.5], [r * 0.95, 1.1], [r, 1.2], [r, 1.4], [r * 0.9, 1.5], [r * 0.9, 2.2], [r * 0.95, 2.3], [r * 0.95, 2.5], ...dome], 48, limestone)
  c.box(S.x - 0.5, 4.8, S.z - 0.5, S.x + 0.5, 5.5, S.z + 0.5, limestone, 0.5); c.box(S.x - 0.7, 5.5, S.z - 0.7, S.x + 0.7, 5.7, S.z + 0.7, limestone, 0.5, 'x-x+z-z+y+y-')
  for (const [k, q] of [0.75, 0.55, 0.36].entries()) c.lathe(S.x, S.z, [[0.06, 5.7 + k * 0.5], [q, 6.1 + k * 0.5], [q, 6.16 + k * 0.5], [0.05, 6.25 + k * 0.5]], 24, limestone)
}
