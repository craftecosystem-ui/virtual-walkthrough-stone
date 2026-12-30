/**
 * The pillars of a room: one stone that lies on the graphics chip once and is drawn where each of them stands. Every pillar is a drawing of its own and says its place itself (uAt, uOff in STONE_VS).
 * It was one drawing for all, which read their places from a list; on a tablet's chip (OnePlus Pad 4) no pillar was seen then, on any level. There are 64 at most, and few in sight at once, so it costs little.
 */
import * as THREE from 'three'

/** `at`: x, z, sine and cosine of its turn; `off`: its place on the map of the room's light. */
export type Pillar = THREE.Mesh<THREE.BufferGeometry, THREE.RawShaderMaterial> & { at: THREE.Vector4; off: THREE.Vector2 }

/** `places`: x, z, sine, cosine, and its place on the map. They share the stone and its stuff, whatever that is when they are drawn: dry, wet, or for a photograph. */
export function standing(stone: THREE.BufferGeometry, stuff: THREE.RawShaderMaterial, places: readonly (readonly number[])[]): Pillar[] {
  return places.map((s, i) => {
    const at = new THREE.Vector4(s[0], s[1], s[2], s[3]), off = new THREE.Vector2(s[4], s[5]), p = Object.assign(new THREE.Mesh(stone, stuff), { at, off }) as Pillar
    if (!i) { stuff.uniforms.uAt.value.copy(at); stuff.uniforms.uOff.value.copy(off) } // for whoever draws with it aside
    p.name = 'pillars'; p.frustumCulled = false; p.visible = false; p.renderOrder = -1
    p.onBeforeRender = (_gl, _scene, _camera, _stone, now) => { const m = now as THREE.RawShaderMaterial; (m.uniforms.uAt.value as THREE.Vector4).copy(at); (m.uniforms.uOff.value as THREE.Vector2).copy(off); m.uniformsNeedUpdate = true }
    return p
  })
}
