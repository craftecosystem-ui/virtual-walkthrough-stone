/**
 * "Block to figure": works out, for every point of a scanned sculpture, where it lay on each earlier surface of the stone.
 *   node --max-old-space-size=1500 scripts/making/figure.mjs [piece id]
 * The space between the finished figure and the block is filled with a potential (0 on the figure, 1 on the block). Its field lines
 * never cross, so following them outward gives every point a place of its own on: a skin 7 mm proud of the figure (claw chisel),
 * planes fitted slice by slice (point), big planes round each mass (roughing out), and the block. The mesh is the same throughout;
 * long triangles are divided until they are short on every one of those surfaces. Writes public/making/figure.glb, .json and drawing.
 */
import fs from 'node:fs'
import path from 'node:path'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression, KHRMeshQuantization, EXTTextureWebP } from '@gltf-transform/extensions'
import { reorder } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import sharp from 'sharp'
import { KEY_DIR } from '../../src/stone/world/lights.ts'

const ID = process.argv[2] ?? 'buddha-meditation', ROOT = path.resolve(import.meta.dirname, '../..'), OUT = path.join(ROOT, 'public/making')
await MeshoptDecoder.ready; await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder })
const src = await io.read(path.join(ROOT, 'public/pieces', ID + '.glb')), t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', ...a)

/* ---- the scan, as one soup. Quantised scans carry their size on the node. */
let P = [], N = [], T = [], C = [], I = []
for (const nd of src.getRoot().listNodes()) { const m = nd.getMesh(); if (!m) continue; const M = new THREE.Matrix4().fromArray(nd.getWorldMatrix()), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(M)
  for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION'), n = p.getAttribute('NORMAL'), t = p.getAttribute('TEXCOORD_0'), c = p.getAttribute('COLOR_0'), o = P.length / 3, e = [], ix = p.getIndices().getArray()
    for (let i = 0; i < a.getCount(); i++) { v.fromArray(a.getElement(i, e)).applyMatrix4(M); P.push(v.x, Math.max(0, v.y), v.z); v.fromArray(n.getElement(i, e)).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); t.getElement(i, e); T.push(e[0], e[1]); c.getElement(i, e); C.push(e[0], e[1], e[2]) }
    for (const i of ix) I.push(i + o) } }
const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]) }
const H = hi[1], bx = Math.max(-lo[0], hi[0]) + 0.03, bz = Math.max(-lo[2], hi[2]) + 0.035, by = H + 0.03
log(ID, P.length / 3, 'points', I.length / 3, 'triangles; block', (bx * 2).toFixed(3), by.toFixed(3), (bz * 2).toFixed(3))
const bvhOf = (pos, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(idx), 1)); return new MeshBVH(g, { maxLeafTris: 6 }) }
const BVH = bvhOf(P, I), hit = { point: new THREE.Vector3(), distance: 0, faceIndex: 0 }, q = new THREE.Vector3(), near = (x, y, z, max = Infinity) => { q.set(x, y, z); return BVH.closestPointToPoint(q, hit, 0, max) }

/* ---- the potential */
const h = 0.0085, nx = Math.ceil((bx * 2) / h) + 1, ny = Math.ceil(by / h) + 1, nz = Math.ceil((bz * 2) / h) + 1, hx = (bx * 2) / (nx - 1), hy = by / (ny - 1), hz = (bz * 2) / (nz - 1), at = (i, j, k) => i + nx * (j + ny * k)
const kind = new Uint8Array(nx * ny * nz) // 0 unknown, 1 figure's skin, 2 open
for (let t = 0; t < I.length; t += 3) { // the skin: every triangle, stamped at half a cell
  const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], m = Math.max(1, Math.ceil(Math.max(Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]), Math.hypot(P[a] - P[c], P[a + 1] - P[c + 1], P[a + 2] - P[c + 2]), Math.hypot(P[c] - P[b], P[c + 1] - P[b + 1], P[c + 2] - P[b + 2])) / (h * 0.45)))
  for (let e = 0; e <= m; e++) for (let f = 0; f <= m - e; f++) { const w = [e / m, f / m, 1 - (e + f) / m], v = [0, 1, 2].map((d) => P[a + d] * w[0] + P[b + d] * w[1] + P[c + d] * w[2]); kind[at(Math.round((v[0] + bx) / hx), Math.round(v[1] / hy), Math.round((v[2] + bz) / hz))] = 1 }
}
log('skin')
{ const st = []; const put = (i, j, k) => { if (i < 0 || j < 0 || k < 0 || i >= nx || j >= ny || k >= nz) return; const a = at(i, j, k); if (kind[a] === 0) { kind[a] = 2; st.push(i, j, k) } }
  for (let j = 0; j < ny; j++) { for (let i = 0; i < nx; i++) { put(i, j, 0); put(i, j, nz - 1) } for (let k = 0; k < nz; k++) { put(0, j, k); put(nx - 1, j, k) } }
  while (st.length) { const k = st.pop(), j = st.pop(), i = st.pop(); put(i + 1, j, k); put(i - 1, j, k); put(i, j + 1, k); put(i, j - 1, k); put(i, j, k + 1); put(i, j, k - 1) } }
const u = new Float32Array(kind.length); let open = 0
for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = at(i, j, k), edge = i === 0 || i === nx - 1 || k === 0 || k === nz - 1 || j === ny - 1; u[a] = edge ? 1 : kind[a] === 2 ? 0.5 : 0; if (kind[a] === 2) open++ }
const wx = 1 / hx / hx, wy = 1 / hy / hy, wz = 1 / hz / hz, wd = 1 / (2 * (wx + wy + wz)), Y = nx, Z = nx * ny
for (let it = 0; it < 420; it++) { let e = 0; for (let k = 1; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = at(i, j, k); if (kind[a] !== 2) continue; const d = (wx * (u[a - 1] + u[a + 1]) + wy * (u[a + Y] + u[j ? a - Y : a + Y]) + wz * (u[a - Z] + u[a + Z])) * wd - u[a]; u[a] += d * 1.93; e = Math.max(e, Math.abs(d)) } if (e < 2e-6) break }
{ // inside the figure the field goes on falling with depth, so a point caught just under the skin still knows the way out
  let ring = []; const dep = new Int16Array(kind.length).fill(-1); for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = at(i, j, k); if (kind[a] === 2) { dep[a] = 0; ring.push(a) } }
  while (ring.length) { const nxt = []; for (const a of ring) { const k = Math.floor(a / Z), j = Math.floor((a % Z) / nx), i = a % nx; for (const [di, dj, dk] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const I2 = i + di, J = j + dj, K = k + dk; if (I2 < 0 || J < 0 || K < 0 || I2 >= nx || J >= ny || K >= nz) continue; const b = at(I2, J, K); if (dep[b] < 0) { dep[b] = dep[a] + 1; u[b] = -0.02 * dep[b]; nxt.push(b) } } } ring = nxt } }
log('field', nx, ny, nz, 'open', (open / kind.length * 100).toFixed(0) + '%')
const samp = (x, y, z) => { const X = Math.min(nx - 1.001, Math.max(0, (x + bx) / hx)), YY = Math.min(ny - 1.001, Math.max(0, Math.abs(y) / hy)), ZZ = Math.min(nz - 1.001, Math.max(0, (z + bz) / hz)), i = X | 0, j = YY | 0, k = ZZ | 0, f = X - i, g = YY - j, l = ZZ - k, a = at(i, j, k); const L = (p, r, s) => p + (r - p) * s; return L(L(L(u[a], u[a + 1], f), L(u[a + Y], u[a + Y + 1], f), g), L(L(u[a + Z], u[a + Z + 1], f), L(u[a + Z + Y], u[a + Z + Y + 1], f), g), l) }

/* ---- the planes: big ones round each mass, then slice by slice */
const dirs = (n, turn, tilts) => { const d = []; for (const [t, m, o] of tilts) for (let i = 0; i < (m || n); i++) { const a = turn + (o || 0) + (i / (m || n)) * Math.PI * 2; d.push([Math.sin(a) * Math.cos(t), Math.sin(t), Math.cos(a) * Math.cos(t)]) } d.push([0, 1, 0]); return d }
const mass = (y0, y1, D, m, x0 = -9, x1 = 9) => { const pl = D.map((n) => [...n, -1e9]); for (let i = 0; i < P.length; i += 3) { if (P[i + 1] < y0 || P[i + 1] > y1 || P[i] < x0 || P[i] > x1) continue; for (const p of pl) p[3] = Math.max(p[3], p[0] * P[i] + p[1] * P[i + 1] + p[2] * P[i + 2]) } for (const p of pl) p[3] += m; pl.push([0, -1, 0, -y0 + 0.004]); return pl }
const D1 = dirs(8, 0, [[0], [0.72, 4, Math.PI / 4], [0.95, 4]]), D2 = dirs(12, 0.13, [[0], [0.6, 8], [-0.5, 8]])
const rough = [mass(0, H * 0.4, D1, 0.028), mass(H * 0.34, H * 0.53, D1, 0.026), mass(H * 0.45, H * 0.76, D1, 0.026), mass(H * 0.7, H, D1, 0.024)]
const slices = []; for (let y = 0; y < H; y += 0.085) slices.push(mass(Math.max(0, y - 0.012), Math.min(H, y + 0.097), D2, 0.0115))
for (const set of [rough, slices]) for (const m of set) m.y = [-m[m.length - 1][3] - 0.04, Math.max(...m.filter((p) => p[1] > 0.99).map((p) => p[3])) + 0.04]
const G = (set, x, y, z) => { let b = 0.04, bn = set[0][0]; for (const m of set) { if (y < m.y[0] || y > m.y[1]) continue; let w = -1e9, wn = null; for (const p of m) { const d = p[0] * x + p[1] * y + p[2] * z - p[3]; if (d > w) { w = d; wn = p } } if (w < b) { b = w; bn = wn } } return [b, bn] }

/* ---- follow one field line; keep the places where it leaves each surface */
const memo = new Map()
function trace(x, y, z, n) {
  const key = `${Math.round(x * 2e4)},${Math.round(y * 2e4)},${Math.round(z * 2e4)}`, m = memo.get(key); if (m) return m
  const F = [x, y, z], r = { p: [null, null, null, null], n: [null, null, null, null] }, e = 0.004; let px = x, py = y, pz = z, px0, py0, pz0, g2 = 1, g1 = 1, d3 = 0, dx = n[0], dy = n[1], dz = n[2]
  const cross = (f0, f1) => { const k = f0 === f1 ? 1 : Math.min(1, Math.max(0, -f0 / (f1 - f0))); return [px0 + (px - px0) * k, py0 + (py - py0) * k, pz0 + (pz - pz0) * k] }
  let l3 = -0.007, l2 = G(slices, x, y, z)[0], l1 = G(rough, x, y, z)[0]
  for (let s = 0; s < 900; s++) {
    let gx = samp(px + e, py, pz) - samp(px - e, py, pz), gy = samp(px, py + e, pz) - samp(px, Math.max(py - e, -py + e), pz), gz = samp(px, py, pz + e) - samp(px, py, pz - e); if (py <= e) gy = Math.max(0, gy) * (py / e)
    const gl = Math.hypot(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl
    const ease = s < 5 ? 0.6 - s * 0.12 : 0.12; dx = dx * ease + gx * (1 - ease); dy = dy * ease + gy * (1 - ease); dz = dz * ease + gz * (1 - ease); const dl = Math.hypot(dx, dy, dz) || 1; dx /= dl; dy /= dl; dz /= dl
    px0 = px; py0 = py; pz0 = pz; const st = s < 8 ? 0.0025 : 0.005; px += dx * st; py = Math.max(0, py + dy * st); pz += dz * st
    if (!r.p[3]) { near(px, py, pz); d3 = hit.distance - 0.007; if (d3 >= 0) { r.p[3] = cross(l3, d3); const v = [r.p[3][0] - hit.point.x, r.p[3][1] - hit.point.y, r.p[3][2] - hit.point.z], l = Math.hypot(...v); r.n[3] = v.map((c) => c / l) } l3 = d3 }
    if (r.p[3] && !r.p[2]) { const [g, pn] = G(slices, px, py, pz); g2 = g; if (g >= 0) { r.p[2] = l2 < 0 ? cross(l2, g) : r.p[3].slice(); r.n[2] = pn.slice(0, 3) } } if (!r.p[2]) l2 = G(slices, px, py, pz)[0]
    if (r.p[2] && !r.p[1]) { const [g, pn] = G(rough, px, py, pz); g1 = g; if (g >= 0) { r.p[1] = l1 < 0 ? cross(l1, g) : r.p[2].slice(); r.n[1] = pn.slice(0, 3) } } if (!r.p[1]) l1 = G(rough, px, py, pz)[0]
    if (Math.abs(px) >= bx || Math.abs(pz) >= bz || py >= by) break
  }
  const a = [Math.abs(px) / bx, py / by, Math.abs(pz) / bz], top = a.indexOf(Math.max(...a)); r.p[0] = [Math.max(-bx, Math.min(bx, px)), Math.min(by, py), Math.max(-bz, Math.min(bz, pz))]; r.p[0][top] = top === 1 ? by : Math.sign(top ? pz : px) * (top ? bz : bx); r.n[0] = [0, 0, 0]; r.n[0][top] = top === 1 ? 1 : Math.sign(r.p[0][top])
  for (let s = 3; s >= 1; s--) if (!r.p[s]) { r.p[s] = (r.p[s + 1] ?? F).slice(); r.n[s] = (r.n[s + 1] ?? n).slice() }
  void g1; void g2; memo.set(key, r); return r
}

/* ---- even it out. Where field lines crowd or part round an arm the map folds: let the points settle between their neighbours, staying on their surface. */
const keyOf = (i) => `${Math.round(P[i * 3] * 2e4)},${Math.round(P[i * 3 + 1] * 2e4)},${Math.round(P[i * 3 + 2] * 2e4)}`, unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l) }
const onto = [
  (p) => { const c = [Math.max(-bx, Math.min(bx, p[0])), Math.max(0, Math.min(by, p[1])), Math.max(-bz, Math.min(bz, p[2]))], d = [bx - Math.abs(c[0]), by - c[1], bz - Math.abs(c[2])], a = d.indexOf(Math.min(...d)), n = [0, 0, 0]; n[a] = a === 1 ? 1 : Math.sign(c[a]) || 1; c[a] = a === 1 ? by : n[a] * (a ? bz : bx); return [c, n] },
  ...[rough, slices].map((set) => (p) => { let c = p, n = [0, 0, 1]; for (let k = 0; k < 6; k++) { const [g, pn] = G(set, ...c); n = pn; const d = Math.max(-0.04, Math.min(0.04, g)); c = [c[0] - pn[0] * d, c[1] - pn[1] * d, c[2] - pn[2] * d]; if (Math.abs(g) < 1e-5) break } c[1] = Math.max(0, c[1]); return [c, n[1] < -0.9 ? [0, 0, 1] : n.slice(0, 3)] }),
  (p) => { near(...p); const v = unit([p[0] - hit.point.x, p[1] - hit.point.y, p[2] - hit.point.z]); return [[hit.point.x + v[0] * 0.007, Math.max(0, hit.point.y + v[1] * 0.007), hit.point.z + v[2] * 0.007], v] },
]
function settle(rounds) {
  const all = new Set(R), adj = new Map(); for (const r of all) adj.set(r, new Set())
  for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const a = R[I[t + e]], b = R[I[t + ((e + 1) % 3)]]; if (a !== b) { adj.get(a).add(b); adj.get(b).add(a) } }
  for (let s = 0; s < 3; s++) for (let it = 0; it < rounds[s]; it++) for (const r of all) { const A = adj.get(r); if (!A.size) continue; let x = 0, y = 0, z = 0, w = 0; for (const o of A) { const p = o.p[s]; x += p[0]; y += p[1]; z += p[2]; w++ } const p = r.p[s], c = [p[0] * 0.25 + (x / w) * 0.75, r.foot ? 0 : p[1] * 0.25 + (y / w) * 0.75, p[2] * 0.25 + (z / w) * 0.75]; const [o, n] = onto[s](c); if (r.foot) o[1] = 0; r.p[s] = o; r.n[s] = n }
}
/* ---- divide what is long on any surface. Decided by place, so both sides of a texture seam divide alike. */
let R = []; const need = (i) => R[i]
for (let i = 0; i < P.length / 3; i++) { R[i] = trace(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]); if (P[i * 3 + 1] < 0.004) R[i].foot = true }
I = I.filter((_, i) => { const t = i - (i % 3); return Math.max(P[I[t] * 3 + 1], P[I[t + 1] * 3 + 1], P[I[t + 2] * 3 + 1]) >= 0.003 }) // the underside is never seen
log('traced'); settle([160, 60, 30]); log('settled')
const between = (m, A, B) => { const k = keyOf(m); let r = memo.get(k); if (!r) { r = { p: [], n: [], foot: A.foot && B.foot }; for (let s = 0; s < 4; s++) { const [o, n] = onto[s](A.p[s].map((v, e) => (v + B.p[s][e]) / 2)); if (r.foot) o[1] = 0; r.p.push(o); r.n.push(n) } memo.set(k, r) } R[m] = r }
const FLAT = [0.075, 0.05, 0.036, 0.05], TURN = [0.024, 0.022, 0.021, 0.05] // metres, on one plane and across an edge
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
for (let round = 0; round < 6; round++) {
  const mid = new Map(), out = []; let n = 0
  const cut = (a, b) => { const A = need(a), B = need(b); let long = false; for (let s = 0; s < 4; s++) if (dist(A.p[s], B.p[s]) > (A.n[s][0] * B.n[s][0] + A.n[s][1] * B.n[s][1] + A.n[s][2] * B.n[s][2] < 0.95 ? TURN : FLAT)[s]) { long = true; break }
    if (!long || Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]) < 0.0016) return -1
    const k = a < b ? a * 4e6 + b : b * 4e6 + a; let m = mid.get(k); if (m === undefined) { m = P.length / 3; for (const [L, w] of [[P, 3], [N, 3], [T, 2], [C, 3]]) for (let e = 0; e < w; e++) L.push((L[a * w + e] + L[b * w + e]) / 2); const l = Math.hypot(N[m * 3], N[m * 3 + 1], N[m * 3 + 2]) || 1; for (let e = 0; e < 3; e++) N[m * 3 + e] /= l; mid.set(k, m); between(m, A, B); n++ } return m }
  for (let t = 0; t < I.length; t += 3) { const a = I[t], b = I[t + 1], c = I[t + 2]
    const x = cut(a, b), y = cut(b, c), z = cut(c, a), k = (x >= 0) + (y >= 0) + (z >= 0)
    if (!k) out.push(a, b, c); else if (k === 3) out.push(a, x, z, x, b, y, z, y, c, x, y, z)
    else if (k === 1) { if (x >= 0) out.push(a, x, c, x, b, c); else if (y >= 0) out.push(a, b, y, a, y, c); else out.push(a, b, z, z, b, c) }
    else { if (x < 0) out.push(c, z, y, z, a, b, z, b, y); else if (y < 0) out.push(a, x, z, x, b, c, x, c, z); else out.push(b, y, x, a, x, y, a, y, c) } }
  I = out; if (n) settle([12, 5, 3]); log('divide', round, 'new', n, 'triangles', I.length / 3); if (!n) break
}
const nV = P.length / 3

/* ---- shading of the earlier surfaces: how open each point is, and whether the key light reaches it */
const stagePos = (s) => { const o = new Float32Array(nV * 3); for (let i = 0; i < nV; i++) o.set(R[i].p[s], i * 3); return o }
const GA = Math.PI * (3 - Math.sqrt(5)), ray = new THREE.Ray(), nn = new THREE.Vector3(), tt = new THREE.Vector3(), bb = new THREE.Vector3(), shade = [null, new Float32Array(nV * 2), new Float32Array(nV * 2)]
for (const s of [1, 2]) { const b = bvhOf(stagePos(s), I), seen = new Map()
  for (let i = 0; i < nV; i++) { const r = R[i]; let v = seen.get(r); if (!v) { nn.set(...r.n[s]); tt.set(Math.abs(nn.y) < 0.9 ? 0 : 1, Math.abs(nn.y) < 0.9 ? 1 : 0, 0).cross(nn).normalize(); bb.crossVectors(nn, tt); let oc = 0; const K = 28, O = new THREE.Vector3(...r.p[s]).addScaledVector(nn, 0.008)
      for (let k = 0; k < K; k++) { const w = (k + 0.5) / K, m = Math.sqrt(w), an = k * GA + i; ray.origin.copy(O); ray.direction.set(0, 0, 0).addScaledVector(tt, Math.cos(an) * m).addScaledVector(bb, Math.sin(an) * m).addScaledVector(nn, Math.sqrt(1 - w)); if (ray.direction.y < 0 && O.y + ray.direction.y < 0) oc += 0.35; else { const f = b.raycastFirst(ray, THREE.DoubleSide); if (f) oc += 1 - Math.min(1, f.distance) * 0.7 } }
      let key = 0; for (let k = 0; k < 8; k++) { const f = 0.1 * Math.sqrt((k + 0.5) / 8); ray.origin.copy(O); ray.direction.set(KEY_DIR[0] + Math.cos(k * GA) * f, KEY_DIR[1] + Math.sin(k * GA) * f * 0.6, KEY_DIR[2] + Math.sin(k * GA) * f).normalize(); if (!b.raycastFirst(ray, THREE.DoubleSide)) key++ }
      seen.set(r, (v = [1 - oc / K, key / 8])) } shade[s].set(v, i * 2) } log('shaded', s) }

/* ---- pictures of the front: how far forward each surface stands (for the tools) and the drawing on the block */
const raster = (pos, w, hh, ax, sx, back) => { const zb = new Float32Array(w * hh).fill(-9), id = new Int32Array(w * hh).fill(-1); const X = (i) => ((pos[i * 3 + ax] * sx + (ax ? bz : bx)) / (2 * (ax ? bz : bx))) * w, YY = (i) => (1 - pos[i * 3 + 1] / by) * hh, D = (i) => pos[i * 3 + (ax ? 0 : 2)] * back
  for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t], I[t + 1], I[t + 2]], xa = X(a), xb = X(b), xc = X(c), ya = YY(a), yb = YY(b), yc = YY(c), ar = (xb - xa) * (yc - ya) - (xc - xa) * (yb - ya); if (Math.abs(ar) < 1e-9) continue
    for (let y = Math.max(0, Math.floor(Math.min(ya, yb, yc))); y <= Math.min(hh - 1, Math.ceil(Math.max(ya, yb, yc))); y++) for (let x = Math.max(0, Math.floor(Math.min(xa, xb, xc))); x <= Math.min(w - 1, Math.ceil(Math.max(xa, xb, xc))); x++) { const px = x + 0.5, py = y + 0.5, u0 = ((xb - px) * (yc - py) - (xc - px) * (yb - py)) / ar, v0 = ((xc - px) * (ya - py) - (xa - px) * (yc - py)) / ar, w0 = 1 - u0 - v0; if (u0 < -1e-3 || v0 < -1e-3 || w0 < -1e-3) continue; const d = D(a) * u0 + D(b) * v0 + D(c) * w0; if (d > zb[y * w + x]) { zb[y * w + x] = d; id[y * w + x] = t } } } return { zb, id } }
const FW = 48, FH = 64, depth = []; const finalPos = new Float32Array(P)
for (let s = 0; s < 5; s++) { const { zb } = raster(s < 4 ? stagePos(s) : finalPos, FW, FH, 0, 1, 1); let q8 = ''; for (let i = 0; i < zb.length; i++) q8 += String.fromCharCode(zb[i] < -8 ? 0 : Math.max(1, Math.min(255, Math.round(((zb[i] + bz) / (2 * bz)) * 254) + 1))); depth.push(Buffer.from(q8, 'latin1').toString('base64')) }
{ const HH = 1024, draw = async (ax, sx, back) => { const w = Math.round((HH * (ax ? bz : bx) * 2) / by), { zb, id } = raster(finalPos, w, HH, ax, sx, back), px = Buffer.alloc(w * HH), M = 3
    for (let i = 0; i < zb.length; i++) if (zb[i] < -8) zb[i] = -0.6
    for (let y = M; y < HH - M; y++) for (let x = M; x < w - M; x++) { const i = y * w + x; let e = 0; for (const o of [M, -M, M * w, -M * w]) e = Math.max(e, (zb[i] - zb[i + o] - 0.010) / 0.012); px[i] = Math.round(Math.min(1, Math.max(0, e)) * 255) } void id
    return sharp(px, { raw: { width: w, height: HH, channels: 1 } }).blur(1.1).linear(1.9, -30).resize(512, 768, { fit: 'fill' }).toColourspace('b-w').raw().toBuffer() }
  const a = await draw(0, 1, 1), b = await draw(2, 1, 1), rgb = Buffer.alloc(512 * 768 * 3); for (let i = 0; i < 512 * 768; i++) { rgb[i * 3] = a[i]; rgb[i * 3 + 1] = b[i] }
  await sharp(rgb, { raw: { width: 512, height: 768, channels: 3 } }).webp({ quality: 82 }).toFile(path.join(OUT, 'figure-drawing.webp')) }

/* ---- write */
const S = 2, i16 = (a) => { const o = new Int16Array(a.length); for (let i = 0; i < a.length; i++) o[i] = Math.round(Math.max(-1, Math.min(1, a[i] / S)) * 32767); return o }, pad = (a) => { const o = new Int16Array(nV * 4); for (let i = 0; i < nV; i++) for (let e = 0; e < 3; e++) o[i * 4 + e] = Math.round(Math.max(-1, Math.min(1, a[i * 3 + e] / S)) * 32767); return o }
const oct = (n) => { const l = Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]) || 1; let x = n[0] / l, y = n[1] / l; if (n[2] < 0) [x, y] = [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)]; return [Math.round(x * 127), Math.round(y * 127)] }
const doc = new Document(), buf = doc.createBuffer(), acc = (type, arr) => doc.createAccessor().setType(type).setArray(arr).setNormalized(true).setBuffer(buf), prim = doc.createPrimitive().setIndices(doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(I)).setBuffer(buf))
doc.createExtension(KHRMeshQuantization).setRequired(true); doc.createExtension(EXTTextureWebP).setRequired(true)
const na = new Int8Array(nV * 4), nb = new Int8Array(nV * 4), nf = new Int8Array(nV * 4), col = new Uint8Array(nV * 4), sh = new Uint8Array(nV * 4), uv = new Uint16Array(nV * 2)
for (let i = 0; i < nV; i++) { na.set([...oct(R[i].n[0]), ...oct(R[i].n[1])], i * 4); nb.set([...oct(R[i].n[2]), ...oct(R[i].n[3])], i * 4); for (let e = 0; e < 3; e++) { nf[i * 4 + e] = Math.round(N[i * 3 + e] * 127); col[i * 4 + e] = Math.round(Math.min(1, C[i * 3 + e]) * 255) } col[i * 4 + 3] = 255; sh.set([shade[1][i * 2], shade[1][i * 2 + 1], shade[2][i * 2], shade[2][i * 2 + 1]].map((v) => Math.round(v * 255)), i * 4); uv[i * 2] = Math.round(Math.min(1, Math.max(0, T[i * 2])) * 65535); uv[i * 2 + 1] = Math.round(Math.min(1, Math.max(0, T[i * 2 + 1])) * 65535) }
void i16
prim.setAttribute('POSITION', acc('VEC3', new Int16Array([...pad(P)].filter((_, i) => i % 4 !== 3)))).setAttribute('NORMAL', acc('VEC3', new Int8Array([...nf].filter((_, i) => i % 4 !== 3)))).setAttribute('TEXCOORD_0', acc('VEC2', uv)).setAttribute('COLOR_0', acc('VEC4', col)).setAttribute('_NA', acc('VEC4', na)).setAttribute('_NB', acc('VEC4', nb)).setAttribute('_SH', acc('VEC4', sh))
for (let s = 0; s < 4; s++) prim.setAttribute('_S' + s, acc('VEC4', pad(stagePos(s))))
const map = src.getRoot().listMaterials()[0].getBaseColorTexture(), tex = doc.createTexture('map').setMimeType('image/webp').setImage(await sharp(map.getImage()).resize(1024, 1024).webp({ quality: 82 }).toBuffer())
prim.setMaterial(doc.createMaterial('stone').setBaseColorTexture(tex)); doc.createScene().addChild(doc.createNode('figure').setMesh(doc.createMesh('figure').addPrimitive(prim)))
await doc.transform(reorder({ encoder: MeshoptEncoder, target: 'size' })); doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE })
await io.write(path.join(OUT, 'figure.glb'), doc)
fs.writeFileSync(path.join(OUT, 'figure.json'), JSON.stringify({ piece: ID, scale: S, block: [bx, by, bz], grid: [FW, FH], depth }))

/* ---- how well it went: on the flat surfaces, how much of the area faces the wrong way */
for (let s = 0; s < 4; s++) { let bad = 0, all = 0, big = 0; for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [R[I[t]], R[I[t + 1]], R[I[t + 2]]], A = a.p[s], B = b.p[s], Q = c.p[s], e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f = [Q[0] - A[0], Q[1] - A[1], Q[2] - A[2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], ar = Math.hypot(...n) / 2, d = n[0] * (a.n[s][0] + b.n[s][0] + c.n[s][0]) + n[1] * (a.n[s][1] + b.n[s][1] + c.n[s][1]) + n[2] * (a.n[s][2] + b.n[s][2] + c.n[s][2]); all += ar; if (d < 0) bad += ar; big = Math.max(big, dist(A, B), dist(B, Q), dist(A, Q)) } console.log('surface', s, 'area', all.toFixed(2), 'm2, facing the wrong way', ((bad / all) * 100).toFixed(2) + '%', 'longest edge', big.toFixed(3)) }
log('points', nV, 'triangles', I.length / 3, 'file', Math.round(fs.statSync(path.join(OUT, 'figure.glb')).size / 1024), 'KB')
