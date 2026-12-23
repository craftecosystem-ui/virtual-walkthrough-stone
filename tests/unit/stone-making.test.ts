import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import test from 'node:test'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'
import { FACE, HALF, middle, PIC, PIECES, SECTORS, turnOf, type P2 } from '../../src/stone/making/design'
import { MAKERS } from '../../src/stone/making/index'
import { cells, H, HX, HY, inner, METAL, outer, SEAM } from '../../src/stone/making/sums'
import { SCRIPT, stepAt, stepEnd } from '../../src/stone/making/words'
import { PIECE_FS } from '../../src/stone/engine/shaders'
import { STATIONS } from '../../src/stone/world/plan'

const ids = STATIONS.filter((s) => s.kind === 'making').map((s) => s.id).sort()
const cross = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
const area = (p: P2[]) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - a[1] * b[0] }, 0) / 2
const within = (p: P2[], x: number, y: number) => { let on = false; for (let i = 0, k = p.length - 1; i < p.length; k = i++) { const a = p[i], b = p[k]; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) on = !on } return on }

test('every making station has a maker and a script, and nothing else does', () => {
  assert.equal(ids.length, 6); assert.deepEqual(Object.keys(MAKERS).sort(), ids); assert.deepEqual(Object.keys(SCRIPT).sort(), ids)
})
test('each script runs 45 to 75 seconds in 5 to 8 named steps', () => {
  for (const id of ids) { const { seconds, steps } = SCRIPT[id]
    assert.ok(seconds >= 45 && seconds <= 75, id); assert.ok(steps.length >= 5 && steps.length <= 8, id); assert.equal(steps[0].at, 0)
    steps.forEach((s, i) => { assert.ok(s.name && s.text.length > 40, `${id} ${i}`); assert.ok(i === 0 || s.at > steps[i - 1].at, `${id} ${i}`); assert.ok(s.at < 1); assert.equal(stepAt(steps, s.at + 1e-4), i); const e = stepEnd(steps, i); assert.equal(stepAt(steps, e), i, `${id}: the end of step ${i} belongs to it`) }) }
})
test('the museum shader still has the seams the work marks are painted through', () => { for (const s of SEAM) assert.equal(PIECE_FS.split(s).length, 2, `"${s}" should occur once in PIECE_FS; see stone() in src/stone/making/core.ts`) })
test('and the places where bare metal enters it, after the paint', () => { for (const s of METAL) { assert.equal(PIECE_FS.split(s).length, 2, `"${s}" should occur once in PIECE_FS`); assert.ok(PIECE_FS.indexOf(s) > PIECE_FS.indexOf(SEAM[1])) } assert.match(PIECE_FS, /float fr=/) })
test('files stay small', () => { const d = 'public/making'; const n = fs.readdirSync(d).reduce((s, f) => s + fs.statSync(path.join(d, f)).size, 0); assert.ok(n < 6e6, `${n} bytes`) })

test('the figure never turns inside out: at each stage its triangles face outwards', async () => {
  await MeshoptDecoder.ready
  const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read('public/making/figure.glb'), prim = doc.getRoot().listMeshes()[0].listPrimitives()[0], ix = prim.getIndices()!.getArray()!
  const oct = (x: number, y: number) => { const v = [x, y, 1 - Math.abs(x) - Math.abs(y)]; if (v[2] < 0) { v[0] = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1); v[1] = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1) } return v }
  for (let s = 0; s < 4; s++) { const P = prim.getAttribute('_S' + s)!, N = prim.getAttribute(s < 2 ? '_NA' : '_NB')!, k = (s % 2) * 2, a = [0, 0, 0, 0], b = [0, 0, 0, 0], c = [0, 0, 0, 0], q = [0, 0, 0, 0]; let bad = 0, all = 0
    for (let t = 0; t < ix.length; t += 3) { P.getElement(ix[t], a); P.getElement(ix[t + 1], b); P.getElement(ix[t + 2], c); const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], w = Math.hypot(f[0], f[1], f[2]); let d = 0; for (let e = 0; e < 3; e++) { N.getElement(ix[t + e], q); const o = oct(q[k], q[k + 1]); d += o[0] * f[0] + o[1] * f[1] + o[2] * f[2] } all += w; if (d < 0) bad += w }
    assert.ok(bad / all < 0.025, `stage ${s}: ${((bad / all) * 100).toFixed(2)}% of the surface faces inwards`) }
})
test('the screen: every opening is a simple shape inside its own cell, and the cells fill the panel', () => {
  const all = cells(); let sum = 0
  for (const c of all) { assert.ok(area(c.open) > 0); assert.ok(area(c.open) < area(c.tile)); assert.ok(within(c.open, c.c[0], c.c[1]), 'the drill lands inside the opening'); sum += area(c.tile)
    c.open.forEach((a, i) => { const b = c.open[(i + 1) % c.open.length]; assert.ok(cross(c.c, a, b) > 0, 'edges are seen in order from the drilled hole') }) }
  assert.ok(Math.abs(sum / (2 * HX * HY) - 1) < 0.01, `cells cover ${sum / (2 * HX * HY)}`)
})
test('the vessel always has a wall', () => { for (let y = 0.075; y <= H; y += 0.004) { const w = outer(y) - inner(y); assert.ok(w > 0.008 && w < 0.13, `${y.toFixed(3)}: ${w}`) } })
test('the inlay: pieces keep to their sector and to themselves, and all lie on the marble', () => {
  for (const q of PIECES) { assert.ok(area(q.p) > 0, 'anticlockwise'); for (const [x, y] of q.p) { if (!q.once) assert.ok(Math.abs(Math.atan2(x, y)) < HALF, 'inside the sector'); assert.ok(Math.hypot(x, y) < FACE - 0.03); assert.ok(Math.abs(x) < PIC.w / 2) } const o = turnOf(q.p, 0); assert.ok(o >= 0 && o <= 1 / SECTORS) }
  PIECES.forEach((a, i) => PIECES.forEach((b, j) => { if (i !== j) { const [x, y] = middle(a.p); if (within(a.p, x, y)) assert.ok(!within(b.p, x, y) , `${i} and ${j}`); assert.ok(!b.p.some(([u, v]) => within(a.p, u, v)), `${i} overlaps ${j}`) } }))
})
