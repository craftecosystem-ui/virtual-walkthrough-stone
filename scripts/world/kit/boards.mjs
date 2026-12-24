/** The boards of white marble, which has no joints drawn on it, beside the doors and stairs that carry a room's name (src/stone/world/signs.ts): held out before the wall's own carving, or standing on the floor where there is no wall. The letters are the engine's. */
import { BOARD, SIGNS } from '../../../src/stone/world/signs.ts'
import { marble } from './stone.mjs'

export function boards(Z, plain) {
  for (const s of SIGNS) {
    const zone = s.zone === 'rim' ? 'terrain' : s.zone, c = Z[zone]; if (plain.has(zone) || !c?.verts) continue
    const a = (s.yaw * Math.PI) / 180, R = [-Math.cos(a), -Math.sin(a)], F = [Math.sin(a), -Math.cos(a)], at = (q, y, d) => [s.x + R[0] * q + F[0] * d, s.y + y, s.z + R[1] * q + F[1] * d], W = BOARD.w / 2, T = BOARD.h / 2, foot = s.post ? BOARD.foot : -T
    // from the back over the edge and its small round to the sunk field: each a rectangle, `o` within the outline, at a depth
    const line = [[0.06, -0.05], [0, -0.045], [0, -0.012], [0.01, 0], [0.034, 0], [0.042, -BOARD.sunk]], ring = (i, [o, d]) => { const x = [-W + o, W - o, W - o, -W + o, -W + o][i], y = [foot + o, foot + o, T - o, T - o, foot + o][i]; return at(x, y, s.proud + d) }
    c.patch((_, __, i, j) => ring(i, line[j]), 4, line.length - 1, marble, { flat: true })
    const [o, d] = line.at(-1), D = s.proud + d; c.quad(at(-W + o, foot + o, D), at(W - o, foot + o, D), at(W - o, T - o, D), at(-W + o, T - o, D), marble)
    const [b, e] = line[0], B = s.proud + e; c.quad(at(W - b, foot + b, B), at(-W + b, foot + b, B), at(-W + b, T - b, B), at(W - b, T - b, B), marble)
    // two pegs hold it to the wall
    if (!s.post) for (const q of [-W * 0.72, W * 0.72]) c.patch((u, v) => { const t = u * Math.PI * 2; return at(q + Math.cos(t) * 0.028, Math.sin(t) * 0.028, B + 0.01 - v * (s.proud + 0.45)) }, 8, 1, marble)
  }
}
