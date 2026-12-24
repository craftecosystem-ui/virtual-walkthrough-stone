/** The boards of white marble or pale limestone, which have no joints drawn on them, beside the doors and stairs that carry a room's name (src/stone/world/signs.ts): held out before the wall's own carving, or standing on the floor where there is no wall. The letters are the engine's. */
import { BOARD, SIGNS } from '../../../src/stone/world/signs.ts'
import { limestone, marble as white } from './stone.mjs'

/** Where lamps are the light a white board would be the brightest thing in the room: there it is of a darker stone. */
const DIM = ['nave', 'sanctum', 'hall', 'workshop', 'bazaar', 'frieze', 'star', 'cells', 'ante']
export function boards(Z, plain) {
  for (const s of SIGNS) {
    const marble = DIM.includes(s.zone) ? limestone : white, zone = s.zone === 'rim' ? 'terrain' : s.zone, c = Z[zone]; if (plain.has(zone) || !c?.verts) continue
    const a = (s.yaw * Math.PI) / 180, R = [-Math.cos(a), -Math.sin(a)], F = [Math.sin(a), -Math.cos(a)], at = (q, y, d) => [s.x + R[0] * q + F[0] * d, s.y + y, s.z + R[1] * q + F[1] * d], W = BOARD.w / 2, T = BOARD.h / 2, foot = s.post ? BOARD.foot : -T
    // from the back over the edge and its small round to the sunk field: each a rectangle, `o` within the outline, at a depth
    const line = [[0.06, -0.05], [0, -0.045], [0, -0.012], [0.01, 0], [0.034, 0], [0.042, -BOARD.sunk]], ring = (i, [o, d]) => { const x = [-W + o, W - o, W - o, -W + o, -W + o][i], y = [foot + o, foot + o, T - o, T - o, foot + o][i]; return at(x, y, s.proud + d) }
    c.patch((_, __, i, j) => ring(i, line[j]), 4, line.length - 1, marble, { flat: true })
    const [o, d] = line.at(-1), D = s.proud + d; c.quad(at(-W + o, foot + o, D), at(W - o, foot + o, D), at(W - o, T - o, D), at(-W + o, T - o, D), marble)
    const [b, e] = line[0], B = s.proud + e; if (!s.post) c.quad(at(W - b, foot + b, B), at(-W + b, foot + b, B), at(-W + b, T - b, B), at(W - b, T - b, B), marble)
    // the back of one that stands free is seen too: a raised border, and in the sunk field an open lotus with a stalk and two leaves
    if (s.post) {
      const N = () => [-F[0], 0, -F[1]], top = T - b, low = foot + b, half = W - b, ring2 = [[0, 0], [0.06, 0], [0.068, 0.012]], q = (i, [o, d]) => at([-half + o, half - o, half - o, -half + o, -half + o][i], [low + o, low + o, top - o, top - o, low + o][i], B + d)
      for (let i = 0; i < 4; i++) c.patch((_, __, a, k) => q(i + a, ring2[k]), 1, 2, marble, { normal: N }); const g = half - 0.068, D2 = B + 0.012; c.quad(at(g, low + 0.068, D2), at(-g, low + 0.068, D2), at(-g, top - 0.068, D2), at(g, top - 0.068, D2), marble)
      const m = top - 0.42, h = [0, 0.006, 0.016, 0.02, 0.009, 0.02, 0.026], lobes = (n, r0) => c.patch((u, v, _, k) => { const t = u * Math.PI * 2, r = r0 * v * (0.8 + 0.2 * Math.abs(Math.cos((t * n) / 2)) ** 0.6); return at(Math.sin(t) * r, m + Math.cos(t) * r, D2 - h[6 - k]) }, n * 4, 6, marble, { normal: N }); lobes(12, 0.27)
      c.patch((u, v) => at((u - 0.5) * 0.03 * (1 + 0.6 * v) + 0.05 * Math.sin(v * 5), m - 0.26 - v * 0.62, D2 - 0.014 * Math.sin(u * Math.PI)), 4, 10, marble, { normal: N }); for (const k of [-1, 1]) c.patch((u, v) => { const w = 0.075 * Math.sin(Math.PI * v) ** 0.7 * (1 - 0.3 * v); return at(k * (0.02 + 0.26 * v) + (u - 0.5) * w * 0.4, m - 0.72 + 0.2 * v + (u - 0.5) * w * 2 - (k > 0 ? 0.14 : 0), D2 - 0.016 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v)) }, 6, 8, marble, { normal: N })
    }
    // two pegs hold it to the wall
    if (!s.post) for (const q of [-W * 0.72, W * 0.72]) c.patch((u, v) => { const t = u * Math.PI * 2; return at(q + Math.cos(t) * 0.028, Math.sin(t) * 0.028, B + 0.01 - v * (s.proud + 0.95)) }, 8, 1, marble, { flip: true })
  }
}
