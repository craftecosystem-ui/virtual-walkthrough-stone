/**
 * Stone in the rain has programs of its own: puddles, films that run and the rings in them are nowhere in those it is drawn with in clear weather. There are two for the whole
 * museum, one for rooms with a map of their light and one for the rest: what each room's dry program leaves out as never needed there (parts.ts) is in them again. A chip links a
 * program aside, while pictures go on, but finishes it only when it first draws with it, and that holds a picture for half a second and more. So both are linked and drawn with
 * once by themselves, on a target of a few points, of the kind the picture and its reflections are drawn on: after the doors, one by one, or at once when rain is asked for. The
 * rain waits for its own small programs and never for these. The stones change over a few at a time, the room one stands in first, and only then does a room get wet, slowly
 * (uSoak, a value of its own for every room); as long as that is nought both programs draw the same.
 * What serves every room carries much that a single room never asks for, and that costs time in every picture. A chip that is quick with a program it has never drawn with gets, while it rains, a
 * wet program for each room, with only what the room's dry one has: the room one stands in first, then those in sight. A slow one keeps the two: there are more than twenty of the others.
 */
import * as THREE from 'three'
import { answered } from './card'
import { HEAD } from './shaders'

type Stone = THREE.Mesh<THREE.BufferGeometry, THREE.RawShaderMaterial>
/** Stones that change over in one picture, and that are made ready in one go. */
const AT_ONCE = 8
/** Seconds in which a room gets as wet as the rain makes it. */
const SOAK = 3
/** Milliseconds a first drawing may take on a quick chip. */
const QUICK = 100
/** Milliseconds a first drawing may take where a slow chip still goes over to each room's own program, one at a time, while somebody stands still: beyond that the wait is worse than what it saves in every picture. */
const BEAR = 250
/** What differs between rooms and must: the rest of a program's words goes back to what serves every room. */
const OWN = ['LITE', 'PHOTO', 'MAPPED', 'SHEETS'], WORDS = [...HEAD.matchAll(/^#define (\w+).*$/gm)].filter((m) => !OWN.includes(m[1]!))
/** The mountain, the far country and the stands of the works have no map of their light; every room has one. */
const plain = (m: Stone) => m.material.fragmentShader.includes('#define MAPPED 0')
/** How large a stone is, for its program's first drawing; the pillars, which take their places from a list of their own, come last. */
const size = (m: THREE.Mesh) => { const g = m.geometry; if (!g.getAttribute('position') || 'isInstancedBufferGeometry' in g || !g.drawRange.count || g.index?.count === 0) return 0; if (!g.boundingSphere) g.computeBoundingSphere(); return g.boundingSphere!.radius || 0 }
const told = new Map<string, string>()
export const whole = (fs: string) => { let to = told.get(fs); if (to === undefined) told.set(fs, (to = WORDS.reduce((s, [line, name]) => s.replace(new RegExp(`^#define ${name}\\b.*$`, 'm'), () => line), fs))); return to }

/** A stone's stuff once more, sharing all its values, with other words. */
const like = (d: THREE.RawShaderMaterial, fragmentShader: string, defines = d.defines) => new THREE.RawShaderMaterial({ vertexShader: d.vertexShader, fragmentShader, uniforms: d.uniforms, glslVersion: d.glslVersion, side: d.side, defines, transparent: d.transparent, depthWrite: d.depthWrite, depthTest: d.depthTest, depthFunc: d.depthFunc, colorWrite: d.colorWrite, polygonOffset: d.polygonOffset, polygonOffsetFactor: d.polygonOffsetFactor, polygonOffsetUnits: d.polygonOffsetUnits })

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
  /** Drops may fall: they can be drawn. Their rings, the eaves, the veils and the bolt stay out of the picture until each has its own program. */
  ready = false
  /** All of those have theirs too: lightning may come. */
  full = false
  /** Where a stone stands: 0 in the room one is in, 1 in one that shows from there, 2 where nobody sees it. */
  rank: (m: THREE.Object3D) => 0 | 1 | 2 = () => 0
  /** Told when a room that nobody sees has got wet, by one of its stones. */
  apart: (m: THREE.Object3D) => void = () => {}
  /** Of every room, by what its stones share: how wet it is, whether all of them have changed over, and one of them. */
  private rooms = new Map<Stone['material']['uniforms'], { at: { value: number }; whole: boolean; m: Stone; rank: number }>()
  /** `like`: what the picture is drawn on. */
  constructor(private gl: THREE.WebGLRenderer, private scene: THREE.Scene, private camera: THREE.Camera, private like?: THREE.WebGLRenderTarget) {}

  private stones() {
    const all: Stone[] = []; this.scene.traverse((o) => {
      const m = o as Stone; if (!m.isMesh || !(m.material as THREE.Material).isMaterial) return; let is = this.kind.get(m.material)
      if (is === undefined) this.kind.set(m.material, (is = !!m.material.fragmentShader?.includes('#ifdef RAIN'))); if (is) all.push(m)
    }); return all
  }
  /** Before the doors open: every wet program the stones that stand by now will ask for, and `others` (the rain itself, the bolt), linked and drawn with once; `shown` makes those visible for that moment and gives back how to undo it. With `pause` it is done while somebody walks about: one program at a time, after each pause, until one of them says no; a pause is told what comes: 0 one of the first `lead` of the others, which are all that the first drop needs, 1 another of them, 2 stone. The stone's comes before those others as long as nobody has `asked` for rain. */
  prime(others: THREE.Mesh[] = [], shown: () => () => void = () => () => {}, pause?: (what: 0 | 1 | 2) => Promise<boolean>, lead = others.length, asked: () => boolean = () => true): Promise<void> {
    return (this.row = this.row.then(async () => {
      const lack = new Map<string, Stone>(); for (const m of this.stones().sort((a, b) => +plain(a) - +plain(b) || size(b) - size(a))) { const k = this.words(m.material); if (!this.known.has(k) && !lack.has(k)) lack.set(k, m) }
      const more = others.filter((m) => { const k = this.words(m.material as THREE.RawShaderMaterial); return !this.known.has(k) && !!this.known.add(k) }), first = new Set(others.slice(0, lead)); for (const m of more) m.layers.disableAll(); if (![...first].some((m) => more.includes(m))) this.ready = true
      const draw = async (some: THREE.Mesh[]) => {
        const t = new THREE.Group(); t.add(...some.map((m) => new THREE.Mesh(m.geometry, m.material))); await this.gl.compileAsync(t, this.camera)
        for (const m of [...t.children]) { const undo = shown(); try { this.first(m as THREE.Mesh, true) } finally { undo() } await new Promise((r) => setTimeout(r)) }
        for (const m of some) { m.layers.set(0); first.delete(m); more.splice(more.indexOf(m), 1) } if (![...first].some((m) => more.includes(m))) this.ready = true; if (!more.length) this.ready = this.full = true
      }
      const stones = [...lack.values()]; if (!more.length) this.ready = this.full = true
      if (!pause) { if (more.length) await draw([...more]); return this.make(stones) }
      // the falling drops, then what takes longest, while nobody waits for it; but whoever has asked for rain sees all that falls first
      while (more.length || stones.length) {
        const lead = more.length > 0 && first.has(more[0]!), stone = !lead && stones.length > 0 && (!more.length || !asked())
        if (stone && this.slow && asked() && plain(stones[0]!)) return // left for a moment when nobody walks (update)
        if (!(await pause(lead ? 0 : stone ? 2 : 1))) { for (const m of more) this.known.delete(this.words(m.material as THREE.RawShaderMaterial)); return }
        if (stone && asked() && (more.length || (this.slow && plain(stones[0]!)))) continue // asked for meanwhile
        if (stone) await this.make([stones.shift()!], () => pause(2)); else await draw([more[0]!])
      }
    }).catch((e) => { this.ready = this.full = true; for (const m of others) m.layers.set(0); console.warn('[stone] no wet program yet', e) }))
  }
  /** Once a frame. `asked`: rain was chosen; `rain`: how hard it rains; `dark`: nobody sees the picture. True while a room in sight gets wetter or drier. */
  update(dt: number, asked: boolean, rain: number, dark = false): boolean {
    if (!asked && rain === 0) { if (this.on) { for (const m of this.stones()) m.material = this.dry.get(m.material) ?? m.material; for (const r of this.rooms.values()) r.at.value = 0; this.rooms.clear(); this.on = false } this.look = 0; return false }
    this.on = true; let turning = false
    for (const r of this.rooms.values()) { const was = r.at.value; r.at.value = Math.min(rain, !r.whole ? was : dark || r.rank === 2 ? 1 : was + dt / SOAK); if (r.at.value !== was) { if (r.rank < 2) turning = true; else if (r.at.value === 1) this.apart(r.m) } }
    if ((this.look -= dt) > 0 && !dark) return turning; this.look = 0.5
    const stones = this.stones().map((m) => ({ m, k: this.rank(m) })).sort((a, b) => a.k - b.k), turn = new Set(stones.map(({ m }) => m.material).filter((m) => this.twin.get(m)?.ready).slice(0, AT_ONCE)); if (turn.size) { for (const { m } of stones) if (turn.has(m.material)) m.material = this.twin.get(m.material)!.wet; this.look = 0.05 }
    const now = new Map<Stone['material']['uniforms'], boolean>(), left: Stone[] = []
    for (const { m, k } of stones) {
      const u = m.material.uniforms, is = this.dry.has(m.material) || this.failed.has(m.material); if (!is) left.push(m)
      let r = this.rooms.get(u); if (!r) { r = { at: { value: 0 }, whole: false, m, rank: k }; u.uSoak = r.at; this.rooms.set(u, r) } r.rank = now.has(u) ? Math.min(r.rank, k) : k; now.set(u, is && (now.get(u) ?? true))
    }
    for (const [u, r] of this.rooms) if (now.has(u)) r.whole = now.get(u)!; else this.rooms.delete(u)
    const none = left.filter((m) => !this.twin.has(m.material)), able = none.filter((m) => !this.late(m)), lack = able.length ? able : this.calm() ? none : [], some = [...new Set(lack.map((m) => m.material))].slice(0, AT_ONCE); if (some.length) this.look = 0.05
    if (some.length && !this.busy) { this.busy = true; const go = lack.filter((m) => some.includes(m.material)); void (this.row = this.row.then(() => this.make(go, able.length ? undefined : async () => this.calm())).catch((e) => { console.warn('[stone] no wet program', e); for (const m of some) this.failed.add(m) }).finally(() => { this.busy = false })) }
    else if (asked && this.quick && !this.busy) {
      const own = (m: Stone) => this.dry.get(m.material), next = stones.find(({ m, k }) => { const d = own(m); return k < 2 && d && !this.owned.has(d) && whole(d.fragmentShader) !== d.fragmentShader })
      if (next) { this.busy = true; const w = this.same(own(next.m)!), go = stones.filter(({ m }) => { const d = own(m); return d && !this.owned.has(d) && this.same(d) === w }).map((q) => q.m); void (this.row = this.row.then(() => this.make(go, () => new Promise((r) => setTimeout(() => r(true), 100)), true)).catch((e) => { console.warn('[stone] a room keeps the wet program that serves all', e); for (const m of go) this.owned.add(own(m) ?? m.material) }).finally(() => { this.busy = false })) }
    }
    return turning
  }
  /** Whether a wait would hardly be noticed now: nobody walks or turns, and no lightning stands in the sky. */
  calm: () => boolean = () => true
  private loose = false
  /** On a slow chip the stones without a map of their light get wet last: until their program has been drawn with they keep the dry one, and it is first drawn with in a calm moment, not when somebody presses for rain. */
  private late(m: Stone) { return this.slow && !this.loose && plain(m) && !(this.loose = this.known.has(this.words(m.material))) }
  /** Whether the stones `of` a place are as wet as the rain makes them. */
  settled(of: (m: THREE.Object3D) => boolean, rain: number) { return ![...this.rooms.values()].some((r) => (!r.whole || r.at.value < rain) && of(r.m)) }
  /** Stones whose wet program could not be had: they stay with their dry one, which gets wet too, only plainer. */
  private failed = new Set<THREE.Material>()
  private words(m: THREE.RawShaderMaterial) { return m.fragmentShader.includes('#ifdef RAIN') ? m.vertexShader + whole(m.fragmentShader) : m.vertexShader + m.fragmentShader }
  /** `rest`: asked before each drawing, so that no picture has two of them to wait for, and since somebody may have come in while the program was linked; when it says no, what is not yet drawn with stays undone. */
  private async make(stones: Stone[], rest?: () => Promise<boolean>, own = false) {
    const trial = new THREE.Group(), made: { m: THREE.Mesh; d: THREE.RawShaderMaterial; t: { wet: THREE.RawShaderMaterial; ready: boolean } }[] = [], here = new Set<THREE.Material>()
    for (const m of [...stones].sort((a, b) => size(b) - size(a))) { const d = this.dry.get(m.material) ?? m.material; if ((own ? this.owned : this.twin).has(d) || here.has(d)) continue; here.add(d)
      const wet = like(d, own ? d.fragmentShader : whole(d.fragmentShader), { ...d.defines, RAIN: '' })
      const x = (m as unknown as THREE.InstancedMesh).isInstancedMesh ? new THREE.InstancedMesh(m.geometry, wet, 1) : new THREE.Mesh(m.geometry, wet); m.updateWorldMatrix(true, false); x.matrixAutoUpdate = false; x.matrix.copy(m.matrixWorld); trial.add(x); made.push({ m: x, d, t: { wet, ready: false } }) }
    if (!made.length) return
    await this.gl.compileAsync(trial, this.camera)
    for (const { m, d, t } of made) { const k = own ? this.same(d) : this.words(d)
      if (!this.known.has(k)) { let most = NaN /* one of the two is enough to be slow: what a chip builds for the first it often has for the second */; for (const kind of [0, 1]) { if (rest && !(await rest())) return; const ms = await this.timed(m, kind); if (!(ms <= most)) most = Number.isNaN(ms) ? most : ms } this.known.add(k); this.judge(most) } this.dry.set(t.wet, d); this.kind.set(t.wet, true); t.ready = true; const was = this.twin.get(d)?.wet; this.twin.set(d, t); if (own) { this.owned.add(d); if (was) for (const s of this.stones()) if (s.material === was) s.material = t.wet } }
  }
  /** Whether this chip is quick with a program it has never drawn with: known after the first of them. Slow once is slow for good, for the next visit too: what a browser has kept from the last one looks quick. */
  quick = false
  slow = false
  /** Told when it has turned out slow. */
  tell: (ms: number) => void = () => {}
  /** Milliseconds the longest first drawing took, of this visit or an earlier one. */
  cost = 0
  private judge(ms: number) { if (ms >= QUICK) { const news = !this.slow || (this.cost < BEAR && ms >= BEAR); if (!this.slow) this.found = true; this.slow = true; this.quick = false; this.cost = Math.max(this.cost, ms); if (news) this.tell(this.cost) } else if (ms < QUICK && !this.slow) this.quick = true }
  /** The words a stone's dry program begins with. The first room has its own, which tells whether the chip is slow with a new one. Is it quick, all others begin with those that serve every room: a new program for each of twenty rooms takes even its driver some three seconds, one after another, while somebody may stand before the door; both draw the same, and what is in sight goes over to its own later (back). A slow chip never does, and what serves every room costs it a fifth more in every picture: when that turns out in this very visit, the rooms that stand before the doors open (`early`) have their own. */
  told(fragment: string, early = false) { return (this.mild === null && !this.slow) || (early && this.found && !this.mild) ? fragment : whole(fragment) }
  /** Whether a room's own program is drawn with quickly the first time; not known before the first. What serves every room takes long on any chip and tells nothing of that. */
  mild: boolean | null = null
  /** Whether it has turned out slow in this visit. */
  found = false
  /** A stone's dry program is drawn with once where nobody looks, on both kinds of target, before the stone shows with it; and that tells whether the chip is slow, unless `tells` is off. `m` lies where its stone does. */
  async heard(m: THREE.Mesh<THREE.BufferGeometry, THREE.RawShaderMaterial>, tells = true) {
    const k = `dry ${m.material.vertexShader}${m.material.fragmentShader}`; if (!this.like || this.known.has(k)) return; this.known.add(k); await this.gl.compileAsync(m, this.camera)
    if (!tells || (this.mild && whole(m.material.fragmentShader) === m.material.fragmentShader)) { for (const kind of [0, 1]) this.first(m, false, kind); return }
    await answered(this.gl.getContext() as WebGL2RenderingContext, 3000) // what lies before it on the card is not its own time
    let most = NaN; for (const kind of [0, 1]) { const ms = await this.timed(m, kind); if (!(ms <= most) && !Number.isNaN(ms)) most = ms } if (!this.slow && !Number.isNaN(most)) this.mild ??= most < QUICK; this.judge(most)
  }
  private homing = false
  private homes = new WeakMap<THREE.Material, THREE.RawShaderMaterial>()
  /** On a chip that is not so slow that it would be seen, the dry stones in sight go over from the program that serves every room to the one of their own (`userData.own`), which costs less in every picture: one program a call, linked aside, drawn with once aside, and only then shown. `free`: nobody would notice a wait just now; when it says no, the rest is left for another call. */
  back(free: () => boolean) {
    if (this.homing || this.busy || this.on || (!this.mild && this.cost >= BEAR)) return
    const own = (m: Stone) => m.material.userData.own as string | undefined, all = this.stones().filter(own), near = all.map((m) => ({ m, k: this.rank(m) })).filter((q) => q.k < 2).sort((a, b) => a.k - b.k)[0]?.m; if (!near) return
    const fs = own(near)!, vs = near.material.vertexShader, some = all.filter((m) => own(m) === fs && m.material.vertexShader === vs).sort((a, b) => size(b) - size(a)); this.homing = true
    void (this.row = this.row.then(async () => {
      const to = (d: THREE.RawShaderMaterial) => { let x = this.homes.get(d); if (!x) { x = like(d, fs); this.homes.set(d, x) } return x }
      const m = some[0]!, t = (m as unknown as THREE.InstancedMesh).isInstancedMesh ? new THREE.InstancedMesh(m.geometry, to(m.material), 1) : new THREE.Mesh(m.geometry, to(m.material)); m.updateWorldMatrix(true, false); t.matrixAutoUpdate = false; t.matrix.copy(m.matrixWorld)
      const k = `dry ${vs}${fs}`; await this.gl.compileAsync(t, this.camera)
      if (!this.known.has(k)) { let most = NaN; for (const kind of [0, 1]) { if (!free()) return; const ms = await this.timed(t, kind); if (!(ms <= most) && !Number.isNaN(ms)) most = ms } this.known.add(k); if (most >= BEAR) this.mild = false; this.judge(most) }
      if (!free() || this.on) return
      for (const x of some) { const d = x.material, h = this.homes.get(d) ?? (own(x) === fs ? to(d) : undefined); if (!h) continue; x.material = h; this.kind.set(h, true); const w = this.twin.get(d); if (w) { this.twin.delete(d); this.twin.set(h, w); this.dry.set(w.wet, h) } }
    }).catch((e) => { this.cost = Infinity; console.warn('[stone] the rooms keep the program that serves all', e) }).finally(() => { this.homing = false }))
  }
  /** Dry programs that need no other wet one any more. */
  private owned = new Set<THREE.Material>()
  private same(d: THREE.RawShaderMaterial) { return `own ${d.vertexShader}${d.fragmentShader}` }
  /** Milliseconds a first drawing takes the chip beyond what the same one takes again; nothing where that cannot be told, or where it coloured no point. */
  private async timed(m: THREE.Mesh, kind: number) { const one = await this.done(() => this.first(m, false, kind)); return one === undefined ? NaN : one - ((await this.done(() => this.first(m, false, kind))) ?? NaN) }
  private async done(draw: () => void): Promise<number | undefined> {
    const g = this.gl.getContext?.() as WebGL2RenderingContext | undefined, away = () => typeof document !== 'undefined' && document.hidden, hid = away(), ask = g?.createQuery?.() ?? null, from = performance.now(); if (ask) g!.beginQuery(g!.ANY_SAMPLES_PASSED, ask); try { draw() } finally { if (ask) g!.endQuery(g!.ANY_SAMPLES_PASSED) }
    if ((await answered(g, 9000)) === undefined || !g) return undefined; const took = performance.now() - from // with the drawing itself: some browsers wait in it
    let seen = true; if (ask) { for (let k = 0; k < 50 && !g.getQueryParameter(ask, g.QUERY_RESULT_AVAILABLE); k++) await new Promise((r) => setTimeout(r, 4)); seen = !!g.getQueryParameter(ask, g.QUERY_RESULT); g.deleteQuery(ask) }
    return hid || away() || !seen ? undefined : took
  }
  /** The first draw with a program, where nobody looks, so near that it fills the few points there are (the rain itself from above the mountain): a chip puts off what colours no point, and then holds the picture later. `only`: it is never in a reflection; `kind`: only on what the picture (0) or a reflection (1) is drawn on. */
  private first(m: THREE.Mesh, only = false, kind?: number) {
    if (!this.like) return; const T = this.like, half = { type: T.texture.type, minFilter: T.texture.minFilter, magFilter: T.texture.magFilter }
    if (!this.spots.length) this.spots = [new THREE.WebGLRenderTarget(4, 4, { ...half, samples: T.samples, resolveDepthBuffer: T.resolveDepthBuffer, depthTexture: new THREE.DepthTexture(4, 4, T.depthTexture!.type) }), new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: false })]
    const to = this.gl.getRenderTarget(), s = new THREE.Scene(), up = m.parent, eye = new THREE.PerspectiveCamera(120, 1, 0.1, 9000), r = only ? 0 : size(m); if (r) { const c = m.geometry.boundingSphere!.center.clone().applyMatrix4(m.matrix), far = r * m.matrix.getMaxScaleOnAxis(); eye.fov = 50; eye.near = far / 100; eye.far = far * 4 /* the land reaches farther than any eye looks */; eye.updateProjectionMatrix(); eye.position.set(c.x, c.y + far, c.z + far); eye.lookAt(c) } else { eye.position.set(0, 60, 60); eye.lookAt(0, 0, -20) } eye.updateMatrixWorld(); s.add(m); m.frustumCulled = false
    try { for (const spot of kind !== undefined ? [this.spots[kind]!] : only ? this.spots.slice(0, 1) : this.spots) { this.gl.setRenderTarget(spot); this.gl.render(s, eye) } this.gl.getContext().flush() } finally { this.gl.setRenderTarget(to); up?.add(m) }
  }
  dispose() { for (const s of this.spots) { s.depthTexture?.dispose(); s.dispose() } }
}
