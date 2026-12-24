/**
 * Figures that stand free of their ground: the sheets of figures.py laid as bodies. The front is a net as fine as is asked for, cut along the outline itself; behind the outline the stone
 * goes back under the figure to the ground, so that light from the side finds an edge and a dark behind it. crowned() puts four faces of them round the head of a stone of post.mjs.
 */
import fs from 'node:fs'
import path from 'node:path'
import { drawn, fine, RELIEFS, TILE } from '../pillar.mjs'

const DEEP = 0.4, N = 512, read = new Map(), lerp = (a, b, t) => a + (b - a) * t
/** Where the sheets of heads hold their faces: four on each, two beside each other, under a strip of bare stone that grows darker to the right (figures.py). */
const RAMP = 34, ROW = (1024 - RAMP) / 2, FACE = { w: 1.5, h: 1 }
export const DARK = (sky) => [Math.min(0.985, Math.max(0.015, (1 - sky) / 0.97)), 1 - 14 / 1024]
export const headFace = (q) => { const k = [60, 61, 62, 45][q >> 2], c = q % 2, r = (q % 4) >> 1; return { k, u0: c / 2, v0: 1 - (RAMP + (r + 1) * ROW) / 1024, ...FACE } }
function heights(k) {
  if (!read.has(k)) { const f = path.join(RELIEFS, `relief-${k}.u16`); if (!fs.existsSync(f)) drawn([k]); const here = fs.existsSync(f); if (!here && !globalThis.BARE_STONE) throw new Error(`sheet ${k} of the figures is missing`); read.set(k, here ? new Uint16Array(new Uint8Array(fs.readFileSync(f)).buffer) : null) }
  return read.get(k)
}
/**
 * round: metres, the thickest a limb is taken for. Then every front point has its own way of facing (`n`, of the form without its fine cutting), and the edge does not go straight back: it turns under the figure as
 * a limb turns, by the limb's own thickness, and from there a narrow, rough neck goes into the ground. For sheets whose heights are `rounded` and whose lean is only the fine cutting (figures.py, SOFT). `rings` points to a rib.
 */
/** The figures of one window as a net: front [x, y, z], and the edge that goes back under them. x from the window's middle, y from its foot, z from the ground. */
export function figures({ k, u0, v0, w, h }, step, { under = 0.045, sink = 0.012, round = 0, form: fine_ = 0.01 /* what is finer than this is the sheet's to show, not the net's: the first number of SOFT in figures.py */ } = {}) {
  const d = heights(k); if (!d) return null
  const [W, T] = TILE[k], px = W / N, py = T / N, nx = Math.round(w / px), ny = Math.round(h / py), i0 = Math.round(u0 * N), foot = Math.round((1 - v0) * N), M = new Float32Array(nx * ny), H = new Float32Array(nx * ny)
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const v = d[(foot - 1 - j) * N + i0 + i]; if (v) { M[j * nx + i] = 1; H[j * nx + i] = (v / 65535) * DEEP } }
  const blur = (A, s) => { const r = Math.ceil(s * 2.6), g = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * s * s))), t = g.reduce((a, b) => a + b), out = new Float32Array(A.length), tmp = new Float32Array(A.length)
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let q = 0; for (let e = -r; e <= r; e++) { const x = i + e; if (x >= 0 && x < nx) q += A[j * nx + x] * g[e + r] } tmp[j * nx + i] = q / t }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let q = 0; for (let e = -r; e <= r; e++) { const y = j + e; if (y >= 0 && y < ny) q += tmp[y * nx + i] * g[e + r] } out[j * nx + i] = q / t } return out }
  const s = Math.max(0.6, (step * 0.42) / px), soft = blur(M, Math.max(0.6, (step * 0.32) / px)), m = blur(M, s), z = blur(H, s), wide = blur(M, 0.022 / px)
  const spot = (A, x, y) => { const a = (x + w / 2) / px - 0.5, b = y / py - 0.5, i = Math.floor(a), j = Math.floor(b), p = a - i, q = b - j, g = (e, o) => (e < 0 || o < 0 || e >= nx || o >= ny ? 0 : A[o * nx + e]); return lerp(lerp(g(i, j), g(i + 1, j), p), lerp(g(i, j + 1), g(i + 1, j + 1), p), q) }
  const cx = Math.round(w / step), cy = Math.round(h / step), X = (i) => -w / 2 + (w * i) / cx, Y = (j) => (h * j) / cy, F = new Float32Array((cx + 1) * (cy + 1)); for (let j = 1; j < cy; j++) for (let i = 1; i < cx; i++) F[j * (cx + 1) + i] = spot(soft, X(i), Y(j))
  // the window's own foot is the slab the figures stand on: they go down into it
  for (let i = 1; i < cx; i++) F[i] = spot(soft, X(i), py * 0.6) * 1.9
  const front = [], tri = [], key = new Map(), edge = [], rim = [], rims = [], add = (id, x, y) => { let v = key.get(id); if (v === undefined) { key.set(id, (v = front.length)); const a = spot(m, x, y); front.push([x, y, a > 0.02 ? spot(z, x, y) / a : 0.08]) } return v }
  const cross = (i, j, e, o) => { const swap = o < j || e < i, a = swap ? [e, o] : [i, j], b = swap ? [i, j] : [e, o], f = F[a[1] * (cx + 1) + a[0]], g = F[b[1] * (cx + 1) + b[0]], t = Math.min(0.97, Math.max(0.03, (0.54 - f) / (g - f))); return add(`${a}|${b}`, lerp(X(a[0]), X(b[0]), t), lerp(Y(a[1]), Y(b[1]), t)) }
  for (let j = 0; j < cy; j++) for (let i = 0; i < cx; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], on = c.map(([a, b]) => F[b * (cx + 1) + a] > 0.54); if (!on.some(Boolean)) continue
    const p = []; for (let q = 0; q < 4; q++) { const n = (q + 1) % 4; if (on[q]) p.push([add(`${c[q]}`, X(c[q][0]), Y(c[q][1])), 0]); if (on[q] !== on[n]) p.push([cross(...c[q], ...c[n]), on[q] ? 1 : 2]) }
    if (p.length === 4 && on.every(Boolean) && Math.abs(front[p[0][0]][2] - front[p[2][0]][2]) > Math.abs(front[p[1][0]][2] - front[p[3][0]][2])) p.push(p.shift())
    for (let q = 1; q < p.length - 1; q++) tri.push(p[0][0], p[q][0], p[q + 1][0]); p.forEach(([v, a], q) => { const n = p[(q + 1) % p.length]; if (a === 1 && n[1] === 2) edge.push([v, n[0]]) })
  }
  const at = new Map(), back = (v) => {
    if (at.has(v)) return at.get(v); const [x, y, top] = front[v], e = 0.012; let gx = spot(wide, x + e, y) - spot(wide, x - e, y), gy = spot(wide, x, y + e) - spot(wide, x, y - e); const l = Math.hypot(gx, gy) || 1; gx /= l; gy /= l
    let thick = 0.012; while (thick < 0.16 && spot(M, x + gx * thick, y + gy * thick) > 0.5) thick += 0.006; const deep = Math.min(under, thick * 0.3, top * 0.5), b = rim.length, l2 = Math.hypot(deep, top)
    for (const [f, sky] of [[0, 0.5], [0.5, 0.22], [1, 0.04]]) { const q = f * f * 0.4 + f * 0.6; rim.push({ p: [x + gx * deep * q, y + gy * deep * q, lerp(top, -sink, f)], n: [(-gx * top) / l2, (-gy * top) / l2, -deep / l2], sky }) } at.set(v, b); return b }
  for (const [a, b] of edge) { const p = back(a), q = back(b); for (let r = 0; r < 2; r++) rims.push(p + r, p + r + 1, q + r, q + r, p + r + 1, q + r + 1) }
  if (round) { // sunk from the outline in five steps: a quarter turn, then the neck
    const form = blur(M, fine_ / px), mass = blur(H, fine_ / px), top = (x, y) => { const a = spot(form, x, y); return a > 0.02 ? spot(mass, x, y) / a : 0 }, rough = (x, y) => Math.sin(x * 71 + Math.sin(y * 53) * 2) * Math.sin(y * 67 + Math.sin(x * 41) * 2)
    // the outline runs even, and what the ribs do changes slowly along it: neighbours on the outline are averaged, over about 3 cm. The form is steepest there, so a hair's breadth to the side is much in depth: the depths of the outline are evened further, and the points next to it follow to all sides, or triangles would fold over and the edge show as a comb
    const next = new Map(), calm = (A, times) => { for (let t = 0; t < times; t++) { const old = new Map(A); for (const [v, near] of next) { const a = old.get(v); A.set(v, a.map((o, i) => o * 0.5 + (near.reduce((q, u) => q + old.get(u)[i], 0) / near.length) * 0.5)) } } return A }
    for (const [a, b] of edge) { next.set(a, [...(next.get(a) ?? []), b]); next.set(b, [...(next.get(b) ?? []), a]) }
    for (const [v, p] of calm(new Map([...next.keys()].map((v) => [v, [...front[v]]])), 2)) front[v] = p
    const even = Math.max(4, Math.round((0.05 / step) ** 2)); for (const [v, [z]] of calm(new Map([...next.keys()].map((v) => [v, [front[v][2]]])), even)) front[v][2] = z
    const beside = new Map(); for (let t = 0; t < tri.length; t += 3) for (let e = 0; e < 3; e++) { const a = tri[t + e], b = tri[t + ((e + 1) % 3)]; if (!next.has(a)) (beside.get(a) ?? beside.set(a, new Set()).get(a)).add(b); if (!next.has(b)) (beside.get(b) ?? beside.set(b, new Set()).get(b)).add(a) }
    const inner = [...beside].filter(([, near]) => [...near].some((u) => next.has(u))); for (let t = 0; t < 4; t++) { const p = inner.map(([v, near]) => front[v].map((o, i) => o * 0.5 + ([...near].reduce((q, u) => q + front[u][i], 0) / near.size) * 0.5)); inner.forEach(([v], i) => { front[v] = p[i] }) }
    const way = calm(new Map([...next.keys()].map((v) => {
      const [x, y] = front[v], e = 0.012; let gx = spot(wide, x + e, y) - spot(wide, x - e, y), gy = spot(wide, x, y + e) - spot(wide, x, y - e); const l = Math.hypot(gx, gy) || 1; gx /= l; gy /= l
      let thick = 0.008; while (thick < round * 2 && spot(M, x + gx * thick, y + gy * thick) > 0.5) thick += 0.004
      return [v, [gx, gy, thick / 2]]
    })), Math.max(3, Math.round((0.03 / step) ** 2)))
    const n = front.map(([x, y]) => { const e = 0.005, a = (top(x + e, y) - top(x - e, y)) / (2 * e), b = (top(x, y + e) - top(x, y - e)) / (2 * e), l = Math.hypot(a, b, 1); 
      // towards the outline a point faces ever more outward, over about 2 cm: were it left to the last row of triangles, that row would show
      const h = 0.012, gx = (spot(wide, x + h, y) - spot(wide, x - h, y)) / (2 * h), gy = (spot(wide, x, y + h) - spot(wide, x, y - h)) / (2 * h), g = Math.hypot(gx, gy), w = Math.min(1, (g * 0.022) / 0.38) ** 3, m = [(-a / l) * (1 - w) - (gx / (g || 1)) * w, (-b / l) * (1 - w) - (gy / (g || 1)) * w, (1 - w) / l + w * 0.12], q = Math.hypot(...m); return m.map((o) => o / q) }), ring = [], tris = [], first = new Map(), R = 5
    const rib = (v) => {
      if (first.has(v)) return first.get(v); const [x, y, z] = front[v], [ax, ay, r] = way.get(v), l = Math.max(0.3, Math.hypot(ax, ay)), gx = ax / l, gy = ay / l
      const down = Math.min(r, (z + sink) * 0.6), wild = 1 + 0.12 * rough(x, y), P = [[0, z], [r * 0.13, z - down * 0.5], [r * 0.42, z - down * 0.87], [r * 0.74, z - down], [r * 0.62 * wild, -sink]], b = ring.length
      // the ways it faces: straight out at the outline, then ever more to the back, and out again at the neck
      const N = [[1, 0.12], [0.87, -0.5], [0.45, -0.89], [0.55, -0.83], [0.98, 0.2]], sky = [0.72, 0.5, 0.28, 0.12, 0.03]; P.forEach(([i, d], q) => { const [o, k] = N[q], t = Math.hypot(o, k); ring.push({ p: [x + gx * i, y + gy * i, d], n: [(-gx * o) / t, (-gy * o) / t, k / t], sky: sky[q] }) }); n[v] = ring[b].n; first.set(v, b); return b }
    for (const [a, b] of edge) { const p = rib(a), q = rib(b); for (let r = 0; r < R - 1; r++) tris.push(p + r, p + r + 1, q + r, q + r, p + r + 1, q + r + 1) }
    return { front, n, tri, rim: ring, rims: tris, behind: front.map(([x, y], v) => (first.has(v) ? [...ring[first.get(v) + R - 1].p] : [x, y, -sink])), edge, at: first, rings: R }
  }
  // the back: the same net without its relief, closed on the edge's inner line, for figures that stand out past a corner
  const behind = front.map(([x, y], v) => (at.has(v) ? [...rim[at.get(v) + 2].p] : [x, y, -sink]))
  return { front, tri, rim, rims, behind, edge, at, n: null, rings: 3 }
}
/** The window of a single figure, by its name (data/figures/alone.json, which figures.py reads too). */
const ALONE = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../data/figures/alone.json'), 'utf8'))
export const aloneAt = (name) => { const o = ALONE[name]; return { k: o.sheet, u0: o.from / 3.2, v0: 0, w: o.to - o.from, h: 1.72 } }
/** Sets the figures of a window before a wall (a Face): the middle of their feet at a, b, their ground at depth d. The front has one place on the light map, the edge its own strips. */
export function stand(f, win, [a, b, d], step, { thin = 0.0025, turned = false, ...o } = {}) {
  const g = figures(win, step, { sink: 0.03, round: 0.09, ...o }), c = f.c, M = c.map; if (!g) return
  const s = turned ? -1 : 1, at = ([x, y, z]) => f.S(a + s * x, b + y, d + z), face = (p, m) => f.faces([a + s * p[0], b + p[1], d + p[2]], [s * m[0], m[1], m[2]]), [A, B, D] = f.ways(a, b, d), T = A.map((v) => v * s), hand = (T[1] * B[2] - T[2] * B[1]) * D[0] + (T[2] * B[0] - T[0] * B[2]) * D[1] + (T[0] * B[1] - T[1] * B[0]) * D[2] < 0 ? -1 : 1, tl = Math.hypot(...T), tan = T.map((v) => v / tl), scale = fine(b + 1 - (c.floor ?? 0))
  const put = (p, m, t, uv, orn, id) => { c.p.push(...at(p)); c.n.push(...face(p, m)); c.m.push(f.mat); M.of.push(id); M.uv.push(uv[0] * scale, uv[1] * scale); M.tan.push(...t); M.orn.push(...orn, hand) }, tris = (l, base) => { for (let k = 0; k < l.length; k += 3) c.i.push(base + l[k], base + l[k + (hand > 0 ? 1 : 2)], base + l[k + (hand > 0 ? 2 : 1)]) }
  const along = (p, m) => { const l = Math.hypot(m[2], m[0]) || 1; return face(p, [m[2] / l, 0, -m[0] / l]) } // to the right on a surface that turns
  c.trace(); c.pad(); let base = c.verts, first = c.i.length, id = M.charts.push([win.w * scale, win.h * scale]) - 1
  g.front.forEach((p, v) => put(p, g.n ? g.n[v] : [0, 0, 1], g.n ? along(p, g.n[v]) : tan, [p[0] + win.w / 2, p[1]], [win.u0 + (p[0] + win.w / 2) / TILE[win.k][0], win.v0 + p[1] / TILE[win.k][1], win.k], id)); tris(g.tri, base); if (thin) c.thin(base, first, thin)
  // the edge, followed along the outline and laid in strips of a metre and a half
  const next = new Map(g.edge), ends = new Set(g.edge.map((e) => e[1])), left = new Set(next.keys()), begin = [...left].filter((v) => !ends.has(v))
  while (left.size) {
    let v = begin.pop() ?? left.values().next().value; if (!left.has(v)) continue
    while (v !== undefined && left.has(v)) {
      const run = [[v, 0]]; let l = 0; while (left.has(v) && l < 1.5) { left.delete(v); const w = next.get(v), p = g.front[v], q = g.front[w]; l += Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); run.push([w, l]); v = w }
      const deep = Math.max(...run.map(([w]) => g.front[w][2])) + 0.03; id = M.charts.push([l * scale, deep * scale]) - 1; base = c.verts; const list = []
      for (const [w, x] of run) { const r = g.at.get(w); for (let e = 0; e < g.rings; e++) { const { p, n, sky } = g.rim[r + e], h = face(p, [-n[1], n[0], 0]); put(p, n, h, [x, (deep * (g.rings - 1 - e)) / (g.rings - 1)], [...DARK(sky), win.k], id) } }
      for (let k = 0; k < run.length - 1; k++) for (let e = 0; e < g.rings - 1; e++) { const p = k * g.rings + e, q = p + g.rings; list.push(p, p + 1, q, q, p + 1, q + 1) } tris(list, base)
    }
  }
}
/**
 * A stone of standing() whose line has, from `from` to `to`, a plain square of half-width `box`: it stays so for shadows, walking and the light, which falls where the figures' fronts are.
 * Carved, the square gives way to a core of half-width `core` with a face of figures on each side, between a slab they stand on (`below` wide) and one over their heads (`above`).
 */
export function crowned(stone, { from, to, box, core, below, above, faces }) {
  const Q = Math.PI / 4, own = new Set(faces.map((q) => headFace(q).k)), across = (x) => { const a = Math.atan(Math.min(0.999, Math.max(-0.999, x / box))); return 0.25 * (Math.tan(a) + a / Q) }
  async function make(o) {
    const s = await stone.make(o); if (o.carve === false || faces.some((q) => !heights(headFace(q).k))) return s
    // how light lies along the box: two of its points tell it for every height
    const low = { y: 1e9 }, high = { y: -1e9 }; for (let v = 0; v < s.p.length / 3; v++) if (own.has(s.orn[v * 3 + 2])) { const y = s.p[v * 3 + 1]; if (y < low.y) { low.y = y; low.v = s.uv[v * 2 + 1] } if (y > high.y) { high.y = y; high.v = s.uv[v * 2 + 1] } }
    const up = (y) => lerp(low.v, high.v, Math.min(1, Math.max(0, (y - low.y) / (high.y - low.y)))), i = []; for (let t = 0; t < s.i.length; t += 3) if (!own.has(s.orn[s.i[t] * 3 + 2])) i.push(s.i[t], s.i[t + 1], s.i[t + 2])
    const p = [], n = [], tan = [], uv = [], orn = [], I = [], step = o.col <= 0.02 ? 0.013 : o.col <= 0.04 ? 0.028 : 0.05
    faces.forEach((q, f) => {
      const win = headFace(q), a = f * 2 * Q, c = Math.cos(a), S = Math.sin(a), turn = ([x, y, z]) => [c * x + S * z, y, c * z - S * x], base = () => p.length / 3
      const put = (P, m, t, [u, v]) => { p.push(...turn([P[0], P[1], P[2]])); n.push(...turn(m)); tan.push(...turn(t)); uv.push(((across(P[0]) + 0.5 + f) / 4) * stone.chart.w, up(P[1])); orn.push(u, v, win.k) }, place = (x, y) => [win.u0 + (x + win.w / 2) / TILE[win.k][0], win.v0 + y / TILE[win.k][1]]
      const g = figures(win, step, { round: 0.055 }), e = to - from; let b = base(); g.front.forEach(([x, y, z], v) => { const m = g.n[v], l = Math.hypot(m[0], m[2]) || 1; put([x, from + y, core + z], m, [m[2] / l, 0, -m[0] / l], place(x, y)) }); for (const v of g.tri) I.push(b + v)
      b = base(); for (const r of g.rim) { const [x, y, z] = r.p, l = Math.hypot(r.n[0], r.n[1]) || 1; put([x, from + y, core + z], r.n, [-r.n[1] / l, r.n[0] / l, 0], DARK(r.sky)) } for (const v of g.rims) I.push(b + v)
      b = base(); for (const [x, y, z] of g.behind) put([x, from + y, core + z], [0, 0, -1], [1, 0, 0], DARK(0.12)); for (let t = 0; t < g.tri.length; t += 3) { const [q0, q1, q2] = [g.tri[t], g.tri[t + 1], g.tri[t + 2]]; if ([q0, q1, q2].some((v) => Math.abs(g.behind[v][0]) > core - 0.03)) I.push(b + q0, b + q2, b + q1) }
      b = base(); for (const y of [0, e]) for (const x of [-core, core]) put([x, from + y, core], [0, 0, 1], [1, 0, 0], place(x, Math.min(y, win.h - 0.004))); I.push(b, b + 1, b + 3, b, b + 3, b + 2)
      for (const [y, r, m] of [[from, below, 1], [to, above, -1]]) { b = base(); for (const [x, z, sky] of [[-r, r, 0.8], [r, r, 0.8], [core, core, 0.15], [-core, core, 0.15]]) put([x, y, z], [0, m, 0], [1, 0, 0], DARK(sky)); I.push(...(m > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map((v) => b + v)) }
    })
    let J = new Uint32Array(I); const { MeshoptSimplifier: M } = await import('meshoptimizer'); await M.ready; [J] = M.simplifyWithAttributes(J, new Float32Array(p), 3, new Float32Array(n), 3, [0.004, 0.004, 0.004], null, 0, o.error * 0.5, ['ErrorAbsolute'])
    const out = { p: [], n: [], tan: [], uv: [], orn: [], i: [] }, map = new Map(), take = (src, v, id) => { let w = map.get(id); if (w === undefined) { map.set(id, (w = out.p.length / 3)); for (const [key, z] of [['p', 3], ['n', 3], ['tan', 3], ['uv', 2], ['orn', 3]]) for (let e = 0; e < z; e++) out[key].push(src[key][v * z + e]) } out.i.push(w) }
    for (const v of i) take(s, v, v); for (const v of J) take({ p, n, tan, uv, orn }, v, `f${v}`); return out
  }
  return { ...stone, make }
}
