/**
 * Things that move inside the museum: the demonstrations in the Workshop, and anything else that is not baked.
 * A maker is loaded when the visitor can first see its room, and updated only while it is in sight.
 * World units are metres; the station's front is local +z, its floor local y = 0. The engine places `root`.
 */
import type * as THREE from 'three'
import type { Station } from '../world/plan'
import type { Tier } from './state'

export interface Surface { color?: string; map?: THREE.Texture | null; normalMap?: THREE.Texture | null; /** 0 rough to 1 polished */ polish?: number; /** extra vertex-shader code: change `p` (local position) and `n` (local normal) */ bend?: string; /** declarations for `bend`: attributes, uniforms, functions */ head?: string; uniforms?: Record<string, THREE.IUniform> }
export interface LiveKit {
  tier: Tier
  /** A material lit like the museum's sculpture. Geometry needs position and normal; `color` (r = occlusion, g and b = 1) is optional. */
  surface: (s: Surface) => THREE.Material
  /** A meshopt-ready GLB from public/. */
  load: (url: string) => Promise<THREE.Group>
  /** A soft dark pool under something that stands on the platform, half-widths in metres; put it at y 0. Fade it with `scale`. */
  contact: (hx: number, hz: number) => THREE.Mesh
  /** Sound cues, if the visitor has sound on: 'chisel' | 'saw' | 'drill' | 'polish' | 'split' | 'wheel'. */
  sound: (cue: string) => void
}
export interface Live {
  root: THREE.Object3D
  /** t runs from 0 to 1 over the whole demonstration; `playing` is false while the visitor holds it with the slider. */
  t: number
  playing: boolean
  /** Seconds for a full run, and the named steps with where each begins. */
  seconds: number
  steps: { at: number; name: string; text: string }[]
  update: (dt: number) => void
  dispose: () => void
}
export type LiveMaker = (station: Station, kit: LiveKit) => Promise<Live>
