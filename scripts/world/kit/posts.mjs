/** Free-standing posts of the cloister and the halls: a moulded foot, a shaft that goes from square to eight sides to round in more than one way, and a bracket capital that carries flat beams. */
import { bracket, Face, sunk, wear } from './face.mjs'
import { climb, vine } from './scans.mjs'
import { limestone } from './stone.mjs'
import { hash } from './vec.mjs'

const Q = Math.PI / 4
/** Distance from the axis to an n-sided outline of half-width 1, its corners rounded by c. */
const sides = (n, a, c) => { const h = Math.PI / n, b = Math.abs(((((a + h) % (2 * h)) + 2 * h) % (2 * h)) - h), l = Math.atan((1 - c) * Math.tan(h)); if (b <= l) return 1 / Math.cos(b); const D = (1 - c) / Math.cos(h), d = h - b; return D * Math.cos(d) + Math.sqrt(Math.max(0, c * c - (D * Math.sin(d)) ** 2)) }
const form = (k, a) => (k === 4 ? sides(4, a, 0.07) : k === 8 ? sides(8, a, 0.05) : k === 16 ? sides(16, a, 0.03) : k === 12 ? 1 - 0.055 * Math.abs(Math.cos(a * 8)) ** 1.5 : 1)
/** height (0 to 1 of the shaft), half-width, form: 4 or 8 or 16 sides, 0 round, 12 fluted. Four kinds, and each foot and neck its own. */
const KINDS = [
  // square, a belt of eight sides, round under a cushion
  [[0, 1.5, 4], [0.045, 1.5, 4], [0.05, 1.42, 4], [0.06, 1.38, 4], [0.075, 1.44, 4], [0.09, 1.38, 4], [0.1, 1.2, 4], [0.115, 1.2, 4], [0.125, 1, 4], [0.46, 0.98, 4], [0.47, 1.05, 4], [0.485, 1.05, 4], [0.495, 0.96, 8], [0.62, 0.94, 8], [0.63, 1.02, 0], [0.645, 1.02, 0], [0.655, 0.9, 0], [0.76, 0.87, 0], [0.77, 0.96, 0], [0.78, 0.96, 0], [0.79, 0.86, 12], [0.81, 1.02, 12], [0.835, 1.22, 12], [0.86, 1.27, 12], [0.885, 1.2, 12], [0.905, 0.98, 12], [0.915, 0.9, 0], [0.925, 1.0, 4], [0.935, 1.34, 4], [0.97, 1.36, 4], [0.975, 1.5, 4], [1, 1.5, 4]],
  // a pot at the foot, sixteen sides, a second pot at the neck
  [[0, 1.45, 4], [0.05, 1.45, 4], [0.055, 1.35, 8], [0.07, 1.4, 8], [0.08, 1.3, 8], [0.09, 1.05, 0], [0.11, 1.24, 0], [0.14, 1.36, 0], [0.17, 1.3, 0], [0.195, 1.08, 0], [0.205, 1.0, 0], [0.215, 1.12, 0], [0.225, 1.12, 0], [0.235, 0.95, 16], [0.5, 0.92, 16], [0.505, 1.0, 0], [0.525, 1.03, 0], [0.545, 1.0, 0], [0.55, 0.91, 16], [0.72, 0.88, 16], [0.725, 0.98, 0], [0.74, 0.98, 0], [0.745, 0.88, 0], [0.77, 1.12, 12], [0.81, 1.26, 12], [0.85, 1.12, 12], [0.875, 0.9, 0], [0.885, 1.0, 0], [0.895, 0.92, 4], [0.925, 1.36, 4], [0.97, 1.4, 4], [0.975, 1.52, 4], [1, 1.52, 4]],
  // square nearly all the way: the one that carries dancers and creepers
  [[0, 1.55, 4], [0.05, 1.55, 4], [0.055, 1.42, 4], [0.09, 1.42, 4], [0.095, 1.3, 4], [0.105, 1.24, 4], [0.12, 1.1, 4], [0.13, 1.02, 4], [0.6, 1, 4], [0.605, 1.08, 4], [0.62, 1.1, 4], [0.635, 1.08, 4], [0.64, 0.98, 4], [0.76, 0.97, 4], [0.765, 1.06, 4], [0.78, 1.06, 4], [0.785, 0.92, 8], [0.84, 0.9, 8], [0.845, 1.02, 0], [0.87, 1.12, 0], [0.895, 1.02, 0], [0.9, 0.95, 4], [0.93, 1.36, 4], [0.97, 1.38, 4], [0.975, 1.5, 4], [1, 1.5, 4]],
  // eight sides from a square foot, ringed three times
  [[0, 1.5, 4], [0.07, 1.5, 4], [0.075, 1.36, 4], [0.09, 1.3, 8], [0.105, 1.36, 8], [0.115, 1.22, 8], [0.125, 1.02, 8], [0.3, 1, 8], [0.305, 1.1, 8], [0.325, 1.1, 8], [0.33, 0.98, 8], [0.53, 0.96, 8], [0.535, 1.06, 8], [0.555, 1.06, 8], [0.56, 0.94, 16], [0.73, 0.92, 16], [0.735, 1.02, 0], [0.75, 1.02, 0], [0.76, 0.9, 12], [0.79, 1.1, 12], [0.825, 1.24, 12], [0.86, 1.1, 12], [0.88, 0.9, 0], [0.89, 0.96, 4], [0.925, 1.34, 4], [0.97, 1.36, 4], [0.975, 1.5, 4], [1, 1.5, 4]],
]
const TURNS = (() => { const o = []; for (let q = 0; q < 4; q++) for (const d of [-45, -42.5, -39, -30, -22.5, -13, 0, 13, 22.5, 30, 39, 42.5]) o.push(((q * 90 + d) * Math.PI) / 180); o.push((315 * Math.PI) / 180); return o })()
/**
 * x, z: its axis; y0 to y1: from the floor to under the beam; r: half the width of the shaft; turn: the way one side faces, radians sunwise from north. arms: how far the brackets reach
 * along the beam (to the sides of that way) and across it; strips: the carving on a square shaft.
 */
export function post(c, x, z, y0, y1, r, turn, kind, { seed = 1, mat = limestone, arms = [1.05, 0.55], cap = 0.72, error = 0.006, strips = true, deep = 0 /* its creepers and dancers carved into the stone, for a post that people stand beside */ } = {}) {
  const K = KINDS[kind % KINDS.length], h = y1 - y0 - cap, F = [Math.sin(turn), -Math.cos(turn)], R = [Math.cos(turn), Math.sin(turn)], n = TURNS.length - 1, lean = 0.004 * (hash(seed) - 0.5)
  // every bend twice: a hair before and after it, so that light breaks there and not over half a metre
  const rows = []; for (let j = 0; j < K.length; j++) { const [t, w, f] = K[j], was = K[j - 1], next = K[j + 1]; if (was && (t - was[0]) * h > 0.12) rows.push([t * h - 0.035, w + (was[1] - w) * (0.035 / ((t - was[0]) * h)), was[2]]); rows.push([t * h, w, f]); if (next && (next[0] - t) * h > 0.12) { rows.push([t * h + 0.035, w + (next[1] - w) * (0.035 / ((next[0] - t) * h)), next[2] === f ? f : next[2]]) } }
  // one that people stand beside is no ruler: its arrises wander, a chip is gone here and there, and where hands have been they are rubbed round
  if (deep) for (let j = rows.length - 1; j > 0; j--) { const [a, u, f] = rows[j - 1], [b, v, g] = rows[j], m = b < 3.4 && f === 4 && g === 4 ? Math.floor((b - a) / 0.055) : 0; for (let k = m - 1; k > 0; k--) rows.splice(j, 0, [a + ((b - a) * k) / m, u + ((v - u) * k) / m, f]) }
  const old = (y, i) => { const q = i % 12, e = q === 0 || q === 1 || q === 11 ? 1 : q === 2 || q === 10 ? 0.35 : 0; return deep && e && y < 3.4 ? -e * wear(y, Math.round(i / 12) % 4 + seed * 4) : 0 }
  c.patch((_, __, i, j) => { const a = TURNS[i], [y, w, f] = rows[j], chip = old(y, i) + y < 2.2 ? 0.006 * (hash(Math.floor(y * 9) * 13 + (i % n) * 7 + seed) - 0.6) : 0, d = r * w * form(f, a) + chip, s = Math.sin(a) * d, t = Math.cos(a) * d; return [x + R[0] * s + F[0] * t + lean * y, y0 + y, z + R[1] * s + F[1] * t] }, n, rows.length - 1, mat, { thin: deep ? 0.0015 : error, flip: true })
  const face = (k, w) => { const a = turn + k * 2 * Q, f = [Math.sin(a), -Math.cos(a)], u = [f[1], -f[0]], m = [x + f[0] * w, z + f[1] * w]; return new Face([m[0] + u[0] * -r, m[1] + u[1] * -r].map((v) => v), [m[0] + u[0] * r, m[1] + u[1] * r]) }
  if (strips) { const [lo, hi, w] = [[0.14, 0.45, 0.985], null, [0.145, 0.585, 1], null][kind % 4] ?? []; if (hi) for (let k = 0; k < 4; k++) { const f = face(k, r * w); if (deep) climb(c, f, r, y0 + lo * h, y0 + hi * h, r * 1.3, 0.009 /* clear of the shaft, which is stouter at its foot */, mat, { seed: seed * 7 + k / 2 }); else vine(c, f, r, y0 + lo * h, y0 + hi * h, r * 1.3, 0.012, ['dancers', 'vine-a', 'dancers', 'vine-b'][(k + seed) % 4], mat, hash(seed * 5 + k)); sunk(c, f, r * 0.35, y0 + lo * h, r * 1.65, y0 + hi * h, 0, mat, { w: r * 0.09, out: r * 0.1, old: deep ? { y0, seed: seed * 4 + k } : null }) } }
  // four arms of rolled stone from one block
  const b = r * 1.18, y2 = y1 - cap; for (let k = 0; k < 4; k++) { const f = face(k, b); bracket(c, f, r, y1, r * 0.92, arms[k % 2 ? 0 : 1], cap, { mat }); c.quad(f.at(r - b, y2, 0), f.at(r + b, y2, 0), f.at(r + b, y1, 0), f.at(r - b, y1, 0), mat) }
}
