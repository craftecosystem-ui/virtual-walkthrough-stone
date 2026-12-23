/**
 * Do a model's triangles face the way its surface does? The museum draws front faces only, so a scan wound the wrong way is invisible.
 *   node scripts/pieces/winding.mjs [id,id]        lists every near and far model that fails, and exits 1 if one does
 * In world coordinates: triangles must agree with the normals over 97 % of the area, and the area-weighted net facing in z must not
 * be below -0.3. A closed figure's net facing is 0 whichever way it is wound; an open relief's is towards the visitor, +z.
 * A mirrored node is put right by transformMesh. So when a relief fails, first ask whether it is being looked at from behind (its
 * nose is sunk and left and right are exchanged: turn it round in orient.json) before calling the source wound backwards.
 */
import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'
const DIR = path.resolve(import.meta.dirname, '../../public/pieces')
await MeshoptDecoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder })

/** Share of the area whose triangles agree with the normals, and the net facing in z (-1 to 1). */
export function winding(doc) {
  let good = 0, all = 0, z = 0
  for (const node of doc.getRoot().listNodes()) {
    if (!node.getMesh()) continue
    const M = node.getWorldMatrix(), L = [0, 1, 2].map((r) => [M[r], M[4 + r], M[8 + r]]), [a, b, c] = L
    // the cofactors carry normals and areas; three.js turns a mirrored node's faces over again, hence the sign
    const C = [[b[1] * c[2] - b[2] * c[1], b[2] * c[0] - b[0] * c[2], b[0] * c[1] - b[1] * c[0]], [c[1] * a[2] - c[2] * a[1], c[2] * a[0] - c[0] * a[2], c[0] * a[1] - c[1] * a[0]], [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]]
    const s = Math.sign(a[0] * C[0][0] + a[1] * C[0][1] + a[2] * C[0][2]) || 1, to = (v) => C.map((r) => s * (r[0] * v[0] + r[1] * v[1] + r[2] * v[2]))
    for (const p of node.getMesh().listPrimitives()) {
      const pos = p.getAttribute('POSITION'), nor = p.getAttribute('NORMAL'), I = p.getIndices(), P = [[], [], []], N = [0, 0, 0], sum = [0, 0, 0]
      for (let i = 0, n = I?.getCount() ?? pos.getCount(); i < n; i += 3) {
        sum.fill(0); for (let k = 0; k < 3; k++) { const v = I ? I.getScalar(i + k) : i + k; pos.getElement(v, P[k]); if (nor) { nor.getElement(v, N); for (let q = 0; q < 3; q++) sum[q] += N[q] } }
        const [A, B, D] = P, u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [D[0] - A[0], D[1] - A[1], D[2] - A[2]]
        const g = to([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]), n3 = to(sum), area = Math.hypot(...g)
        all += area; z += g[2]; if (!nor || g[0] * n3[0] + g[1] * n3[1] + g[2] * n3[2] > 0) good += area
      }
    }
  }
  return { agree: good / all, z: z / all }
}
export const wrong = ({ agree, z }) => !(agree >= 0.97 && z >= -0.3)
/** Every near and far model that fails; `only` limits it to some pieces. */
export async function check(only) {
  const files = fs.readdirSync(DIR).filter((n) => n.endsWith('.glb') && !n.endsWith('.full.glb') && (!only || only.includes(n.split('.')[0]))), bad = []
  for (const f of files) { const w = winding(await io.read(path.join(DIR, f))); if (wrong(w)) bad.push(`${f}: ${(w.agree * 100).toFixed(1)} % agree, net facing ${w.z.toFixed(2)}`) }
  return { files: files.length, bad }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { const { files, bad } = await check(process.argv[2]?.split(',')); console.log([...bad, `${files} models, ${bad.length} wrong`].join('\n')); process.exitCode = bad.length ? 1 : 0 }
