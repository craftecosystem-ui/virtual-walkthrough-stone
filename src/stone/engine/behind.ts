/**
 * Stone the programme lays besides what was baked, where a joint stands open: every corner of it borrows its light, its kind of stone, its carving and the way it faces from a corner of the room's own,
 * and it is drawn by the room's own program, so that what shows through the joint is what stands beside it. No baked file is touched.
 */
import * as THREE from 'three'

/** A corner: x, y, z in metres, the number of the room's own corner it borrows from, and the way it faces if that is another. */
export type Corner = [x: number, y: number, z: number, from: number, nx?: number, ny?: number, nz?: number]
export interface Stones { corners: Corner[]; index: number[] }
/** A room's own stone: its corners as they lie in its file, and where those numbers lie in the world. */
export interface Own { g: THREE.BufferGeometry; lo: number[]; ext: number }

/** Looking for the places pauses often, so that no picture waits for it: the engine goes on with it between two frames. */
export type Finding = Generator<undefined, Stones>

/** A list for the graphics chip that takes from the room's corners `from` what `a` says of them. */
export function borrowed(a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, from: ArrayLike<number>): THREE.BufferAttribute {
  const kind = a.array.constructor as new (n: number) => THREE.TypedArray, b = new THREE.BufferAttribute(new kind(from.length * a.itemSize), a.itemSize, a.normalized)
  for (let k = 0; k < from.length; k++) for (let c = 0; c < a.itemSize; c++) b.setComponent(k, c, a.getComponent(from[k]!, c))
  return b
}

/** The stones as the room's own program draws them, about their middle `at`, as the room's blocks are. userData.borrows: whose light each corner has. */
export function laid({ g, lo, ext }: Own, { corners, index }: Stones): { geometry: THREE.BufferGeometry; at: THREE.Vector3 } {
  const out = new THREE.BufferGeometry(), from = Uint32Array.from(corners, (c) => c[3]), place = new Float32Array(corners.length * 3), box = new THREE.Box3(), v = new THREE.Vector3()
  corners.forEach((c, k) => { box.expandByPoint(v.set(c[0], c[1], c[2])); for (let q = 0; q < 3; q++) place[k * 3 + q] = ((c[q] as number) - lo[q]!) / ext })
  for (const [name, a] of Object.entries(g.attributes)) if (name !== 'position') out.setAttribute(name, borrowed(a as THREE.BufferAttribute, from))
  const n = out.getAttribute('normal'); corners.forEach((c, k) => { if (c[4] !== undefined) n.setXYZ(k, c[4], c[5]!, c[6]!) })
  out.setAttribute('position', new THREE.BufferAttribute(place, 3)); out.setIndex(index); out.userData.borrows = from
  const at = box.getCenter(new THREE.Vector3()); out.boundingBox = box.translate(at.clone().negate()); out.boundingSphere = out.boundingBox.getBoundingSphere(new THREE.Sphere())
  return { geometry: out, at }
}

/** The room's corner nearest to a place among those that face within some twenty-five degrees of `way`; -1 where there is none within `reach` metres. */
export function nearest({ g, lo, ext }: Own, [x, y, z]: number[], way: number[], reach = 1): number {
  const P = g.getAttribute('position'), N = g.getAttribute('normal'); let best = -1, least = reach * reach
  for (let i = 0; i < P.count; i++) {
    const a = lo[0]! + P.getX(i) * ext - x!, b = lo[1]! + P.getY(i) * ext - y!, c = lo[2]! + P.getZ(i) * ext - z!, d = a * a + b * b + c * c; if (d >= least) continue
    const p = N.getX(i), q = N.getY(i), r = N.getZ(i); if ((p * way[0]! + q * way[1]! + r * way[2]!) / ((Math.hypot(p, q, r) || 1) * Math.hypot(way[0]!, way[1]!, way[2]!)) < 0.9) continue
    least = d; best = i
  }
  return best
}

/**
 * The White Gallery and its rotunda: their walls are bent, and the slabs over the niches and over the bands of flowers are not broken at the same places as what lies under them. From below one looks
 * past a slab's lower edge, up behind it and out into the sky, and there a white point blinks. The very slabs along those lines stand here once more, two centimetres further back.
 */
function* slabsBehind({ g, lo, ext }: Own): Finding {
  const FROM = 6.075, TO = 6.925, TOP = 7.6, BACK = 0.02, I = g.index!.array, P = g.getAttribute('position'), N = g.getAttribute('normal'), of = new Map<number, number>(), corners: Corner[] = [], index: number[] = [], up = (i: number) => lo[1]! + P.getY(i) * ext
  // of its half a million corners few lie so high: they are told by their bare numbers, as the file has them
  const A = P.array as Uint16Array, bare = P as unknown as THREE.InterleavedBufferAttribute, stride = bare.isInterleavedBufferAttribute ? bare.data.stride : 3, first = (bare.isInterleavedBufferAttribute ? bare.offset : 0) + 1, one = P.normalized ? THREE.MathUtils.normalize(1, A) : 1
  const low = ((FROM - lo[1]!) / ext) * one, high = ((TOP - lo[1]!) / ext) * one, near = new Uint8Array(P.count); for (let i = 0, k = first; i < near.length; i++, k += stride) { if (A[k]! >= low && A[k]! <= high) near[i] = 1; if (i % 1e5 === 99999) yield }
  for (let t = 0; t < I.length; t += 3) {
    if (t % 1.5e5 === 0) yield
    if (!near[I[t]!] || !near[I[t + 1]!] || !near[I[t + 2]!]) continue
    const v = [I[t]!, I[t + 1]!, I[t + 2]!], h = v.map(up), foot = Math.min(...h), head = Math.max(...h)
    if (foot > TO || head - foot < 0.12 || v.some((i) => Math.abs(N.getY(i)) > 0.02)) continue
    for (const i of v) {
      let k = of.get(i)
      if (k === undefined) { const x = N.getX(i), z = N.getZ(i), s = BACK / (Math.hypot(x, z) || 1), y = up(i); of.set(i, (k = corners.length)); corners.push([lo[0]! + P.getX(i) * ext - x * s, y > TOP - 0.1 ? y - 0.02 : y /* its head stays under the sill of the opening above */, lo[2]! + P.getZ(i) * ext - z * s, i]) }
      index.push(k)
    }
  }
  return { corners, index }
}

/** What each room gets besides. */
const EXTRA: Partial<Record<string, (own: Own) => Finding>> = { marble: slabsBehind }
export function* extra(zone: string, own: Own): Generator<undefined, ReturnType<typeof laid> | null> { const s = EXTRA[zone] ? yield* EXTRA[zone](own) : null; return s?.index.length ? laid(own, s) : null }
