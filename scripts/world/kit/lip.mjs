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
/** Block by block, each hewn out of two beds, with sharp corners and open joints; every third or so has gone, and its bed lies bare. */
export function lips(c) {
  edges().forEach(({ pts, closed, wide }, r) => {
    // in a corner of the cut blocks may stand out no further than the corner is off, or those of its two sides would pass through one another
    const N = pts.length, turns = pts.flatMap((p, i) => { const q = pts[(i + 1) % N]; return (closed || i + 1 < N) && p[2] * q[2] + p[3] * q[3] < 0.88 ? [i, i + 1] : [] }), room = pts.map((_, i) => Math.min(9, ...turns.map((t) => { const d = Math.abs(i - t); return Math.min(d, closed ? Math.abs(N - d) : d) * STEP * 0.75 })))
    const n = closed ? pts.length : pts.length - 1, k = r * 40; let from = 0, b = 0
    while (from < n) {
      const id = k + b++, to = Math.min(n, from + 2 + Math.floor(6.5 * h2(id, k, 2) ** 1.5)), last = n - to < 2 ? n : to, big = h2(id, k, 3), gone = big < 0.3, mid = pts[Math.floor((from + last) / 2) % pts.length], s0 = mid[4]
      const end = closed ? 1 : Math.min(1, (from + 1) / 4, (n - last + 1) / 4), shelf = wide ? smooth(0.5, 0.72, noise(s0 * 0.13, k, 5)) : 0, free = Math.min(...Array.from({ length: last - from + 1 }, (_, j) => room[(from + j) % N])), far = (q) => Math.min(free, end * (1.45 * shelf * (0.6 + 0.4 * h2(id, q, 6)) + (gone ? 0.02 + 0.05 * h2(id, q, 7) : 0.1 + 0.5 * big * h2(id, q, 8)))), low = far(1), top = far(2), up = end * (0.3 * shelf + (gone ? -0.12 : 0.08 + 0.75 * big * h2(id, k, 9))), deep = 1.45 + 1.2 * shelf, bed = 0.62 + 0.3 * h2(id, k, 10) + 0.3 * shelf, back = 0.5 + 0.9 * h2(id, k, 11), skew = 0.22 * (h2(id, k, 12) - 0.5), tip = 0.16 * (h2(id, k, 13) - 0.5), m = last - from
      // [out over the cut, height over the rock, or over the skin where `true`]
      const line = [[0.32, -deep - 0.4], [-low * 0.8, -deep + 0.18], [-low, -bed - 0.02], [-top * 0.86, -bed], [-top, up - 0.09], [-top + 0.08, up], [back, up * 0.95 + 0.02, true], [back + 0.12, -0.3, true]]
      const at = (i, j) => { const q = from + i, [x, z, a, e, s] = pts[q % pts.length], t = i / m - 0.5, rough = i === 0 || i === m ? 0 : 1, [o, h, skin] = line[j], cut = j > 0 && j < 6 && free > 0.2, out = o + (cut ? skew * t * Math.min(1, -o * 4) + rough * 0.05 * (h2(q, j, 14 + r) - 0.5) : 0), X = x + a * out, Z = z + e * out; void s; return [X, (skin ? skinAt(X, Z) : H(x, z)) + h + (j > 3 && j < 7 ? tip * t + rough * 0.05 * (h2(q, j, 15 + r) - 0.5) : 0), Z] }
      const p = at(0, 5), q = at(m, 5), o = at(0, 6), flip = (q[2] - p[2]) * (o[0] - p[0]) - (q[0] - p[0]) * (o[2] - p[2]) <= 0; c.patch((_, __, i, j) => at(i, j), m, 7, land, { flip, flat: true })
      // its two ends, seen where the neighbour stands less far out
      for (const i of [0, m]) { const S = line.map((_, j) => at(i, j)), y = H(pts[(from + i) % pts.length][0], pts[(from + i) % pts.length][1]); c.patch((_, v, a, j) => { const [x, h, z] = S[j]; const e = pts[(from + i) % pts.length]; return a ? [x, h, z] : [e[0] + e[2] * 0.3, Math.min(h, y + up - 0.05), e[1] + e[3] * 0.3] }, 1, 6, land, { flip: flip === (i === 0), flat: true }) }
      from = last
    }
  })
}
