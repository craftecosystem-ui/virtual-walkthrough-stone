/**
 * Writes dims.json: the true size of every bundled sculpture, read from its GLB, and the patch it rests on. The studio's fit checks use both.
 * Run after public/pieces changes: node src/stone/content/measure.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'
import { inspectGlb } from './glb.ts'

const root = path.join(import.meta.dirname, '../../..'), dir = path.join(root, 'public/pieces'), out = {}, n = (v) => +v.toFixed(3)
await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder })

/** The outermost points, in eight directions, of the lowest twentieth of a work seen from above, for a work one metre high: what the engine's footOf measures, before the work is turned. From the far model, as there. */
async function foot(file) {
  const at = []; for (const node of (await io.read(file)).getRoot().listNodes()) { const M = node.getWorldMatrix(); for (const pr of node.getMesh()?.listPrimitives() ?? []) { const a = pr.getAttribute('POSITION'), v = []; for (let i = 0; i < a.getCount(); i++) { const [x, y, z] = a.getElement(i, v); at.push([0, 1, 2].map((k) => M[k] * x + M[k + 4] * y + M[k + 8] * z + M[k + 12])) } } }
  let lo = Infinity, hi = -Infinity; for (const p of at) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]) }
  const h = hi - lo, low = at.filter((p) => p[1] <= lo + h * 0.05).map((p) => [p[0] / h, p[2] / h]), l = new Set()
  for (let k = 0; k < 8; k++) { const c = Math.cos((k * Math.PI) / 4), s = Math.sin((k * Math.PI) / 4); let best = low[0], d = -Infinity; for (const p of low) { const q = p[0] * c + p[1] * s; if (q > d) { d = q; best = p } } l.add(best.map(n).join()) }
  return [...l].map((q) => q.split(',').map(Number))
}
for (const f of fs.readdirSync(dir).filter((n) => /^[a-z0-9-]+\.glb$/.test(n)).sort()) {
  const r = inspectGlb(new Uint8Array(fs.readFileSync(path.join(dir, f)))), id = f.slice(0, -4), far = path.join(dir, `${id}.far.glb`)
  out[id] = { w: n(r.w), h: n(r.h), d: n(r.d), triangles: r.triangles, bytes: r.bytes, foot: await foot(fs.existsSync(far) ? far : path.join(dir, f)) }
}
fs.writeFileSync(path.join(import.meta.dirname, 'dims.json'), '{\n' + Object.entries(out).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n')
console.log(Object.keys(out).length, 'pieces measured')
