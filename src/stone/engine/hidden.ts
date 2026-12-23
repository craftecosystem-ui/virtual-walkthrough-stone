/**
 * Works that stand wholly behind stone are not drawn, and a pool behind stone is not drawn either, nor what it mirrors, which is the whole scene once more. A box round each, wider than it by more than one can walk while the answer is on its way, is laid against
 * the depth of the walls and pillars, and the graphics chip says whether any point of it shows. So a work is always there before it can come into sight, and
 * the picture is the same, point for point. Whatever is not known counts as seen: a work just coming into view, one close by, and all of them in a film, a
 * flight, a headset or a photograph, where the eye may go faster than the answer.
 */
import * as THREE from 'three'

/** Metres of room round a work: the eye may go this far before the answer it had is worth nothing. */
const ROOM = 0.7
export interface Hideable { root: THREE.Object3D; far: THREE.Object3D | null; /** never turned on its stand */ still?: boolean }
/** Two pictures from the same place, the same way: the part of a box that was in the one is in the other. */
const same = (a: THREE.Matrix4, b: THREE.Matrix4) => a.elements.every((x, k) => Math.abs(x - b.elements[k]) < 0.002 * Math.max(1, Math.abs(x)))
interface Box { mesh: THREE.Mesh; at: THREE.Box3; from: THREE.Object3D; ask: WebGLQuery | null; asked: boolean; /** where the eye stood when it asked, and when it was last told that nothing shows */ eye: THREE.Vector3; told: THREE.Vector3 | null; /** which way it looked, and whether the whole box was in the picture: of what lay outside it nothing is known */ way: THREE.Matrix4; whole: boolean; /** the same two of the answer in use */ sureWay: THREE.Matrix4; sure: boolean }

export class Hidden {
  /** Turned off, everything is drawn: for measuring. */
  off = false
  /** How many were left out of the last picture. */
  count = 0
  private boxes = new Map<Hideable, Box>()
  private group = new THREE.Group()
  private unit = new THREE.BoxGeometry(1, 1, 1)
  private mat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })
  private f = new THREE.Frustum()
  private m = new THREE.Matrix4()
  private v = new THREE.Vector3()
  private put: THREE.Object3D[] = []
  private gone = new Set<THREE.Object3D>()
  private turn = 0
  constructor(private gl: THREE.WebGLRenderer, scene: THREE.Scene) { this.group.visible = false; this.group.name = 'hidden'; scene.add(this.group) }

  private box(q: Hideable): Box {
    let b = this.boxes.get(q); if (b && b.from === q.far) return b
    if (b) this.drop(q)
    // room for the work to be turned on its stand as well
    q.root.updateWorldMatrix(true, true); const at = new THREE.Box3().setFromObject(q.far!), c = at.getCenter(new THREE.Vector3()), s = at.getSize(new THREE.Vector3()), r = Math.hypot(s.x, s.z) / 2 + ROOM; if (q.still) at.expandByScalar(ROOM); else { at.min.set(c.x - r, at.min.y - ROOM, c.z - r); at.max.set(c.x + r, at.max.y + ROOM, c.z + r) }
    const mesh = new THREE.Mesh(this.unit, this.mat), g = this.gl.getContext() as WebGL2RenderingContext; mesh.position.copy(at.getCenter(c)); mesh.scale.copy(at.getSize(s)); mesh.renderOrder = -0.5; mesh.frustumCulled = false; mesh.updateMatrixWorld()
    const mine: Box = (b = { mesh, at, from: q.far!, ask: g.createQuery(), asked: false, eye: new THREE.Vector3(), told: null, way: new THREE.Matrix4(), whole: false, sureWay: new THREE.Matrix4(), sure: false })
    mesh.onBeforeRender = () => { if (mine.ask) g.beginQuery(g.ANY_SAMPLES_PASSED_CONSERVATIVE, mine.ask) }; mesh.onAfterRender = () => { if (mine.ask) { g.endQuery(g.ANY_SAMPLES_PASSED_CONSERVATIVE); mine.asked = true } }
    this.group.add(mesh); this.boxes.set(q, b); return b
  }
  private drop(q: Hideable) { const b = this.boxes.get(q); if (!b) return; (this.gl.getContext() as WebGL2RenderingContext).deleteQuery(b.ask); this.group.remove(b.mesh); this.boxes.delete(q) }

  /** Before anything of the picture is drawn: what cannot be seen from here, and what is to be asked about. Then `hide`, just before the scene itself, and `back` after it. */
  decide(works: Iterable<Hideable>, cam: THREE.Camera, may: boolean) {
    this.count = 0; this.gone.clear(); for (const b of this.boxes.values()) b.mesh.visible = false
    if (this.off || !may) { for (const b of this.boxes.values()) b.told = null; return }
    const g = this.gl.getContext() as WebGL2RenderingContext, e = cam.getWorldPosition(new THREE.Vector3()), all = new Set<Hideable>(works); this.turn++
    this.f.setFromProjectionMatrix(this.m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const q of [...this.boxes.keys()]) if (!all.has(q)) this.drop(q)
    let k = 0; for (const q of all) {
      k++; if (!q.root.visible || !q.far) { const b = this.boxes.get(q); if (b) { b.told = null; b.mesh.visible = false } continue }
      const b = this.box(q); if (b.asked && b.ask && g.getQueryParameter(b.ask, g.QUERY_RESULT_AVAILABLE)) { b.asked = false; b.told = g.getQueryParameter(b.ask, g.QUERY_RESULT) ? null : (b.told ?? new THREE.Vector3()).copy(b.eye); b.sureWay.copy(b.way); b.sure = b.whole }
      const near = b.at.distanceToPoint(e) < 1, inside = this.f.intersectsBox(b.at)
      if (near || !inside) b.told = null
      const gone = !!b.told && b.told.distanceTo(e) < ROOM * 0.8 && (b.sure || same(b.sureWay, this.m))
      // one that shows is asked about now and then, one that does not at every picture
      b.mesh.visible = !b.asked && !near && inside && (gone || (this.turn + k) % 6 === 0); if (b.mesh.visible) { b.eye.copy(e); b.way.copy(this.m); b.whole = this.f.planes.every((p) => p.distanceToPoint(this.v.set(p.normal.x > 0 ? b.at.min.x : b.at.max.x, p.normal.y > 0 ? b.at.min.y : b.at.max.y, p.normal.z > 0 ? b.at.min.z : b.at.max.z)) >= 0) }
      if (gone) { this.gone.add(q.root); this.count++ }
    }
  }
  has(o: THREE.Object3D) { return this.gone.has(o) }
  hide() { this.group.visible = true; for (const o of this.gone) if (o.visible) { o.visible = false; this.put.push(o) } }
  back() { this.group.visible = false; this.gone.clear(); for (const r of this.put) r.visible = true; this.put.length = 0 }
  dispose() { for (const q of [...this.boxes.keys()]) this.drop(q); this.unit.dispose(); this.mat.dispose() }
}
