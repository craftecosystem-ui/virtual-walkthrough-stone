import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Document } from '@gltf-transform/core'
// @ts-expect-error a plain script, without types
import { check, winding, wrong } from '../../scripts/pieces/winding.mjs'

/** One square facing +z, or wound backwards with its normals, on a node that may be mirrored. */
function sheet(backwards: boolean, scale: [number, number, number] = [1, 1, 1]) {
  const d = new Document(), b = d.createBuffer(), z = backwards ? -1 : 1
  const p = d.createPrimitive().setAttribute('POSITION', d.createAccessor().setType('VEC3').setArray(new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0])).setBuffer(b))
    .setAttribute('NORMAL', d.createAccessor().setType('VEC3').setArray(new Float32Array([0, 0, z, 0, 0, z, 0, 0, z, 0, 0, z])).setBuffer(b))
    .setIndices(d.createAccessor().setType('SCALAR').setArray(new Uint16Array(backwards ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3])).setBuffer(b))
  d.createScene().addChild(d.createNode().setMesh(d.createMesh().addPrimitive(p)).setScale(scale))
  return d
}

test('a sheet seen from behind, and triangles that disagree with their normals, are caught', () => {
  assert.deepEqual(winding(sheet(false)), { agree: 1, z: 1 })
  assert.deepEqual(winding(sheet(false, [-1, 1, 1])), { agree: 1, z: 1 }, 'three.js draws a mirrored node the right way out')
  assert.deepEqual(winding(sheet(true)), { agree: 1, z: -1 }); assert.ok(wrong(winding(sheet(true)))); assert.ok(!wrong(winding(sheet(false))))
  const d = sheet(false); d.getRoot().listMeshes()[0].listPrimitives()[0].getIndices()!.setArray(new Uint16Array([0, 2, 1, 0, 3, 2]))
  assert.equal(winding(d).agree, 0); assert.ok(wrong(winding(d)))
})

test('every near and far model faces outward: the museum draws front faces only', async () => {
  const { files, bad } = await check()
  assert.ok(files > 200, `${files} models`); assert.deepEqual(bad, [])
})
