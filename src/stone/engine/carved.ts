/**
 * A room lit point by point (scripts/world/light.mjs): its light map, its sheets of carving and its pillars, which are one stone drawn many times,
 * finer the nearer it stands. Everything a room needs is listed with its size in the manifest, and nothing is shown before all of it is here.
 */
import * as THREE from 'three'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { Tier } from './state'

type U = Record<string, THREE.IUniform>
export interface Lit {
  files: { file: string; bytes: number }[]; light: string; lightSmall: string; relief: string; reliefSmall: string
  /** strongest bounced sky, day, evening and lamp light on the map */ most: number[]
  copies: { file: string; triangles: number; lo: number[]; ext: number }[]; /** how much of the map one pillar takes */ span: number[]
  /** x, z, sine and cosine of the turn, place on the map */ standing: number[][]
}
/** What every stone shader needs even where a room has no map. */
export function plainLight(): U {
  const one = new THREE.DataArrayTexture(new Uint8Array(4 * 3).fill(128), 1, 1, 3); one.needsUpdate = true
  return { uLit: { value: one }, uCut: { value: one }, uMost: { value: new THREE.Vector4() }, uMapped: { value: 0 }, uSpan: { value: new THREE.Vector2(1, 1) } }
}
/** Metres from the eye at which the next coarser copy takes over; the difference is about a pixel there. */
const STEP: Record<Tier, [number, number]> = { low: [3.5, 9], medium: [6, 13], high: [7.5, 16] }

export class Carved {
  readonly group = new THREE.Group()
  private copies: { g: THREE.InstancedBufferGeometry; at: THREE.InstancedBufferAttribute; off: THREE.InstancedBufferAttribute; mesh: THREE.Mesh }[] = []
  private f = new THREE.Frustum()
  private m = new THREE.Matrix4()
  private box = new THREE.Box3()
  constructor(private room: Lit, private tier: Tier) {}

  async load(gl: THREE.WebGLRenderer, glb: GLTFLoader, u: U, material: (u: U) => THREE.Material) {
    const ktx = new KTX2Loader().setTranscoderPath('/basis/').detectSupport(gl), small = this.tier === 'low', r = this.room
    try {
      const [light, cut, ...stones] = await Promise.all([ktx.loadAsync('/world/' + (small ? r.lightSmall : r.light)), ktx.loadAsync('/world/' + (small ? r.reliefSmall : r.relief)), ...r.copies.map((c) => glb.loadAsync('/world/' + c.file))])
      for (const t of [light, cut]) { t.colorSpace = THREE.NoColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true }
      light.anisotropy = 2; cut.wrapS = THREE.RepeatWrapping; cut.anisotropy = small ? 4 : 8
      // new holders, for the old ones are shared with every other room
      u.uLit = { value: light }; u.uCut = { value: cut }; u.uMost = { value: new THREE.Vector4().fromArray(r.most) }; u.uMapped = { value: 1 }
      stones.forEach((s, k) => {
        const from = (s.scene.getObjectByProperty('isMesh', true) as THREE.Mesh).geometry, g = new THREE.InstancedBufferGeometry(), n = r.standing.length, at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage), off = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage)
        g.index = from.index; for (const [name, a] of Object.entries(from.attributes)) g.setAttribute(name, a); g.setAttribute('aAt', at); g.setAttribute('aOff', off); g.instanceCount = 0
        const mesh = new THREE.Mesh(g, material({ ...u, uLo: { value: new THREE.Vector3(...r.copies[k].lo) }, uExt: { value: r.copies[k].ext }, uSpan: { value: new THREE.Vector2(...r.span) } })); mesh.frustumCulled = false; mesh.renderOrder = -1; mesh.name = 'pillars'
        this.copies.push({ g, at, off, mesh }); this.group.add(mesh)
      })
    } finally { ktx.dispose() }
  }

  /** Chooses for this eye which pillars are drawn and how fine, nearest first. A mirror gives the lens it had before the water cut it. */
  show(on: boolean, cam: THREE.Camera, lens = cam.projectionMatrix) {
    this.group.visible = on; if (!on) return
    this.f.setFromProjectionMatrix(this.m.copy(cam.matrixWorld).invert().premultiply(lens)); const e = cam.matrixWorld.elements, [a, b] = STEP[this.tier], n = [0, 0, 0]
    const seen = this.room.standing.map((s) => ({ s, d: Math.hypot(s[0] - e[12], s[1] - e[14]) })).filter(({ s }) => { this.box.min.set(s[0] - 1.7, 0, s[1] - 1.7); this.box.max.set(s[0] + 1.7, 11, s[1] + 1.7); return this.f.intersectsBox(this.box) }).sort((x, y) => x.d - y.d)
    for (const { s, d } of seen) { const k = d < a ? 0 : d < b ? 1 : 2, c = this.copies[k]; c.at.setXYZW(n[k], s[0], s[1], s[2], s[3]); c.off.setXY(n[k]++, s[4], s[5]) }
    this.copies.forEach((c, k) => { c.g.instanceCount = n[k]; c.mesh.visible = n[k] > 0; c.at.needsUpdate = c.off.needsUpdate = true })
  }
}
