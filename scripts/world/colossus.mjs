/**
 * The figure in the Court of the Colossus: a museum's scan, thinned, stood upright, one unit high -> data/colossus.bin.gz
 *   node scripts/world/colossus.mjs [triangles]
 * rooms/colossus.mjs enlarges it and cuts it from the mountain's own stone.
 */
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer'
await MeshoptDecoder.ready; await MeshoptSimplifier.ready
const here = import.meta.dirname, doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read(path.join(here, '../../public/pieces/gandhara-buddha.full.glb')), P = [], I = []
for (const node of doc.getRoot().listNodes()) { const m = node.getMesh(); if (!m) continue; const M = node.getWorldMatrix(); for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION'), ix = p.getIndices(), b = P.length / 3, v = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); P.push(M[0] * v[0] + M[4] * v[1] + M[8] * v[2] + M[12], M[1] * v[0] + M[5] * v[1] + M[9] * v[2] + M[13], M[2] * v[0] + M[6] * v[1] + M[10] * v[2] + M[14]) } for (let i = 0; i < ix.getCount(); i++) I.push(b + ix.getScalar(i)) } }
const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; P.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v) })
const h = hi[1] - lo[1], key = new Map(), map = new Uint32Array(P.length / 3), Q = []
for (let i = 0; i < map.length; i++) { const v = [(P[i * 3] - (lo[0] + hi[0]) / 2) / h, (P[i * 3 + 1] - lo[1]) / h, (P[i * 3 + 2] - lo[2]) / h], k = v.map((x) => Math.round(x * 2e4)).join(); let w = key.get(k); if (w === undefined) { key.set(k, (w = Q.length / 3)); Q.push(...v) } map[i] = w }
const J = []; for (let t = 0; t < I.length; t += 3) { const a = map[I[t]], b = map[I[t + 1]], c = map[I[t + 2]]; if (a !== b && b !== c && a !== c) J.push(a, b, c) }
const [K, err] = MeshoptSimplifier.simplify(new Uint32Array(J), new Float32Array(Q), 3, Number(process.argv[2] ?? 110000) * 3, 0.01, []), used = new Map(), V = [], O = []
for (const v of K) { let w = used.get(v); if (w === undefined) { used.set(v, (w = V.length / 3)); V.push(Q[v * 3], Q[v * 3 + 1], Q[v * 3 + 2]) } O.push(w) }
const head = new Uint32Array([V.length / 3, O.length]), buf = Buffer.concat([Buffer.from(head.buffer), Buffer.from(new Float32Array(V).buffer), Buffer.from(new Uint32Array(O).buffer)]), z = zlib.gzipSync(buf, { level: 9 })
fs.writeFileSync(path.join(here, 'data/colossus.bin.gz'), z); console.log(head[0], 'points', head[1] / 3, 'triangles, error', err.toFixed(5), 'size w/h/d', ((hi[0] - lo[0]) / h).toFixed(3), 1, ((hi[2] - lo[2]) / h).toFixed(3), (z.length / 1024).toFixed(0), 'KB')
