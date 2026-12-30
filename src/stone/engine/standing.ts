/**
 * Where the pillars that are drawn stand, once for each picture of a frame. The water's picture is drawn before the visitor's own and shows other pillars. With one list for both, that list was
 * written anew between the two pictures while the graphics chip still held the first: a computer copes with that, but on a tablet the pillars were gone on Medium, the lowest level with a mirror.
 * So each picture has its own list, and a list goes to the chip only when something in it has changed.
 */
import * as THREE from 'three'

export interface Standing { g: THREE.InstancedBufferGeometry; at: THREE.InstancedBufferAttribute; off: THREE.InstancedBufferAttribute }
/** The visitor's own picture, and the water's. */
export type Picture = 0 | 1

function put(a: THREE.InstancedBufferAttribute, i: number, v: readonly number[]) {
  const d = a.array as Float32Array, o = i * a.itemSize; let fresh = false
  for (let k = 0; k < a.itemSize; k++) { const x = Math.fround(v[k]); if (d[o + k] !== x) { d[o + k] = x; fresh = true } }
  if (fresh) a.needsUpdate = true
}
/** `s`: x, z, sine and cosine of its turn, and its place on the map. */
export function stand(to: Standing, i: number, s: readonly number[]) { put(to.at, i, [s[0], s[1], s[2], s[3]]); put(to.off, i, [s[4], s[5]]) }

/** The stone itself, its corners and faces, is there once for both. */
export function standing(from: THREE.BufferGeometry, most: number): [Standing, Standing] {
  const one = (): Standing => {
    const g = new THREE.InstancedBufferGeometry(), list = (size: number) => new THREE.InstancedBufferAttribute(new Float32Array(most * size), size).setUsage(THREE.DynamicDrawUsage), at = list(4), off = list(2)
    g.index = from.index; for (const [name, a] of Object.entries(from.attributes)) g.setAttribute(name, a); g.setAttribute('aAt', at); g.setAttribute('aOff', off); g.instanceCount = 0; return { g, at, off }
  }
  return [one(), one()]
}
