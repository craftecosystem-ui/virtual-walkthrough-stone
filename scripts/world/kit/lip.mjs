/**
 * The upper edges of the great cuts. The masons' walls are true, but where they come out into the open the rock was never dressed: blocks stand over the edge or have fallen out of it, the
 * line is worn, and outward the lip goes under the mountain's skin.
 */
import * as P from '../../../src/stone/world/plan.ts'
import { outline } from '../../../src/stone/world/outline.ts'
import { skinAt } from './skin.mjs'
import { land } from './stone.mjs'
import { h2, noise, smooth } from './vec.mjs'

const STEP = 0.42, H = P.mountainY, T = P.RIM
/** Lengths of edge under the open sky, point by point: [x, z, outward x, outward z, metres along]. Where two cuts run into one another there is none, nor on the cliff under the fall. */
export function edges() {
  const outs = P.GREAT_CUTS.map((s) => outline(s)), runs = []
  outs.forEach((o, i) => {
    const ring = o.rings()[0], pts = []; ring.forEach((a, k) => { const b = ring[(k + 1) % ring.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / STEP)); for (let q = 0; q < n; q++) pts.push([a[0] + ((b[0] - a[0]) * q) / n, a[1] + ((b[1] - a[1]) * q) / n]) })
    const N = pts.length, all = pts.map((p, k) => { const a = pts[(k + N - 1) % N], b = pts[(k + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; if (o.holds(p[0] + n[0] * 0.2, p[1] + n[1] * 0.2)) n = [-n[0], -n[1]]; return [...p, ...n] })
    const shown = all.map(([x, z, a, b]) => { const e = 0.8, steep = Math.hypot(H(x + e, z) - H(x - e, z), H(x, z + e) - H(x, z - e)) / (2 * e), t = Math.hypot(Math.max(T.x0 - x, x - T.x1, 0), Math.max(T.z0 - z, z - T.z1, 0)); return steep < 1.6 && t > 2.4 && z < P.CLEFT.z0 - 1.5 && !outs.some((q, j) => j !== i && q.holds(x + a * 0.6, z + b * 0.6)) })
    const first = shown.indexOf(false); let run = [], s = 0; const end = () => { if (run.length > 5) runs.push({ pts: run, closed: first < 0, wide: i > 1 }); run = [] }
    for (let k = 0; k < N; k++) { const j = (k + Math.max(0, first)) % N; if (shown[j]) run.push([...all[j], (s += STEP)]); else end() } end()
  })
  return runs
}
export function lips(c) {
  edges().forEach(({ pts, closed, wide }, r) => {
    const n = closed ? pts.length : pts.length - 1, at = (i, j) => {
      const [x, z, a, b, s0] = pts[i % pts.length], s = closed && i === n ? pts[0][4] : s0, k = r * 40, w = s + 1.1 * noise(s * 0.4, k, 1), big = h2(Math.floor(w / 3.1), k, 2), mid = h2(Math.floor(w / 1.3), k, 3), chip = h2(Math.floor(w / 0.5), k, 4), end = closed ? 1 : Math.min(1, i / 3, (n - i) / 3)
      // how far a block stands out over the cut and up over the ground; every third or so has gone, and its bed lies open
      const gone = big < 0.3, shelf = wide ? smooth(0.5, 0.72, noise(w * 0.13, k, 5)) * (0.55 + 0.45 * mid) : 0, over = end * (1.5 * shelf + (gone ? 0.03 : 0.03 : 0.12 + 0.75 * big * mid + 0.14 * chip)), up = end * (0.35 * shelf + (gone ? -0.14 : 0.1 + 0.8 * mid * big + 0.12 * chip)), out = [0.02, -over * 0.75, -over, -over * 0.7, 0.45 + 0.3 * chip, 1.2 + 1.1 * mid, 1.45 + 1.25 * mid][j], X = x + a * out, Z = z + b * out
      const y = j < 4 ? H(x, z) + [-1.5 - 1.3 * shelf, -0.95 - 0.3 * mid - 0.5 * shelf, -0.16, up][j] : skinAt(X, Z) + [0, 0, 0, 0, up * 0.97 + 0.02, up * 0.8 + 0.01, -0.35][j]; return [X, y, Z]
    }
    const p = at(2, 4), q = at(3, 4), o = at(2, 5), up = (q[2] - p[2]) * (o[0] - p[0]) - (q[0] - p[0]) * (o[2] - p[2]) > 0
    c.patch((_, __, i, j) => at(i, j), n, 6, land, { flip: !up, thin: 0.02 })
  })
}
