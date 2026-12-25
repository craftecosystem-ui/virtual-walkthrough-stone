/**
 * Stone in the rain has programs of its own: puddles, films that run and the rings in them are nowhere in those it is drawn with in clear weather. There are two for the whole
 * museum, one for rooms with a map of their light and one for the rest: what each room's dry program leaves out as never needed there (parts.ts) is in them again. A chip links a
 * program aside, while pictures go on, but finishes it only when it first draws with it, and that holds a picture for half a second and more. So both are linked and drawn with
 * once before the doors open, on a target of a few points, of the kind the picture and its reflections are drawn on. When rain is asked for the stones change over, a few in a
 * picture, and only when all in sight have does the first drop fall; as long as it does not rain both draw the same.
 */
import * as THREE from 'three'
import { HEAD } from './shaders'

type Stone = THREE.Mesh<THREE.BufferGeometry, THREE.RawShaderMaterial>
/** Stones that change over in one picture, and that are made ready in one go. */
const AT_ONCE = 8
const seen = (o: THREE.Object3D | null): boolean => !o || (o.visible && seen(o.parent))
/** What differs between rooms and must: the rest of a program's words goes back to what serves every room. */
const OWN = ['LITE', 'PHOTO', 'MAPPED', 'SHEETS'], WORDS = [...HEAD.matchAll(/^#define (\w+).*$/gm)].filter((m) => !OWN.includes(m[1]!))
const told = new Map<string, string>()
export const whole = (fs: string) => { let to = told.get(fs); if (to === undefined) told.set(fs, (to = WORDS.reduce((s, [line, name]) => s.replace(new RegExp(`^#define ${name}\\b.*$`, 'm'), () => line), fs))); return to }

export class Drenched {
  private twin = new Map<THREE.Material, { wet: THREE.RawShaderMaterial; ready: boolean }>()
  private dry = new Map<THREE.Material, THREE.RawShaderMaterial>()
  private kind = new WeakMap<THREE.Material, boolean>()
  private row: Promise<void> = Promise.resolve()
  private busy = false
  private look = 0
  private on = false
  /** Programs that have been drawn with, by their words. */
  private known = new Set<string>()
  private spots: THREE.WebGLRenderTarget[] = []
  /** It may rain: whatever is in sight has its wet program. */
  ready = false
  /** `like`: what the picture is drawn on. */
  constructor(private gl: THREE.WebGLRenderer, private scene: THREE.Scene, private camera: THREE.Camera, private like?: THREE.WebGLRenderTarget) {}

  private stones() {
    const all: Stone[] = []; this.scene.traverse((o) => {
      const m = o as Stone; if (!m.isMesh || !(m.material as THREE.Material).isMaterial) return; let is = this.kind.get(m.material)
      if (is === undefined) this.kind.set(m.material, (is = !!m.material.fragmentShader?.includes('#ifdef RAIN'))); if (is) all.push(m)
    }); return all
  }
  /** Before the doors open: every wet program the stones that stand by now will ask for, and `others` (the rain itself, the bolt), linked and drawn with once; `shown` makes those visible for that moment and gives back how to undo it. With `pause` it is done while somebody walks about: one program at a time, after each pause, until one of them says no. */
  prime(others: THREE.Mesh[] = [], shown: () => () => void = () => () => {}, pause?: () => Promise<boolean>): Promise<void> {
    return (this.row = this.row.then(async () => {
      const lack = new Map<string, Stone>(); for (const m of this.stones()) { const k = this.words(m.material); if (!this.known.has(k) && !lack.has(k)) lack.set(k, m) }
      const more = others.filter((m) => { const k = this.words(m.material as THREE.RawShaderMaterial); return !this.known.has(k) && !!this.known.add(k) })
      for (const some of pause ? more.map((m) => [m]) : more.length ? [more] : []) { if (pause && !(await pause())) { for (const m of more.slice(more.indexOf(some[0]!))) this.known.delete(this.words(m.material as THREE.RawShaderMaterial)); return } const t = new THREE.Group(); t.add(...some.map((m) => new THREE.Mesh(m.geometry, m.material))); await this.gl.compileAsync(t, this.camera); for (const m of [...t.children]) { const undo = shown(); try { this.first(m as THREE.Mesh, true) } finally { undo() } await new Promise((r) => setTimeout(r)) } }
      if (pause) for (const m of lack.values()) { if (!(await pause())) return; await this.make([m]) } else await this.make([...lack.values()])
    }).catch((e) => console.warn('[stone] no wet program yet', e)))
  }
  /** Once a frame. `asked`: rain was chosen; `rain`: how hard it still rains. */
  update(dt: number, asked: boolean, rain: number) {
    if (!asked && rain === 0) { if (this.on) { for (const m of this.stones()) m.material = this.dry.get(m.material) ?? m.material; this.on = false } this.ready = false; this.look = 0; return }
    this.on = true; if ((this.look -= dt) > 0 && this.ready) return; this.look = 0.5
    const stones = this.stones(), turn = new Set([...stones.filter(seen), ...stones].map((m) => m.material).filter((m) => this.twin.get(m)?.ready).slice(0, AT_ONCE)); if (turn.size) { for (const m of stones) if (turn.has(m.material)) m.material = this.twin.get(m.material)!.wet; this.look = 0.05 }
    const left = stones.filter((m) => !this.dry.has(m.material)), first = left.filter(seen); this.ready ||= !first.some((m) => !this.failed.has(m.material)) /* a room that comes into sight later does not stop the rain */
    const lack = (first.length ? first : left).filter((m) => !this.twin.has(m.material)), some = [...new Set(lack.map((m) => m.material))].slice(0, AT_ONCE); if (some.length && !this.busy) { this.busy = true; const go = lack.filter((m) => some.includes(m.material)); void (this.row = this.row.then(() => this.make(go)).catch((e) => { console.warn('[stone] no wet program', e); for (const m of some) this.failed.add(m) }).finally(() => { this.busy = false })) }
  }
  /** Stones whose wet program could not be had: they stay with their dry one, which gets wet too, only plainer. */
  private failed = new Set<THREE.Material>()
  private words(m: THREE.RawShaderMaterial) { return m.fragmentShader.includes('#ifdef RAIN') ? m.vertexShader + whole(m.fragmentShader) : m.vertexShader + m.fragmentShader }
  private async make(stones: Stone[]) {
    const trial = new THREE.Group(), made: { m: THREE.Mesh; d: THREE.RawShaderMaterial; t: { wet: THREE.RawShaderMaterial; ready: boolean } }[] = [], here = new Set<THREE.Material>()
    for (const m of stones) { const d = this.dry.get(m.material) ?? m.material; if (this.twin.has(d) || here.has(d)) continue; here.add(d)
      const wet = new THREE.RawShaderMaterial({ vertexShader: d.vertexShader, fragmentShader: whole(d.fragmentShader), uniforms: d.uniforms, glslVersion: d.glslVersion, side: d.side, defines: { ...d.defines, RAIN: '' }, transparent: d.transparent, depthWrite: d.depthWrite, depthTest: d.depthTest, depthFunc: d.depthFunc, colorWrite: d.colorWrite, polygonOffset: d.polygonOffset, polygonOffsetFactor: d.polygonOffsetFactor, polygonOffsetUnits: d.polygonOffsetUnits })
      const x = (m as unknown as THREE.InstancedMesh).isInstancedMesh ? new THREE.InstancedMesh(m.geometry, wet, 1) : new THREE.Mesh(m.geometry, wet); m.updateWorldMatrix(true, false); x.matrixAutoUpdate = false; x.matrix.copy(m.matrixWorld); trial.add(x); made.push({ m: x, d, t: { wet, ready: false } }) }
    if (!made.length) return
    await this.gl.compileAsync(trial, this.camera)
    for (const { m, d, t } of made) { const k = this.words(d); if (!this.known.has(k)) { this.first(m); this.known.add(k); await new Promise((r) => setTimeout(r)) } this.dry.set(t.wet, d); this.kind.set(t.wet, true); t.ready = true; this.twin.set(d, t) }
  }
  /** The first draw with a program, where nobody looks, from above the mountain, so that some of it is really seen: a chip may put off what colours no point. `only`: it is never in a reflection. */
  private first(m: THREE.Mesh, only = false) {
    if (!this.like) return; const T = this.like, half = { type: T.texture.type, minFilter: T.texture.minFilter, magFilter: T.texture.magFilter }
    if (!this.spots.length) this.spots = [new THREE.WebGLRenderTarget(4, 4, { ...half, samples: T.samples, resolveDepthBuffer: T.resolveDepthBuffer, depthTexture: new THREE.DepthTexture(4, 4, T.depthTexture!.type) }), new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: false })]
    const to = this.gl.getRenderTarget(), s = new THREE.Scene(), up = m.parent, eye = new THREE.PerspectiveCamera(120, 1, 0.1, 9000); eye.position.set(0, 60, 60); eye.lookAt(0, 0, -20); eye.updateMatrixWorld(); s.add(m); m.frustumCulled = false
    try { for (const spot of only ? this.spots.slice(0, 1) : this.spots) { this.gl.setRenderTarget(spot); this.gl.render(s, eye) } this.gl.getContext().flush() } finally { this.gl.setRenderTarget(to); up?.add(m) }
  }
  dispose() { for (const s of this.spots) { s.depthTexture?.dispose(); s.dispose() } }
}
