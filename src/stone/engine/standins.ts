import * as THREE from 'three'
import * as P from '../world/plan'
import { outline, type Outline, type Pt } from '../world/outline'

/** How far inside the room's walls, floor and ceiling its stand-in keeps, so that it can never stand in front of them. */
const IN = 0.45
/** Open courts are filled no higher than this over their floor, and never up to the mountain's skin. */
const OPEN = 12
/** Under every floor and bed: what a hole at the foot of a wall looks down upon once the country is left out. */
const UNDER = -40

/** The edge of a room moved inwards, with no more points than its shape needs. */
function within(out: Outline, ring: Pt[]): Pt[] {
  const few = ring.filter((_, i) => ring.length < 40 || i % 4 === 0), n = few.length
  return few.map((p, i) => {
    const a = few[(i + n - 1) % n], b = few[(i + 1) % n], one = ([x0, z0]: Pt, [x1, z1]: Pt): Pt => { const l = Math.hypot(x1 - x0, z1 - z0) || 1; return [-(z1 - z0) / l, (x1 - x0) / l] }, u = one(a, p), v = one(p, b), k = Math.max(0.35, 1 + u[0] * v[0] + u[1] * v[1]), m: Pt = [(u[0] + v[0]) / k, (u[1] + v[1]) / k]
    const [q, r] = [1, -1].map((s): Pt => [p[0] + m[0] * IN * s, p[1] + m[1] * IN * s])
    return out.depth(...q) > out.depth(...r) ? q : r
  })
}

/**
 * What stands where a room is left out of the picture (`veil`): a plain dark body a little smaller than the room. Between two stones there may be a hole a point wide, and through it one saw the dark room behind; with nothing there it would show the sky, and shine.
 * Without light, pictures or any reading; a few hundred faces in all.
 */
export class StandIns {
  readonly of = new Map<string, THREE.Mesh>()
  /** Those of rooms with a roof; the others are open courts and the country. */
  readonly roofed = new Set<string>()
  private mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, vertexShader: 'precision highp float;in vec3 position;uniform mat4 projectionMatrix,modelViewMatrix;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'precision mediump float;out vec4 o;void main(){o=vec4(.020,.012,.008,1.);}' })
  constructor(scene: THREE.Scene) {
    const parts = new Map<string, number[]>()
    for (const r of P.LAYOUT.rooms) {
      if ((r.within && r.id !== 'sanctum') || r.zone === 'rim') continue
      const out = outline(r.shape), rings = out.rings().map((q) => within(out, q)), at = parts.get(r.zone) ?? []; parts.set(r.zone, at); if (r.h !== undefined) this.roofed.add(r.zone)
      const floor = ([x, z]: Pt) => (typeof r.y === 'function' ? r.y(x, z) : r.y ?? 0), low = (p: Pt) => floor(p) + IN, top = (p: Pt) => Math.max(low(p), r.h !== undefined ? floor(p) + Math.min(r.h, r.clear?.(...p) ?? r.h) - IN : Math.min(floor(p) + OPEN, P.mountainY(...p) - 2))
      for (const q of rings) for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length], A = [a[0], low(a), a[1]], B = [b[0], low(b), b[1]], C = [b[0], top(b), b[1]], D = [a[0], top(a), a[1]]; at.push(...A, ...B, ...C, ...A, ...C, ...D) }
      const all = rings.flat(), v = rings.map((q) => q.map((p) => new THREE.Vector2(...p)))
      if (THREE.ShapeUtils.isClockWise(v[0])) { v[0].reverse(); all.splice(0, rings[0].length, ...[...rings[0]].reverse()) }
      for (const t of THREE.ShapeUtils.triangulateShape(v[0], v.slice(1))) for (const y of [low, top]) for (const k of t) at.push(all[k][0], y(all[k]), all[k][1])
    }
    const round: number[] = []; for (let k = 0; k < 24; k++) { const at = (n: number) => [Math.sin((n * Math.PI) / 12) * 3000, UNDER, Math.cos((n * Math.PI) / 12) * 3000]; round.push(0, UNDER, 0, ...at(k), ...at(k + 1)) } parts.set('land', round)
    for (const [id, p] of parts) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); const m = new THREE.Mesh(g, this.mat); m.name = 'stand-in'; m.visible = false; m.matrixAutoUpdate = false; this.of.set(id, m); scene.add(m) }
  }
  /** Nothing stands in: for the water's picture, the sun's and every other that leaves no room out. */
  none() { for (const m of this.of.values()) m.visible = false }
  dispose() { for (const m of this.of.values()) m.geometry.dispose(); this.mat.dispose() }
}
