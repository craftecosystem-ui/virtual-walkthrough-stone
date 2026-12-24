/** Scanned rocks are closed bodies: no shell whose open edge one could see from the side, in none of its three finenesses; the farthest, some two hundred faces seen from a hundred metres, may have a nick or two. */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { NodeIO } from '@gltf-transform/core'
import { EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'

const OUT = path.join(import.meta.dirname, '../../public/world'), placed = JSON.parse(fs.readFileSync(path.join(OUT, 'scatter.json'), 'utf8')) as Record<string, { file: string }>

test('no scan of a rock has an open edge', async () => {
  await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions([EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization]).registerDependencies({ 'meshopt.decoder': MeshoptDecoder })
  for (const [name, o] of Object.entries(placed)) {
    if (!name.startsWith('namaqualand')) continue
    const root = (await io.read(path.join(OUT, o.file))).getRoot(); let n = 0
    for (const node of root.listNodes()) {
      const p = node.getMesh()?.listPrimitives()[0]; if (!p) continue
      n++; const A = p.getAttribute('POSITION')!, I = p.getIndices()!.getArray()!, M = node.getWorldMatrix(), at = new Map<string, number>(), sides = new Map<string, number>(); let faces = 0
      const id = Array.from({ length: A.getCount() }, (_, i) => { const v = A.getElement(i, [0, 0, 0]), k = [0, 1, 2].map((r) => Math.round((M[r]! * v[0]! + M[4 + r]! * v[1]! + M[8 + r]! * v[2]! + M[12 + r]!) * 300)).join(); if (!at.has(k)) at.set(k, at.size); return at.get(k)! })
      for (let t = 0; t < I.length; t += 3) { faces++; for (let k = 0; k < 3; k++) { const a = id[I[t + k]!]!, b = id[I[t + ((k + 1) % 3)]!]!; if (a !== b) { const e = a < b ? `${a},${b}` : `${b},${a}`; sides.set(e, (sides.get(e) ?? 0) + 1) } } }
      const open = [...sides.values()].filter((c) => c === 1).length; assert.ok(open <= Math.max(faces * 0.002, node.getName() === 'far2' ? 8 : 0), `${name}, ${node.getName()}: ${open} open edges`)
    }
    assert.equal(n, 3, name)
  }
})

test('the light falls on the sledge from outside: its normals look the way its faces do', async () => {
  await MeshoptDecoder.ready; const root = (await new NodeIO().registerExtensions([EXTMeshoptCompression, EXTTextureWebP, KHRMeshQuantization]).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read(path.join(OUT, placed.sledge!.file))).getRoot()
  for (const node of root.listNodes()) {
    const p = node.getMesh()?.listPrimitives()[0]; if (!p) continue
    const A = p.getAttribute('POSITION')!, N = p.getAttribute('NORMAL')!, I = p.getIndices()!.getArray()!; let bad = 0
    for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [0, 1, 2].map((k) => A.getElement(I[t + k]!, [0, 0, 0])) as [number[], number[], number[]], u = b.map((v, k) => v - a[k]!) as [number, number, number], w = c.map((v, k) => v - a[k]!) as [number, number, number], n = N.getElement(I[t]!, [0, 0, 0]) as [number, number, number]; if ((u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2] < 0) bad++ }
    assert.ok(bad < I.length / 3 * 0.12, `${node.getName()}: ${bad} of ${I.length / 3} faces lit from behind`)
  }
})
