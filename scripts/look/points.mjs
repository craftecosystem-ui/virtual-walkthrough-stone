/**
 * How large one point of each room's light, and of its carved sheets, lies on the stone, weighed by area; and from how far no point of a picture reads the finest step any more. From the files alone.
 *   npx tsx scripts/look/points.mjs [rows of the picture to a slope of one, default 701]
 */
import fs from 'node:fs'
import path from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'
import { ROOT } from './browser.mjs'
const tall = Number(process.argv[2] ?? 701), W = path.join(ROOT, 'public/world'), man = JSON.parse(fs.readFileSync(path.join(W, 'manifest.json'), 'utf8')); await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder })
const size = (f) => { const b = fs.readFileSync(path.join(W, f)); return [b.readUInt32LE(20), b.readUInt32LE(24)] } // a KTX2 file's width and height
for (const [id, c] of Object.entries(man.chunks)) {
  const r = man.rooms?.[id]; if (!r?.light) continue; const doc = await io.read(path.join(W, c.file)), prim = doc.getRoot().listMeshes()[0].listPrimitives()[0], P = prim.getAttribute('POSITION'), M = prim.getAttribute('_MAP'), T = prim.getAttribute('_TAN'), ix = prim.getIndices(); if (!M) continue
  const [w, h] = size(r.light), [cw] = r.relief ? size(r.relief) : [0], n = ix.getCount(), light = [], cut = [], a = [[], [], []], m = [[], [], []], t = []
  for (let i = 0; i < n; i += 3 * 7) { for (let k = 0; k < 3; k++) { const v = ix.getScalar(i + k); P.getElement(v, a[k]); M.getElement(v, m[k]) } T?.getElement(ix.getScalar(i), t)
    const [e, f] = [1, 2].map((k) => a[k].map((q, j) => (q - a[0][j]) * c.ext)), ee = e.reduce((s, q) => s + q * q, 0), l = Math.sqrt(ee), x = f.reduce((s, q, j) => s + q * e[j], 0) / l, y = Math.sqrt(Math.max(0, f.reduce((s, q) => s + q * q, 0) - x * x)), area = (l * y) / 2; if (!(area > 1e-9)) continue
    // the slope of the sheet along the stone: its lesser one is what a chip that reads along a slope goes by
    const least = (U) => { const [p, q] = [1, 2].map((k) => [U(m[k])[0] - U(m[0])[0], U(m[k])[1] - U(m[0])[1]]), A = p[0] / l, B = p[1] / l, C = (q[0] - A * x) / y, D = (q[1] - B * x) / y, s = A * A + B * B + C * C + D * D, d = Math.abs(A * D - B * C), g = Math.sqrt(Math.max(0, s * s - 4 * d * d)); return Math.sqrt(Math.max(0, (s - g) / 2)) }
    light.push([1 / Math.max(1e-9, least((q) => [q[0] * w, q[1] * h])), area]); if (cw && T && Math.abs(t[3]) * 127 >= 5) cut.push([1 / Math.max(1e-9, least((q) => [q[2] * 32 * cw, q[3] * 3 * cw])), area]) }
  const at = (list, p) => { list.sort((q, r2) => q[0] - r2[0]); const all = list.reduce((s, q) => s + q[1], 0); let s = 0; for (const [v, k] of list) if ((s += k) >= all * p) return v; return 0 }, row = (l) => [0.5, 0.9, 0.99, 0.999].map((p) => (at(l, p) * 1000).toFixed(1).padStart(7)).join('')
  console.log(`${id.padEnd(10)} light ${w}x${h}, mm to a point (half, 90, 99, 99.9 of 100 of its area)${row(light)}; finest unread beyond ${(2 * tall * at(light, 0.999)).toFixed(0)} m${cut.length ? `; carved ${row(cut)}, unread beyond ${(2 * tall * at(cut, 0.999)).toFixed(0)} m` : ''}`)
}
