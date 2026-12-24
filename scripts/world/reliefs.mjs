/**
 * Stage one of the Gallery of Reliefs: how far each sculpture stands out, seen square from the front.
 *   node scripts/world/reliefs.mjs <out folder> <size> <id,id,…>        writes <id>.f32: size × size, metres of the scan's own height = 1; -1 is empty
 * A scan that is no work of the museum and stands outside of it is given as <id>=<file>@<degrees to turn it about the upright>.
 * Stage two is reliefs.py, which turns these depths into carving: the forms of a relief are the scan's, and nothing is drawn in.
 */
import fs from 'node:fs'
import path from 'node:path'
import { isMainThread, Worker, workerData } from 'node:worker_threads'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'
const DIR = path.resolve(import.meta.dirname, '../../public/pieces')
async function depth(name, S, out) {
  const [, id, file, turn] = name.match(/^([\w-]+)(?:=(.+)@(-?[\d.]+))?$/), co = Math.cos(((turn ?? 0) * Math.PI) / 180), si = Math.sin(((turn ?? 0) * Math.PI) / 180)
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }), f = file ?? [`${id}.full.glb`, `${id}.glb`].map((n) => path.join(DIR, n)).find((n) => fs.existsSync(n)), doc = await io.read(f), P = [], I = []
  for (const node of doc.getRoot().listNodes()) { const m = node.getMesh(); if (!m) continue; const M = node.getWorldMatrix(); for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION'), ix = p.getIndices(), b = P.length / 3, v = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, v); const [x, y, z] = v, X = M[0] * x + M[4] * y + M[8] * z + M[12], Z = M[2] * x + M[6] * y + M[10] * z + M[14]; P.push(X * co + Z * si, M[1] * x + M[5] * y + M[9] * z + M[13], Z * co - X * si) } for (let i = 0; i < ix.getCount(); i++) I.push(b + ix.getScalar(i)) } }
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const q = i % 3; if (P[i] < lo[q]) lo[q] = P[i]; if (P[i] > hi[q]) hi[q] = P[i] }
  const H = Math.max(hi[1] - lo[1], hi[0] - lo[0]), k = (S - 2) / H, cx = (lo[0] + hi[0]) / 2, cy = (lo[1] + hi[1]) / 2, D = new Float32Array(S * S).fill(-1)
  const X = (i) => S / 2 + (P[i * 3] - cx) * k, Y = (i) => S / 2 - (P[i * 3 + 1] - cy) * k, Q = (i) => (P[i * 3 + 2] - lo[2]) / H
  for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t], I[t + 1], I[t + 2]], ax = X(a), ay = Y(a), bx = X(b), by = Y(b), qx = X(c), qy = Y(c), A = (bx - ax) * (qy - ay) - (qx - ax) * (by - ay); if (Math.abs(A) < 1e-9) continue
    const za = Q(a), zb = Q(b), zc = Q(c)
    for (let y = Math.max(0, Math.ceil(Math.min(ay, by, qy) - 0.5)); y <= Math.min(S - 1, Math.floor(Math.max(ay, by, qy) - 0.5)); y++) for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, qx) - 0.5)); x <= Math.min(S - 1, Math.floor(Math.max(ax, bx, qx) - 0.5)); x++) {
      const px = x + 0.5, py = y + 0.5, u = ((px - ax) * (qy - ay) - (qx - ax) * (py - ay)) / A, v = ((bx - ax) * (py - ay) - (px - ax) * (by - ay)) / A; if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue
      const z = za + (zb - za) * u + (zc - za) * v; if (z > D[y * S + x]) D[y * S + x] = z } }
  fs.writeFileSync(path.join(out, `${id}.f32`), D); console.log(id, I.length / 3, 'triangles', ((hi[0] - lo[0]) / (hi[1] - lo[1])).toFixed(2), 'wide')
}
await MeshoptDecoder.ready
if (isMainThread) { const [out, S, ids] = process.argv.slice(2), all = ids.split(','); fs.mkdirSync(out, { recursive: true }); for (const n of [0, 1, 2, 3]) { const mine = all.filter((_, i) => i % 4 === n); if (mine.length) new Worker(new URL(import.meta.url), { workerData: { out, S: +S, mine } }) } }
else for (const id of workerData.mine) await depth(id, workerData.S, workerData.out)
