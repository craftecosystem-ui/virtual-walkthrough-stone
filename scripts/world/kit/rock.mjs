/** Rock as it was found over what the masons dressed: tilted beds that weathered back unevenly, each with an overhanging lip, and here and there a block gone. */
import { cliff } from './stone.mjs'
import { hash } from './vec.mjs'

const soft = (x, s) => { const a = Math.floor(x), t = x - a, u = t * t * (3 - 2 * t); return hash(a * 7 + s) * (1 - u) + hash((a + 1) * 7 + s) * u }
/** The beds from a height up to another: [height, which bed, how far its lip hangs over]. The same for everybody who asks with the same seed, so that neighbours meet. */
export function beds(y0, y1, seed = 1, thick = [0.7, 1.8]) { const rows = [[y0, 0, 0]]; let y = y0; for (let b = 0; y < y1; b++) { const t = thick[0] + hash(seed * 3 + b * 11) * (thick[1] - thick[0]); rows.push([y + t * 0.09, b, 0.34], [y + t * 0.3, b, 0.2], [y + t * 0.55, b, 0.14], [y + t * 0.84, b, 0], [y + t - 0.015, b, 0.08]); y += t } return rows }
/** How far the rock stands back at a place: s metres along the wall, bed b, its lip. */
export function back(s, b, lip, seed = 1, wild = 1) { const k = b * 29 + seed * 41, gone = soft(s * 0.42 + b * 1.7, k), joint = Math.abs(((s * 0.31 + hash(k) + 100) % 1) - 0.5) < 0.035 ? 0.22 : 0; return 0.06 + wild * (0.75 * soft(s * 0.17, k + 5) + 0.42 * soft(s * 0.6, k + 9) + 0.16 * soft(s * 2.1, k + 13) + 0.95 * Math.max(0, gone - 0.6) / 0.4 + joint) + lip * (0.45 + 0.9 * soft(s * 0.55, k + 3)) }
/**
 * A wall of it along a line. at(s, d, y): the place s metres along, d metres out of the rock; s0, s1: from where to where; top(s): how high the ground lies there; from(s): where it
 * begins; wild(s): how far it is broken. `step`: metres between its points along the line.
 */
export function crag(c, at, s0, s1, { y0, top, from = () => y0, wild = () => 1, seed = 1, step = 0.6, tilt = 0.035, thick, mat = cliff, thin = 0.02, closed = false }) {
  const n = Math.max(2, Math.round((s1 - s0) / step)), S = (i) => s0 + ((s1 - s0) * i) / n, H = [...Array(n + 1)].map((_, i) => top(S(closed && i === n ? 0 : i))), max = Math.max(...H), rows = beds(y0, max, seed, thick), m = rows.length - 1
  const lift = (s, b) => (soft(s * 0.11, b * 13 + seed) - 0.5) * 0.7 + tilt * Math.sin(s * 0.05 + seed) * 12 * 0.4
  const h = (i, j) => { const s = S(closed && i === n ? 0 : i), [y, b] = rows[j], lo = from(s); if (j === 0) return lo; const e = Math.min(1, (y - y0) / 3), v = y + lift(s, b) * e; return Math.max(lo + 0.002 * j, Math.min(H[i] - 0.002 * (m - j), j === m ? H[i] : v)) }
  c.patch((_, __, i, j) => { const s = S(closed && i === n ? 0 : i), [, b, lip] = rows[j], y = h(i, j), near = Math.min(1, (H[i] - y) / 0.5, 0.25 + (y - from(s)) / 0.6), edge = j === 0 || j === m; return at(s, edge ? 0 : -back(s, b, lip, seed, wild(s)) * Math.max(0, near), y) }, n, m, mat, { flip: true, thin, skip: (i, j) => Math.max(h(i, j + 1) - h(i, j), h(i + 1, j + 1) - h(i + 1, j)) < 0.004 })
}
