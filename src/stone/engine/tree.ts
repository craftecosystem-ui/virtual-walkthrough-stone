/** The tree the photograph's rays walk through, grown and packed as the graphics card reads it. It takes seconds, so a helper does it (tree.worker.ts), and the page itself only where there is none. */
import * as THREE from 'three'
import { FloatVertexAttributeTexture, MeshBVH, MeshBVHUniformStruct, SAH } from 'three-mesh-bvh'

/** One sheet of numbers for the card. */
export interface Sheet { data: ArrayBufferView; w: number; h: number; format: number; type: number; inside: string | null }
export interface Grown { index: Sheet; position: Sheet; bvhBounds: Sheet; bvhContents: Sheet; rad: Sheet; /** milliseconds of growing, and of packing */ grow: number; pack: number }

const sheet = (t: THREE.DataTexture): Sheet => ({ data: t.image.data as ArrayBufferView, w: t.image.width, h: t.image.height, format: t.format, type: t.type, inside: t.internalFormat })
export function grow(pos: Float32Array, idx: Uint32Array, rad: Float32Array): Grown {
  const t0 = performance.now(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1))
  const bvh = new MeshBVH(g, { strategy: SAH, maxLeafSize: 6 } as never), t1 = performance.now(), s = new MeshBVHUniformStruct() as unknown as Record<'index' | 'position' | 'bvhBounds' | 'bvhContents', THREE.DataTexture> & { updateFrom(b: MeshBVH): void }; s.updateFrom(bvh)
  const r = new FloatVertexAttributeTexture(); r.updateFrom(new THREE.BufferAttribute(rad, 4) as never)
  return { index: sheet(s.index), position: sheet(s.position), bvhBounds: sheet(s.bvhBounds), bvhContents: sheet(s.bvhContents), rad: sheet(r as unknown as THREE.DataTexture), grow: t1 - t0, pack: performance.now() - t1 }
}
export const SHEETS = ['index', 'position', 'bvhBounds', 'bvhContents', 'rad'] as const
