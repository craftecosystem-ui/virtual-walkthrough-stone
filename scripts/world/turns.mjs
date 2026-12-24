/**
 * A sheet of carving repeats along its length, and a corner's place on it is kept as a number from 0 to 32 (light.mjs, shaders.ts). Whoever lays a sheet by the place in the world gets
 * numbers under nought west and north of the middle, and long mouldings count on past 32. All of those would be kept as 0 or 32: one line of the sheet drawn out over the whole face, like
 * the grain of wood. Each piece of stone that hangs together is therefore moved by whole turns until it starts between 0 and 1; one that is still too long is cut into lengths. It looks the same, and fits.
 */
export const TURNS = 32
const PART = 24
/** The same stone, laid out flat (charts.mjs), with places on its sheets that can be kept. */
export function turned(o) {
  const O = o.map.orn, n = O.length / 4, laid = (v) => O[v * 4 + 2] >= 0; let bad = false; for (let v = 0; v < n && !bad; v++) bad = laid(v) && (O[v * 4] < 0 || O[v * 4] > TURNS); if (!bad) return o
  const up = Uint32Array.from({ length: n }, (_, v) => v), top = (v) => { while (up[v] !== v) v = up[v] = up[up[v]]; return v }, lo = new Float64Array(n).fill(Infinity), hi = new Float64Array(n).fill(-Infinity)
  for (let t = 0; t < o.i.length; t += 3) { const a = top(o.i[t]); up[top(o.i[t + 1])] = a; up[top(o.i[t + 2])] = a }
  for (let v = 0; v < n; v++) if (laid(v)) { const r = top(v); lo[r] = Math.min(lo[r], O[v * 4]); hi[r] = Math.max(hi[r], O[v * 4]) }
  const orn = O.slice(); for (let v = 0; v < n; v++) if (laid(v)) orn[v * 4] = Math.max(0, O[v * 4] - Math.floor(lo[top(v)] + 1e-6))
  const M = o.map, q = { ...o, p: o.p.slice(), n: o.n.slice(), m: o.m.slice(), i: Array.from(o.i), map: { ...M, of: M.of.slice(), uv: M.uv.slice(), tan: M.tan.slice(), orn } }, twin = new Map(), long = (v) => laid(v) && hi[top(v)] - lo[top(v)] > TURNS - 1
  for (let t = 0; t < o.i.length; t += 3) {
    const f = [o.i[t], o.i[t + 1], o.i[t + 2]]; if (!long(f[0])) continue
    const k = Math.floor(Math.min(...f.map((v) => orn[v * 4])) / PART); if (!k) continue
    f.forEach((v, e) => { const key = k * 16777216 + v; let w = twin.get(key); if (w === undefined) { twin.set(key, (w = q.m.length)); const put = (a, size) => { for (let s = 0; s < size; s++) a.push(a[v * size + s]) }; put(q.p, 3); put(q.n, 3); put(q.m, 1); put(q.map.of, 1); put(q.map.uv, 2); put(q.map.tan, 3); put(orn, 4); orn[w * 4] -= k * PART } q.i[t + e] = w })
  }
  for (const v of new Set(q.i)) if (orn[v * 4 + 2] >= 0 && orn[v * 4] > TURNS + 0.01) throw new Error(`one face reaches ${orn[v * 4].toFixed(1)} turns along its sheet: more than ${TURNS} cannot be kept`)
  return { ...q, verts: q.m.length }
}
