/**
 * A room lit point by point (scripts/world/light.mjs): its light map, and where it has them its sheets of carving and its pillars, which are one stone
 * drawn many times, finer the nearer it stands. Its files come with the room (rooms.ts). Until every one is here and on the graphics chip the room stands complete
 * in the plain light of its stone's corners, and then changes over in one frame.
 */
import * as THREE from 'three'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { Tier } from './state'

type U = Record<string, THREE.IUniform>
interface Repeat {
  name: string; copies: { file: string; triangles: number; lo: number[]; ext: number }[]
  /** how far it reaches from its axis */ wide: number; /** foot and top */ tall: number[]; /** how much of the map one takes */ span: number[]
  /** x, z, sine and cosine of the turn, place on the map */ standing: number[][]
}
export interface Lit {
  files: { file: string; bytes: number }[]; /** the finest points alone */ light: string; /** all the coarser copies: a small machine's whole picture, and the rest of a large one's */ lightSmall: string; /** the marks of its making are laid on by its stones' own points */ cut: boolean; /** only rooms whose carving is laid on by their stones' own points */ relief?: string; reliefSmall?: string
  /** strongest bounced sky, day, evening and lamp light on the map */ most: number[]
  /** stones that stand many times */ repeats: Repeat[]
}
/** Metres from the eye at which the next coarser copy takes over; the difference is about a pixel there. */
const STEP: Record<Tier, [number, number]> = { low: [3.5, 9], medium: [6, 13], high: [7.5, 16] }

/** Milliseconds before what went wrong is tried again. */
const AGAIN = 20000

export class Carved {
  readonly group = new THREE.Group()
  /** The room's walls once more, for their distance alone, drawn before everything: no pixel of stone is then worked out that another wall hides. */
  readonly first = new THREE.Group()
  private kinds: { kind: Repeat; copies: { g: THREE.InstancedBufferGeometry; at: THREE.InstancedBufferAttribute; off: THREE.InstancedBufferAttribute; mesh: THREE.Mesh }[] }[] = []
  private f = new THREE.Frustum()
  private m = new THREE.Matrix4()
  private box = new THREE.Box3()
  private step: [number, number]
  /** `small`: the lighter sheets, half as fine; `sheets`: those of carving, which several rooms share and which are unpacked once. */
  constructor(readonly id: string, private room: Lit, private tier: Tier, private small: boolean, private sheets: Map<string, THREE.Texture>) { this.step = STEP[tier] }
  get sheeted() { return this.room.cut }

  /** What this machine needs of the room. */
  get files() { const r = this.room, both = (top: string, rest: string) => (this.small ? [rest] : [rest, top]); return [...both(r.light, r.lightSmall), ...(r.relief ? both(r.relief, r.reliefSmall!) : []), ...r.repeats.flatMap((k) => k.copies.map((c) => c.file))].map((f) => '/world/' + f) }
  /** All of it is here and may be shown. */
  ready = false
  /** Being unpacked now; and when that last went wrong. */
  coming: Promise<void> | null = null
  failed = -1e9
  get waiting() { return !this.ready && performance.now() - this.failed > AGAIN }

  /** Unpacks the files and hands them to the graphics chip one at a time, between frames. Gives back what the room's own walls need besides. */
  async load(gl: THREE.WebGLRenderer, glb: GLTFLoader, take: (url: string) => Promise<ArrayBuffer>, u: U, material: (u: U) => THREE.Material): Promise<U> {
    const ktx = new KTX2Loader().setTranscoderPath('/basis/').detectSupport(gl), r = this.room, n = this.small ? 1 : 2, a = this.files.slice(0, n), cuts = r.relief ? this.files.slice(n, 2 * n) : [], b = cuts.length ? cuts.join() : null, more = this.files.slice(n + cuts.length)
    // the unpacker keeps what it is given, so it gets a copy
    const sheet = async (f: string) => { const d = (await take(f)).slice(0); return new Promise<THREE.CompressedArrayTexture>((yes, no) => ktx.parse(d, (t) => yes(t as THREE.CompressedArrayTexture), no)) }
    // a file of the finest points goes in front of the coarser copies
    const sheets = async (f: string[]) => { const [rest, top] = await Promise.all(f.map(sheet)); if (top) rest.mipmaps = [...top.mipmaps!, ...rest.mipmaps!] as typeof rest.mipmaps; if (top) { rest.image = top.image; top.dispose() } return rest }
    try {
      const [light, cut, ...stones] = await Promise.all([sheets(a), b ? this.sheets.get(b) ?? sheets(cuts) : null, ...more.map(async (f) => glb.parseAsync(await take(f), '/world/'))])
      const fresh = b && !this.sheets.has(b) ? [light, cut!] : [light]; for (const t of fresh) { t.colorSpace = THREE.NoColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true }
      light.anisotropy = 2; if (fresh.length > 1) { cut!.wrapS = THREE.RepeatWrapping; cut!.anisotropy = this.tier === 'low' ? 4 : 8; this.sheets.set(b!, cut!) }
      for (const t of fresh) { await new Promise((k) => setTimeout(k, 30)); gl.initTexture(t) }
      const own: U = { uLit: { value: light }, ...(cut ? { uCut: { value: cut } } : {}), uMost: { value: new THREE.Vector4().fromArray(r.most) } }
      this.kinds = r.repeats.map((kind) => ({ kind, copies: [] })); const each = r.repeats.flatMap((kind, i) => kind.copies.map((c) => ({ kind, c, to: this.kinds[i].copies })))
      stones.forEach((s, k) => {
        const { kind, c, to } = each[k]
        const from = (s.scene.getObjectByProperty('isMesh', true) as THREE.Mesh).geometry, g = new THREE.InstancedBufferGeometry(), n = kind.standing.length, at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage), off = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage)
        g.index = from.index; for (const [name, a] of Object.entries(from.attributes)) g.setAttribute(name, a); g.setAttribute('aAt', at); g.setAttribute('aOff', off); g.instanceCount = 0
        const mesh = new THREE.Mesh(g, material({ ...u, ...own, uLo: { value: new THREE.Vector3(...c.lo) }, uExt: { value: c.ext }, uSpan: { value: new THREE.Vector2(...kind.span) } })); mesh.frustumCulled = false; mesh.renderOrder = -1; mesh.name = 'pillars'
        to.push({ g, at, off, mesh }); this.group.add(mesh)
      })
      return { ...own, uSpan: { value: new THREE.Vector2(1, 1) } }
    } catch (e) { for (const k of this.kinds) for (const m of k.copies) m.g.dispose(); this.kinds = []; this.group.clear(); throw e } finally { ktx.dispose() }
  }

  /** Chooses for this eye which pillars are drawn and how fine, nearest first. A mirror gives the lens it had before the water cut it. */
  show(on: boolean, cam: THREE.Camera, lens = cam.projectionMatrix) {
    this.group.visible = this.first.visible = on && this.ready; if (!this.group.visible) return
    this.f.setFromProjectionMatrix(this.m.copy(cam.matrixWorld).invert().premultiply(lens)); const e = cam.matrixWorld.elements, [a, b] = this.step
    for (const { kind, copies } of this.kinds) {
      const n = copies.map(() => 0), w = kind.wide, [y0, y1] = kind.tall
      const seen = kind.standing.map((s) => ({ s, d: Math.hypot(s[0] - e[12], s[1] - e[14]) })).filter(({ s }) => { this.box.min.set(s[0] - w, y0, s[1] - w); this.box.max.set(s[0] + w, y1, s[1] + w); return this.f.intersectsBox(this.box) }).sort((x, y) => x.d - y.d)
      for (const { s, d } of seen) { const k = d < a ? 0 : d < b ? 1 : 2, c = copies[k]; c.at.setXYZW(n[k], s[0], s[1], s[2], s[3]); c.off.setXY(n[k]++, s[4], s[5]) }
      copies.forEach((c, k) => { c.g.instanceCount = n[k]; c.mesh.visible = n[k] > 0; c.at.needsUpdate = c.off.needsUpdate = true })
    }
  }
}
