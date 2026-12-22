/**
 * Breaks a scan into pieces for Mend: public/games/mend/<id>.glb, one mesh per fragment, its outside and its broken faces apart.
 *   npx tsx scripts/games/mend.mjs [id,id]
 * Fragments are Voronoi cells in a space bent by smooth noise, so a break curves the way stone's does. The scan must be a closed
 * surface (checked). Each cut's outline is traced and filled with a fine sheet, bent back with the same noise: neighbours share
 * their broken face exactly. Only CC0 pieces, none of them objects of living worship. The breaks are ours; the originals are not broken so.
 */
import fs from 'node:fs'
import path from 'node:path'
import { Document, NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions'
import { dequantize, meshopt, prune, simplify, weld } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
import { ShapeUtils, Vector2, Matrix4, Vector3 } from 'three'
import { OUT, ROOT } from './page.mjs'
import { PIECES } from '../../src/stone/world/collection.ts'

/** Seeds of the fragments as shares of the piece's box, x y z from its lower left back corner. */
const JOBS = {
  'cycladic-figure': { bend: 0.05, tris: 20000, seeds: [[0.5, 0.93, 0.5], [0.45, 0.78, 0.5], [0.22, 0.6, 0.5], [0.76, 0.57, 0.5], [0.5, 0.41, 0.5], [0.4, 0.22, 0.5], [0.6, 0.06, 0.5]] },
  octavia: { bend: 0.06, tris: 34000, seeds: [[0.3, 0.88, 0.45], [0.72, 0.84, 0.4], [0.5, 0.66, 0.85], [0.35, 0.6, 0.15], [0.8, 0.58, 0.3], [0.47, 0.46, 0.5], [0.18, 0.34, 0.5], [0.82, 0.32, 0.55], [0.5, 0.12, 0.5]] },
  mourner: { bend: 0.05, tris: 34000, seeds: [[0.5, 0.94, 0.5], [0.3, 0.76, 0.6], [0.75, 0.74, 0.5], [0.42, 0.6, 0.85], [0.68, 0.52, 0.2], [0.25, 0.46, 0.4], [0.72, 0.36, 0.7], [0.35, 0.26, 0.7], [0.6, 0.18, 0.2], [0.5, 0.04, 0.6]] },
  gudea: { bend: 0.05, tris: 36000, seeds: [[0.2, 0.9, 0.5], [0.72, 0.92, 0.4], [0.5, 0.78, 0.9], [0.12, 0.68, 0.4], [0.86, 0.68, 0.45], [0.45, 0.62, 0.2], [0.55, 0.5, 0.8], [0.22, 0.42, 0.47], [0.76, 0.34, 0.4], [0.4, 0.22, 0.75], [0.7, 0.12, 0.6], [0.25, 0.05, 0.4]] },
}
await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder }), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l) }
// smooth value noise, and a bend made of three of them at two sizes
const H = (i, j, k) => { let h = (i * 374761393 + j * 668265263 + k * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295 }, F = (t) => t * t * t * (t * (t * 6 - 15) + 10), mix = (a, b, t) => a + (b - a) * t
const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = F(x - i), v = F(y - j), w = F(z - k), g = (a, b, c) => H(i + a, j + b, k + c); return mix(mix(mix(g(0, 0, 0), g(1, 0, 0), u), mix(g(0, 1, 0), g(1, 1, 0), u), v), mix(mix(g(0, 0, 1), g(1, 0, 1), u), mix(g(0, 1, 1), g(1, 1, 1), u), v), w) - 0.5 }
const bendBy = (p, h, k) => { const o = [0, 0, 0]; for (let c = 0; c < 3; c++) { let s = 0; for (const [f, a] of [[4.5, 1.5], [13, 0.42], [36, 0.13]]) s += a * noise((p[0] / h) * f + c * 17.3 + 5, (p[1] / h) * f + c * 9.1, (p[2] / h) * f + c * 31.7); o[c] = p[c] + s * k * h } return o }
const unbend = (q, h, k) => { let p = q; for (let i = 0; i < 14; i++) { const b = bendBy(p, h, k); p = [p[0] + (q[0] - b[0]) * 0.8, p[1] + (q[1] - b[1]) * 0.8, p[2] + (q[2] - b[2]) * 0.8] } return p }

for (const id of (process.argv[2]?.split(',') ?? Object.keys(JOBS))) {
  const J = JOBS[id], piece = PIECES.find((p) => p.id === id); if (!piece || piece.held || piece.license !== 'CC0') throw new Error(id + ' may not be broken')
  const doc = await io.read(path.join(ROOT, 'public/pieces', id + '.glb')); await doc.transform(dequantize(), weld())
  // one soup in the piece's own metres, welded by position for the topology
  const V = [], tri = [], key = new Map(), node = doc.getRoot().listNodes().find((n) => n.getMesh()), M = new Matrix4().fromArray(node.getWorldMatrix()), nm = M.clone().invert().transpose(), t3 = new Vector3()
  for (const p of node.getMesh().listPrimitives()) { const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), U = p.getAttribute('TEXCOORD_0'), C = p.getAttribute('COLOR_0'), at = []
    for (let i = 0; i < P.getCount(); i++) { t3.fromArray(P.getElement(i, [])).applyMatrix4(M); const q = t3.toArray(); t3.fromArray(N.getElement(i, [])).transformDirection(nm); const s = q.map((v) => Math.round(v * 2e4)).join(); if (!key.has(s)) key.set(s, key.size); at.push(V.length); V.push({ p: q, n: t3.toArray(), u: U ? U.getElement(i, []) : [0, 0], o: C ? C.getElement(i, [])[0] : 1, g: key.get(s) }) }
    const ix = p.getIndices().getArray(); for (let i = 0; i < ix.length; i += 3) { const T = [at[ix[i]], at[ix[i + 1]], at[ix[i + 2]]]; if (new Set(T.map((v) => V[v].g)).size === 3) tri.push([...T, 0]) } }
  const lo = [0, 1, 2].map((c) => Math.min(...V.map((v) => v.p[c]))), hi = [0, 1, 2].map((c) => Math.max(...V.map((v) => v.p[c]))), h = hi[1] - lo[1]; for (const v of V) v.b = bendBy(v.p, h, J.bend)
  const seeds = J.seeds.map((s) => bendBy(s.map((v, c) => lo[c] + v * (hi[c] - lo[c])), h, J.bend)), step = h * 0.022, frags = []; let open = 0
  for (let a = 0; a < seeds.length; a++) {
    let Ts = tri, Vs = V.slice(), G = key.size
    for (let b = 0; b < seeds.length && Ts.length; b++) { if (a === b) continue
      const n = unit(sub(seeds[b], seeds[a])), mid = seeds[a].map((v, c) => (v + seeds[b][c]) / 2), d0 = dot(n, mid), D = new Map(), dist = (i) => { const g = Vs[i].g; if (!D.has(g)) { const d = dot(n, Vs[i].b) - d0; D.set(g, Math.abs(d) < 1e-7 ? 1e-7 : d) } return D.get(g) }
      if (!Ts.some((t) => dist(t[0]) > 0 || dist(t[1]) > 0 || dist(t[2]) > 0)) continue
      const cutG = new Map(), cutV = new Map(), next = new Map(), out = []
      const cut = (i, j, m) => { const A = Vs[i], B = Vs[j], k = i < j ? `${i},${j}` : `${j},${i}`; if (cutV.has(k)) return cutV.get(k); const gk = A.g < B.g ? `${A.g},${B.g}` : `${B.g},${A.g}`; if (!cutG.has(gk)) cutG.set(gk, G++); const t = dist(i) / (dist(i) - dist(j)), L = (x, y) => x.map((v, c) => mix(v, y[c], t)); Vs.push({ p: L(A.p, B.p), b: L(A.b, B.b), n: unit(L(A.n, B.n)), u: L(A.u, B.u), o: mix(A.o, B.o, t), g: cutG.get(gk), m }); cutV.set(k, Vs.length - 1); return Vs.length - 1 }
      for (const t of Ts) { const s = [0, 1, 2].map((q) => dist(t[q]) <= 0), c = s[0] + s[1] + s[2]; if (c === 3) { out.push(t); continue } if (!c) continue
        const r = c === 1 ? s.indexOf(true) : s.indexOf(false), A = t[r], B = t[(r + 1) % 3], C = t[(r + 2) % 3], x = cut(A, B), y = cut(A, C)
        if (c === 1) { out.push([A, x, y, t[3]]); (next.get(Vs[x].g) ?? next.set(Vs[x].g, []).get(Vs[x].g)).push(y) ; next.get(Vs[x].g).from = x } else { out.push([x, B, C, t[3]], [x, C, y, t[3]]); (next.get(Vs[y].g) ?? next.set(Vs[y].g, []).get(Vs[y].g)).push(x); next.get(Vs[y].g).from = y } }
      // trace the outline: every cut triangle leaves one directed step x -> y
      const loops = []; for (const [g, l] of next) while (l.length) { const loop = [l.from]; let at = l.pop(), guard = 0; while (Vs[at].g !== g && guard++ < 1e5) { loop.push(at); const m = next.get(Vs[at].g); if (!m?.length) { open++; break } at = m.pop() } if (loop.length > 2) loops.push(loop) }
      const e1 = unit(cross(Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], n)), e2 = cross(n, e1), flat = loops.map((l) => l.map((i) => new Vector2(dot(e1, Vs[i].b), dot(e2, Vs[i].b)))), size = flat.map((f) => ShapeUtils.area(f)), order = size.map((_, i) => i).sort((i, j) => Math.abs(size[j]) - Math.abs(size[i])), sign = Math.sign(size[order[0]] || 1)
      const within = (f, q) => { let c = false; for (let i = 0, j = f.length - 1; i < f.length; j = i++) if (f[i].y > q.y !== f[j].y > q.y && q.x < ((f[j].x - f[i].x) * (q.y - f[i].y)) / (f[j].y - f[i].y) + f[i].x) c = !c; return c }
      const outer = order.filter((i) => Math.sign(size[i]) === sign), holes = order.filter((i) => Math.sign(size[i]) !== sign)
      for (const o of outer) { const mine = holes.filter((k) => within(flat[o], flat[k][0]) && !outer.some((q) => q !== o && Math.abs(size[q]) < Math.abs(size[o]) && Math.abs(size[q]) > Math.abs(size[k]) && within(flat[q], flat[k][0])))
        const ids = [...loops[o], ...mine.flatMap((k) => loops[k])], pts = [...flat[o], ...mine.flatMap((k) => flat[k])].map((q) => [q.x, q.y]), src = ids.slice()
        let F2 = ShapeUtils.triangulateShape(flat[o].slice(), mine.map((k) => flat[k].slice())).filter((t) => new Set(t).size === 3); const orient = (p, q, r) => (pts[q][0] - pts[p][0]) * (pts[r][1] - pts[p][1]) - (pts[q][1] - pts[p][1]) * (pts[r][0] - pts[p][0])
        F2 = F2.map((t) => (orient(...t) < 0 ? [t[0], t[2], t[1]] : t))
        // refine: split long inner edges, then flip towards Delaunay; the outline stays as it is
        const edges = () => { const E = new Map(); F2.forEach((t, f) => { for (let q = 0; q < 3; q++) { const u = t[q], v = t[(q + 1) % 3], k = u < v ? u * 1e6 + v : v * 1e6 + u; (E.get(k) ?? E.set(k, []).get(k)).push([f, q]) } }); return E }
        const flip = () => { for (let pass = 0; pass < 12; pass++) { let did = 0; const E = edges(), used = new Set(); for (const l of E.values()) { if (l.length !== 2) continue; const [[f, q], [g, r]] = l; if (used.has(f) || used.has(g)) continue; const A = F2[f][q], B = F2[f][(q + 1) % 3], C = F2[f][(q + 2) % 3], X = F2[g][(r + 2) % 3]; if (F2[g][r] !== B) continue; if (orient(C, A, X) <= 1e-12 || orient(C, X, B) <= 1e-12) continue; const an = (o, p, q) => { const a = [pts[p][0] - pts[o][0], pts[p][1] - pts[o][1]], b = [pts[q][0] - pts[o][0], pts[q][1] - pts[o][1]]; return Math.atan2(Math.abs(a[0] * b[1] - a[1] * b[0]), a[0] * b[0] + a[1] * b[1]) }; if (an(C, A, B) + an(X, A, B) > Math.PI + 1e-6) { F2[f] = [C, A, X]; F2[g] = [C, X, B]; used.add(f); used.add(g); did++ } } if (!did) break } }
        flip()
        for (let pass = 0; pass < 9; pass++) { const E = edges(), used = new Set(); let did = 0; const long = [...E].filter(([, l]) => l.length === 2).map(([, l]) => { const [f, q] = l[0], u = pts[F2[f][q]], v = pts[F2[f][(q + 1) % 3]]; return [Math.hypot(u[0] - v[0], u[1] - v[1]), l] }).filter((x) => x[0] > step * 1.4).sort((x, y) => y[0] - x[0]); if (!long.length) break
          for (const [, [[f, q], [g, r]]] of long) { if (used.has(f) || used.has(g)) continue; const A = F2[f][q], B = F2[f][(q + 1) % 3], C = F2[f][(q + 2) % 3], X = F2[g][(r + 2) % 3], m = pts.length; pts.push([(pts[A][0] + pts[B][0]) / 2, (pts[A][1] + pts[B][1]) / 2]); src.push(-1); F2[f] = [A, m, C]; F2[g] = [B, m, X]; F2.push([m, B, C], [m, A, X]); used.add(f); used.add(g); did++ } if (!did) break; flip() }
        const map = pts.map((q, i) => { if (src[i] >= 0) { const s = Vs[src[i]]; Vs.push({ ...s, u: q.map((v) => (v / h) * 2.2), cap: 1 }); return Vs.length - 1 } const bb = [0, 1, 2].map((c) => e1[c] * q[0] + e2[c] * q[1] + n[c] * d0); Vs.push({ p: unbend(bb, h, J.bend), b: bb, n, u: q.map((v) => (v / h) * 2.2), o: 1, g: G++, cap: 1 }); return Vs.length - 1 })
        // the fill must run against the outline's own direction to face outwards (towards +n)
        for (const t of F2) out.push([map[t[0]], map[t[1]], map[t[2]], 1]) }
      Ts = out }
    // broken faces get their own normals from the bent sheet; make sure they look away from the piece
    const cn = new Map(), used = new Map(), P = [[], []], add = (i) => { const s = Vs[i]; return s }
    for (const t of Ts) if (t[3] === 1) { const [x, y, z] = t.map((i) => Vs[i]?.p), c = cross(sub(y, x), sub(z, x)); for (let q = 0; q < 3; q++) { const g = t[q], v = cn.get(g) ?? [0, 0, 0]; cn.set(g, v.map((w, k) => w + c[k])) } }
    for (const t of Ts) { const part = P[t[3]]; for (let q = 0; q < 3; q++) { const k = `${t[q]},${t[3]}`; if (!used.has(k)) { const s = add(t[q]); used.set(k, part.nv = (part.nv ?? -1) + 1); (part.p ??= []).push(...s.p); (part.n ??= []).push(...(t[3] ? unit(cn.get(t[q])) : s.n)); (part.u ??= []).push(...s.u); (part.o ??= []).push(s.o) } part.push(used.get(k)) } }
    let vol = 0; for (const t of Ts) { const [x, y, z] = t.slice(0, 3).map((i) => Vs[i].p); vol += dot(x, cross(y, z)) / 6 }
    frags.push({ P, vol, tris: Ts.length })
  }
  const whole = tri.reduce((s, t) => s + dot(V[t[0]].p, cross(V[t[1]].p, V[t[2]].p)) / 6, 0), sum = frags.reduce((s, f) => s + f.vol, 0)
  // write
  const o = new Document(), buf = o.createBuffer(), sc = o.createScene(), tex = doc.getRoot().listMaterials()[0].getBaseColorTexture(), nt = doc.getRoot().listMaterials()[0].getNormalTexture(), skin = o.createMaterial('skin').setRoughnessFactor(0.7).setMetallicFactor(0), raw = o.createMaterial('break').setRoughnessFactor(0.95).setMetallicFactor(0); o.createExtension(EXTTextureWebP).setRequired(true)
  const T = async (x, s, q) => o.createTexture().setImage(new Uint8Array(await sharp(Buffer.from(x.getImage())).resize(s, s, { withoutEnlargement: true }).webp({ quality: q }).toBuffer())).setMimeType('image/webp'); if (tex) skin.setBaseColorTexture(await T(tex, 1024, 80)); if (nt) skin.setNormalTexture(await T(nt, 1024, 78))
  frags.forEach((f, i) => { const c = [0, 1, 2].map((k) => { let a = 1e9, b = -1e9; for (const part of f.P) for (let q = k; q < (part.p?.length ?? 0); q += 3) { a = Math.min(a, part.p[q]); b = Math.max(b, part.p[q]) } return (a + b) / 2 }), m = o.createMesh('f' + i)
    f.P.forEach((part, k) => { if (!part.p) return; const pp = Float32Array.from(part.p, (v, q) => v - c[q % 3]), col = new Uint8Array(part.o.length * 4).fill(255); part.o.forEach((v, q) => { col[q * 4] = col[q * 4 + 1] = col[q * 4 + 2] = Math.round(v * 255) })
      const pr = o.createPrimitive().setMaterial(k ? raw : skin).setIndices(o.createAccessor().setType('SCALAR').setArray(new Uint32Array(part)).setBuffer(buf)).setAttribute('POSITION', o.createAccessor().setType('VEC3').setArray(pp).setBuffer(buf)).setAttribute('NORMAL', o.createAccessor().setType('VEC3').setArray(new Float32Array(part.n)).setBuffer(buf)).setAttribute('TEXCOORD_0', o.createAccessor().setType('VEC2').setArray(new Float32Array(part.u)).setBuffer(buf)); if (!k) pr.setAttribute('COLOR_0', o.createAccessor().setType('VEC4').setArray(col).setNormalized(true).setBuffer(buf)); m.addPrimitive(pr) })
    const inner = o.createNode().setMesh(m); sc.addChild(o.createNode('f' + i).setTranslation(c).setExtras({ volume: +(f.vol / whole).toFixed(4) }).addChild(inner)) })
  const all = tri.length; await o.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, J.tris / all), error: 0.0015, lockBorder: true }), prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14 }))
  fs.mkdirSync(path.join(OUT, 'mend'), { recursive: true }); const f = path.join(OUT, 'mend', id + '.glb'); await io.write(f, o)
  console.log(id, frags.length, 'pieces; volume kept', (sum / whole).toFixed(4), 'smallest', Math.min(...frags.map((q) => q.vol / whole)).toFixed(3), 'open ends', open, (fs.statSync(f).size / 1e3).toFixed(0), 'kB')
}
