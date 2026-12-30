/**
 * What about a room's stone depends on its place alone is worked out once, on the graphics chip, and kept: the room is drawn flat onto the chart of its own light map (`_map`, scripts/world/light.mjs),
 * with the very lines of shaders.ts, and from then on a point of the picture reads it with one look (and asks for itself only where the chart is too coarse to say). Nothing is fetched for it. So far one such picture: where rain comes to a face (`rained`).
 * Another is one more entry in PICTURES, a sampler of that name in shaders.ts, and the look in place of the sum. It must hold nothing that moves, and nothing finer than the chart.
 */
import * as THREE from 'three'
import type { Pace } from './pace'
import type { Drawn } from './rained'
import { HEAD, STONE_FS, STONE_VS } from './shaders'

type U = Record<string, THREE.IUniform>
/** `words`: what it needs of the stone's own lines; `is`: the value, from nought to one, at place vW on a face that looks along n. */
const PICTURES = { uRained: { words: STONE_FS.match(/uniform sampler2D uMapR;[^]*?(?=float gWet;)/)![0], is: 'rained(vW,n)' } }
export type Picture = keyof typeof PICTURES
/** Faces drawn in one frame, each of them BY.length times: few enough that nobody notices. */
const FACES = 100000
/** Where in a point of the chart its faces are asked: four rows and four columns, so that a ledge a quarter of a point thin is met as well. */
const BY = [[-0.375, -0.125], [0.125, -0.375], [0.375, 0.125], [-0.125, 0.375]]
/** Points of the chart filled in one frame, in whole rows, for the same reason. */
const POINTS = 400000

const FLAT_WALLS = STONE_VS.replace('#define MAPPED 0', '#define MAPPED 1').replace(/gl_Position=projectionMatrix[^;]*;/, 'gl_Position=vec4((vLit+uBy)*2.-1.,0.,1.);gl_PointSize=1.;').replace('void main(', 'uniform vec2 uBy;void main('), FLAT_PILLAR = FLAT_WALLS.replace('#define STANDS 0', '#define STANDS 1')
const flat = (p: Picture) => `${HEAD}in vec3 vW;in vec3 vN;out vec4 o;\n${PICTURES[p].words}\nvoid main(){vec3 n=normalize(vN);float k=${PICTURES[p].is};o=vec4(k,1.-k,0.,1.);}`
/**
 * Drawn with the greater of two values kept, a point of the chart knows the most and the least that any face in it answers, however thin the face. Where it or a neighbour is of two minds it becomes a half: there the
 * stone's program asks for itself. Where no stone lies on the chart the nearest that does goes on, or an edge would show as a line.
 */
const FILL = `${HEAD}uniform sampler2D uT;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(uT,0)-1;vec2 q=vec2(0.);for(int r=0;r<4&&(r<2||q.r+q.g<.5);r++)for(int y=-r;y<=r;y++)for(int x=-r;x<=r;x++)if(max(abs(x),abs(y))==r)q=max(q,texelFetch(uT,clamp(p+ivec2(x,y),ivec2(0),m),0).rg);o=vec4(q.r+q.g>1.02?.5:q.r,0.,0.,1.);}`
const raw = (vertexShader: string, fragmentShader: string, uniforms: U, more: THREE.ShaderMaterialParameters = {}) => new THREE.RawShaderMaterial({ vertexShader, fragmentShader, uniforms, glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.NoBlending, ...more })
const MOST: THREE.ShaderMaterialParameters = { blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }

/** For a room that no rain reaches, and until its own picture is there: nought everywhere. */
export const NOWHERE = Object.assign(new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat), { needsUpdate: true })
/** For a room rain does reach, while its picture is not drawn yet: of two minds everywhere, so that every point of the stone asks for itself. The same picture, only dearer. */
export const ASKS = Object.assign(new THREE.DataTexture(new Uint8Array([128]), 1, 1, THREE.RedFormat), { needsUpdate: true })
/** A stone of the room: its corners, its faces in pieces that lie on the chip already, and what its program asks for. */
export interface Stone { corners: THREE.BufferGeometry; pieces: THREE.BufferGeometry[]; u: U }

export class Charted {
  private to: THREE.WebGLRenderTarget
  private cam = new THREE.Camera()
  private again = false
  private busy: Promise<void> | null = null
  constructor(private p: Picture, private at: THREE.IUniform, private wide: number, private high: number, private stones: Stone[]) {
    this.to = new THREE.WebGLRenderTarget(wide, high, { format: THREE.RedFormat, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
  }
  /** Its room was off the chip, or away, when what it is made of changed: to be drawn again before it is seen. */
  stale = false
  get working() { return !!this.busy }
  /** What it was made of has changed, or it was never drawn. In dry weather nobody reads it, and it is drawn when rain comes; till then the stone asks for itself. */
  spoil(dry: boolean) { if (this.whole) return; this.stale = true; if (dry) this.ask() }
  ask() { this.at.value = ASKS }
  /** It came with the museum: nothing is drawn, now or later. Handed to the chip some rows in a picture. */
  whole = false
  async take(gl: THREE.WebGLRenderer, d: Drawn, step: Pace, dead: () => boolean) {
    if (d.w !== this.wide || d.h !== this.high) throw new Error('the chart is of another size')
    const g = gl.getContext() as WebGL2RenderingContext, t = new THREE.DataTexture(null, d.w, d.h, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.source.dataReady = false; t.needsUpdate = true; try { gl.initTexture(t) } finally { t.source.dataReady = true } const on = (gl.properties.get(t) as { __webglTexture: WebGLTexture }).__webglTexture, rows = Math.max(1, Math.floor(1e6 / d.w))
    for (let y = 0; y < d.h; y += rows) { await step(true); if (dead()) return t.dispose(); const n = Math.min(rows, d.h - y); gl.state.bindTexture(g.TEXTURE_2D, on); gl.state.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); gl.state.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.state.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texSubImage2D(g.TEXTURE_2D, 0, 0, y, d.w, n, g.RED, g.UNSIGNED_BYTE, d.points, y * d.w) }
    this.whole = true; this.stale = false; this.at.value = t
  }
  /** Bytes on the graphics chip. */
  get bytes() { return this.wide * this.high }
  /** Draws it, a piece in a frame; the picture that is there stays, and gives way to the new one row by row once every face is drawn. Asked for while it is at work it does it once more afterwards. */
  draw(gl: THREE.WebGLRenderer, step: Pace, dead: () => boolean): Promise<void> {
    if (this.busy) { this.again = true; return this.busy }
    return (this.busy = (async () => { do { this.again = false; await this.once(gl, step, dead) } while (this.again && !dead()) })().finally(() => { this.busy = null }))
  }
  /** One for all rooms and kept: a chip makes a program ready when it first draws with it, which can take longer than a frame. */
  private static fill = raw(`${HEAD}in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}`, FILL, { uT: { value: null } })
  /** Every corner as a point, beside the faces: a moulding thinner than a point of the chart would else be left out. Kept, and never disposed of: that would take the corners themselves off the chip. */
  private dots = new Map<THREE.BufferGeometry, THREE.BufferGeometry>()
  private points(of: THREE.BufferGeometry) {
    const had = this.dots.get(of); if (had) return had; const many = (of as THREE.InstancedBufferGeometry).isInstancedBufferGeometry, g = many ? new THREE.InstancedBufferGeometry() : new THREE.BufferGeometry()
    for (const [k, a] of Object.entries(of.attributes)) g.setAttribute(k, a); if (many) (g as THREE.InstancedBufferGeometry).instanceCount = (of as THREE.InstancedBufferGeometry).instanceCount; this.dots.set(of, g); return g
  }
  private async once(gl: THREE.WebGLRenderer, step: Pace, dead: () => boolean) {
    const rough = new THREE.WebGLRenderTarget(this.wide, this.high, { format: THREE.RGFormat, depthBuffer: false, generateMipmaps: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), made: { dispose(): void }[] = [rough], jobs: THREE.Object3D[][] = []
    const add = (o: THREE.Object3D) => { o.frustumCulled = false; return o }, dots: THREE.Object3D[] = []
    for (const s of this.stones) {
      const [m, ...ms] = [[0, 0], ...BY].map(([x, y]) => raw('uAt' in s.u ? FLAT_PILLAR : FLAT_WALLS, flat(this.p), { ...s.u, uBy: { value: new THREE.Vector2(x / this.wide, y / this.high) } }, MOST)); made.push(m, ...ms)
      dots.push(add(new THREE.Points(this.points(s.corners), m)))
      let n = Infinity; for (const q of s.pieces) { const f = ((q.index?.count ?? 0) / 3) * ((q as THREE.InstancedBufferGeometry).isInstancedBufferGeometry ? (q as THREE.InstancedBufferGeometry).instanceCount : 1); if (n + f > FACES) { jobs.push([]); n = 0 } jobs[jobs.length - 1].push(...ms.map((w) => add(new THREE.Mesh(q, w)))); n += f }
    }
    const { fill } = Charted, sheet = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), last = add(new THREE.Mesh(sheet, fill)); made.push(sheet); const from = fill.uniforms.uT
    const paint = (list: THREE.Object3D[], to: THREE.WebGLRenderTarget, clean: boolean) => { const sc = new THREE.Scene(), auto = gl.autoClear, was = gl.getRenderTarget(); sc.add(...list); gl.autoClear = false; gl.setRenderTarget(to); if (clean) { const c = gl.getClearColor(new THREE.Color()), a = gl.getClearAlpha(); gl.setClearColor(0, 0); gl.clear(true, false, false); gl.setClearColor(c, a) } gl.render(sc, this.cam); gl.setRenderTarget(was); gl.autoClear = auto }
    try {
      { const sc = new THREE.Scene(); sc.add(...dots, ...jobs.flat(), last); await gl.compileAsync(sc, this.cam); sc.clear() }
      for (const [i, l] of [dots, ...jobs].entries()) { await step(true); if (dead()) return; paint(l, rough, i === 0) }
      const rows = Math.max(1, Math.ceil(POINTS / this.wide)); this.to.scissorTest = true
      for (let y = 0; y < this.high; y += rows) { await step(true); if (dead()) return; this.to.scissor.set(0, y, this.wide, Math.min(rows, this.high - y)); from.value = rough.texture; paint([last], this.to, false); from.value = null }
      this.at.value = this.to.texture
    } finally { for (const m of made) m.dispose() }
  }
  dispose() { this.to.dispose() }
}
