/**
 * The stories of the Nave with their chief persons in the round: the prince who rides out by night, and the birth under the tree. The ground, the trees and the lookers-on lie on the wall as
 * before (sheet 31); over their own flat likeness stand the bodies of sheet 43 (tales.py), whose edge goes back under itself to the ground, so that a dark lies behind every shoulder and leg.
 * The wheel of the law and its worshippers (sheet 26) have theirs on sheet 44.
 */
import { fine, proud, TILE } from '../pillar.mjs'
import { DARK, figures } from './round.mjs'
import { cross } from './vec.mjs'

/** To each flat sheet the sheet of its bodies, where its ground lies between the figures, and where one story ends and the next begins. */
const STORIES = { 31: { free: 43, ground: -0.1, parts: [0, 0.592, 0.602, 1] }, 26: { free: 44, ground: -0.025, parts: [0, 1] } }, known = new Map()
/** The bodies between two heights of the sheet, once for every fineness. */
const bodies = (free, v0, v1, step) => { const [W, H] = TILE[free], k = `${free} ${v0} ${v1} ${step}`; if (!known.has(k)) known.set(k, figures({ k: free, u0: 0, v0, w: W, h: (v1 - v0) * H }, step, { under: 0.05, sink: 0.03, round: 0.07, form: 0.026 })); return known.get(k) }
/** Where a body stands, nought to one, a little softened. */
const under = (free, u, v) => { if (!known.has(free)) known.set(free, mask(free)); const g = known.get(free); if (!g) return 0; const x = Math.min(255, Math.max(0, Math.floor(u * 256))), y = Math.min(255, Math.max(0, Math.floor(v * 256))); return g[y * 256 + x] }
function mask(free) {
  const [W, H] = TILE[free], b = bodies(free, 0, 1, 0.02); if (!b) return null
  const g = new Uint8Array(256 * 256); for (let t = 0; t < b.tri.length; t += 3) { const P = [0, 1, 2].map((e) => b.front[b.tri[t + e]]), x = (P[0][0] + P[1][0] + P[2][0]) / 3 / W + 0.5, y = (P[0][1] + P[1][1] + P[2][1]) / 3 / H; g[Math.floor(y * 256) * 256 + Math.floor(x * 256)] = 1 }
  // the likeness begins a finger inside the outline: what is left of it there is the root by which the body holds to the rock
  const out = new Uint8Array(g.length); for (let y = 2; y < 254; y++) for (let x = 2; x < 254; x++) { let n = 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) n += g[(y + q) * 256 + x + p]; out[y * 256 + x] = n > 3 ? 1 : 0 } return out
}
/**
 * A story on a surface (surface.mjs) from a0, b0 to a1, b1, its flat part at depth d. part: [v0, v1], which part of the sheet. thick: how far the bodies stand out, as a share of what they are cut for.
 */
export function tale(f, a0, b0, a1, b1, { d = 0, flat = 31, part = [0.004, 0.996], side = 0.004, step = 0.055, net = 0.024, thick = 1, error = 0.006, deep = 1 } = {}) {
  const { free, ground, parts } = STORIES[flat], [W, H] = TILE[free], [v0, v1] = part, w = a1 - a0, h = b1 - b0, u0 = side, u1 = 1 - side, scale = h / ((v1 - v0) * H), U = (a) => u0 + ((u1 - u0) * (a - a0)) / w, V = (b) => v0 + ((v1 - v0) * (b - b0)) / h
  f.field(a0, b0, a1, b1, { d, step, bent: false, cut: { sheet: flat, u0, u1, v0, v1, deep }, lift: (a, b) => { const u = U(a), v = V(b); return under(free, u, v) ? Math.min(0, (ground - proud(flat, u, v, step * 0.8)) * scale * deep) : 0 } })
  const foot = parts.filter((v, i) => !(i % 2) && v <= v0 + 0.02).at(-1), body = bodies(free, foot, parts.find((v, i) => i % 2 && v >= v1 - 0.02), net); if (!body) return
  const c = f.c, A = (x) => a0 + (w * (x / W + 0.5 - u0)) / (u1 - u0), B = (y) => b0 + (h * (foot + y / H - v0)) / (v1 - v0), D = (z) => d + (ground * deep + z * thick) * scale, at = ([x, y, z]) => [A(x), B(y), D(z)]
  const [P, Q, R] = f.ways(...at([0, 0, 0])), n = cross(P, Q), flip = n[0] * R[0] + n[1] * R[1] + n[2] * R[2] < 0
  const lay = (pts, tri, normal, orn, chart) => {
    c.trace(); c.pad(); c.laying = true; const base = c.verts, first = c.i.length, M = c.map, k = fine(Math.max(0, b0 - c.floor)) * scale; let id = -1; if (chart && M) { M.charts.push([W * k, ((v1 - v0) * H + 0.1) * k]); id = M.charts.length - 1 }
    pts.forEach((q, i) => { const p = at(q), N = f.faces(p, normal(i)), T = f.ways(...p)[0], l = Math.hypot(...T), t = T.map((v) => v / l), up = cross(N, t), S = f.ways(...p)[1], [ou, ov] = orn(i); c.p.push(...f.S(...p)); c.n.push(...N); c.m.push(f.mat); if (M) { M.of.push(id); M.uv.push(...(id < 0 ? [0, 0] : [(q[0] + W / 2) * k, Math.max(0, q[1]) * k])); M.tan.push(...t); M.orn.push(ou, ov, free, up[0] * S[0] + up[1] * S[1] + up[2] * S[2] < 0 ? -1 : 1) } })
    for (let t = 0; t < tri.length; t += 3) c.i.push(base + tri[t], base + tri[t + (flip ? 2 : 1)], base + tri[t + (flip ? 1 : 2)])
    c.laying = false; if (chart && error) c.thin(base, first, error * scale)
  }
  lay(body.front, body.tri, (i) => body.n[i], (i) => [body.front[i][0] / W + 0.5, Math.min(0.9995, Math.max(0.0005, foot + body.front[i][1] / H))], true)
  lay(body.rim.map((r) => r.p), body.rims, (i) => body.rim[i].n, (i) => DARK(body.rim[i].sky), false)
}
