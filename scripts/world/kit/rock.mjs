/** Rock as it was found over what the masons dressed: level beds of the same stone, each weathered back by itself and broken along its joints, the uppermost standing out over the others. */
import { ashlar } from './stone.mjs'
import { hash } from './vec.mjs'

const wrap = (x, n) => ((x % n) + n) % n
/** Slow waves and sharp breaks along a way `per` metres long: `n` of them on it; the same at its end as at its beginning. */
const soft = (s, per, m, k) => { const n = Math.max(1, Math.round(per / m)), x = (s / per) * n, a = Math.floor(x), t = x - a, u = t * t * (3 - 2 * t); return hash(wrap(a, n) * 7.3 + k) * (1 - u) + hash(wrap(a + 1, n) * 7.3 + k) * u }
const broken = (s, per, m, k) => { const n = Math.max(1, Math.round(per / m)), x = (s / per) * n + 0.35 * soft(s, per, m, k + 9); return hash(wrap(Math.floor(x), n) * 5.9 + k) }
/**
 * A wall of it along a line. at(s, d, y): the place s metres along, d metres out of the rock; s0, s1: from where to where; top(s): how high the ground lies there; from(s): where it
 * begins; lip(s): [how far down, how far out] where water has worn the brow away; wild(s): how far it is broken back; lean: how much further back each bed lies. limit(s, y): how far it may go back, where another room lies behind; sole(s): how far its foot goes in as an underside, where it hangs free. `step`: metres between its points along the line. closed: the line comes back to its beginning.
 */
export function crag(c, at, s0, s1, { y0, top, from = () => y0, wild = () => 1, seed = 1, step = 0.55, lean = 0.06, thick = [0.45, 1.5], mat = ashlar, closed = false, limit = () => 9, sole = () => 0, thin = 0.012, brow = 0.45, cap = null, lip = () => null, even = false }) {
  const n = Math.max(2, Math.round((s1 - s0) / step)), per = s1 - s0, S = (i) => s0 + (per * i) / n, H = [...Array(n + 1)].map((_, i) => top(S(closed && i === n ? 0 : i))), max = Math.max(...H), rows = [[y0, 0, 0.08]]; let y = y0
  for (let b = 0; y < max - 0.4; b++) { const t = thick[0] + hash(seed * 3.7 + b * 11.3) ** 1.3 * (thick[1] - thick[0]); rows.push([y + 0.05, b, 0], [y + t * 0.3, b, 0.17], [y + t * 0.7, b, 0.22], [y + t * 0.95, b, 0.12]); y += t }
  const beds = rows.at(-1)[1], m = rows.length + 1, k0 = seed * 97
  const back = (s, b) => (0.05 + 0.6 * soft(s, per, 6.5, k0 + b * 31) + 0.5 * broken(s, per, 2.9, k0 + b * 17 + 3) + 0.22 * broken(s, per, 1.2, k0 + b * 23 + 5) + 1.1 * Math.max(0, broken(s, per, 4.7, k0 + b * 13 + 1) - 0.72) / 0.28)
  // each bed waves by itself, but none begins under the end of the one it lies on: the rock would fold and show its inside
  // a row that would lie under the foot or over the brow of its column falls together with the nearest one that does not: no gap opens, and no two shelves lie in one place
  const cols = [...Array(n + 1)].map((_, i) => { const s = S(closed && i === n ? 0 : i), lo = from(s), hi = H[i], edge = lip(s), cap = Math.max(lo + 0.01, hi - (edge ? edge[0] : 0.4 + 0.4 * soft(s, per, 3, k0 + 79))), v = rows.map(([q, b]) => q + 0.5 * (soft(s, per, 9, k0 + b * 13) - 0.5) * Math.min(1, (q - y0) / 2)); for (let j = 1; j < v.length; j++) v[j] = Math.max(v[j], v[j - 1] + 0.012); let j0 = 1; while (j0 < rows.length - 1 && v[j0] <= lo + 0.01) j0++; let j1 = rows.length - 1; while (j1 > j0 && v[j1] >= cap - 0.01) j1--; return { s, lo, hi, cap, v, j0, j1, edge } })
  const spot = (i, j) => { const q = cols[i]; if (j === 0) return [q.lo, 0]; if (j === m) return [q.hi, m]; if (j === m - 1) return [Math.min(Math.max(q.lo + 0.02, q.cap + 0.05), Math.max(q.lo + 0.02, q.hi - 0.01)), j]; const e = Math.max(q.j0, Math.min(q.j1, j)); return [Math.max(q.lo + 0.005, Math.min(q.cap, q.v[e])), e] }, h = (i, j) => spot(i, j)[0]
  const put = (i, j) => { const ii = closed && i === n ? 0 : i, { s, edge } = cols[ii], [v, e] = spot(ii, j), end = !closed && (i === 0 || i === n); if (j === m || end) return at(s, 0, v); if (j === m - 1) return at(s, edge ? edge[1] : brow * (0.2 + 0.9 * soft(s, per, 4.5, k0 + 71) + 0.5 * broken(s, per, 1.9, k0 + 73)) * Math.min(1, wild(s) * 1.4), v); if (j === 0) return at(s, 0.04, v); const [, b, lip] = rows[e], near = Math.min(1, 0.3 + (v - from(s)) / 0.5); const deep = back(s, b) * wild(s) + lip + lean * b * Math.min(1, 5 / (beds + 1)), most = limit(s, v); return at(s, -(most < 9 ? most * (1 - Math.exp(-deep / most)) : deep) * near, v) }
  const same = (i, j) => { const [a, ea] = spot(i, j), [b, eb] = spot(i, j + 1); return ea === eb && Math.abs(a - b) < 1e-6 }
  const lay = (i0, i1, stone, skip) => c.patch((_, __, i, j) => put(i0 + i, j), i1 - i0, m, stone, { flip: true, thin, even, sound: even, skip: (i, j) => (same(i0 + i, j) && same(i0 + i + 1, j)) || skip(i0 + i, j), orn: (i, j) => [S(i0 + i) / 6.4, 0.003 + 0.994 * tri((h(i0 + i, j) - y0) / 6.4), 15, 1] })
  if (cols.some((q) => sole(q.s) > 0)) c.patch((_, __, i, j) => at(cols[i].s, j ? 0.04 : -sole(cols[i].s), cols[i].lo), n, 1, mat, { flip: true, skip: (i) => !(sole(cols[i].s) > 0 && sole(cols[i + 1].s) > 0) || Math.abs(cols[i].lo - cols[i + 1].lo) > 0.5 })
  if (!cap) return lay(0, n, mat, () => false)
  // the bleached crust of the mountain hangs down over the fresh rock, bed by bed and joint by joint
  const far = cols.map((q) => cap.deep(q.s)), crust = (i, j) => { const q = cols[i], [v, e] = spot(i, j), b = rows[Math.min(e, rows.length - 1)][1]; return far[i] > 0 && (j === m - 1 || v > q.hi - far[i] * (0.35 + 0.9 * broken(q.s, per, 3.1, k0 + b * 41 + 7))) }, any = [...Array(n)].map((_, i) => far[i] > 0)
  for (let a = 0, b; a < n; a = b) { for (b = a + 1; b < n && any[b] === any[a]; ) b++; if (any[a]) lay(a, b, cap.mat, (i, j) => !crust(i, j)); lay(a, b, mat, any[a] ? crust : () => false) }
}
/** The sheet does not repeat upwards: over its head it runs down again. */
const tri = (v) => { const q = wrap(v, 2); return q > 1 ? 2 - q : q }
