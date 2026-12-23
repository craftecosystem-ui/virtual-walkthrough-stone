/**
 * A room lit point by point (scripts/world/light.mjs): its light map, its sheets of carving and its pillars, which are one stone drawn many times,
 * finer the nearer it stands. Its files come with the room (rooms.ts). Until every one is here and on the graphics chip the room stands complete
 * in the plain light of its stone's corners, and then changes over in one frame.
 */
import * as THREE from 'three'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { Tier } from './state'

type U = Record<string, THREE.IUniform>
export interface Lit {
  files: { file: string; bytes: number }[]; light: string; lightSmall: string; relief: string; reliefSmall: string
  /** strongest bounced sky, day, evening and lamp light on the map */ most: number[]
  copies: { file: string; triangles: number; /** metres its stone may stray from the finest */ error: number; lo: number[]; ext: number }[]; /** how much of the map one pillar takes */ span: number[]
  /** x, z, sine and cosine of the turn, place on the map */ standing: number[][]
}
/** A coarser copy takes over where its straying is no wider than this to the eye, in metres a metre away: about a pixel and a half. */
const STRAY: Record<Tier, number> = { low: 0.0022, medium: 0.00154, high: 0.00125 }

export class Carved {
  readonly group = new THREE.Group()
  private copies: { g: THREE.InstancedBufferGeometry; at: THREE.InstancedBufferAttribute; off: THREE.InstancedBufferAttribute; mesh: THREE.Mesh }[] = []
  private f = new THREE.Frustum()
  private m = new THREE.Matrix4()
  private box = new THREE.Box3()
  /** metres from the eye at which each next copy takes over */
  private step: number[]
  constructor(private room: Lit, private tier: Tier) { this.step = room.copies.slice(1).map((c) => c.error / STRAY[tier]) }

  /** What this machine needs of the room. */
  get files() { const r = this.room, small = this.tier === 'low'; return [small ? r.lightSmall : r.light, small ? r.reliefSmall : r.relief, ...r.copies.map((c) => c.file)].map((f) => '/world/' + f) }
  /** All of it is here and may be shown. */
  ready = false

  /** Unpacks the files and hands them to the graphics chip one at a time, between frames. Gives back what the room's own walls need besides. */
  async load(gl: THREE.WebGLRenderer, glb: GLTFLoader, take: (url: string) => Promise<ArrayBuffer>, u: U, material: (u: U) => THREE.Material): Promise<U> {
    const ktx = new KTX2Loader().setTranscoderPath('/basis/').detectSupport(gl), small = this.tier === 'low', r = this.room, [a, b, ...c] = this.files
    // the unpacker keeps what it is given, so it gets a copy
    const sheet = async (f: string) => { const d = (await take(f)).slice(0); return new Promise<THREE.CompressedArrayTexture>((yes, no) => ktx.parse(d, (t) => yes(t as THREE.CompressedArrayTexture), no)) }
    try {
      const [light, cut, ...stones] = await Promise.all([sheet(a), sheet(b), ...c.map(async (f) => glb.parseAsync(await take(f), '/world/'))])
      for (const t of [light, cut]) { t.colorSpace = THREE.NoColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true }
      light.anisotropy = 2; cut.wrapS = THREE.RepeatWrapping; cut.anisotropy = small ? 4 : 8
      for (const t of [light, cut]) { await new Promise((k) => setTimeout(k, 30)); gl.initTexture(t) }
      const own: U = { uLit: { value: light }, uCut: { value: cut }, uMost: { value: new THREE.Vector4().fromArray(r.most) } }
      stones.forEach((s, k) => {
        const from = (s.scene.getObjectByProperty('isMesh', true) as THREE.Mesh).geometry, g = new THREE.InstancedBufferGeometry(), n = r.standing.length, at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage), off = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage)
        g.index = from.index; for (const [name, a] of Object.entries(from.attributes)) g.setAttribute(name, a); g.setAttribute('aAt', at); g.setAttribute('aOff', off); g.instanceCount = 0
        const mesh = new THREE.Mesh(g, material({ ...u, ...own, uLo: { value: new THREE.Vector3(...r.copies[k].lo) }, uExt: { value: r.copies[k].ext }, uSpan: { value: new THREE.Vector2(...r.span) } })); mesh.frustumCulled = false; mesh.renderOrder = -1; mesh.name = 'pillars'
        this.copies.push({ g, at, off, mesh }); this.group.add(mesh)
      })
      return { ...own, uSpan: { value: new THREE.Vector2(1, 1) } }
    } catch (e) { for (const m of this.copies) m.g.dispose(); this.copies = []; this.group.clear(); throw e } finally { ktx.dispose() }
  }

  /** Chooses for this eye which pillars are drawn and how fine, nearest first. A mirror gives the lens it had before the water cut it. */
  show(on: boolean, cam: THREE.Camera, lens = cam.projectionMatrix) {
    this.group.visible = on && this.ready; if (!this.group.visible) return
    this.f.setFromProjectionMatrix(this.m.copy(cam.matrixWorld).invert().premultiply(lens)); const e = cam.matrixWorld.elements, step = this.step, n = this.copies.map(() => 0)
    const seen = this.room.standing.map((s) => ({ s, d: Math.hypot(s[0] - e[12], s[1] - e[14]) })).filter(({ s }) => { this.box.min.set(s[0] - 1.7, 0, s[1] - 1.7); this.box.max.set(s[0] + 1.7, 11, s[1] + 1.7); return this.f.intersectsBox(this.box) }).sort((x, y) => x.d - y.d)
    for (const { s, d } of seen) { let k = 0; while (k < step.length && d >= step[k]) k++; const c = this.copies[k]; c.at.setXYZW(n[k], s[0], s[1], s[2], s[3]); c.off.setXY(n[k]++, s[4], s[5]) }
    this.copies.forEach((c, k) => { c.g.instanceCount = n[k]; c.mesh.visible = n[k] > 0; c.at.needsUpdate = c.off.needsUpdate = true })
  }
}
