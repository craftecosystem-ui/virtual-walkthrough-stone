/**
 * The photograph. While walking, bounced light comes from the offline trace stored in the stone; for a still picture the
 * same view is traced live: every pixel sends rays into the palace itself (a bounding-volume tree of every wall, pillar and
 * sculpture nearby) for the light that reaches it, for what polished stone reflects, and towards the real width of the sun.
 * One noisy frame is averaged with the next until it is clean.
 */
import * as THREE from 'three'
import { overcast } from '../sutradhar/light'
import { SKY_OVER } from './clouds'
import { GLINT_GLSL, GLINTS, glints, lookOf } from './glints'
import { HEAD, IN_NAVE, LIGHT } from './shaders'
import { BVHShaderGLSL } from 'three-mesh-bvh'
import { SHEETS, type Grown, type Sheet, type Way } from './tree'
import type { ZoneId } from '../world/plan'

const RT_GLSL = /* glsl */ `
precision highp isampler2D;precision highp usampler2D;
${BVHShaderGLSL.common_functions}
${BVHShaderGLSL.bvh_struct_definitions}
${BVHShaderGLSL.bvh_ray_functions}
uniform BVH bvh;uniform sampler2D uPos;uniform sampler2D uNor;uniform vec3 uEye;uniform int uKind;out vec4 o;uniform sampler2D uRad;uniform vec3 uAlb[14];uniform float uFrame;const vec3 LUMA=vec3(.2126,.7152,.0722),EYES=vec3(.3,.55,.15);
vec4 rnd4(float k){vec2 p=gl_FragCoord.xy;vec4 h=fract(sin(vec4(dot(p,vec2(12.9898,78.233)),dot(p,vec2(39.346,11.135)),dot(p,vec2(73.156,52.235)),dot(p,vec2(27.619,57.583)))+k*7.13)*43758.5453);return fract(h+(uFrame+k*37.)*vec4(.7548776662,.5698402910,.6180339887,.4142135624));}
vec3 around(vec3 n,vec2 u){float a=6.2831853*u.x,z=u.y*2.-1.,r=sqrt(max(0.,1.-z*z));return normalize(n*1.001+vec3(r*cos(a),r*sin(a),z));}
/** The walking view's shade in hollows (post.ts, AO), by the same measure, from where each point of the picture stands: the lamps' light comes from a map that knows nothing of carving finer than its points. */
uniform float uTall;vec3 stand(ivec2 q,ivec2 hi,vec3 p){vec4 g=texelFetch(uPos,clamp(q,ivec2(0),hi),0);return g.w<.5?vec3(1e4):g.xyz-p;}
float dusk(vec3 p,vec3 gN,vec3 V,float turn){ivec2 c=ivec2(gl_FragCoord.xy),hi=textureSize(uPos,0)-1;float far=length(uEye-p);if(far>45.)return 1.;
vec3 l=-stand(c-ivec2(1,0),hi,p),r=stand(c+ivec2(1,0),hi,p),b=-stand(c-ivec2(0,1),hi,p),t=stand(c+ivec2(0,1),hi,p),n=cross(dot(l,l)<dot(r,r)?l:r,dot(b,b)<dot(t,t)?b:t);n=dot(n,n)>1e-14?normalize(n):gN;if(dot(n,V)<0.)n=-n;
float s=0.,px=min(.55*uTall/far,.18)*float(hi.y+1);for(int i=0;i<12;i++){float f=(float(i)+.5+.9*(fract(turn*7.)-.5))/12.,g=turn*6.2831853+float(i)*2.39996;vec3 d=stand(c+ivec2(round(vec2(cos(g),sin(g))*f*px)),hi,p);float d2=dot(d,d);s+=max(0.,dot(d,n)-.012-far*.0012)/(d2+.02)*(1.-smoothstep(0.,.484,d2));}
return pow(clamp(1.-s*.115,0.,1.),1.35);}
${GLINT_GLSL}
/** The colour a stone has in the walking view (STONE_FS): the rock face, marble and inlay are drawn greyer than the average of their scans, sandstone and the rest as they are. */
vec3 worn(vec3 A,int m){return m==0?mix(vec3(dot(A,EYES)),A,.68):m==3||m==8?mix(vec3(dot(A,EYES)),A,.38)*vec3(1.02,1.,.965):A;}
/** uKind 0: light arriving; 1: light mirrored; 2: how much of the sun is seen. One tree walk in the whole program. */
void main(){vec4 G=texelFetch(uPos,ivec2(gl_FragCoord.xy),0);o=vec4(0.);if(G.w<.5)return;
vec3 gN=normalize(texelFetch(uNor,ivec2(gl_FragCoord.xy),0).xyz),V=normalize(uEye-G.xyz);float rough=texelFetch(uNor,ivec2(gl_FragCoord.xy),0).w;
bool ev=uW.y>.5;vec3 S=ev?SUN_G:SUN_D,d,O=G.xyz+gN*(.012+.0004*length(uEye-G.xyz));float lod=3.,counts=1.;vec4 u=rnd4(float(uKind)+1.);
if(uKind==0)d=around(gN,u.xy);
else if(uKind==1){if(rough>.75)return;vec3 Q=reflect(-V,gN);d=normalize(Q+around(vec3(0.),u.xy)*rough*rough*sqrt(u.z)*.9);if(dot(d,gN)<.01)d=reflect(d,gN);lod=1.;
float R=rough*rough*.9;if(dot(Q,gN)>R+.02){counts=glint(O,Q,R,u,(int(uFrame)+int(gl_FragCoord.x)+int(gl_FragCoord.y))%2==0,d);if(counts<=0.){o=vec4(0.,0.,0.,1.);return;}}}
else{if(dot(gN,S)<=0.)return;d=normalize(S+(u.xyz-.5)*.0105);}
uvec4 i=uvec4(0u);vec3 n=vec3(0.),b=vec3(0.);float s=1.,t=0.;bool hit=bvhIntersectFirstHit(bvh,O,d,i,n,b,s,t);
if(uKind==2){o=vec4(hit?0.:1.);return;}
vec3 c;if(!hit)c=skyAt(vec3(d.x,abs(d.y),d.z),lod)*(d.y<0.?.45:1.);
else{vec4 r=textureSampleBarycoord(uRad,b,i.xyz);int m=int(texelFetch1D(uRad,i.x).a+.25);vec3 A,q=G.xyz+d*t;n=dot(n,d)>0.?-n:n;A=uAlb[m];
// light that has gone from wall to wall is less red than the stones it met, as in the walking view. But a stone that is looked at in a mirror has the colour it has beside the mirror: only the light on it is greyed, not the stone
if(uKind==1){c=r.rgb/A;A=worn(A,m);c=A*mix(vec3(dot(c,EYES)),c,.62);}else{c=mix(vec3(dot(r.rgb,LUMA)),r.rgb,.62);A=mix(vec3(dot(A,LUMA)),A,.62);}
if(ev){if(q.x<35.5)c+=A*uGoldCol*shadowOf(uMapG,uShG,q,n,SUN_G)*max(dot(n,SUN_G),0.);}else c+=A*uSunCol*shadowOf(uMapD,uShD,q,n,SUN_D)*max(dot(n,SUN_D),0.);
// what is mirrored is seen with the light its lamps give it, as in the walking view's mirror; of the light that arrives the lamps' part comes from the light map, and would count twice here
if(uKind==1){float w=2.*dot(b,fract(vec3(texelFetch1D(uRad,i.x).a,texelFetch1D(uRad,i.y).a,texelFetch1D(uRad,i.z).a)));c+=A*w*w*1.6*mix(vec3(dot(uLampCol,vec3(.3,.55,.15))),uLampCol,.46)*.96;}}
o=vec4(min(c*counts,vec3(24.)),uKind==0?dusk(G.xyz,gN,V,u.z):1.);} // the fourth, for arriving light: what the hollows leave of the lamps' light

`

export interface Traceable { geometry: THREE.BufferGeometry; /** only these faces of it, in stretches of its corners' numbers; without: all */ faces?: ArrayLike<number>[]; matrix: THREE.Matrix4; /** light leaving each vertex; the fourth: its stone, and half the root of its lamplight behind the point (`told`) */ radiance: (i: number, out: number[]) => void }

/** One number of every corner, read straight from the list it lies in, as getX and its like give it: the walls have millions. */
export function numbers(a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, k: number): (i: number) => number {
  const i = a as THREE.InterleavedBufferAttribute, own = !i.isInterleavedBufferAttribute, l = (own ? a.array : i.data.array) as unknown as ArrayLike<number> & ArrayBufferView, step = own ? a.itemSize : i.data.stride, at = (own ? 0 : i.offset) + k
  if (!a.normalized || l instanceof Float32Array) return (n) => l[n * step + at]!
  const most = l instanceof Int8Array ? 127 : l instanceof Uint8Array || l instanceof Uint8ClampedArray ? 255 : l instanceof Int16Array ? 32767 : l instanceof Uint16Array ? 65535 : 0
  if (!most) { const get = [a.getX, a.getY, a.getZ, a.getW][k]!; return (n) => get.call(a, n) }
  return most === 127 || most === 32767 ? (n) => Math.max(l[n * step + at]! / most, -1) : (n) => l[n * step + at]! / most
}
/** The fourth number of a corner: which stone it is, and what the lamps give it as the stone keeps it, from nought to one. */
export const told = (stone: number, lamp: number) => stone + 0.5 * Math.min(1, Math.max(0, lamp))
/**
 * Pillars are drawn carved, but only the plain ones that stand in for them know their light. Gives every corner of a carved pillar the light of the plain corners on the same side of the same pillar, between the next below and the next above.
 * `n` plain corners, `at` where each stands, `light` theirs, `feet` the middle of every pillar. Asked for with the pillar's number and a place.
 */
export function lent(n: number, at: (i: number) => readonly [number, number, number], light: (i: number, out: number[]) => void, feet: readonly (readonly [number, number])[], SIDES = 16) {
  const side = (x: number, z: number) => Math.min(SIDES - 1, Math.floor((Math.atan2(z, x) / (2 * Math.PI) + 0.5) * SIDES)), of = feet.map(() => Array.from({ length: SIDES + 1 }, () => [] as [number, number][]))
  for (let i = 0; i < n; i++) { const [x, y, z] = at(i); let k = 0, most = Infinity; for (let f = 0; f < feet.length; f++) { const d = (x - feet[f]![0]) ** 2 + (z - feet[f]![1]) ** 2; if (d < most) { most = d; k = f } } const l = of[k]!; l[side(x - feet[k]![0], z - feet[k]![1])]!.push([y, i]); l[SIDES]!.push([y, i]) }
  for (const l of of) for (const s of l) s.sort((p, q) => p[0] - q[0])
  const p = [0, 0, 0, 0], q = [0, 0, 0, 0]
  return (k: number, x: number, y: number, z: number, out: number[]) => {
    const l = of[k]!, own = l[side(x - feet[k]![0], z - feet[k]![1])]!, s = own.length ? own : l[SIDES]!; if (!s.length) return void out.fill(0)
    let a = 0, b = s.length; while (a < b) { const m = (a + b) >> 1; if (s[m]![0] < y) a = m + 1; else b = m }
    const lo = s[Math.max(0, a - 1)]!, hi = s[Math.min(s.length - 1, a)]!, u = hi[0] > lo[0] ? Math.min(1, Math.max(0, (y - lo[0]) / (hi[0] - lo[0]))) : 0; light(lo[1], p); light(hi[1], q)
    for (let c = 0; c < 3; c++) out[c] = p[c]! + (q[c]! - p[c]!) * u; const f = p[3]! % 1; out[3] = Math.floor(p[3]!) + f + ((q[3]! % 1) - f) * u
  }
}
type Walls = { pos: Float32Array; idx: Uint32Array; rad: Float32Array }
/** Done by a helper, so that the page stays alive. The walls are handed over, not copied: they are hundreds of megabytes. Null if there is no helper; then the page has to gather them again. */
async function grown(walls: Walls, way: Way, said: (k: number) => void, signal?: AbortSignal): Promise<Grown | null> {
  let w: Worker | null = null
  try {
    const helper = (w = new Worker(new URL('./helper.worker.ts', import.meta.url), { type: 'module', name: 'tree' }))
    return await new Promise<Grown | null>((ok, no) => {
      signal?.addEventListener('abort', () => no(new Error('cancelled')), { once: true }); if (signal?.aborted) return no(new Error('cancelled'))
      helper.onmessage = ({ data }: MessageEvent<{ tree?: Grown; lost?: string; k?: number | 'lost' }>) => { if (typeof data.k === 'number') return said(data.k); if (!data.tree) console.warn('[stone] the tree is grown here:', data.lost); ok(data.tree ?? null) }; helper.onerror = (e) => { console.warn('[stone] no helper for the tree:', e.message); ok(null) }
      helper.postMessage({ ...walls, way }, [walls.pos.buffer, walls.idx.buffer, walls.rad.buffer])
    })
  } catch (e) { if (signal?.aborted) throw e; return null } finally { w?.terminate() }
}
/** Every wall in one list, a little at a time so that the page stays alive. */
export async function gather(parts: Traceable[], signal?: AbortSignal, said: (k: number) => void = () => {}): Promise<Walls> {
  let t = performance.now(), nv = 0, ni = 0; const rest = async () => { await new Promise((r) => setTimeout(r, 0)); if (signal?.aborted) throw new Error('cancelled'); if (all) said((a + b) / all); t = performance.now() }
  let all = 0, a = 0, b = 0
  // of a wall of which only some faces are wanted, only their corners come along: `to`, the new number of each, counted from one
  const few = new Map<Traceable, { to: Uint32Array; used: Uint32Array }>()
  for (const p of parts) { const n = p.geometry.getAttribute('position').count; if (!p.faces) { nv += n; ni += p.geometry.index?.count ?? n; continue }
    const to = new Uint32Array(n), used = new Uint32Array(n); let k = 0; for (const f of p.faces) { for (let i = 0; i < f.length; i++) { const c = f[i]!; if (!to[c]) { used[k] = c; to[c] = ++k } } ni += f.length; if (performance.now() - t > 30) await rest() }
    few.set(p, { to, used: used.slice(0, k) }); nv += k }
  all = nv + ni; const pos = new Float32Array(nv * 3), rad = new Float32Array(nv * 4), idx = new Uint32Array(ni), out = [0, 0, 0, 0]
  for (const p of parts) {
    const P = p.geometry.getAttribute('position'), I = p.geometry.index, X = numbers(P, 0), Y = numbers(P, 1), Z = numbers(P, 2), e = p.matrix.elements, own = few.get(p), J = I ? numbers(I, 0) : null, of = p.radiance
    for (let j = 0, n = own ? own.used.length : P.count; j < n; j++) { const i = own ? own.used[j]! : j; if (!(j & 4095) && performance.now() - t > 30) await rest(); const x = X(i), y = Y(i), z = Z(i), k = (a + j) * 3, r = (a + j) * 4; for (let c = 0; c < 3; c++) pos[k + c] = e[c]! * x + e[c + 4]! * y + e[c + 8]! * z + e[c + 12]!; of(i, out); rad[r] = out[0]!; rad[r + 1] = out[1]!; rad[r + 2] = out[2]!; rad[r + 3] = out[3]! }
    if (own) { for (const f of p.faces!) { for (let i = 0; i < f.length; i++) idx[b++] = own.to[f[i]!]! - 1 + a; if (performance.now() - t > 30) await rest() } a += own.used.length; continue }
    for (let i = 0, n = I ? I.count : P.count; i < n; i++) { if (!(i & 65535) && performance.now() - t > 30) await rest(); idx[b + i] = (J ? J(i) : i) + a }
    a += P.count; b += I?.count ?? P.count
  }
  return { pos, idx, rad }
}
/** Everything rays can hit, in one tree. `lap` hears how long each step took. */
export async function buildTree(parts: Traceable[], albedo: number[][], signal?: AbortSignal, lap: (what: string, ms?: number) => void = () => {}, way: Way = 'middle', said: (k: number) => void = () => {}) {
  const walls = await gather(parts, signal, (k) => said(0.35 * k)), triangles = walls.idx.length / 3; lap('gather')
  let g = await grown(walls, way, (k) => said(0.35 + 0.65 * k), signal); if (g) lap('tree'); else { const w = walls.pos.length ? walls : await gather(parts, signal); g = (await import('./tree')).grow(w.pos, w.idx, w.rad, way); lap('tree, here') }
  lap('of it growing', g.grow); lap('of it packing', g.pack); const bytes = SHEETS.reduce((n, k) => n + g[k].data.byteLength, 0)
  const texture = (s: Sheet) => { const x = new THREE.DataTexture(s.data as never, s.w, s.h, s.format as THREE.PixelFormat, s.type as THREE.TextureDataType); x.internalFormat = s.inside as THREE.PixelFormatGPU | null; x.minFilter = x.magFilter = THREE.NearestFilter; x.generateMipmaps = false; x.source.dataReady = false; /* the numbers follow in slices, see toCard */ x.needsUpdate = true; return x }
  const all = SHEETS.map((k) => texture(g[k])), [index, position, bvhBounds, bvhContents, uRad] = all
  return { uniforms: { bvh: { value: { index, position, bvhBounds, bvhContents } }, uRad: { value: uRad }, uAlb: { value: [...Array(14)].map((_, i) => new THREE.Vector3(...(albedo[i] ?? [0.4, 0.33, 0.27]))) }, uFrame: { value: 0 } }, textures: all, bytes, triangles, dispose: () => all.forEach((x) => x.dispose()) }
}

/** Hands the tree to the graphics card a slice at a time, waiting for each, and then lets the page's own copy go: in one piece it would hold up the page and the card, and its hundreds of megabytes would be there twice. */
export async function toCard(gl: THREE.WebGLRenderer, textures: THREE.DataTexture[], done: () => Promise<void>, said: (k: number) => void = () => {}, SLICE = 8e6) {
  let sent = 0; const all = textures.reduce((n, t) => n + ((t.image as { data: ArrayBufferView | null }).data?.byteLength ?? 0), 0)
  // three.js remembers these settings, so they are changed through it and not behind its back
  const c = gl.getContext() as WebGL2RenderingContext, keep = gl.state as unknown as { pixelStorei(name: number, value: number | boolean): void }, plain = [[c.UNPACK_FLIP_Y_WEBGL, false], [c.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false], [c.UNPACK_ALIGNMENT, 4], [c.UNPACK_ROW_LENGTH, 0], [c.UNPACK_SKIP_ROWS, 0], [c.UNPACK_SKIP_PIXELS, 0]] as const
  for (const t of textures) {
    gl.initTexture(t); const { data, width, height } = t.image as { data: Float32Array | Uint32Array; width: number; height: number }, four = (t.format as number) !== THREE.RGIntegerFormat, n = four ? 4 : 2
    const format = data instanceof Float32Array ? c.RGBA : four ? c.RGBA_INTEGER : c.RG_INTEGER, type = data instanceof Float32Array ? c.FLOAT : c.UNSIGNED_INT, rows = Math.max(1, Math.floor(SLICE / (width * n * 4)))
    for (let y = 0; y < height; y += rows) {
      const k = Math.min(rows, height - y); gl.state.activeTexture(c.TEXTURE0); gl.state.bindTexture(c.TEXTURE_2D, (gl.properties.get(t) as { __webglTexture: WebGLTexture }).__webglTexture)
      for (const [k, v] of plain) keep.pixelStorei(k, v)
      c.texSubImage2D(c.TEXTURE_2D, 0, 0, y, width, k, format, type, data, y * width * n); await done(); said((sent += k * width * n * 4) / all)
    }
    t.image = { data: null, width, height } as never
  }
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
float far=length(uEye-G.xyz),k=1./(.004+.0025*far);vec4 s=vec4(0.);float sw=0.;
for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){ivec2 q=clamp(p+ivec2(x,y)*uStep,ivec2(0),hi);vec4 g=texelFetch(uPos,q,0);if(g.w<.5)continue;vec3 n=texelFetch(uNor,q,0).xyz,d=g.xyz-G.xyz;
float w=exp(-float(x*x+y*y)*.28-abs(dot(d,N.xyz))*k)*pow(max(dot(n,N.xyz),0.),48.);s+=texelFetch(uT,q,0)*w;sw+=w;}
o=s/max(sw,1e-4);}`

/** Three small targets the stone looks its light up in, filled in strips so the graphics driver is never kept waiting. */
/** The rays' program. With the clouds over the Rim what stone mirrors shows them too; the light that arrives stays that of the sky without them, as in the walking view. */
export const raysWith = (clouds: boolean) => { const miss = 'c=skyAt(vec3(d.x,abs(d.y),d.z),lod)', all = `${HEAD}${LIGHT}${clouds ? SKY_OVER : ''}${RT_GLSL}`; if (all.split(miss).length !== 2) throw new Error('the rays have changed'); return overcast(clouds ? all.replace(miss, 'c=uKind==1?skyOver(vec3(d.x,abs(d.y),d.z),lod):skyAt(vec3(d.x,abs(d.y),d.z),lod)') : all) }
/** The rays' two programs, on no picture yet: to have them ready before the first photograph. */
export const rayWords = (clouds: boolean) => [raysWith(clouds), SMOOTH].map((fragmentShader) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false }))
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
    this.material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: raysWith('uClouds' in uniforms), depthTest: false, depthWrite: false, uniforms: { ...uniforms, uPos: { value: this.facts.textures[0] }, uNor: { value: this.facts.textures[1] }, uEye: { value: new THREE.Vector3() }, /** half the picture's height for one metre a metre away */ uTall: { value: 1 }, uGlints: { value: Array.from({ length: GLINTS }, () => new THREE.Vector4()) }, uGlintN: { value: 0 }, uKind: { value: 0 } } })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const q = this.quad = new THREE.Mesh(g, this.material); q.frustumCulled = false; this.scene.add(q)
    this.spare = new THREE.WebGLRenderTarget(w, h, { ...o, type: THREE.HalfFloatType, depthBuffer: false })
    this.soft = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: SMOOTH, depthTest: false, depthWrite: false, uniforms: { uT: { value: null }, uPos: { value: this.facts.textures[0] }, uNor: { value: this.facts.textures[1] }, uEye: this.material.uniforms.uEye, uStep: { value: 1 }, uRough: { value: 0 } } })
  }
  /** The lens the photograph is taken with, and the rooms that are in the tree: first the one it stands in. */
  from(cam: THREE.PerspectiveCamera, rooms: Iterable<ZoneId>) {
    const eye = cam.position, tall = cam.projectionMatrix.elements[5]! / 2, d = cam.getWorldDirection(new THREE.Vector3()), u = this.material.uniforms, l = glints(rooms, [eye.x, eye.y, eye.z], lookOf([d.x, d.y, d.z], 0.5 / tall, cam.aspect)); (u.uEye.value as THREE.Vector3).copy(eye); u.uTall.value = tall
    l.forEach((g, i) => (u.uGlints.value as THREE.Vector4[])[i]!.set(...g)); u.uGlintN.value = l.length
  }
  /** Two passes, there and back. Arriving light is smoothed everywhere, mirrored light only on rougher stone. `pieces` draws into a target a strip at a time. */
  async smooth(gl: THREE.WebGLRenderer, kind: 0 | 1, pieces: (to: THREE.WebGLRenderTarget, draw: () => void) => Promise<void>) {
    const u = this.soft.uniforms, t = this.out[kind]; u.uRough.value = kind ? 0.2 : 0; this.quad.material = this.soft
    for (const [from, to, step] of [[t, this.spare, 1], [this.spare, t, 3]] as const) { u.uT.value = from.texture; u.uStep.value = step; await pieces(to, () => gl.render(this.scene, this.cam)) }
    this.quad.material = this.material
  }
  dispose() { this.spare.dispose(); this.soft.dispose(); this.facts.dispose(); this.out.forEach((t) => t.dispose()); this.material.dispose() }
}
