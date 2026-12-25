/**
 * The photograph. While walking, bounced light comes from the offline trace stored in the stone; for a still picture the
 * same view is traced live: every pixel sends rays into the palace itself (a bounding-volume tree of every wall, pillar and
 * sculpture nearby) for the light that reaches it, for what polished stone reflects, and towards the real width of the sun.
 * One noisy frame is averaged with the next until it is clean.
 */
import * as THREE from 'three'
import { HEAD, IN_NAVE, LIGHT } from './shaders'
import { BVHShaderGLSL } from 'three-mesh-bvh'
import { SHEETS, type Grown, type Sheet } from './tree'

const RT_GLSL = /* glsl */ `
precision highp isampler2D;precision highp usampler2D;
${BVHShaderGLSL.common_functions}
${BVHShaderGLSL.bvh_struct_definitions}
${BVHShaderGLSL.bvh_ray_functions}
uniform BVH bvh;uniform sampler2D uPos;uniform sampler2D uNor;uniform vec3 uEye;uniform int uKind;out vec4 o;uniform sampler2D uRad;uniform vec3 uAlb[14];uniform float uFrame;const vec3 LUMA=vec3(.2126,.7152,.0722);
vec4 rnd4(float k){vec2 p=gl_FragCoord.xy;vec4 h=fract(sin(vec4(dot(p,vec2(12.9898,78.233)),dot(p,vec2(39.346,11.135)),dot(p,vec2(73.156,52.235)),dot(p,vec2(27.619,57.583)))+k*7.13)*43758.5453);return fract(h+(uFrame+k*37.)*vec4(.7548776662,.5698402910,.6180339887,.4142135624));}
vec3 around(vec3 n,vec2 u){float a=6.2831853*u.x,z=u.y*2.-1.,r=sqrt(max(0.,1.-z*z));return normalize(n*1.001+vec3(r*cos(a),r*sin(a),z));}
/** uKind 0: light arriving; 1: light mirrored; 2: how much of the sun is seen. One tree walk in the whole program. */
void main(){vec4 G=texelFetch(uPos,ivec2(gl_FragCoord.xy),0);o=vec4(0.);if(G.w<.5)return;
vec3 gN=normalize(texelFetch(uNor,ivec2(gl_FragCoord.xy),0).xyz),V=normalize(uEye-G.xyz);float rough=texelFetch(uNor,ivec2(gl_FragCoord.xy),0).w;
bool ev=uW.y>.5;vec3 S=ev?SUN_G:SUN_D,d;float lod=3.;vec4 u=rnd4(float(uKind)+1.);
if(uKind==0)d=around(gN,u.xy);
else if(uKind==1){if(rough>.75)return;vec3 Q=reflect(-V,gN);d=normalize(Q+around(vec3(0.),u.xy)*rough*rough*sqrt(u.z)*.9);if(dot(d,gN)<.01)d=reflect(d,gN);lod=1.;}
else{if(dot(gN,S)<=0.)return;d=normalize(S+(u.xyz-.5)*.0105);}
uvec4 i=uvec4(0u);vec3 n=vec3(0.),b=vec3(0.);float s=1.,t=0.;bool hit=bvhIntersectFirstHit(bvh,G.xyz+gN*(.012+.0004*length(uEye-G.xyz)),d,i,n,b,s,t);
if(uKind==2){o=vec4(hit?0.:1.);return;}
vec3 c;if(!hit)c=skyAt(vec3(d.x,abs(d.y),d.z),lod)*(d.y<0.?.45:1.);
else{vec4 r=textureSampleBarycoord(uRad,b,i.xyz);vec3 A=uAlb[int(texelFetch1D(uRad,i.x).a+.5)],q=G.xyz+d*t;n=dot(n,d)>0.?-n:n;c=mix(vec3(dot(r.rgb,LUMA)),r.rgb,.62);A=mix(vec3(dot(A,LUMA)),A,.62); // as in the walking view: worn stone is paler than its texture's average
if(ev){if(q.x<35.5)c+=A*uGoldCol*shadowOf(uMapG,uShG,q,n,SUN_G)*max(dot(n,SUN_G),0.);}else c+=A*uSunCol*shadowOf(uMapD,uShD,q,n,SUN_D)*max(dot(n,SUN_D),0.);}
o=vec4(min(c,vec3(24.)),1.);}
`

export interface Traceable { geometry: THREE.BufferGeometry; matrix: THREE.Matrix4; /** light leaving each vertex, and its stone */ radiance: (i: number, out: number[]) => void }

/** Done by a helper, so that the page stays alive; here only if there is no helper. */
async function grown(pos: Float32Array, idx: Uint32Array, rad: Float32Array, signal?: AbortSignal): Promise<Grown & { here: boolean }> {
  let w: Worker | null = null
  try {
    const helper = (w = new Worker(new URL('./helper.worker.ts', import.meta.url), { type: 'module', name: 'tree' }))
    const tree = await new Promise<Grown | null>((ok, no) => {
      signal?.addEventListener('abort', () => no(new Error('cancelled')), { once: true }); if (signal?.aborted) return no(new Error('cancelled'))
      helper.onmessage = ({ data }: MessageEvent<{ tree?: Grown; lost?: string }>) => { if (!data.tree) console.warn('[stone] the tree is grown here:', data.lost); ok(data.tree ?? null) }; helper.onerror = (e) => { console.warn('[stone] no helper for the tree:', e.message); ok(null) }
      helper.postMessage({ pos, idx, rad }) // copies: if the helper does not come up they are needed here
    })
    if (tree) return { ...tree, here: false }
  } catch (e) { if (signal?.aborted) throw e } finally { w?.terminate() }
  return { ...(await import('./tree')).grow(pos, idx, rad), here: true }
}
/** Everything rays can hit, in one tree. Yields between steps so the page stays alive. `lap` hears how long each step took. */
export async function buildTree(parts: Traceable[], albedo: number[][], signal?: AbortSignal, lap: (what: string, ms?: number) => void = () => {}) {
  let nv = 0, ni = 0; for (const p of parts) { nv += p.geometry.getAttribute('position').count; ni += p.geometry.index?.count ?? p.geometry.getAttribute('position').count }
  const pos = new Float32Array(nv * 3), rad = new Float32Array(nv * 4), idx = new Uint32Array(ni), v = new THREE.Vector3(), out = [0, 0, 0, 0]; let a = 0, b = 0, t = performance.now()
  const rest = async () => { await new Promise((r) => setTimeout(r, 0)); if (signal?.aborted) throw new Error('cancelled'); t = performance.now() }
  for (const p of parts) {
    const P = p.geometry.getAttribute('position'), I = p.geometry.index
    for (let i = 0; i < P.count; i++) { if (!(i & 4095) && performance.now() - t > 30) await rest(); v.fromBufferAttribute(P, i).applyMatrix4(p.matrix); pos.set([v.x, v.y, v.z], (a + i) * 3); p.radiance(i, out); rad.set(out, (a + i) * 4) }
    for (let i = 0, n = I ? I.count : P.count; i < n; i++) { if (!(i & 65535) && performance.now() - t > 30) await rest(); idx[b + i] = (I ? I.getX(i) : i) + a }
    a += P.count; b += I?.count ?? P.count
  }
  lap('gather'); const g = await grown(pos, idx, rad, signal); lap(g.here ? 'tree, here' : 'tree'); lap('of it growing', g.grow); lap('of it packing', g.pack)
  const texture = (s: Sheet) => { const x = new THREE.DataTexture(s.data as never, s.w, s.h, s.format as THREE.PixelFormat, s.type as THREE.TextureDataType); x.internalFormat = s.inside as THREE.PixelFormatGPU | null; x.minFilter = x.magFilter = THREE.NearestFilter; x.generateMipmaps = false; x.needsUpdate = true; return x }
  const all = SHEETS.map((k) => texture(g[k])), [index, position, bvhBounds, bvhContents, uRad] = all
  return { uniforms: { bvh: { value: { index, position, bvhBounds, bvhContents } }, uRad: { value: uRad }, uAlb: { value: [...Array(14)].map((_, i) => new THREE.Vector3(...(albedo[i] ?? [0.4, 0.33, 0.27]))) }, uFrame: { value: 0 } }, textures: all, bytes: SHEETS.reduce((n, k) => n + g[k].data.byteLength, 0), triangles: ni / 3, dispose: () => all.forEach((x) => x.dispose()) }
}

const VS = `precision highp float;in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`
/** Running average of frames, in full floating point. */
export class Average {
  n = 0
  private a: THREE.WebGLRenderTarget
  private b: THREE.WebGLRenderTarget
  private m: THREE.RawShaderMaterial
  private s = new THREE.Scene()
  private c = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  constructor(private gl: THREE.WebGLRenderer, w: number, h: number) {
    const o = { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false } as const
    this.a = new THREE.WebGLRenderTarget(w, h, o); this.b = new THREE.WebGLRenderTarget(w, h, o)
    this.m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: `precision highp float;in vec2 v;out vec4 o;uniform sampler2D uT;uniform sampler2D uP;uniform float uK;void main(){vec3 c=texture(uT,v).rgb;if(any(isnan(c))||any(isinf(c)))c=vec3(0.);o=vec4(mix(texture(uP,v).rgb,min(c,vec3(24.)),uK),1.);}`, depthTest: false, depthWrite: false, uniforms: { uT: { value: null }, uP: { value: null }, uK: { value: 1 } } })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const q = new THREE.Mesh(g, this.m); q.frustumCulled = false; this.s.add(q)
  }
  add(t: THREE.Texture) { const u = this.m.uniforms; u.uT.value = t; u.uP.value = this.a.texture; u.uK.value = 1 / ++this.n; this.gl.setRenderTarget(this.b); this.gl.render(this.s, this.c); [this.a, this.b] = [this.b, this.a]; return this.a.texture }
  dispose() { this.a.dispose(); this.b.dispose(); this.m.dispose() }
}

/** What the rays start from: where each pixel is, which way its surface faces, and how polished it is. */
const FACTS = (fs: string) => `layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;void main(){vec3 n=normalize(vN);if(dot(n,cameraPosition-vW)<0.)n=-n;o0=vec4(vW,1.);o1=vec4(n,${fs});}`
const DROP = `precision highp float;precision highp int;`
export const STONE_FACTS = `${DROP}in vec3 vW;in vec3 vN;flat in int vM;uniform vec3 cameraPosition;bool inNave(vec3 w){return ${IN_NAVE};}${FACTS('vM==3||vM==5||vM==8||vM==4&&abs(vN.y)>.7&&inNave(vW)?.12:vM==9?.25:vM==4?.35:.9')}`
export const PIECE_FACTS = `${DROP}in vec3 vW;in vec3 vN;uniform vec3 cameraPosition;${FACTS('.9')}`

/**
 * Smooths the light alone, never the stone: a neighbour counts only if it lies in the same plane and faces the same way, so
 * light does not cross a carved edge, and the texture is multiplied in afterwards at full sharpness.
 */
const SMOOTH = `precision highp float;precision highp int;out vec4 o;uniform sampler2D uT;uniform sampler2D uPos;uniform sampler2D uNor;uniform vec3 uEye;uniform int uStep;uniform float uRough;
void main(){ivec2 p=ivec2(gl_FragCoord.xy),hi=textureSize(uT,0)-1;vec4 c=texelFetch(uT,p,0),G=texelFetch(uPos,p,0),N=texelFetch(uNor,p,0);o=c;if(G.w<.5||N.w<uRough)return;
float far=length(uEye-G.xyz),k=1./(.004+.0025*far);vec3 s=vec3(0.);float sw=0.;
for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ivec2 q=clamp(p+ivec2(x,y)*uStep,ivec2(0),hi);vec4 g=texelFetch(uPos,q,0);if(g.w<.5)continue;vec3 n=texelFetch(uNor,q,0).xyz,d=g.xyz-G.xyz;
float w=exp(-float(x*x+y*y)*.28-abs(dot(d,N.xyz))*k)*pow(max(dot(n,N.xyz),0.),48.);s+=texelFetch(uT,q,0).rgb*w;sw+=w;}
o=vec4(s/max(sw,1e-4),1.);}`

/** Three small targets the stone looks its light up in, filled in strips so the graphics driver is never kept waiting. */
export class Rays {
  facts: THREE.WebGLRenderTarget
  out: THREE.WebGLRenderTarget[] = []
  material: THREE.RawShaderMaterial
  scene = new THREE.Scene()
  private quad: THREE.Mesh
  private soft: THREE.RawShaderMaterial
  private spare: THREE.WebGLRenderTarget
  cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  constructor(public w: number, public h: number, uniforms: Record<string, THREE.IUniform>) {
    const o = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter } as const
    this.facts = new THREE.WebGLRenderTarget(w, h, { ...o, type: THREE.FloatType, count: 2 })
    for (let i = 0; i < 3; i++) this.out.push(new THREE.WebGLRenderTarget(w, h, { ...o, type: THREE.HalfFloatType, depthBuffer: false }))
    this.material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: `${HEAD}${LIGHT}${RT_GLSL}`, depthTest: false, depthWrite: false, uniforms: { ...uniforms, uPos: { value: this.facts.textures[0] }, uNor: { value: this.facts.textures[1] }, uEye: { value: new THREE.Vector3() }, uKind: { value: 0 } } })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const q = this.quad = new THREE.Mesh(g, this.material); q.frustumCulled = false; this.scene.add(q)
    this.spare = new THREE.WebGLRenderTarget(w, h, { ...o, type: THREE.HalfFloatType, depthBuffer: false })
    this.soft = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: SMOOTH, depthTest: false, depthWrite: false, uniforms: { uT: { value: null }, uPos: { value: this.facts.textures[0] }, uNor: { value: this.facts.textures[1] }, uEye: this.material.uniforms.uEye, uStep: { value: 1 }, uRough: { value: 0 } } })
  }
  /** Two passes, there and back. Arriving light is smoothed everywhere, mirrored light only on rougher stone. `pieces` draws into a target a strip at a time. */
  async smooth(gl: THREE.WebGLRenderer, kind: 0 | 1, pieces: (to: THREE.WebGLRenderTarget, draw: () => void) => Promise<void>) {
    const u = this.soft.uniforms, t = this.out[kind]; u.uRough.value = kind ? 0.2 : 0; this.quad.material = this.soft
    for (const [from, to, step] of [[t, this.spare, 1], [this.spare, t, 3]] as const) { u.uT.value = from.texture; u.uStep.value = step; await pieces(to, () => gl.render(this.scene, this.cam)) }
    this.quad.material = this.material
  }
  dispose() { this.spare.dispose(); this.soft.dispose(); this.facts.dispose(); this.out.forEach((t) => t.dispose()); this.material.dispose() }
}
