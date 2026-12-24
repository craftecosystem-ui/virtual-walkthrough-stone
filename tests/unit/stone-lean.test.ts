import assert from 'node:assert/strict'
import { test } from 'node:test'
import * as THREE from 'three'
import { lean } from '../../src/stone/engine/lean'

test('corners keep every number when each kind gets a list of its own', () => {
  const n = 50, b = new ArrayBuffer(n * 28), all = { a: new Uint16Array(b), i: new Int8Array(b), u: new Uint8Array(b) }; for (let k = 0; k < all.u.length; k++) all.u[k] = (k * 37 + 11) % 251
  const g = new THREE.BufferGeometry(), put = (name: string, arr: Uint16Array | Int8Array | Uint8Array, stride: number, size: number, at: number, norm: boolean) => g.setAttribute(name, new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(arr, stride), size, at, norm))
  put('position', all.a, 14, 3, 0, true); put('normal', all.i, 28, 3, 8, true); put('_surface', all.u, 28, 4, 12, false); put('_map', all.a, 14, 4, 8, true); put('_tan', all.i, 28, 4, 24, true)
  const read = () => Object.entries(g.attributes).map(([k, a]) => [k, [...Array(n * a.itemSize)].map((_, i) => a.getComponent((i / a.itemSize) | 0, i % a.itemSize))]).sort()
  const was = read(); lean(g); assert.deepEqual(read(), was)
  const lists = new Set(Object.values(g.attributes).map((a) => (a as THREE.InterleavedBufferAttribute).data)); assert.equal(lists.size, 3); assert.equal([...lists].reduce((s, d) => s + d.array.byteLength, 0), n * 28)
})
