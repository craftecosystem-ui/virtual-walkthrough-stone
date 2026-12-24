/**
 * Second faces on built stone of the terrace. kit/land.mjs lays a face of the mountain's own stone two millimetres behind whatever might be seen from behind (backed); the bench, the kiosk and the
 * pavement's edge got some too, and the finished file, which keeps places in steps of six millimetres, has pressed them into the plane of their fronts, where they stand on the carved edge as dark
 * rags. Built stone is closed, nobody gets behind it: there they go. The mountain's own second faces all stay. For pluck.mjs.
 */
import { MAT } from './stone.mjs'

export function twice({ pos: p, lists: [fine, far], stone }) {
  const C = 0.02, NEAR = 0.012, FLAT = 0.004, bin = new Map(), cell = (m) => m.map((v) => Math.floor(v / C)), key = (x, y, z) => ((x + 20000) * 40000 + y + 20000) * 40000 + z + 20000, mark = new Uint8Array(p.length / 3), gone = new Set()
  const form = (t) => { const q = [0, 1, 2].map((k) => [0, 1, 2].map((a) => p[fine[t + k] * 3 + a])), u = q[1].map((v, a) => v - q[0][a]), w = q[2].map((v, a) => v - q[0][a]), N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...N); return l < 1e-9 ? null : { q, N: N.map((v) => v / l), m: [0, 1, 2].map((a) => (q[0][a] + q[1][a] + q[2][a]) / 3) } }
  const rock = (t) => [0, 1, 2].every((k) => stone(fine[t + k]) === MAT.land)
  for (let t = 0; t < fine.length; t += 3) { if (fine[t] === fine[t + 1] || [0, 1, 2].some((k) => stone(fine[t + k]) === MAT.land)) continue; const f = form(t); if (!f) continue; const k = key(...cell(f.m)), l = bin.get(k); if (l) l.push(f); else bin.set(k, [f]) }
  for (let t = 0; t < fine.length; t += 3) {
    if (fine[t] === fine[t + 1] || !rock(t)) continue; const f = form(t); if (!f) continue; const c = cell(f.m)
    find: for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const g of bin.get(key(c[0] + x, c[1] + y, c[2] + z)) ?? []) {
      if (f.N[0] * g.N[0] + f.N[1] * g.N[1] + f.N[2] * g.N[2] > -0.8 || !f.q.every((a) => g.q.some((b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < NEAR))) continue
      for (let k = 0; k < 3; k++) mark[fine[t + k]] = 1
      // how far behind its front each corner lies: where one of them does not, the two fight
      if (f.q.some((a) => -g.N.reduce((s, n, k) => s + n * (a[k] - g.q[0][k]), 0) < FLAT)) gone.add(t); break find
    }
  }
  return (k, t) => (k ? [0, 1, 2].every((q) => mark[far[t + q]]) : gone.has(t))
}
