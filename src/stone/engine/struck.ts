/** What a ray strikes among the works, by their drawn forms and not by the boxes round them. */
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'

const trees = new WeakMap<THREE.BufferGeometry, MeshBVH>(), local = new THREE.Ray(), back = new THREE.Matrix4(), ball = new THREE.Sphere(), at = new THREE.Vector3()
const meshesOf = (o: THREE.Object3D) => { const l: THREE.Mesh[] = []; o.traverse((n) => { if ((n as THREE.Mesh).isMesh) l.push(n as THREE.Mesh) }); return l }
/** Whether a ray comes within `by` metres of the ball round a mesh, nearer than `far`. */
function comes(m: THREE.Mesh, ray: THREE.Ray, by: number, far: number) { const g = m.geometry; if (!g.attributes.position) return false; if (!g.boundingSphere) g.computeBoundingSphere(); ball.copy(g.boundingSphere!).applyMatrix4(m.matrixWorld); return ray.distanceToPoint(ball.center) <= ball.radius + by && ball.distanceToPoint(ray.origin) < far }
/** How far off a mesh is met, or Infinity. It is sorted once, when a ray first comes near it, and its own index is left as it is. */
function meets(m: THREE.Mesh, ray: THREE.Ray) { let t = trees.get(m.geometry); if (!t) trees.set(m.geometry, (t = new MeshBVH(m.geometry, { indirect: true }))); const h = t.raycastFirst(local.copy(ray).applyMatrix4(back.copy(m.matrixWorld).invert()), THREE.DoubleSide); return h ? at.copy(h.point).applyMatrix4(m.matrixWorld).distanceTo(ray.origin) : Infinity }

const side = new THREE.Vector3(), up = new THREE.Vector3(), beside = new THREE.Ray(), ROUND = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const
/** How far off a thing is met, or Infinity from `far` on. Its light form is a hair thinner here and there than the one that is drawn near by: a ray that passes it by no more than `hair` meets it too. */
export function formAt(o: THREE.Object3D, ray: THREE.Ray, hair: number, far = Infinity): number {
  const l = meshesOf(o).filter((m) => comes(m, ray, hair, far)); if (!l.length) return Infinity
  side.set(-ray.direction.z, 0, ray.direction.x); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize(); up.crossVectors(side, ray.direction); beside.direction.copy(ray.direction)
  for (const [a, b] of hair ? ROUND : ROUND.slice(0, 1)) { beside.origin.copy(ray.origin).addScaledVector(side, a * hair).addScaledVector(up, b * hair); const t = Math.min(...l.map((m) => meets(m, beside))); if (t < far) return t }
  return Infinity
}
/** The first of the works a ray strikes before `far`, and how far off; the copy at true size beside a work means that work. */
export function struck<T extends { far: THREE.Object3D | null; copy?: THREE.Object3D | null; radius: number; piece: { height: number; real?: number } }>(works: Iterable<T>, ray: THREE.Ray, far: number): { q: T; t: number } | null {
  let best: { q: T; t: number } | null = null
  // a hair of room about a form only where the ray strikes none: else the edge of a near one would hide all of a small one behind it
  for (const room of [0, 1]) { if (best) break; for (const q of works) for (const [o, tall] of [[q.far, q.piece.height], [q.copy, q.piece.real ?? 0]] as const) { if (!o) continue; const t = formAt(o, ray, room * Math.min(0.02, Math.max(0.003, tall * 0.015)), best?.t ?? far); if (t < Infinity) best = { q, t } } }
  return best
}
