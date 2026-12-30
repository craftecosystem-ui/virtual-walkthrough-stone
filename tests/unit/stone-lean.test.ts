import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { handedOver, lean } from '../../src/stone/engine/lean'

test('corners keep every number when each kind gets a list of its own', () => {
  const n = 50, b = new ArrayBuffer(n * 28), all = { a: new Uint16Array(b), i: new Int8Array(b), u: new Uint8Array(b) }; for (let k = 0; k < all.u.length; k++) all.u[k] = (k * 37 + 11) % 251
  const g = new THREE.BufferGeometry(), put = (name: string, arr: Uint16Array | Int8Array | Uint8Array, stride: number, size: number, at: number, norm: boolean) => g.setAttribute(name, new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(arr, stride), size, at, norm))
  put('position', all.a, 14, 3, 0, true); put('normal', all.i, 28, 3, 8, true); put('_surface', all.u, 28, 4, 12, false); put('_map', all.a, 14, 4, 8, true); put('_tan', all.i, 28, 4, 24, true)
  const read = () => Object.entries(g.attributes).map(([k, a]) => [k, [...Array(n * a.itemSize)].map((_, i) => a.getComponent((i / a.itemSize) | 0, i % a.itemSize))]).sort()
  const was = read(); lean(g); assert.deepEqual(read(), was)
  const lists = new Set(Object.values(g.attributes).map((a) => (a as THREE.InterleavedBufferAttribute).data)); assert.equal(lists.size, 3); assert.equal([...lists].reduce((s, d) => s + d.array.byteLength, 0), n * 28)
})

test('a list goes from the page when the chip has it, whole, and never before; what is asked of it afterwards is still known', async () => {
  const { WebGLAttributes } = (await import('three/src/renderers/webgl/WebGLAttributes.js' as string)) as { WebGLAttributes: new (gl: unknown) => { update(a: unknown, kind: number): void; get(a: unknown): { bytesPerElement: number; size: number } } }
  const sent: Uint8Array[] = [], gl = { createBuffer: () => ({}), bindBuffer() {}, deleteBuffer() {}, bufferData: (_: number, a: Uint8Array) => sent.push(new Uint8Array(a.buffer, a.byteOffset, a.byteLength).slice()), bufferSubData: () => assert.fail('sent twice'), FLOAT: 1, UNSIGNED_INT: 2, UNSIGNED_SHORT: 3, SHORT: 4, BYTE: 5, UNSIGNED_BYTE: 6, INT: 7 }
  const g = new THREE.SphereGeometry(1, 12, 8), woven = new THREE.InterleavedBuffer(new Uint16Array(g.getAttribute('position').count * 4).map((_, i) => i), 4); g.setAttribute('uv', new THREE.InterleavedBufferAttribute(woven, 2, 0, true)); g.setAttribute('more', new THREE.InterleavedBufferAttribute(woven, 2, 2, true))
  const x = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) x.setAttribute(k, a); x.setIndex(new THREE.BufferAttribute(g.index!.array.slice(0, 30), 1))
  const faces = g.index!.count, corners = g.getAttribute('position').count, want = [...Object.values(g.attributes).slice(0, 2).map((a) => (a as THREE.BufferAttribute).array), woven.array, g.index!.array].map((a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength).slice())
  handedOver([g, x]); assert.equal(x.index!.array.length, 30); assert.ok(g.boundingBox && g.boundingSphere && x.boundingSphere && x.boundingBox)
  const chip = new WebGLAttributes(gl); for (const a of Object.values(g.attributes)) chip.update(a, 0); chip.update(g.index, 1); assert.deepEqual(sent, want)
  for (const a of [g.getAttribute('position'), g.getAttribute('normal'), g.index!]) assert.equal((a as THREE.BufferAttribute).array.length, 0); assert.equal(woven.array.length, 0)
  assert.equal(g.index!.count, faces); assert.equal(g.getAttribute('position').count, corners); assert.equal(g.getAttribute('more').count, corners); assert.equal(chip.get(g.index).bytesPerElement, 2); assert.equal(chip.get(g.index).size, faces * 2)
  assert.equal(x.index!.array.length, 30) // not drawn yet: it is still here
  for (const a of Object.values(x.attributes)) chip.update(a, 0); chip.update(x.index, 1); assert.equal(sent.length, 5); assert.equal(sent[4]!.length, 60); assert.equal(x.index!.array.length, 0); assert.equal(x.index!.count, 30)
})
