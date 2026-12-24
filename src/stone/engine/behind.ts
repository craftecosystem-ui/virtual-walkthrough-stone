/**
 * Stone the programme lays besides what was baked, where a joint stands open: every corner of it borrows its light, its kind of stone, its carving and the way it faces from a corner of the room's own,
 * and it is drawn by the room's own program, so that what shows through the joint is what stands beside it. No baked file is touched.
 */
import * as THREE from 'three'
import { C1, MARBLE } from '../world/base'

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

/** The number of coloured stone let into marble (scripts/world/kit/stone.mjs, MAT). */
const INLAY = 8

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
 * past a slab's lower edge, up behind it and out into the sky, and there a white point blinks. The very slabs along those lines stand here once more, a centimetre further back.
 * And the upright edges of the narrow chains beside the niches, where many short stones meet one tall one: a band stands behind each, three centimetres wider to either side.
 */
function* slabsBehind({ g, lo, ext }: Own): Finding {
  const FROM = 6.075, TO = 6.925, TOP = 7.6, BACK = 0.01, I = g.index!.array, P = g.getAttribute('position'), N = g.getAttribute('normal'), of = new Map<number, number>(), corners: Corner[] = [], index: number[] = [], up = (i: number) => lo[1]! + P.getY(i) * ext
  // of its half a million corners few lie so high: they are told by their bare numbers, as the file has them
  const A = P.array as Uint16Array, bare = P as unknown as THREE.InterleavedBufferAttribute, stride = bare.isInterleavedBufferAttribute ? bare.data.stride : 3, first = (bare.isInterleavedBufferAttribute ? bare.offset : 0) + 1, one = P.normalized ? THREE.MathUtils.normalize(1, A) : 1
  const low = ((FROM - lo[1]!) / ext) * one, high = ((TOP - lo[1]!) / ext) * one, near = new Uint8Array(P.count); for (let i = 0, k = first; i < near.length; i++, k += stride) { if (A[k]! >= low && A[k]! <= high) near[i] = 1; if (i % 3e4 === 29999) yield }
  for (let t = 0; t < I.length; t += 3) {
    if (t % 6e4 === 0) yield
    if (!near[I[t]!] || !near[I[t + 1]!] || !near[I[t + 2]!]) continue
    const v = [I[t]!, I[t + 1]!, I[t + 2]!], h = v.map(up), foot = Math.min(...h), head = Math.max(...h)
    if (foot > TO || head - foot < 0.12 || v.some((i) => Math.abs(N.getY(i)) > 0.02)) continue
    for (const i of v) {
      let k = of.get(i)
      if (k === undefined) { const x = N.getX(i), z = N.getZ(i), s = BACK / (Math.hypot(x, z) || 1), y = up(i); of.set(i, (k = corners.length)); corners.push([lo[0]! + P.getX(i) * ext - x * s, y > TOP - 0.1 ? y - 0.02 : y /* its head stays under the sill of the opening above */, lo[2]! + P.getZ(i) * ext - z * s, i]) }
      index.push(k)
    }
  }
  const kind = g.getAttribute('_surface') // which stone
  // the chains: upright, on the very face of the wall, a hand's breadth at most
  const walls = [[C1[0], C1[1], MARBLE.r1], [C1[0], C1[1], MARBLE.r0], [MARBLE.domeX, MARBLE.domeZ, MARBLE.domeR]] as const, at = (i: number) => [lo[0]! + P.getX(i) * ext, up(i), lo[2]! + P.getZ(i) * ext] as const, on = new Uint8Array(P.count), least = ((0.3 - lo[1]!) / ext) * one, most = ((6.5 - lo[1]!) / ext) * one
  for (let i = 0, k = first; i < on.length; i++, k += stride) { if (A[k]! >= least && A[k]! <= most) { const x = lo[0]! + (A[k - 1]! / one) * ext, z = lo[2]! + (A[k + 1]! / one) * ext; for (let w = 0; w < 3; w++) if (Math.abs(Math.hypot(x - walls[w]![0], z - walls[w]![1]) - walls[w]![2]) < 0.004) on[i] = w + 1 } if (i % 3e4 === 29999) yield }
  for (let t = 0; t < I.length; t += 3) {
    if (t % 6e4 === 0) yield
    const w = on[I[t]!]!; if (!w || on[I[t + 1]!] !== w || on[I[t + 2]!] !== w) continue
    const v = [I[t]!, I[t + 1]!, I[t + 2]!], p = v.map(at), h = p.map((q) => q[1]), foot = Math.min(...h), head = Math.max(...h); if (head - foot < 0.3 || v.some((i) => Math.abs(N.getY(i)) > 0.02)) continue
    const [cx, cz, far] = walls[w - 1]!, turn = p.map((q) => Math.atan2(q[0] - cx, cz - q[2])), from = Math.min(...turn), to = Math.max(...turn), wide = (to - from) * far; if (wide < 0.03 || wide > 0.09) continue
    // only what is let in with coloured stone, and only what is as good as an oblong: a narrow slab beside a door, or a splinter of the stone over an arch, would show its band in the opening
    if (!kind || v.some((i) => kind.getX(i) !== INLAY) || ![[0, 1], [1, 2], [2, 0]].some(([a, b]) => Math.abs(turn[a!]! - turn[b!]!) * far < 0.004 && Math.abs(h[a!]! - h[b!]!) > 0.3) || h.some((y) => Math.min(y - foot, head - y) > 0.05)) continue
    v.forEach((i, k) => {
      const a = turn[k]! + (turn[k]! - from < to - turn[k]! ? -0.03 : 0.03) / far, d = far + (w === 2 ? -BACK : BACK) // the inner wall is seen from without, the others from within
      index.push(corners.length); corners.push([cx + Math.sin(a) * d, h[k]! + (h[k]! - foot < head - h[k]! ? -0.02 : 0.02), cz - Math.cos(a) * d, i])
    })
  }
  return { corners, index }
}

/** Rooms where that stone only stands behind hairs. It is drawn last and leaves no depth: the shading of the corners (post.ts), which reads the depth, would else lay a smudge round each joint that comes and goes. */
const HAIRS = new Set(['marble'])
/** What each room gets besides. */
const EXTRA: Partial<Record<string, (own: Own) => Finding>> = { marble: slabsBehind }
export function* extra(zone: string, own: Own): Generator<undefined, ReturnType<typeof laid> | null> { const s = EXTRA[zone] ? yield* EXTRA[zone](own) : null; if (!s?.index.length) return null; const l = laid(own, s); l.geometry.userData.hair = HAIRS.has(zone); return l }
