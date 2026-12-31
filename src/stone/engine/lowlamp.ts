/**
 * The low lamp of the Sanctum, turned as finely as the tall one across from it: rings on the foot, a bead under the bowl, a rolled lip. The one carved with the room (scripts/world/kit/pillars.mjs) has nine
 * rings of twenty corners; this one goes over it, everywhere some millimetres larger, and is drawn as the stands are: with the room's own brass, light and reflections. Nothing is baked or fetched anew.
 */
import * as THREE from 'three'
import { LOW_LAMP } from '../world/plan'

/** From the floor over foot, stem, bowl and lip down to the oil: from the middle, and up. */
const LINE: [number, number][] = [[0.188, 0], [0.193, 0.012], [0.188, 0.028], [0.175, 0.04], [0.169, 0.05], [0.177, 0.059], [0.168, 0.07], [0.132, 0.085], [0.1, 0.103], [0.08, 0.124], [0.07, 0.146], [0.071, 0.158], [0.087, 0.168], [0.093, 0.18], [0.087, 0.192], [0.085, 0.206], [0.1, 0.228], [0.135, 0.258], [0.165, 0.288], [0.184, 0.313], [0.19, 0.323], [0.193, 0.333], [0.189, 0.344], [0.2, 0.37], [0.213, 0.4], [0.223, 0.428], [0.2285, 0.45], [0.232, 0.462], [0.234, 0.473], [0.23, 0.485], [0.217, 0.489], [0.204, 0.488], [0.19, 0.4835], [0.144, 0.466], [0.07, 0.4365], [0.02, 0.418], [0.0005, 0.418]]
export const SIDES = 64
/** The same with its bends eased. */
export function lowLine(n = 3): [number, number][] {
  const out: [number, number][] = [LINE[0]!]
  for (let k = 1; k < LINE.length; k++) {
    const A = LINE[Math.max(0, k - 2)]!, B = LINE[k - 1]!, C = LINE[k]!, D = LINE[Math.min(LINE.length - 1, k + 1)]!, far = Math.hypot(C[0] - B[0], C[1] - B[1])
    const slope = (P: [number, number], Q: [number, number]) => { const e = [Q[0] - P[0], Q[1] - P[1]] as const, w = far / (Math.hypot(...e) || 1); return [e[0] * w, e[1] * w] as const }, U = slope(A, C), V = slope(B, D)
    for (let i = 1; i <= n; i++) { const t = i / n, at = (q: 0 | 1) => { const u = U[q], v = V[q], d = C[q] - B[q]; return B[q] + u * t + (3 * d - 2 * u - v) * t * t + (u + v - 2 * d) * t ** 3 }; out.push([at(0), at(1)]) }
  }
  return out
}
/** What the other lamps and the walls throw on it, all round from behind (-z) by way of -x: read from the carved one's corners, twelve parts of the circle, as the root the file keeps. */
const ROUND = [20, 24, 29, 30, 27, 22, 24, 46, 55, 55, 44, 24]
const lampRound = (a: number) => { const f = (a / (Math.PI * 2) + 0.5) * 12 - 0.5, i = Math.floor(f), t = f - i, s = t * t * (3 - 2 * t); return ROUND[(i + 12) % 12]! * (1 - s) + ROUND[(i + 13) % 12]! * s }

/** Its corners in metres, with the light the room's carving has there: under its own flame bright, outside by where it looks. */
export function lowLamp(): THREE.BufferGeometry {
  const l = lowLine(), n = l.length, at: number[] = [], to: number[] = [], surface: number[] = [], light: number[] = [], tint: number[] = [], ix: number[] = [], [X, , Z] = LOW_LAMP, lip = l.reduce((b, p, i) => (p[1] > l[b]![1] ? i : b), 0)
  l.forEach(([r, y], j) => {
    const [r0, y0] = l[Math.max(0, j - 1)]!, [r1, y1] = l[Math.min(n - 1, j + 1)]!, d = Math.hypot(r1 - r0, y1 - y0), out = (y1 - y0) / d, up = (r0 - r1) / d, within = Math.min(1, Math.max(0, (j - lip) / 4)), neck = Math.max(0, 1 - Math.abs(r - 0.07) / 0.05) * (y < 0.25 ? 1 : 0)
    for (let i = 0; i <= SIDES; i++) {
      const a = (i / SIDES) * Math.PI * 2 - Math.PI, s = Math.sin(a), c = Math.cos(a), lamp = lampRound(a), own = 232 - 28 * Math.min(1, r / 0.2)
      at.push(X + s * r, y, Z + c * r); to.push(s * out, up, c * out); surface.push(9, 246 - 36 * neck - (y < 0.01 ? 40 : 0), 3, 0); light.push(0, 3, 1, Math.round((lamp + 14 * Math.max(0, up)) * (1 - within) + own * within)); tint.push(255, Math.round(217 - 12 * within), Math.round(172 - 42 * within), 0)
      if (j < n - 1 && i < SIDES) { const q = j * (SIDES + 1) + i, o = q + SIDES + 1; ix.push(q, q + 1, o + 1, q, o + 1, o) }
    }
  })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(to, 3)); g.setAttribute('_surface', new THREE.BufferAttribute(new Uint8Array(surface), 4)); g.setAttribute('_light', new THREE.BufferAttribute(new Uint8Array(light), 4, true)); g.setAttribute('_tint', new THREE.BufferAttribute(new Uint8Array(tint), 4, true)); g.setIndex(ix); g.computeBoundingSphere(); return g
}
