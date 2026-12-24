/**
 * One dancer on her way out of the block: the same figure, in the same pose, as far as the chisel has come.
 * Her foot, broken off the original, is made good.
 * From the Column Base with Dancers, Gujarat, 11th century (scan by Thomas Flynn, British Museum, CC BY 4.0; credited on /credits); scans.py --free cuts her out of it.
 */
import fs from 'node:fs'
import path from 'node:path'
import { ink } from './pattern.mjs'
import { sandstone } from './stone.mjs'
import { MARKS, TILE } from '../pillar.mjs'
import { hash, noise, smooth } from './vec.mjs'

const W = 144, H = 480, /** her width for a height of one */ WIDE = 0.297
let known = null
/** Her heights, nought to one, and two rougher forms round them: what the point leaves, and what the claw chisel leaves. */
function forms() {
  if (known) return known
  const raw = fs.readFileSync(path.join(import.meta.dirname, '../data/scans/dancer.u16')), fine = Float32Array.from({ length: W * H }, (_, k) => raw.readUInt16LE(k * 2) / 65535)
  const along = (a, r, dx, dy, f) => Float32Array.from(a, (_, k) => { const x = k % W, y = (k / W) | 0; let v = f === Math.max ? 0 : 0, n = 0; for (let q = -r; q <= r; q++) { const i = x + q * dx, j = y + q * dy, w = i < 0 || j < 0 || i >= W || j >= H ? 0 : a[j * W + i]; if (f === Math.max) v = Math.max(v, w); else v += w; n++ } return f === Math.max ? v : v / n })
  const grown = (r, b) => { let a = along(along(fine, r, 1, 0, Math.max), r, 0, 1, Math.max); for (let k = 0; k < 2; k++) a = along(along(a, b, 1, 0), b, 0, 1); return a }
  // her outline: along the edge of what is higher than nothing, begun at the top
  const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && fine[y * W + x] > 0.04, D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]; let x = 0, y = 0; while (!on(x, y)) { if (++x >= W) { x = 0; y++ } }
  const line = [[x, y]], X = x, Y = y; let dir = 0; for (let n = 0; n < 9000; n++) { let k = 0; for (; k < 8; k++) { const q = (dir + 6 + k) % 8; if (on(x + D[q][0], y + D[q][1])) { x += D[q][0]; y += D[q][1]; dir = q; break } } if (k === 8 || (x === X && y === Y)) break; line.push([x, y]) }
  const m = line.length, soft = line.map((_, i) => [0, 1].map((k) => { let s = 0; for (let q = -5; q <= 5; q++) s += line[(i + q + m) % m][k]; return s / 11 })).filter((_, i) => i % 9 === 0); soft.push(soft[0])
  return (known = { fine, claw: grown(3, 2), point: grown(11, 4), line: soft.map(([a, b]) => [a / W - 0.5, 1 - b / H]) })
}
const read = (a, u, v) => { const x = (u + 0.5) * W - 0.5, y = (1 - v) * H - 0.5, i = Math.floor(x), j = Math.floor(y), g = (p, q) => (p < 0 || q < 0 || p >= W || q >= H ? 0 : a[q * W + p]), s = x - i, t = y - j; return (g(i, j) * (1 - s) + g(i + 1, j) * s) * (1 - t) + (g(i, j + 1) * (1 - s) + g(i + 1, j + 1) * s) * t }
/**
 * x: the middle; b0, h, w: the block's foot, height and width; foot, tall: where she stands in it and how tall she is; back: where the block meets the rock behind, base: the ground behind her, deep: how far
 * the block stands before that ground. done(t): at a height from her feet, 0, to her hand, 1: 0 the block, 1 the point's planes, 2 the claw chisel's, 3 finished. raw: how rough the block is. drawn: her outline in red ochre on it.
 * rubbed: [u, t, r]: on a finished body that still shows the claw chisel, the one place already smooth. picked: the block over and under her carries the pick's rows.
 * draft: how many metres her sides fall for one metre outward at the steepest: without it they drop within one step of the net, and its long splinters show as a comb along her.
 */
export function dancer(f, { x, b0, w, h, foot, tall, back, base, deep, done, raw = 0.004, step = 0.014, error = 0.002, seed = 1, drawn = false, mat = sandstone, open = true, rubbed = null, picked = false, draft = 0 }) {
  const { fine, claw, point, line } = forms(), nu = Math.round(w / step), nv = Math.round(h / step), edge = [0, 0, 0.012], U = [...edge.map((e) => -w / 2 + e), ...Array.from({ length: nu - 1 }, (_, i) => -w / 2 + (w * (i + 1)) / nu).filter((a) => Math.abs(a) < w / 2 - 0.018), ...edge.map((e) => w / 2 - e).reverse()]
  const V = [0, ...Array.from({ length: nv - 1 }, (_, j) => (h * (j + 1)) / nv).filter((b) => b < h - 0.018), ...(open ? [h - 0.012, h, h] : [h])], I = U.length - 1, J = V.length - 1
  const level = (a, b) => { const t = (b - foot) / tall; return Math.max(0, Math.min(3, done(t + 0.05 * (noise(a * 9, b * 9, seed) - 0.5)))) }
  const o = f.S(x, b0, 0), [p, q, r] = [f.S(x + 0.1, b0, 0), f.S(x, b0 + 0.1, 0), f.S(x, b0, 0.1)].map((v) => v.map((c, k) => c - o[k])), flip = (p[1] * q[2] - p[2] * q[1]) * r[0] + (p[2] * q[0] - p[0] * q[2]) * r[1] + (p[0] * q[1] - p[1] * q[0]) * r[2] < 0
  const hand = flip ? -1 : 1 // on a wall that is measured from right to left she would else be seen as in a mirror
  const at = (a, b) => {
    const t = (b - foot) / tall, u = (hand * a) / (tall * WIDE), L = level(a, b), block = 1 - (raw / deep) * (0.5 + noise(a * 14, b * 14, seed + 3) + 0.7 * noise(a * 5, b * 5, seed + 5))
    if (t < 0) return L < 2 ? block : Math.min(block, 0.96) // what she stands on
    const rows = Math.round((b + a * 0.5) / 0.085), cell = hash(rows * 3.7 + Math.round((a + (rows % 2) * 0.04) / 0.1) * 9.1 + seed), p = read(point, u, t) * 1.04, planes = Math.min(0.99, Math.max(0.1, (Math.floor(p * 5) + smooth(0.35, 0.75, (p * 5) % 1)) / 5 + 0.09) + 0.05 * (cell - 0.5)), floor = 0.03 + 0.03 * noise(a * 15, b * 15, seed + 8), teeth = Math.min(1, Math.max(0.03 + floor, read(claw, u, t) + 0.035)) + 0.006 * Math.sin((a + b * 0.45) * 420), skin = Math.max(floor, read(fine, u, t)), of = [block, planes, teeth, skin], k = Math.min(2, Math.floor(L)), s = smooth(0.25, 0.75, L - k)
    return of[k] * (1 - s) + of[k + 1] * s
  }
  const G = Array.from({ length: J + 1 }, (_, j) => Float64Array.from(U, (a) => at(a, V[j])))
  if (draft) {
    const k = draft / deep, was = G.map((g) => g.slice()), reach = (i, j, a, b) => { if (a < 0 || a > I || b < 0 || b > J) return; const h = G[b][a] - k * Math.hypot(U[a] - U[i], V[b] - V[j]); if (h > G[j][i]) G[j][i] = h }
    for (let j = 0; j <= J; j++) for (let i = 0; i <= I; i++) for (const [a, b] of [[-1, 0], [-1, -1], [0, -1], [1, -1], [-2, -1], [-1, -2], [1, -2], [2, -1]]) reach(i, j, i + a, j + b)
    for (let j = J; j >= 0; j--) for (let i = I; i >= 0; i--) for (const [a, b] of [[1, 0], [1, 1], [0, 1], [-1, 1], [2, 1], [1, 2], [-1, 2], [-2, 1]]) reach(i, j, i + a, j + b)
    for (let n = 0; n < 2; n++) { const src = G.map((g) => g.slice()); for (let j = 1; j < J; j++) for (let i = 1; i < I; i++) if (src[j][i] > was[j][i] + 0.01) G[j][i] = Math.max(was[j][i], (4 * src[j][i] + 2 * (src[j][i - 1] + src[j][i + 1] + src[j - 1][i] + src[j + 1][i]) + src[j - 1][i - 1] + src[j - 1][i + 1] + src[j + 1][i - 1] + src[j + 1][i + 1]) / 16) }
  }
  const S = (i, j) => { const side = i === 0 || i === I || (open && j === J), worn = (i === 1 || i === I - 1 || (open && j === J - 1) ? 0.012 : 0) + 0.02 * Math.max(0, noise(V[j] * 6, i ? 3 : 8, seed) - 0.6) * (i < 3 || i > I - 3 ? 1 : 0); return f.S(x + U[i], b0 + V[j], side ? back : Math.max(back + 0.01, base + deep * G[j][i] - worn)) }
  // which tool shows: the pick in the rough, then the claw chisel (shaders.ts: from .5 to 1, smooth at .97), then nothing
  const tool = (a, b) => { const L = level(a, b); if (L < 1.4) return 1; if (L < 2.4) return 0.75; if (!rubbed) return 0.97; const [u, t, r] = rubbed, l = Math.hypot(a / tall - u, ((b - foot) / tall - t) * 0.8) / r; return 0.97 - 0.22 * smooth(0.75, 1.1, l) }
  const rows = picked ? [0, V.findIndex((b) => b > foot - 0.06), V.findIndex((b) => b > foot + 1.07 * tall), J].filter((v, k, l) => !k || v > l[k - 1]) : [0, J], [PW, PH] = TILE[28]
  for (let k = 1; k < rows.length; k++) { const j0 = rows[k - 1], rough = picked && (k !== 2); f.c.patch((_, __, i, j) => S(i, j0 + j), I, rows[k] - j0, mat, { flip, thin: error, orn: rough ? (i, j) => [U[i] / PW + 0.37 * k, (V[j0 + j] - V[j0]) / PH + 0.2, 28, flip ? -1 : 1] : (i, j) => [0, tool(U[i], V[j0 + j]), MARKS, 1] }) }
  if (drawn) { const d = base + deep + 0.004; ink(f, line.map(([a, b]) => [x + hand * a * tall * WIDE, b0 + foot + b * tall]), d, 0.018, seed, 0.05); ink(f, [[x, b0 + 0.06], [x, b0 + h - 0.06]], d - 0.001, 0.004, seed + 1); for (const t of [0.005, 0.47, 0.72, 0.86]) ink(f, [[x - w / 2 + 0.05, b0 + foot + t * tall], [x + w / 2 - 0.05, b0 + foot + t * tall]], d - 0.001, 0.004, seed + 2 + t) }
}
