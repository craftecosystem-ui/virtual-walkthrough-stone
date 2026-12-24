/**
 * Faces that show their back, or stand on edge against the stone they belong to: where carving is folded over itself, a pale torn sliver is seen. A triangle is turned when it faces away from
 * all three of its points' normals together; it counts once it is larger than four square millimetres, for of anything smaller nothing can be seen.
 * folds(chunk) -> [{ n, area, from, at }], one for each place in the carving's source that made some, the worst first.
 */
const LEAST = 4e-6, LEAN = -0.05
/** The turned triangles themselves: tell(t, area) for each, t where it begins in the list. */
export function turnedOnes({ p, n, i }, tell) {
  for (let t = 0; t < i.length; t += 3) {
    const [x, y, z] = across(p, i, t), l = Math.hypot(x, y, z); if (l / 2 < LEAST) continue
    const N = [0, 1, 2].map((e) => n[i[t] * 3 + e] + n[i[t + 1] * 3 + e] + n[i[t + 2] * 3 + e]), m = Math.hypot(...N); if (m > 1e-6 && (x * N[0] + y * N[1] + z * N[2]) / (l * m) < LEAN) tell(t, l / 2)
  }
}
const across = (p, i, t) => { const a = i[t] * 3, b = i[t + 1] * 3, d = i[t + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[d] - p[a], vy = p[d + 1] - p[a + 1], vz = p[d + 2] - p[a + 2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] }
/** Turns the points of such faces halfway between the faces that really meet in them, each weighed by its corner there. Two or three rounds, for one that is turned may leave its neighbour behind. */
export function righted(c, rounds = 3) {
  const { p, n, i } = c; for (let r = 0; r < rounds; r++) {
    const sum = new Map(); turnedOnes(c, (t) => { for (let e = 0; e < 3; e++) sum.set(i[t + e], [0, 0, 0]) }); if (!sum.size) return c
    for (let t = 0; t < i.length; t += 3) for (let e = 0; e < 3; e++) { const s = sum.get(i[t + e]); if (!s) continue; const g = across(p, i, t), l = Math.hypot(...g); if (l < 1e-12) continue; const [o, a, b] = [e, (e + 1) % 3, (e + 2) % 3].map((q) => i[t + q] * 3), u = [0, 1, 2].map((q) => p[a + q] - p[o + q]), v = [0, 1, 2].map((q) => p[b + q] - p[o + q]), w = Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v))))); for (let q = 0; q < 3; q++) s[q] += (g[q] / l) * w }
    for (const [v, s] of sum) { const l = Math.hypot(...s); if (l > 0.05) for (let q = 0; q < 3; q++) n[v * 3 + q] = s[q] / l }
  }
  return c
}
export function folds(c) {
  const by = new Map(), from = c.from ?? []; let k = 0
  turnedOnes(c, (t, area) => { while (k + 1 < from.length && from[k + 1][0] <= t) k++; const who = from.length ? from[k][1].slice(0, 3).join(' < ') : '', a = c.i[t] * 3, f = by.get(who) ?? { n: 0, area: 0, from: who, at: [0, 1, 2].map((e) => +c.p[a + e].toFixed(2)) }; f.n++; f.area += area; by.set(who, f) })
  return [...by.values()].sort((a, b) => b.area - a.area)
}
