/**
 * A room lit point by point (scripts/world/light.mjs): its light map, and where it has them its sheets of carving and its pillars, which are one stone
 * drawn many times, finer the nearer it stands. Its files come with the room (rooms.ts). Until every one is here and on the graphics chip the room stands complete
 * in the plain light of its stone's corners, and then changes over in one frame.
 */
import * as THREE from 'three'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { Tier } from './state'
import { agrees } from './agrees'
import type { Charted, Stone } from './charted'
import { layered, share, strips, type Pace } from './pace'
import { stand, standing, type Picture, type Standing } from './standing'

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

const FINE = 1
/** Milliseconds before what went wrong is tried again. */
const AGAIN = 20000

/** The unpacker keeps what it is given, so it gets a copy. */
const unpack = async (ktx: KTX2Loader, take: (url: string) => Promise<ArrayBuffer>, f: string) => { const d = (await take(f)).slice(0); return new Promise<THREE.CompressedArrayTexture>((yes, no) => ktx.parse(d, (t) => yes(t as THREE.CompressedArrayTexture), no)) }

/** The finest copy of a picture that may be read, a share between two of them included: 1 is the first coarser one, the picture as it was before its finest points came. */
function least(gl: THREE.WebGLRenderer, t: THREE.Texture, level: number) {
  const on = (gl.properties.get(t) as { __webglTexture?: WebGLTexture }).__webglTexture; if (!on) return
  const g = gl.getContext() as WebGL2RenderingContext; gl.state.bindTexture(g.TEXTURE_2D_ARRAY, on); g.texParameterf(g.TEXTURE_2D_ARRAY, g.TEXTURE_MIN_LOD, level)
}

/** A chip's own packed forms are all left out with ?unpacked in the address: for finding out, on one device, whether it reads them right (ui/check.ts). */
const UNPACKED = typeof location !== 'undefined' && new URLSearchParams(location.search).has('unpacked')
const opener = (gl: THREE.WebGLRenderer) => { const k = new KTX2Loader().setTranscoderPath('/basis/').detectSupport(gl); if (UNPACKED) { const c = (k as unknown as { workerConfig: Record<string, boolean> }).workerConfig; for (const n of Object.keys(c)) c[n] = false } return k }

export class Carved {
  readonly group = new THREE.Group()
  /** The room's walls once more, for their distance alone, drawn before everything: no pixel of stone is then worked out that another wall hides. */
  readonly first = new THREE.Group()
  private kinds: { kind: Repeat; copies: { of: [Standing, Standing]; mesh: THREE.Mesh }[] }[] = []
  private f = new THREE.Frustum()
  private m = new THREE.Matrix4()
  private box = new THREE.Box3()
  private step: [number, number]
  /** `small`: the lighter sheets, half as fine; `sheets`: those of carving, which several rooms share and which are unpacked once. */
  constructor(readonly id: string, private room: Lit, private tier: Tier, private small: boolean, private sheets: Map<string, THREE.IUniform<THREE.Texture>>) { this.step = STEP[tier] }
  get sheeted() { return this.room.cut }

  /** What the room needs to stand complete. */
  get files() { const r = this.room; return [r.lightSmall, ...(r.relief ? [r.reliefSmall!] : []), ...r.repeats.flatMap((k) => k.copies.map((c) => c.file))].map((f) => '/world/' + f) }
  /** The finest points of its light and carving, which only show from near by: they follow, and a small machine does without. */
  get fine() { const r = this.room; return this.small || Carved.refused.length ? [] : [r.light, ...(r.relief ? [r.relief] : [])].map((f) => '/world/' + f) }
  /** What this chip did not show as it is (agrees.ts): from then on every room keeps its coarser light, which is good. */
  static readonly refused: string[] = []
  /** The light its stones are shown with now, for ui/check.ts. */
  get shown() { return this.ready && !this.asleep ? ((this.own.uLit as THREE.IUniform<THREE.Texture> | undefined)?.value ?? null) : null }
  /** All of it is here and may be shown. */
  ready = false
  /** Where rain comes to its stone, on the chart of its light. */
  rain: Charted | null = null
  /** The chart's size in points, FINE times as fine as the coarser copy of its light, and the pillars all where they stand, for what is drawn onto it once. */
  get chart(): [number, number] { const i = this.base!.image as { width: number; height: number }; return [i.width * FINE, i.height * FINE] }
  get stones(): Stone[] {
    return this.kinds.map(({ kind, copies: [{ of: [{ g }], mesh }] }) => { const n = kind.standing.length, all = new THREE.InstancedBufferGeometry(); all.index = g.index; for (const [k, a] of Object.entries(g.attributes)) all.setAttribute(k, a)
      all.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(kind.standing.flatMap((s) => s.slice(0, 4))), 4)); all.setAttribute('aOff', new THREE.InstancedBufferAttribute(new Float32Array(kind.standing.flatMap((s) => s.slice(4, 6))), 2)); all.instanceCount = n
      return { corners: all, pieces: [all], u: (mesh.material as THREE.RawShaderMaterial).uniforms } })
  }
  /** Being unpacked now; and when that last went wrong. */
  coming: Promise<void> | null = null
  failed = -1e9
  tries = 0
  get waiting() { return !this.ready && performance.now() - this.failed > (this.tries < 3 ? 1500 : AGAIN) }
  /** The finest points are there too; and their coming. */
  refined = false
  refining: Promise<void> | null = null
  private own: U = {}
  /** The coarser light, which stays at hand while the finest points are not. */
  private base: THREE.CompressedArrayTexture | null = null
  /** Nobody can come to see this room soon: its light is off the graphics chip. */
  asleep = false
  /** When it was put back. */
  woke = -1e9

  /** Unpacks the files and hands them to the graphics chip one at a time, between frames. Gives back what the room's own walls need besides. */
  async load(gl: THREE.WebGLRenderer, glb: GLTFLoader, take: (url: string) => Promise<ArrayBuffer>, u: U, material: (u: U, g: THREE.BufferGeometry) => THREE.Material, step: Pace): Promise<U> {
    const ktx = opener(gl), r = this.room, b = r.relief ? this.files[1] : null, more = this.files.slice(b ? 2 : 1)
    try {
      const [light, cut, ...stones] = await Promise.all([unpack(ktx, take, this.files[0]), b ? this.sheets.get(b) ?? unpack(ktx, take, b).then((value) => ({ value })) : null, ...more.map(async (f) => glb.parseAsync(await take(f), '/world/'))])
      const fresh = b && !this.sheets.has(b) ? [light, cut!.value] : [light]; this.dress(light, false); if (fresh.length > 1) { this.dress(cut!.value, true); this.sheets.set(b!, cut!) }
      for (const t of fresh) await layered(gl, t as THREE.CompressedArrayTexture, step)
      const own: U = { uLit: { value: light }, ...(cut ? { uCut: cut } : {}), uMost: { value: new THREE.Vector4().fromArray(r.most) } }; this.own = own; this.base = light
      this.kinds = r.repeats.map((kind) => ({ kind, copies: [] })); const each = r.repeats.flatMap((kind, i) => kind.copies.map((c) => ({ kind, c, to: this.kinds[i].copies })))
      stones.forEach((s, k) => {
        const { kind, c, to } = each[k]
        const of = standing((s.scene.getObjectByProperty('isMesh', true) as THREE.Mesh).geometry, kind.standing.length), g = of[0].g
        const mesh = new THREE.Mesh(g, material({ ...u, ...own, uLo: { value: new THREE.Vector3(...c.lo) }, uExt: { value: c.ext }, uSpan: { value: new THREE.Vector2(...kind.span) } }, g)); mesh.frustumCulled = false; mesh.renderOrder = -1; mesh.name = 'pillars'
        to.push({ of, mesh }); this.group.add(mesh)
      })
      return { ...own, uSpan: { value: new THREE.Vector2(1, 1) } }
    } catch (e) { for (const k of this.kinds) for (const m of k.copies) for (const o of m.of) o.g.dispose(); this.kinds = []; this.group.clear(); throw e } finally { ktx.dispose() }
  }

  private dress(t: THREE.Texture, cut: boolean) { t.colorSpace = THREE.NoColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = cut ? (this.tier === 'low' ? 4 : 8) : 2; if (cut) t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true }
  /** Puts the finest points in front of the coarser copies that are there: everywhere at once, for carving that several rooms share. */
  refine(gl: THREE.WebGLRenderer, take: (url: string) => Promise<ArrayBuffer>, step: Pace): Promise<void> {
    const go = async () => {
      const ktx = opener(gl)
      try {
        for (const [f, k] of this.fine.map((f, i) => [f, i ? 'uCut' : 'uLit'] as const)) {
          const at = this.own[k] as THREE.IUniform<THREE.CompressedArrayTexture>; if (at.value.userData.fine) continue
          const top = await unpack(ktx, take, f), was = at.value; if (was.userData.fine) { top.dispose(); continue }
          top.mipmaps = [...top.mipmaps!, ...was.mipmaps!] as typeof top.mipmaps; top.userData.fine = true; this.dress(top, k === 'uCut'); await layered(gl, top, step); if (at.value !== was) { top.dispose(); continue } /* another room that shares it was quicker */
          // as it will be read in the end, and as it is read while it comes up
          let good = await agrees(gl, top, was); if (good) { least(gl, top, 1); good = await agrees(gl, top, was) } if (good) { least(gl, top, -1000); good = await agrees(gl, top, was) }
          if (!good) { Carved.refused.push(f); console.warn(`[stone] this chip does not show ${f} as it is: the rooms keep their coarser light`); top.dispose(); break }
          if (at.value !== was) { top.dispose(); continue }
          least(gl, top, 1); this.rising.push([top, 0]); at.value = top; was.dispose(); top.mipmaps![0] = { ...top.mipmaps![0], data: null as never } // the chip has them; give the memory back
        }
        this.refined = true
      } finally { ktx.dispose() }
    }
    return (this.refining ??= go().catch((e) => { console.warn(`[stone] ${this.id} keeps its coarser light for now`, e); setTimeout(() => (this.refining = null), AGAIN) }))
  }

  /** Finest points that lie on the chip but do not show in full yet: how far each has come. */
  private rising: [THREE.Texture, number][] = []
  /** Lets the finest points come up out of the coarser over a second, so that nobody sees the light of the room they stand in change. `dt`: seconds since the last picture; endless: at once. */
  settle(gl: THREE.WebGLRenderer, dt: number) {
    if (this.rising.length) this.rising = this.rising.filter((c) => { c[1] = Math.min(1, c[1] + dt); const k = c[1]; least(gl, c[0], k < 1 ? 1 - k * k * (3 - 2 * k) : -1000); return k < 1 })
  }

  /** Takes the room's light off the graphics chip. The coarser copies stay in memory; the finest points come again out of the browser's own store. */
  rest() {
    if (!this.ready || !this.base || (this.refining && !this.refined)) return
    this.back = null; this.asleep = true; const at = this.own.uLit as THREE.IUniform<THREE.Texture>, fine = at.value; if (fine !== this.base) { at.value = this.base; fine.dispose() } this.base.dispose(); this.refined = false; this.refining = null
  }
  /** Its light on the way back to the chip. */
  private back: Iterator<number, void> | null = null
  /** Puts it back ahead of the visitor, a little in each picture. True while there is more of it to come. */
  rouse(gl: THREE.WebGLRenderer) { if (!this.asleep) return false; if (share((this.back ??= strips(gl, this.base!)))) this.up(); return this.asleep }
  private up() { this.back = null; this.asleep = false; this.woke = performance.now() }
  /** All of it now: somebody looks into this room already. */
  wake(gl: THREE.WebGLRenderer) { if (!this.asleep) return; const it = (this.back ??= strips(gl, this.base!)); while (!it.next().done); this.up() }

  /** Every pillar for a photograph's rays: in the picture the very copy that `show` draws there, outside it the coarsest. */
  bodies(cam: THREE.Camera): { geometry: THREE.BufferGeometry; matrix: THREE.Matrix4; foot: [number, number] }[] {
    if (!this.ready) return []
    this.f.setFromProjectionMatrix(this.m.copy(cam.matrixWorld).invert().premultiply(cam.projectionMatrix)); const e = cam.matrixWorld.elements, [a, b] = this.step
    return this.kinds.flatMap(({ kind, copies }) => kind.standing.map((s) => {
      const w = kind.wide, d = Math.hypot(s[0] - e[12], s[1] - e[14]); this.box.min.set(s[0] - w, kind.tall[0], s[1] - w); this.box.max.set(s[0] + w, kind.tall[1], s[1] + w)
      const k = !this.f.intersectsBox(this.box) ? copies.length - 1 : d < a ? 0 : d < b ? 1 : 2, { lo, ext } = kind.copies[k]
      return { geometry: copies[k].of[0].g, matrix: new THREE.Matrix4().makeRotationY(Math.atan2(s[2], s[3])).setPosition(s[0], 0, s[1]).multiply(new THREE.Matrix4().makeTranslation(lo[0], lo[1], lo[2])).scale(new THREE.Vector3(ext, ext, ext)), foot: [s[0], s[1]] as [number, number] }
    }))
  }

  /** Chooses for this eye which pillars are drawn and how fine, nearest first. A mirror gives the lens it had before the water cut it. `may`: whether a pillar can be seen from here at all, in the order of the list. `picture`: the visitor's own or the water's, which have a list each (standing.ts). */
  show(on: boolean, cam: THREE.Camera, lens = cam.projectionMatrix, may?: (pillar: number) => boolean, picture: Picture = 0) {
    this.group.visible = this.first.visible = on && this.ready; if (!this.group.visible) return
    this.f.setFromProjectionMatrix(this.m.copy(cam.matrixWorld).invert().premultiply(lens)); const e = cam.matrixWorld.elements, [a, b] = this.step
    let count = 0
    for (const { kind, copies } of this.kinds) {
      const from = count; count += kind.standing.length; const n = copies.map(() => 0), w = kind.wide, [y0, y1] = kind.tall
      const seen = kind.standing.map((s, i) => ({ s, i, d: Math.hypot(s[0] - e[12], s[1] - e[14]) })).filter(({ s, i }) => { if (may && !may(from + i)) return false; this.box.min.set(s[0] - w, y0, s[1] - w); this.box.max.set(s[0] + w, y1, s[1] + w); return this.f.intersectsBox(this.box) }).sort((x, y) => x.d - y.d)
      for (const { s, d } of seen) { const k = d < a ? 0 : d < b ? 1 : 2, c = copies[k]; stand(c.of[picture], n[k]++, s) }
      copies.forEach((c, k) => { const o = c.of[picture]; o.g.instanceCount = n[k]; c.mesh.geometry = o.g; c.mesh.visible = n[k] > 0 })
    }
  }
}
