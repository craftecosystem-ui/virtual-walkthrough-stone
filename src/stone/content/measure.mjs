/**
 * Writes dims.json: the true size of every bundled sculpture, read from its GLB. The studio's fit checks use it.
 * Run after public/pieces changes: node src/stone/content/measure.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { inspectGlb } from './glb.ts'

const root = path.join(import.meta.dirname, '../../..'), dir = path.join(root, 'public/pieces'), out = {}
for (const f of fs.readdirSync(dir).filter((n) => /^[a-z0-9-]+\.glb$/.test(n)).sort()) {
  const r = inspectGlb(new Uint8Array(fs.readFileSync(path.join(dir, f)))), n = (v) => +v.toFixed(3)
  out[f.slice(0, -4)] = { w: n(r.w), h: n(r.h), d: n(r.d), triangles: r.triangles, bytes: r.bytes }
}
fs.writeFileSync(path.join(import.meta.dirname, 'dims.json'), '{\n' + Object.entries(out).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n')
console.log(Object.keys(out).length, 'pieces measured')
