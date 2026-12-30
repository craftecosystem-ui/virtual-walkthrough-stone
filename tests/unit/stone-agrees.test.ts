import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
import { agrees, alike } from '../../src/stone/engine/agrees'

const picture = (fine: number, old: number, off: number) => { const p = new Uint8Array(64 * 64 * 4); for (let i = 0; i < p.length; i += 4) p.set([fine, old, off, 255], i); return p }
test('finer light that shows nothing, or something else, is told from light that is only finer', () => {
  assert.ok(alike(picture(90, 92, 6))); assert.ok(alike(picture(20, 21, 4)))
  assert.ok(!alike(picture(0, 90, 90)), 'nothing there'); assert.ok(!alike(picture(255, 90, 165)), 'white'); assert.ok(!alike(picture(90, 90, 70)), 'another place of the map')
})
test('no stone gets the finer light before the chip has shown it right, and one refusal holds for every room', () => {
  const t = fs.readFileSync('src/stone/engine/carved.ts', 'utf8'); assert.ok(t.indexOf('await agrees(gl, top, was)') > 0 && t.indexOf('await agrees(gl, top, was)') < t.indexOf('at.value = top')); assert.match(t, /this\.small \|\| Carved\.refused\.length \? \[\]/)
})

test('every comparison is drawn with the same tools, so that its program is built once a visit', async () => {
  const drawn: { m: unknown; g: unknown; fine: unknown }[] = [], targets = new Set<unknown>(); let on: unknown = null
  const gl = { getRenderTarget: () => null, setRenderTarget: (t: unknown) => { on = t }, render: (q: { material: { uniforms: { uFine: { value: unknown } } }; geometry: unknown }) => { drawn.push({ m: q.material, g: q.geometry, fine: q.material.uniforms.uFine.value }); targets.add(on) }, readRenderTargetPixelsAsync: async (_t: unknown, _x: number, _y: number, _w: number, _h: number, px: Uint8Array) => px.fill(0) } as unknown as Parameters<typeof agrees>[0]
  const pictures = [1, 2, 3].map(() => ({}) as Parameters<typeof agrees>[1])
  assert.deepEqual(await Promise.all(pictures.map((p) => agrees(gl, p, pictures[0]!))), [true, true, true])
  assert.equal(new Set(drawn.map((d) => d.m)).size, 1); assert.equal(new Set(drawn.map((d) => d.g)).size, 1); assert.equal(targets.size, 1); assert.deepEqual(drawn.map((d) => d.fine), pictures)
})
