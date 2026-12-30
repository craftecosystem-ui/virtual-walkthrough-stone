/** What the building costs the graphics chip's memory: its corners lie there once, and rooms far from the visitor not at all (engine.ts, keep). */
import * as THREE from 'three'

type Kind = Uint8Array | Int8Array | Uint16Array | Int16Array | Float32Array
/**
 * The loader hands every kind of number in a packed corner over as a list of its own, each of them the whole of the corners: places, facings and stone would
 * lie on the chip three times. Here each kind gets a list with nothing in it but its own.
 */
export function lean(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const sets = new Map<string, [string, THREE.InterleavedBufferAttribute][]>()
  for (const [name, a] of Object.entries(g.attributes)) { const q = a as THREE.InterleavedBufferAttribute; if (!q.isInterleavedBufferAttribute) return g; const at = q.offset * (q.data.array as Kind).BYTES_PER_ELEMENT, wide = q.data.stride * (q.data.array as Kind).BYTES_PER_ELEMENT; if (at % 4 || wide % 4 || (q.data.array as Kind).byteOffset % 4) return g; const k = q.data.array.constructor.name, l = sets.get(k); if (l) l.push([name, q]); else sets.set(k, [[name, q]]) }
  if (sets.size < 2) return g
  for (const list of sets.values()) {
    const kind = list[0][1].data.array as Kind, size = kind.BYTES_PER_ELEMENT, n = list[0][1].count, words = list.map(([, q]) => Math.ceil((q.itemSize * size) / 4)), row = words.reduce((a, b) => a + b, 0), to = new Uint32Array(n * row); let o = 0
    const data = new THREE.InterleavedBuffer(new (kind.constructor as new (b: ArrayBuffer) => Kind)(to.buffer), (row * 4) / size)
    list.forEach(([name, q], k) => { const from = q.data.array as Kind, src = new Uint32Array(from.buffer, from.byteOffset, from.byteLength >> 2), step = (q.data.stride * size) / 4, first = (q.offset * size) / 4, w = words[k]; for (let c = 0; c < w; c++) for (let i = 0, a = first + c, b = o + c; i < n; i++, a += step, b += row) to[b] = src[a]; g.setAttribute(name, new THREE.InterleavedBufferAttribute(data, q.itemSize, (o * 4) / size, q.normalized)); o += w })
  }
  return g
}

/**
 * As soon as the graphics chip has a list of corners or faces, the page's own copy of it goes; how many there are stays written beside it. The scans near by hold
 * a hundred megabytes in the White Gallery that nothing reads again: what is felt for, struck or traced is the light copy. Each list goes when it is itself handed over,
 * so the coarser faces, which are first drawn later, are there until then. Their boxes are measured before, for they could not be afterwards.
 */
export function handedOver(all: Iterable<THREE.BufferGeometry>) {
  const seen = new Set<object>(); for (const g of all) {
    if (!g.boundingBox) g.computeBoundingBox(); if (!g.boundingSphere) g.computeBoundingSphere()
    for (const a of [...Object.values(g.attributes), g.index]) { if (!a) continue; const d = ((a as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute ? (a as THREE.InterleavedBufferAttribute).data : a) as THREE.BufferAttribute; if (seen.has(d)) continue; seen.add(d); d.onUpload(() => { d.array = new (d.array.constructor as Uint8ArrayConstructor)(0) }) }
  }
}

/** Hands lists of corners and faces back to the graphics chip, a few in every picture, by a drawing nobody sees. */
export class Waker {
  private list: THREE.BufferGeometry[] = []
  private mesh = new THREE.Mesh(undefined, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }))
  private scene = new THREE.Scene()
  private cam = new THREE.OrthographicCamera()
  private to = new THREE.WebGLRenderTarget(1, 1)
  constructor() { this.mesh.frustumCulled = false; this.scene.add(this.mesh) }
  get busy() { return this.list.length > 0 }
  add(l: THREE.BufferGeometry[]) { this.list.push(...l) }
  /** These and no others: whoever asks anew in every picture never brings back what has been let go since. */
  only(l: THREE.BufferGeometry[]) { this.list = l }
  drop(l: THREE.BufferGeometry[]) { if (this.list.length) { const s = new Set(l); this.list = this.list.filter((g) => !s.has(g)) } }
  step(gl: THREE.WebGLRenderer, most = 2) {
    if (!this.list.length) return
    const was = gl.getRenderTarget(), t = performance.now(); gl.setRenderTarget(this.to)
    do { const g = this.list.shift()!, { start, count } = g.drawRange; g.setDrawRange(0, 3); this.mesh.geometry = g; gl.render(this.scene, this.cam); g.setDrawRange(start, count) } while (this.list.length && performance.now() - t < most)
    gl.setRenderTarget(was)
  }
}
