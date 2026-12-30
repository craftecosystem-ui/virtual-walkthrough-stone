/**
 * Water that knows about the visitor. A small sheet of moving height for the pool one is nearest to, disturbed by bodies,
 * drops and the great fall; the picture of what lies under the surface, copied just before the surface is drawn so it can be
 * bent and coloured; droplets, bubbles, and the prints of wet feet. One pass over the scene, as before: nothing is drawn twice.
 */
import * as THREE from 'three'
import { FALL_FOOT } from '../world/lip'
import { COURT_FALLS, FALL, poolAt, POOLS, WELL, type Pool } from '../world/plan'
import { onMoment, type Moment } from './events'
import { DROP_FS, DROP_VS, PRINT_FS, PRINT_VS } from './shaders'
import type { Engine } from './engine'
/** Water wide enough for its sheet to move with whoever is in it; the two bowls under the falls are not. */
const WIDE = POOLS.filter((p) => !p.id.startsWith('bowl'))

/** Points of the picture: left, bottom, right, top. */
type Box = [number, number, number, number]
const over = (a: Box, b: Box): Box => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])], meet = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3], within = (a: Box, b: Box) => a[0] >= b[0] && a[1] >= b[1] && a[2] <= b[2] && a[3] <= b[3]
const tip = new THREE.Vector4(), all = new THREE.Matrix4()
/** What part of the picture a flat sheet of water can cover, and how near it comes to the eye; nothing if it reaches past the eye, an empty part if all of it lies behind. */
export function spread(g: THREE.BufferGeometry, M: THREE.Matrix4, cam: THREE.PerspectiveCamera, W: number, H: number): { b: Box; near: number } | null {
  if (!g.boundingBox) g.computeBoundingBox(); const { min, max } = g.boundingBox!; all.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(M); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, near = Infinity, back = 0
  for (let i = 0; i < 8; i++) { tip.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z, 1).applyMatrix4(all); if (tip.w < cam.near) { back++; continue } const x = (tip.x / tip.w) * 0.5 + 0.5, y = (tip.y / tip.w) * 0.5 + 0.5; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); near = Math.min(near, tip.w) }
  if (back) return back < 8 ? null : { b: [0, 0, 0, 0], near: cam.near }
  return { b: [Math.max(0, Math.floor(x0 * W) - 1), Math.max(0, Math.floor(y0 * H) - 1), Math.min(W, Math.ceil(x1 * W) + 1), Math.min(H, Math.ceil(y1 * H) + 1)], near }
}
/** As far beyond its own edge as it looks (WATER_FS: a wave never leans more than 2.2, the bed counts for two and a half metres at most, and less the farther off it is; from below, a flat .09), and two points for the smoothing. */
export function grown({ b, near }: { b: Box; near: number }, W: number, H: number): Box { const lean = 2.2 / Math.hypot(1, 2.2), k = Math.max((2.5 * 0.055) / (1 + near * 0.12), 0.09 / 1.4), x = Math.ceil(Math.max(k, 0.09) * lean * W) + 2, y = Math.ceil(Math.max(k * 1.4, 0.09) * lean * H) + 2; return [Math.max(0, b[0] - x), Math.max(0, b[1] - y), Math.min(W, b[2] + x), Math.min(H, b[3] + y)] }

/** Where spray stands: on the ledge of the great fall and round its basin, down the corner of the well to the pool, and at the two thin falls of the court. */
const SPRAY = ([[-12, -0.4, -190, 12, 17, -177], [-3.5, FALL.foot - 0.3, WELL.zc - WELL.pit - 1, 3.5, 1, WELL.zc - WELL.pit + 24], ...COURT_FALLS.map((f) => [f.x - 3, -0.2, f.z - 4, f.x + 3, 4, f.z + 5])] as number[][]).map(([a, b, c, d, e, f]) => { const g = new THREE.BufferGeometry(); g.boundingBox = new THREE.Box3(new THREE.Vector3(a, b, c), new THREE.Vector3(d, e, f)); return g }), still = new THREE.Matrix4()

/** What part of its mirror a sheet of water looks at (WATER_FS: the mirror is read .22 and .30 of a wave's lean beside its own place). `lean`: how far a wave leans at most, as its slope; `more`: a share of the picture besides, where a mirror is used for more than one picture. */
export function looked(g: THREE.BufferGeometry, M: THREE.Matrix4, cam: THREE.PerspectiveCamera, W: number, H: number, lean: number, more = 0): Box { const s = spread(g, M, cam, W, H); if (!s) return [0, 0, W, H]; const { b } = s; if (b[2] <= b[0] || b[3] <= b[1]) return [0, 0, 0, 0]; const n = lean / Math.hypot(1, lean), x = Math.ceil((n * 0.22 + more) * W) + 2, y = Math.ceil((n * 0.3 + more) * H) + 2; return [Math.max(0, b[0] - x), Math.max(0, b[1] - y), Math.min(W, b[2] + x), Math.min(H, b[3] + y)] }
/** A lens narrowed to one part of its picture. */
export function framed(P: THREE.Matrix4, [x0, y0, x1, y1]: readonly [number, number, number, number], W: number, H: number) { const e = P.elements, cx = (x0 + x1) / W - 1, cy = (y0 + y1) / H - 1, kx = W / (x1 - x0), ky = H / (y1 - y0); for (let c = 0; c < 4; c++) { const w = e[c * 4 + 3]!; e[c * 4] = (e[c * 4]! - cx * w) * kx; e[c * 4 + 1] = (e[c * 4 + 1]! - cy * w) * ky } return P }

/**
 * Whether anything of a pool meets the eye, asked of the graphics chip itself: with the stone drawn, the water's own outline, at its height and a hair over it (the water is flat; a finger over it already looks across the kerb from the Hall), is held against its depth and only
 * counted, not drawn. (A square round it would not do: the moat is a ring, and the floors of the Sanctum inside it and of the court outside it counted as water.) The answer comes a picture or three later. While one stands, and turns on the spot, it is exact; a step to the side may open a view past a door's jamb, so for whoever walks it
 * says nothing. With no answer that holds, the pool counts as seen, and for half a second after it was.
 */
export class Shown {
  readonly mesh: THREE.Mesh
  private query: WebGLQuery | null = null
  private waits = false
  private none = false
  private seen = -1e9
  /** From where, and into what part of the world, the question now under way and the last answer looked. */
  private asked = { at: new THREE.Vector3(1e9, 0, 0), into: new THREE.Matrix4() }
  private held = { at: new THREE.Vector3(1e9, 0, 0), into: new THREE.Matrix4() }
  private sheets: THREE.Vector3[][]
  private now = new THREE.Matrix4()
  private view = new THREE.Frustum()
  private was = new THREE.Frustum()
  constructor(pool: THREE.Mesh, mat: THREE.Material, eye: THREE.Camera) {
    const g = pool.geometry; if (!g.boundingBox) g.computeBoundingBox(); const { min, max } = g.boundingBox!, p: number[] = [], [x0, x1, z0, z1] = [min.x - 1, max.x + 1, min.z - 1, max.z + 1], high = [0, 0.003, 0.008]
    const a = g.attributes.position!; for (const y of high) for (let i = 0, n = g.index ? g.index.count : a.count; i < n; i++) { const k = g.index ? g.index.getX(i) : i; p.push(a.getX(k), a.getY(k) + y, a.getZ(k)) }
    this.sheets = high.map((y) => [[x0, z0], [x0, z1], [x1, z1], [x1, z0]].map(([x, z]) => new THREE.Vector3(x, y, z).add(pool.position)))
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), mat); this.mesh.position.copy(pool.position); this.mesh.updateMatrixWorld(); this.mesh.name = 'shown'; this.mesh.renderOrder = 0.5
    let on = false
    this.mesh.onBeforeRender = (gl, _, cam) => { if (cam !== eye || this.waits) return; const g = gl.getContext() as WebGL2RenderingContext; this.query ??= g.createQuery(); if (!this.query) return; g.beginQuery(g.ANY_SAMPLES_PASSED, this.query); on = true; this.asked.at.setFromMatrixPosition(cam.matrixWorld); this.asked.into.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse) }
    this.mesh.onAfterRender = (gl) => { if (!on) return; on = false; const g = gl.getContext() as WebGL2RenderingContext; g.endQuery(g.ANY_SAMPLES_PASSED); this.waits = true }
  }
  /** True only if the last answer said that nothing is seen, half a second has gone since one that said otherwise, the eye has not stirred since, and all of the pool that lies in its picture lay in that one too. */
  hidden(gl: THREE.WebGLRenderer, eye: THREE.PerspectiveCamera) {
    const g = gl.getContext() as WebGL2RenderingContext
    if (this.waits && this.query && g.getQueryParameter(this.query, g.QUERY_RESULT_AVAILABLE)) { this.none = !g.getQueryParameter(this.query, g.QUERY_RESULT); if (!this.none) this.seen = performance.now(); this.held.at.copy(this.asked.at); this.held.into.copy(this.asked.into); this.waits = false }
    if (!this.none || performance.now() - this.seen < 500 || eye.position.distanceTo(this.held.at) > 0.01) return false
    this.now.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse); if (this.now.equals(this.held.into)) return true
    this.view.setFromProjectionMatrix(this.now); this.was.setFromProjectionMatrix(this.held.into)
    return this.sheets.every((s) => within4(clipped(s, this.view), this.was))
  }
}
/** The part of a flat piece that lies in a view, by its four sides and the plane before the eye. */
function clipped(poly: THREE.Vector3[], view: THREE.Frustum) {
  for (const k of [0, 1, 2, 3, 5]) { const q = view.planes[k]!, out: THREE.Vector3[] = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]!, da = q.distanceToPoint(a), db = q.distanceToPoint(b); if (da >= 0) out.push(a); if (da >= 0 !== db >= 0) out.push(a.clone().lerp(b, da / (da - db))) }); poly = out }
  return poly
}
const within4 = (poly: THREE.Vector3[], view: THREE.Frustum) => poly.every((p) => [0, 1, 2, 3].every((k) => view.planes[k]!.distanceToPoint(p) >= 0))

type U = Record<string, THREE.IUniform>
const N = 256, DROPS = 10, BITS = 420, PRINTS = 40, STEP = 1 / 60
const VS = `precision highp float;in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`
/** r height, g speed, b foam. Walls send a wave back; the shape of the pool is worked out, not stored. */
const SIM = `precision highp float;in vec2 v;out vec4 o;uniform sampler2D uT;uniform vec4 uDrop[${DROPS}];uniform float uHalf,uRing;
bool dry(vec2 u){vec2 p=(u-.5)*2.*uHalf;float m=max(abs(p.x),abs(p.y));return m>uHalf||(uRing>0.&&m<uRing);}
float at(vec2 u,float h){return dry(u)?h:texture(uT,u).r;}
void main(){vec4 c=texture(uT,v);if(dry(v)){o=vec4(0.);return;}float e=1./${N}.;
float a=(at(v+vec2(e,0.),c.r)+at(v-vec2(e,0.),c.r)+at(v+vec2(0.,e),c.r)+at(v-vec2(0.,e),c.r))*.25;
c.g+=(a-c.r)*.7;c.g*=.9925;float add=0.,fo=0.;for(int i=0;i<${DROPS};i++){vec4 d=uDrop[i];if(d.w==0.)continue;float q=length(v-d.xy)/d.z,g=exp(-q*q);add+=g*d.w;fo+=g*abs(d.w);}
c.r=(c.r+c.g+add)*.9995;c.r-=(c.r-a)*.02;c.b=min(1.6,mix(c.b,(texture(uT,v+vec2(e,e)).b+texture(uT,v-vec2(e,e)).b+texture(uT,v+vec2(e,-e)).b+texture(uT,v-vec2(e,-e)).b)*.25,.12)*.984+fo*2.2);o=vec4(clamp(c.rg,-.6,.6),c.b,1.);}`

export class Water {
  /** What lies behind the surface: colour and depth, taken in the middle of the picture. */
  behind: THREE.WebGLRenderTarget
  private a: THREE.WebGLRenderTarget
  private b: THREE.WebGLRenderTarget
  private mat: THREE.RawShaderMaterial
  private quad: THREE.Mesh
  private s = new THREE.Scene()
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private queue: THREE.Vector4[] = []
  private pool: Pool | null = null
  private left = 0
  private quiet = 0
  private bits: { p: THREE.Vector3; v: THREE.Vector3; life: number; age: number; size: number; bubble: boolean }[] = []
  private bitMesh: THREE.Mesh
  private prints: THREE.Mesh
  private nextPrint = 0
  private off: () => void
  private wake = 0
  /** Seconds since the eyes came out of the water, for what still runs down them. */
  out = 99
  constructor(private e: Engine, private u: U) {
    const T = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter } as const
    this.a = new THREE.WebGLRenderTarget(N, N, T); this.b = new THREE.WebGLRenderTarget(N, N, T)
    this.behind = new THREE.WebGLRenderTarget(4, 4, { ...T, depthBuffer: true, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) })
    this.mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: SIM, depthTest: false, depthWrite: false, uniforms: { uT: { value: null }, uHalf: { value: 1 }, uRing: { value: 0 }, uDrop: { value: [...Array(DROPS)].map(() => new THREE.Vector4()) } } })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.quad = new THREE.Mesh(g, this.mat); this.quad.frustumCulled = false; this.s.add(this.quad)
    const inst = (n: number, vs: string, fs: string, o: Partial<THREE.ShaderMaterialParameters>, order: number, name: string) => {
      const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3])
      for (const k of ['aA', 'aB']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); q.setAttribute(k, a) } q.instanceCount = 0
      const m = new THREE.Mesh(q, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, uniforms: this.u, transparent: true, depthWrite: false, ...o })); m.frustumCulled = false; m.renderOrder = order; m.name = name; e.scene.add(m); return m }
    this.bitMesh = inst(BITS, DROP_VS, DROP_FS, { premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide }, 12, 'drops')
    // a wet print only takes light away
    this.prints = inst(PRINTS, PRINT_VS, PRINT_FS, { blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide }, 2, 'prints')
    ;(this.prints.geometry as THREE.InstancedBufferGeometry).instanceCount = PRINTS
    this.off = onMoment((m) => this.hear(m))
  }
  size(w: number, h: number) { this.behind.setSize(Math.max(4, w), Math.max(4, h)) }

  /** The picture under the water as it was last taken: in which drawing, how much of it, and what water has been laid over it since. */
  private copied: { n: number; cam: THREE.Camera | null; box: Box; drawn: Box[] } = { n: -1, cam: null, box: [0, 0, 0, 0], drawn: [] }
  /** How much of the bed one sees: all of it close by, and nothing past thirty metres, where the surface is a mirror and the copy is saved. */
  private near(p: THREE.Vector3) { let d = 1e9; for (const q of POOLS) d = Math.min(d, Math.hypot(Math.max(0, Math.abs(p.x - q.x) - q.half), Math.max(0, Math.abs(p.z - q.z) - q.half), Math.max(0, p.y - q.y) * 0.7)); return 1 - THREE.MathUtils.smoothstep(d, 12, 22) }
  /** One copy for all the water in a picture: what lies under a pool is its bed, never another pool. Only an eye under this very surface looks out through it and may meet other water. */
  once = true
  /** Called by three.js right before a pool's surface is drawn, when everything solid is already in the picture. */
  look = (gl: THREE.WebGLRenderer, cam: THREE.Camera, self: THREE.Mesh) => {
    const src = this.e.post.scene, u = this.u, on = gl.getRenderTarget() === src, near = on ? this.near(cam.position) : 0; u.uBehindOn.value = near; if (!near) return
    const P = (cam as THREE.PerspectiveCamera).projectionMatrix.elements, dst = this.behind
    ;(u.uProj.value as THREE.Vector4).set(1 + P[10], P[14], 1 / src.width, 1 / src.height); if (dst.width !== src.width || dst.height !== src.height) dst.setSize(src.width, src.height)
    const pr = gl.properties, fbo = (t: THREE.WebGLRenderTarget) => pr.get(t) as { __webglFramebuffer?: WebGLFramebuffer; __webglMultisampledFramebuffer?: WebGLFramebuffer }
    gl.initRenderTarget(dst); const from = fbo(src).__webglMultisampledFramebuffer ?? fbo(src).__webglFramebuffer, to = fbo(dst).__webglFramebuffer; if (!from || !to) { u.uBehindOn.value = 0; return }
    // the picture is copied once for all the water in it, and only as far as that water can bend it into view; again only for an eye under the surface, where water drawn since lies in what this one looks at
    const W = src.width, H = src.height, mine = spread(self.geometry, self.matrixWorld, cam as THREE.PerspectiveCamera, W, H), sees = mine && grown(mine, W, H), n = gl.info.render.frame; let want: Box | null = null
    if (this.copied.n !== n || this.copied.cam !== cam || !sees) { this.copied = { n, cam, box: [0, 0, 0, 0], drawn: [] }; want = [0, 0, W, H]; if (sees) { want = sees; for (const w of this.e.water) if (w.mesh !== self && w.mesh.visible) { const o = spread(w.mesh.geometry, w.mesh.matrixWorld, cam as THREE.PerspectiveCamera, W, H); if (!o) { want = [0, 0, W, H]; break } if (o.b[2] > o.b[0] && o.b[3] > o.b[1]) want = over(want, grown(o, W, H)) } } this.copied.box = want }
    else if (!within(sees, this.copied.box) || ((!this.once || cam.position.y < self.matrixWorld.elements[13]) && this.copied.drawn.some((b) => meet(b, sees)))) want = sees
    this.copied.drawn.push(mine ? mine.b : [0, 0, W, H]); if (!want || want[2] <= want[0] || want[3] <= want[1]) return
    const [x0, y0, x1, y1] = want, c = gl.getContext() as WebGL2RenderingContext, cut = c.isEnabled(c.SCISSOR_TEST); if (cut) c.disable(c.SCISSOR_TEST)
    c.bindFramebuffer(c.READ_FRAMEBUFFER, from); c.bindFramebuffer(c.DRAW_FRAMEBUFFER, to); c.blitFramebuffer(x0, y0, x1, y1, x0, y0, x1, y1, c.COLOR_BUFFER_BIT | c.DEPTH_BUFFER_BIT, c.NEAREST)
    c.bindFramebuffer(c.READ_FRAMEBUFFER, from); c.bindFramebuffer(c.DRAW_FRAMEBUFFER, from); if (cut) c.enable(c.SCISSOR_TEST)
  }

  private sprayed: { n: number; cam: THREE.Camera | null } = { n: -1, cam: null }
  /** Called right before falling water, splashes and mist are drawn, stone and pools being in the picture: copies the depth behind them, once a picture and only where they stand, so that they end softly on what they touch. Not on low, not in mirrors, and not from afar, where it cannot be seen. */
  spray = (gl: THREE.WebGLRenderer, cam: THREE.Camera) => {
    const src = this.e.post.scene, u = this.u, n = gl.info.render.frame; if (this.sprayed.n === n && this.sprayed.cam === cam) return; this.sprayed = { n, cam }; u.uSoft.value = 0
    if (this.e.tier === 'low' || gl.getRenderTarget() !== src) return
    const W = src.width, H = src.height, dst = this.behind; let want: Box | null = null, k = 0
    for (const g of SPRAY) { const d = g.boundingBox!.distanceToPoint(cam.position), near = 1 - THREE.MathUtils.smoothstep(d, 26, 38); if (!near) continue
      const s = spread(g, still, cam as THREE.PerspectiveCamera, W, H), b: Box = s ? s.b : [0, 0, W, H]; if (b[2] <= b[0] || b[3] <= b[1]) continue; want = want ? over(want, b) : b; k = Math.max(k, near) }
    if (!want) return
    const P = (cam as THREE.PerspectiveCamera).projectionMatrix.elements, pr = gl.properties, fbo = (t: THREE.WebGLRenderTarget) => pr.get(t) as { __webglFramebuffer?: WebGLFramebuffer; __webglMultisampledFramebuffer?: WebGLFramebuffer }
    if (dst.width !== W || dst.height !== H) dst.setSize(W, H); gl.initRenderTarget(dst); const from = fbo(src).__webglMultisampledFramebuffer ?? fbo(src).__webglFramebuffer, to = fbo(dst).__webglFramebuffer; if (!from || !to) return
    const [x0, y0, x1, y1] = want, c = gl.getContext() as WebGL2RenderingContext, cut = c.isEnabled(c.SCISSOR_TEST); if (cut) c.disable(c.SCISSOR_TEST)
    c.bindFramebuffer(c.READ_FRAMEBUFFER, from); c.bindFramebuffer(c.DRAW_FRAMEBUFFER, to); c.blitFramebuffer(x0, y0, x1, y1, x0, y0, x1, y1, c.DEPTH_BUFFER_BIT, c.NEAREST)
    c.bindFramebuffer(c.READ_FRAMEBUFFER, from); c.bindFramebuffer(c.DRAW_FRAMEBUFFER, from); if (cut) c.enable(c.SCISSOR_TEST)
    ;(u.uProj.value as THREE.Vector4).set(1 + P[10], P[14], 1 / W, 1 / H); (u.uSoftBox.value as THREE.Vector4).set(x0, y0, x1, y1); u.uSoft.value = k
  }

  /** Something meets the water at x, z: `r` metres wide, pushing it `h` metres. */
  drop(x: number, z: number, r: number, h: number) { const p = this.pool; if (!p || this.queue.length > 60) return; this.queue.push(new THREE.Vector4((x - p.x) / (2 * p.half) + 0.5, (z - p.z) / (2 * p.half) + 0.5, r / (2 * p.half), h)); this.quiet = 0 }

  private bit(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number, bubble = false) {
    const q = this.bits.length < BITS ? { p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, age: 0, size: 0, bubble } : this.bits.shift()!; q.p.set(x, y, z); q.v.set(vx, vy, vz); q.life = life; q.age = 0; q.size = size; q.bubble = bubble; this.bits.push(q)
  }
  private hear(m: Moment) {
    const v = this.e.visitor, b = v.body; if (!b) return; const { p } = b, R = Math.random, few = this.e.tier === 'low' ? 0.4 : 1
    if (m.k === 'splash' && !m.out) {
      const s = Math.min(1, 0.12 + m.speed / 13); this.follow(m.x, m.y, m.z); this.drop(m.x, m.z, 0.35 + 0.35 * s, -0.14 - 0.4 * s)
      for (let k = 0; k < 190 * s * few; k++) { const a = R() * 6.283, up = (1.2 + 4.6 * R() * R()) * (0.35 + s), o = (0.5 + 2.1 * R()) * (0.4 + s); this.bit(m.x + Math.cos(a) * 0.25, m.y + 0.02, m.z + Math.sin(a) * 0.25, Math.cos(a) * o + b.v.x * 0.25, up, Math.sin(a) * o + b.v.z * 0.25, 2.2, 0.006 + 0.016 * R() * R() * (0.5 + s)) }
      for (let k = 0; k < 130 * s * few; k++) this.bit(p.x + (R() - 0.5) * 0.7, m.y - 0.1 - R() * 1.2 * s, p.z + (R() - 0.5) * 0.7, (R() - 0.5) * 0.7, -2 * s * R(), (R() - 0.5) * 0.7, 3, 0.006 + 0.02 * R() * R(), true)
    } else if (m.k === 'splash') { for (let k = 0; k < 26 * few; k++) this.bit(p.x + (R() - 0.5) * 0.4, p.y + 0.4 + R() * 1.1, p.z + (R() - 0.5) * 0.4, (R() - 0.5) * 0.5, 0, (R() - 0.5) * 0.5, 1, 0.004 + 0.006 * R()) }
    else if (m.k === 'stroke') { if (m.under) for (let k = 0; k < 10 * few; k++) this.bit(p.x + (R() - 0.5) * 0.4, p.y + 1.5, p.z + (R() - 0.5) * 0.4, (R() - 0.5) * 0.3, 0.2, (R() - 0.5) * 0.3, 3, 0.005 + 0.012 * R(), true); else this.drop(p.x + Math.sin(v.yaw) * 0.5, p.z - Math.cos(v.yaw) * 0.5, 0.3, -0.05) }
    else if (m.k === 'under') { if (!m.on) this.out = 0 }
    else if (m.k === 'step') {
      if (m.depth > 0.02) { this.drop(p.x, p.z, 0.22, -0.03); for (let k = 0; k < 9 * few * Math.min(1, m.speed / 2); k++) this.bit(p.x, p.y + m.depth, p.z, b.v.x * 0.5 + (R() - 0.5), 0.8 + R() * 1.2, b.v.z * 0.5 + (R() - 0.5), 1, 0.004 + 0.007 * R()) }
      else if (v.drip > 0.03) { const g = this.prints.geometry, A = g.getAttribute('aA') as THREE.InstancedBufferAttribute, B = g.getAttribute('aB') as THREE.InstancedBufferAttribute, i = this.nextPrint++ % PRINTS, a = Math.hypot(b.v.x, b.v.z) > 0.3 ? Math.atan2(b.v.x, -b.v.z) : v.yaw, s = m.foot ? 0.11 : -0.11; A.setXYZW(i, p.x + Math.cos(a) * s, p.y + 0.006, p.z + Math.sin(a) * s, a); B.setXYZW(i, this.u.uTime.value as number, v.drip, m.foot ? 1 : -1, 0); A.needsUpdate = B.needsUpdate = true }
    }
  }
  /** Keep the moving sheet on the pool at hand; a new pool starts calm. */
  private follow(x: number, y: number, z: number) {
    let q = poolAt(x, z, y); if (!q) { let d = 26; for (const p of WIDE) { const k = Math.max(Math.abs(x - p.x), Math.abs(z - p.z)) - p.half; if (k < d) { d = k; q = p } } }
    if (q === this.pool || (q && !WIDE.includes(q))) return; this.pool = q; this.queue.length = 0
    const gl = this.e.gl, was = gl.getRenderTarget(); for (const t of [this.a, this.b]) { gl.setRenderTarget(t); gl.setClearColor(0, 0); gl.clear() } gl.setRenderTarget(was)
    if (q) { (this.u.uSimBox.value as THREE.Vector4).set(q.x, q.z, q.half, q.y); this.mat.uniforms.uHalf.value = q.half; this.mat.uniforms.uRing.value = q === POOLS[0] ? 10.5 : 0 } else (this.u.uSimBox.value as THREE.Vector4).set(0, 0, 0, -999)
  }

  update(dt: number) {
    const c = this.e.camera.position, b = this.e.visitor.body, w = poolAt(c.x, c.z, c.y), R = Math.random; this.follow(c.x, c.y, c.z); this.out += dt
    ;(this.u.uWater.value as THREE.Vector4).set(w && c.y < w.y ? 1 : 0, w?.y ?? 0, 0, 0)
    if (dt <= 0) return
    const p = this.pool
    if (p && b && b.pool === p && b.depth > 0.05) { // the body parts the water as it goes
      const s = Math.hypot(b.v.x, b.v.z); this.wake += dt; if (this.wake > 0.05 && b.wet !== 'under' && s > 0.25) { this.wake = 0; this.drop(b.p.x + (b.v.x / s) * 0.2, b.p.z + (b.v.z / s) * 0.2, 0.26, -0.012 * Math.min(2.2, s)) }
      if (b.wet === 'under' && p.y - c.y < 0.7 && s > 0.3 && R() < dt * 8) this.drop(b.p.x, b.p.z, 0.5, 0.02) }
    // water falling into the pool never lets it rest
    if (p && p === POOLS[1] && c.distanceToSquared(new THREE.Vector3(0, WELL.water, WELL.zc)) < 3600) { if (R() < dt * 40) this.drop((R() - 0.5) * 2.4, WELL.zc - p.half + 0.5 + R() * 1.6, 0.18 + 0.3 * R(), (R() - 0.6) * 0.07) }
    if (p?.id === 'basin' && Math.hypot(c.x, c.z - FALL_FOOT) < 40 && R() < dt * 60) { const u = R() * 2 - 1; this.drop(Math.sign(u) * (1.4 + Math.abs(u) * 6), FALL_FOOT + (R() - 0.5) * 0.7, 0.14 + 0.22 * R(), (R() - 0.6) * 0.05) }
    // drops and bubbles
    if (this.bits.length) {
      const A = this.bitMesh.geometry.getAttribute('aA') as THREE.InstancedBufferAttribute, B = this.bitMesh.geometry.getAttribute('aB') as THREE.InstancedBufferAttribute; let n = 0
      this.bits = this.bits.filter((q) => {
        q.age += dt; const y0 = q.p.y
        if (q.bubble) { q.v.y += (0.55 + q.size * 14 - q.v.y) * Math.min(1, dt * 5); q.v.x += (R() - 0.5) * dt * 9; q.v.z += (R() - 0.5) * dt * 9; q.v.x *= 1 - dt * 2; q.v.z *= 1 - dt * 2 } else { q.v.y -= 9.8 * dt; q.v.multiplyScalar(1 - dt * 0.35) }
        q.p.addScaledVector(q.v, dt); const w = poolAt(q.p.x, q.p.z, q.p.y)
        if (q.bubble ? !w || q.p.y > w.y : w && y0 >= w.y && q.p.y < w.y) { if (w === p && R() < 0.5) this.drop(q.p.x, q.p.z, 0.07 + q.size * 3, q.bubble ? 0.01 : -0.012 - q.size); return false }
        return q.age < q.life })
      for (const q of this.bits) { A.setXYZW(n, q.p.x, q.p.y, q.p.z, q.size); B.setXYZW(n, q.v.x, q.v.y, q.v.z, q.bubble ? 1 : 0); n++ }
      A.needsUpdate = B.needsUpdate = true; (this.bitMesh.geometry as THREE.InstancedBufferGeometry).instanceCount = n
    } this.bitMesh.visible = this.bits.length > 0
    this.prints.visible = this.nextPrint > 0
    // the sheet itself, at its own steady pace; asleep when nothing has touched it for a while
    if (!p) return; this.quiet += dt; if (this.quiet > 25) return
    this.left = Math.min(this.left + dt, 3 * STEP); const gl = this.e.gl, was = gl.getRenderTarget(), D = this.mat.uniforms.uDrop.value as THREE.Vector4[]
    while (this.left >= STEP) { this.left -= STEP; for (const d of D) { const q = this.queue.shift(); if (q) d.copy(q); else d.set(0, 0, 1, 0) } this.mat.uniforms.uT.value = this.a.texture; gl.setRenderTarget(this.b); gl.render(this.s, this.cam); [this.a, this.b] = [this.b, this.a] }
    gl.setRenderTarget(was); this.u.uSim.value = this.a.texture
  }
  dispose() { this.off(); for (const t of [this.a, this.b, this.behind]) t.dispose(); this.behind.depthTexture?.dispose(); this.mat.dispose(); this.quad.geometry.dispose(); for (const m of [this.bitMesh, this.prints]) { m.geometry.dispose(); (m.material as THREE.Material).dispose() } }
}
export const waterUniforms = (): U => ({ uWater: { value: new THREE.Vector4() }, uSim: { value: null }, uSimBox: { value: new THREE.Vector4(0, 0, 0, -999) }, uBehindOn: { value: 0 }, uBehind: { value: null }, uBehindZ: { value: null }, uProj: { value: new THREE.Vector4() }, uSoft: { value: 0 }, uSoftBox: { value: new THREE.Vector4() } })
