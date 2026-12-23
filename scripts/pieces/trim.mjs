/**
 * Cuts away what the camera caught besides the sculpture: a scale board, a patch of ground, a wall, a loose rod.
 * trim.json lists the cuts per piece; finish.mjs and full.mjs make the same ones, after turning and before sizing.
 * All numbers are fractions of the turned scan's box (x left to right, y up, z back to front), so every level agrees.
 *   planes:  [nx, ny, nz, d]      keep what has nx*x + ny*y + nz*z >= d; triangles are split, so the edge is clean
 *   cut:     [[plane,…],…]        before all else, take away what lies inside every plane of a group: a ruler, a backdrop, a rod. The triangles are
 *                                 split, so nothing outside the group is touched
 *   front:   [[x,y],…]            a convex outline seen from the front, anticlockwise; keep what is inside
 *   outline: [[x,y],…]            the same for an outline that is not convex, anticlockwise: a wall that ends right behind the stone, cut round it
 *   cap:     [x,y,z]              close the holes the planes leave, in the colour of the stone nearest this point
 *   hull:    true                 with cap: the cut outline has gaps, so close it with its convex outline instead
 *   knit:    true                 with cap: the cut outline has gaps and is not convex, so its parts are joined end to nearest end
 *   edge:    [[x,z],…]            with cap: the outline of a level cut is broken where something stood before the stone; its parts are taken
 *                                 in order round the middle and the gaps between them follow these corners
 *   boxes:   [x0,x1,y0,y1,z0,z1]  drop the triangles whose middle lies inside
 *   foot:    { y, poly: [[x,z],…] } below y, keep only what stands on this outline (triangles are split along y)
 *   islands: 0.02                 drop loose pieces with less than this share of the largest one's surface
 *   loose:   true                 drop only the loose pieces that reach outside the largest one's box, which would shift the work on its stand; the rest stay
 *   back:    0                    a relief scanned from the front only is an open shell: carry its outer edge straight back to
 *                                 this z and close it there, in the colour of the stone nearest cap; the carving is not touched
 *   fill:    { under, from }      close the holes the scan left: every open outline shorter than `under` (in heights of the piece),
 *                                 with the smallest surface that spans it, plain, in the colour of the nearest of the `from` points;
 *                                 with `box` [x0,x1,y0,y1,z0,z1] only the outlines whose middle lies inside it
 *   rods:    { colour, at }       plain round rods that carry a work whose legs are lost, each [x, z, from y, to y, radius in heights of the piece], in the
 *                                 colour of the point nearest colour. They stand where the museum's own mount did, and are no part of the work
 *   note:    '…'                  for the reader; not used
 */
import { getBounds } from '@gltf-transform/core'
import { ShapeUtils, Vector2 } from 'three'

const SEM = ['POSITION', 'TEXCOORD_0', 'NORMAL']
export function trim(doc, spec) {
  if (!spec) return 0
  const root = doc.getRoot(), b = getBounds(root.listScenes()[0]), size = b.max.map((v, i) => v - b.min[i] || 1), buf = root.listBuffers()[0]
  const prims = root.listMeshes().flatMap((m) => m.listPrimitives().map((p) => [m, p]))
  const planes = [...(spec.planes ?? []), ...(spec.front ?? []).map(([x, y], i, P) => { const [u, v] = P[(i + 1) % P.length]; return [y - v, u - x, 0, (y - v) * x + (u - x) * y] })]
  let cut = 0
  const soups = prims.map(([, p]) => {
    const sem = SEM.filter((s) => p.getAttribute(s)), n = sem.map((s) => p.getAttribute(s).getElementSize()), w = n.reduce((a, c) => a + c, 0), N = p.getAttribute('POSITION').getCount()
    const v = [], e = []
    for (let i = 0; i < N; i++) sem.forEach((s) => { p.getAttribute(s).getElement(i, e); for (let k = 0; k < p.getAttribute(s).getElementSize(); k++) v.push(e[k]) })
    const ix = p.getIndices(); return { sem, n, w, v, t: ix ? Array.from(ix.getArray()) : Array.from({ length: N }, (_, i) => i) }
  })
  const at = (s, i, k) => (s.v[i * s.w + k] - b.min[k]) / size[k]
  /** Splits a soup by a signed distance; returns the triangles on either side. */
  const split = (s, dist, rim) => {
    const keep = [], drop = [], seam = new Map()
    const mid = (i, j, di, dj) => { const a = Math.min(i, j), c = Math.max(i, j), key = a * 4294967296 + c; let r = seam.get(key); if (r === undefined) { const f = i < j ? di / (di - dj) : dj / (dj - di); r = s.v.length / s.w; for (let k = 0; k < s.w; k++) s.v.push(s.v[a * s.w + k] * (1 - f) + s.v[c * s.w + k] * f); seam.set(key, r) } return r }
    for (let q = 0; q < s.t.length; q += 3) {
      const T = [s.t[q], s.t[q + 1], s.t[q + 2]], D = T.map(dist)
      if (D.every((d) => d >= 0)) { keep.push(...T); continue }
      if (D.every((d) => d < 0)) { drop.push(...T); continue }
      const A = [], B = [], M = []
      for (let k = 0; k < 3; k++) { const j = (k + 1) % 3; (D[k] >= 0 ? A : B).push(T[k]); if (D[k] >= 0 !== D[j] >= 0) { const m = mid(T[k], T[j], D[k], D[j]); A.push(m); B.push(m); M.push(m) } }
      if (rim && M.length === 2) rim.push(M.map((i) => [0, 1, 2].map((k) => s.v[i * s.w + k])))
      for (const [P, out] of [[A, keep], [B, drop]]) for (let k = 2; k < P.length; k++) out.push(P[0], P[k - 1], P[k])
    }
    return [keep, drop]
  }
  /** Fills the outlines a cut left open: loops by position, inner ones as holes, all in one colour of the stone. */
  const close = (rim, n) => {
    const key = (p) => p.map((v, k) => Math.round(((v - b.min[k]) / size[k]) * 2e5)).join(), at3 = new Map(), next = new Map()
    for (const [p, q] of rim) { const a = key(p), c = key(q); if (a === c) continue; at3.set(a, p).set(c, q); for (const [x, y] of [[a, c], [c, a]]) next.set(x, [...(next.get(x) ?? []), y]) }
    const loops = [], done = new Set()
    for (const from of next.keys()) { if (done.has(from)) continue; const loop = []; let k = from; while (k) { done.add(k); loop.push(at3.get(k)); k = next.get(k).find((x) => !done.has(x)) } if (loop.length > 3) loops.push(loop) }
    // the plane's own axes, in metres of the scan
    const N = n.slice(0, 3).map((v, k) => v / size[k]), len = Math.hypot(...N), z = N.map((v) => v / len), u0 = Math.abs(z[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]
    const cross = (a, c) => [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]], x = cross(u0, z), xl = Math.hypot(...x), X = x.map((v) => v / xl), Y = cross(z, X), dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2]
    if (spec.hull) {
      const P = [...at3.values()].map((q) => [dot(q, X), dot(q, Y), q]).sort((p, q) => p[0] - q[0] || p[1] - q[1]), turn = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0])
      const half = (L) => { const h = []; for (const p of L) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p) } return h.slice(0, -1) }
      loops.splice(0, loops.length, [...half(P), ...half([...P].reverse())].map((p) => p[2]))
    }
    if (spec.knit) {
      const used = new Set(), far = (p, q) => Math.hypot(...p.map((v, k) => v - q[k])), parts = []
      for (const from of [...next.keys()].sort((p, q) => next.get(p).length - next.get(q).length)) {
        if (used.has(from)) continue
        const way = []; let k = from; while (k) { used.add(k); way.push(at3.get(k)); k = next.get(k).find((q) => !used.has(q)) }
        const long = way.reduce((a, p, i) => (i ? a + far(p, way[i - 1]) : 0), 0); if (long > size[1] * 0.01) parts.push({ way, long })
      }
      parts.sort((p, q) => q.long - p.long); loops.length = 0
      while (parts.length) {
        const { way } = parts.shift()
        for (;;) {
          let best = far(way.at(-1), way[0]), at = -1, turn = false
          parts.forEach((p, i) => { for (const back of [false, true]) { const d = far(way.at(-1), back ? p.way.at(-1) : p.way[0]); if (d < best) { best = d; at = i; turn = back } } })
          if (at < 0) break
          const [p] = parts.splice(at, 1); way.push(...(turn ? p.way.reverse() : p.way))
        }
        if (way.length > 3) loops.push(way)
      }
    }
    if (spec.edge) {
      const c = [0, 2].map((k) => spec.edge.reduce((a, p) => a + p[k / 2], 0) / spec.edge.length), turn = (p) => Math.atan2((p[2] - b.min[2]) / size[2] - c[1], (p[0] - b.min[0]) / size[0] - c[0]), wrap = (v) => v - 2 * Math.PI * Math.round(v / (2 * Math.PI)), used = new Set(), parts = []
      for (const from of [...next.keys()].sort((p, q) => next.get(p).length - next.get(q).length)) {
        if (used.has(from)) continue
        const way = []; let k = from; while (k) { used.add(k); way.push(at3.get(k)); k = next.get(k).find((q) => !used.has(q)) }
        const go = way.reduce((a, p, i) => (i ? a + wrap(turn(p) - turn(way[i - 1])) : 0), 0); if (Math.abs(go) < 0.02) continue
        if (go < 0) way.reverse(); parts.push({ way, a: turn(way[0]), go: Math.abs(go) })
      }
      parts.sort((p, q) => p.a - q.a); const whole = [], from = parts[0].a
      const corners = spec.edge.map(([ex, ez]) => { const q = [b.min[0] + ex * size[0], b.min[1] + ((n[3] - n[0] * ex - n[2] * ez) / n[1]) * size[1], b.min[2] + ez * size[2]]; return { q, a: (turn(q) - from + 4 * Math.PI) % (2 * Math.PI) } }).sort((p, q) => p.a - q.a)
      let far = 0; for (const [i, p] of parts.entries()) { const end = p.a - from + p.go; if (end <= far) continue; if (i) whole.push(...corners.filter((e) => e.a > far && e.a < p.a - from).map((e) => e.q)); whole.push(...p.way); far = end }
      whole.push(...corners.filter((e) => e.a > far).map((e) => e.q)); loops.splice(0, loops.length, whole)
    }
    const flat = loops.map((l) => ({ l, p: l.map((q) => new Vector2(dot(q, X), dot(q, Y))) })).map((o) => ({ ...o, a: Math.abs(ShapeUtils.area(o.p)) })).sort((a, c) => c.a - a.a).filter((o, _, all) => o.a > all[0].a * 1e-4)
    const within = (o, q) => inside(o.p.map((v) => [v.x, v.y]), q.x, q.y), outer = []
    for (const o of flat) { const host = outer.find((h) => within(h, o.p[0])); if (host && !host.holes.some((h) => within(h, o.p[0]))) host.holes.push(o); else outer.push({ ...o, holes: [] }) }
    let best = Infinity, home = soups[0], vi = 0
    for (const s of soups) for (const i of s.t) { const e = Math.hypot(...spec.cap.map((c, k) => (at(s, i, k) - c))); if (e < best) { best = e; home = s; vi = i } }
    for (const o of outer) {
      const pts = [o.l, ...o.holes.map((h) => h.l)].flat(), flatP = [o.p, ...o.holes.map((h) => h.p)].flat(), base = home.v.length / home.w
      for (const p of pts) for (let k = 0; k < home.w; k++) home.v.push(k < 3 ? p[k] : home.v[vi * home.w + k])
      for (const [a, c, e] of ShapeUtils.triangulateShape(o.p, o.holes.map((h) => h.p))) { const A = flatP[a], C = flatP[c], E = flatP[e], up = (C.x - A.x) * (E.y - A.y) - (C.y - A.y) * (E.x - A.x) > 0; home.t.push(base + a, base + (up ? e : c), base + (up ? c : e)) }
    }
  }
  const inside = (poly, x, z) => { let r = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) r = !r } return r }
  const middle = (s, t, q, k) => (at(s, t[q], k) + at(s, t[q + 1], k) + at(s, t[q + 2], k)) / 3
  const filter = (s, t, ok) => { const o = []; for (let q = 0; q < t.length; q += 3) if (ok(q)) o.push(t[q], t[q + 1], t[q + 2]); return o }
  for (const body of spec.cut ?? []) for (const s of soups) {
    const D = body.map(([x, y, z, d]) => (i) => x * at(s, i, 0) + y * at(s, i, 1) + z * at(s, i, 2) - d), stay = [], near = []
    for (let q = 0; q < s.t.length; q += 3) { const T = [s.t[q], s.t[q + 1], s.t[q + 2]]; (D.every((f) => T.some((i) => f(i) >= 0)) ? near : stay).push(...T) }
    let rest = near
    for (const f of D) { const [within, beyond] = split({ ...s, t: rest }, f); for (const i of beyond) stay.push(i); rest = within }
    s.t = stay; cut += rest.length / 3
  }
  if (spec.outline) for (const s of soups) {
    // a triangle is split along those sides of the outline that run through it, and only those
    const O = spec.outline, side = (a, c, p) => (c[0] - a[0]) * (p[1] - a[1]) - (c[1] - a[1]) * (p[0] - a[0])
    for (const [k, a] of O.entries()) {
      const c = O[(k + 1) % O.length], X = [Math.min(a[0], c[0]), Math.max(a[0], c[0])], Y = [Math.min(a[1], c[1]), Math.max(a[1], c[1])], stay = [], near = []
      const through = (T) => {
        const P = T.map((i) => [at(s, i, 0), at(s, i, 1)]); if (P.every((p) => p[0] < X[0]) || P.every((p) => p[0] > X[1]) || P.every((p) => p[1] < Y[0]) || P.every((p) => p[1] > Y[1])) return false
        const d = P.map((p) => side(a, c, p)); if (d.every((v) => v >= 0) || d.every((v) => v <= 0)) return false
        const turn = Math.sign(side(P[0], P[1], P[2])) || 1; return [0, 1, 2].every((e) => [a, c].some((p) => side(P[e], P[(e + 1) % 3], p) * turn > 0))
      }
      for (let q = 0; q < s.t.length; q += 3) { const T = [s.t[q], s.t[q + 1], s.t[q + 2]]; (through(T) ? near : stay).push(...T) }
      if (near.length) for (const half of split({ ...s, t: near }, (i) => side(a, c, [at(s, i, 0), at(s, i, 1)]))) for (const i of half) stay.push(i)
      s.t = stay
    }
    const n = s.t.length; s.t = filter(s, s.t, (q) => inside(O, middle(s, s.t, q, 0), middle(s, s.t, q, 1))); cut += (n - s.t.length) / 3
  }
  for (const [x, y, z, d] of planes) {
    const rim = []
    for (const s of soups) { const [keep, drop] = split(s, (i) => x * at(s, i, 0) + y * at(s, i, 1) + z * at(s, i, 2) - d, rim); s.t = keep; cut += drop.length / 3 }
    if (spec.cap && rim.length) close(rim, [x, y, z, d])
  }
  for (const s of soups) {
    const before = s.t.length
    for (const B of spec.boxes ?? []) s.t = filter(s, s.t, (q) => { for (let k = 0; k < 3; k++) { const m = middle(s, s.t, q, k); if (m < B[k * 2] || m > B[k * 2 + 1]) return true } return false })
    for (const f of [spec.foot ?? []].flat()) { const [up, low] = split(s, (i) => at(s, i, 1) - f.y); s.t = up.concat(filter(s, low, (q) => inside(f.poly, middle(s, low, q, 0), middle(s, low, q, 2)))) }
    cut += (before - s.t.length) / 3
  }
  if (spec.islands || spec.loose) {
    // joined by position, across texture seams and materials
    const id = new Map(), up = [], find = (a) => { while (up[a] !== a) a = up[a] = up[up[a]]; return a }, K = 20000
    const node = (s, i) => { const k = `${Math.round(at(s, i, 0) * K)},${Math.round(at(s, i, 1) * K)},${Math.round(at(s, i, 2) * K)}`; let r = id.get(k); if (r === undefined) { r = up.length; up.push(r); id.set(k, r) } return r }
    const area = new Map(), nodes = soups.map((s) => s.t.map((i) => node(s, i)))
    for (const n of nodes) for (let q = 0; q < n.length; q += 3) { const a = find(n[q]); up[find(n[q + 1])] = a; up[find(n[q + 2])] = a }
    const tri = (s, q) => { const P = [0, 1, 2].map((c) => [0, 1, 2].map((k) => s.v[s.t[q + c] * s.w + k])), u = P[1].map((v, k) => v - P[0][k]), w = P[2].map((v, k) => v - P[0][k]); return Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2 }
    soups.forEach((s, k) => { for (let q = 0; q < s.t.length; q += 3) { const r = find(nodes[k][q]); area.set(r, (area.get(r) ?? 0) + tri(s, q)) } })
    const most = Math.max(...area.values()), least = most * (spec.islands ?? 0), out = new Set()
    if (spec.loose) {
      const box = new Map(); soups.forEach((s, k) => { for (let q = 0; q < s.t.length; q++) { const r = find(nodes[k][q]); let x = box.get(r); if (!x) box.set(r, (x = [9, -9, 9, -9, 9, -9])); for (let e = 0; e < 3; e++) { const v = at(s, s.t[q], e); if (v < x[e * 2]) x[e * 2] = v; if (v > x[e * 2 + 1]) x[e * 2 + 1] = v } } })
      const own = box.get([...area].find(([, a]) => a === most)[0]), hair = [0, 1, 2].map((e) => (size[1] / size[e]) * 1e-3)
      for (const [r, x] of box) if ([0, 1, 2].some((e) => x[e * 2] < own[e * 2] - hair[e] || x[e * 2 + 1] > own[e * 2 + 1] + hair[e])) out.add(r)
    }
    soups.forEach((s, k) => { const n = s.t.length; s.t = filter(s, s.t, (q) => { const r = find(nodes[k][q]); return area.get(r) >= least && !out.has(r) }); cut += (n - s.t.length) / 3 })
  }
  /** Every edge with a triangle on one side only, by position, in the direction that triangle runs. */
  const openEdges = () => {
    const key = (s, i) => [0, 1, 2].map((k) => Math.round(at(s, i, k) * 2e5)).join(), edges = new Map(), pos = new Map()
    for (const s of soups) for (let q = 0; q < s.t.length; q += 3) { const K = [0, 1, 2].map((c) => { const i = s.t[q + c], r = key(s, i); pos.set(r, [0, 1, 2].map((k) => s.v[i * s.w + k])); return r }); for (let c = 0; c < 3; c++) { const x = K[c], y = K[(c + 1) % 3]; if (x === y) continue; const back = `${y}|${x}`; if (edges.get(back)) edges.set(back, edges.get(back) - 1); else edges.set(`${x}|${y}`, (edges.get(`${x}|${y}`) ?? 0) + 1) } }
    return { edges, pos }
  }
  if (spec.fill) {
    const { edges, pos } = openEdges(), next = new Map(), loops = [], sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]], far = (p, q) => Math.hypot(...sub(p, q))
    for (const [e, n] of edges) for (let k = 0; k < n; k++) { const [x, y] = e.split('|'); next.set(x, [...(next.get(x) ?? []), y]) }
    // walk the open edges; where a walk meets itself, that much of it is a loop
    for (const from of next.keys()) while (next.get(from).length) {
      const way = [from], seen = new Map([[from, 0]]); let k = from
      while (next.get(k)?.length) { k = next.get(k).pop(); const i = seen.get(k); if (i !== undefined) { const l = way.splice(i); for (const q of l) seen.delete(q); if (l.length > 2) loops.push(l.map((q) => pos.get(q))) } seen.set(k, way.length); way.push(k) }
    }
    const tint = spec.fill.from.map((c) => { let best = Infinity, r; for (const s of soups) for (const i of s.t) { const e = Math.hypot(...c.map((v, k) => (at(s, i, k) - v) * size[k])); if (e < best) { best = e; r = [s, i] } } return { p: c.map((v, k) => b.min[k] + v * size[k]), s: r[0], i: r[1] } })
    const middles = (l) => [0, 1, 2].map((k) => l.reduce((a, p) => a + p[k], 0) / l.length), B = spec.fill.box
    for (const l of loops) {
      if (B && middles(l).some((v, k) => (v - b.min[k]) / size[k] < B[k * 2] || (v - b.min[k]) / size[k] > B[k * 2 + 1])) continue
      const n = l.length; if (l.reduce((a, p, i) => a + far(p, l[(i + 1) % n]), 0) > spec.fill.under * size[1]) continue
      const area = (i, k, j) => { const u = sub(l[k], l[i]), v = sub(l[j], l[i]); return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) }
      const W = new Float64Array(n * n), K = new Int32Array(n * n)
      for (let g = 2; g < n; g++) for (let i = 0; i + g < n; i++) { const j = i + g; let best = Infinity; for (let k = i + 1; k < j; k++) { const a = W[i * n + k] + W[k * n + j]; if (a < best) { const t = a + area(i, k, j); if (t < best) { best = t; K[i * n + j] = k } } } W[i * n + j] = best }
      const mid = middles(l), { s, i: vi } = tint.reduce((a, c) => (far(c.p, mid) < far(a.p, mid) ? c : a)), base = s.v.length / s.w, todo = [[0, n - 1]]
      for (const p of l) for (let k = 0; k < s.w; k++) s.v.push(k < 3 ? p[k] : s.v[vi * s.w + k])
      while (todo.length) { const [i, j] = todo.pop(); if (j - i < 2) continue; const k = K[i * n + j]; s.t.push(base + i, base + j, base + k); todo.push([i, k], [k, j]) }
    }
  }
  if (spec.back !== undefined) {
    const { edges, pos } = openEdges(), next = new Map(), loops = [], zb = b.min[2] + spec.back * size[2]
    for (const [e, n] of edges) if (n) { const [x, y] = e.split('|'); next.set(x, [...(next.get(x) ?? []), y]) }
    for (const from of [...next.keys()]) for (;;) { const loop = []; let k = from; while (next.get(k)?.length) { loop.push(pos.get(k)); k = next.get(k).pop() } if (!loop.length) break; if (loop.length > 2) loops.push(loop) }
    // the outline of the back: the cut itself where there is one, else the scan's own longest open edge
    const flat = (l) => l.map((p) => new Vector2(p[0], p[1])), rim = spec.front?.map(([x, y]) => [b.min[0] + x * size[0], b.min[1] + y * size[1]]) ?? loops.sort((x, y) => Math.abs(ShapeUtils.area(flat(y))) - Math.abs(ShapeUtils.area(flat(x))))[0]
    if (rim) {
      let best = Infinity, home = soups[0], vi = 0
      for (const s of soups) for (const i of s.t) { const e = Math.hypot(...spec.cap.map((c, k) => at(s, i, k) - c)); if (e < best) { best = e; home = s; vi = i } }
      const put = (p) => { for (let k = 0; k < home.w; k++) home.v.push(k < 3 ? p[k] : home.v[vi * home.w + k]); return home.v.length / home.w - 1 }
      // only the open edges along the outline are carried back; pinholes inside the carving are left as they are
      const side = spec.front?.map(([x, y], i, F) => { const [u, v] = F[(i + 1) % F.length], l = Math.hypot(u - x, v - y); return [(y - v) / l, (u - x) / l, ((y - v) * x + (u - x) * y) / l] })
      const outer = side ? (p) => side.some(([x, y, d]) => Math.abs(x * (p[0] - b.min[0]) / size[0] + y * (p[1] - b.min[1]) / size[1] - d) < 1e-4) : Set.prototype.has.bind(new Set(rim))
      for (const [e, n] of edges) if (n) { const [p, q] = e.split('|').map((k) => pos.get(k)); if (!outer(p) || !outer(q)) continue; const [i, j, u, v] = [p, q, [p[0], p[1], zb], [q[0], q[1], zb]].map(put); home.t.push(j, i, u, j, u, v) }
      const at0 = rim.map((p) => put([p[0], p[1], zb]))
      for (const [x, y, z] of ShapeUtils.triangulateShape(flat(rim), [])) { const [A, B, C] = [rim[x], rim[y], rim[z]], up = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]) > 0; home.t.push(at0[x], at0[up ? z : y], at0[up ? y : z]) }
    }
  }
  if (spec.rods) {
    let best = Infinity, home = soups[0], vi = 0
    for (const s of soups) for (const i of s.t) { const e = Math.hypot(...spec.rods.colour.map((c, k) => at(s, i, k) - c)); if (e < best) { best = e; home = s; vi = i } }
    const put = (p) => { for (let k = 0; k < home.w; k++) home.v.push(k < 3 ? p[k] : home.v[vi * home.w + k]); return home.v.length / home.w - 1 }, n = 20
    for (const [x, z, y0, y1, r] of spec.rods.at) {
      const ring = (y, o) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI; return put([b.min[0] + x * size[0] + Math.sin(a) * o * size[1], b.min[1] + y * size[1], b.min[2] + z * size[2] + Math.cos(a) * o * size[1]]) })
      const rows = [ring(y0, r), ring(y1, r)]
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, [A, B] = rows; home.t.push(A[i], A[j], B[j], A[i], B[j], B[i]); if (i > 1) home.t.push(B[0], B[i - 1], B[i], A[0], A[i], A[i - 1]) }
    }
  }
  prims.forEach(([m, p], k) => {
    const s = soups[k]
    if (!s.t.length) { m.removePrimitive(p); p.dispose(); return }
    const seen = new Map(), ix = new Uint32Array(s.t.length), used = []
    s.t.forEach((i, q) => { let r = seen.get(i); if (r === undefined) { r = used.length; used.push(i); seen.set(i, r) } ix[q] = r })
    let o = 0
    s.sem.forEach((name, a) => { const n = s.n[a], arr = new Float32Array(used.length * n); used.forEach((i, r) => { for (let e = 0; e < n; e++) arr[r * n + e] = s.v[i * s.w + o + e] }); p.setAttribute(name, doc.createAccessor().setType(n === 2 ? 'VEC2' : 'VEC3').setArray(arr).setBuffer(buf)); o += n })
    p.setIndices(doc.createAccessor().setType('SCALAR').setArray(ix).setBuffer(buf))
  })
  return Math.round(cut)
}
