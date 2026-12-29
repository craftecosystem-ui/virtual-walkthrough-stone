/**
 * Clouds with a body, for whoever stands on the Rim or flies over it. They are those of the museum of metal, taken as they are, and only placed, turned and lit for this country.
 * Far: heaped clouds round the whole horizon, whose volumes were crossed once, on a machine that had the time, and packed as one picture. It holds no colours but how much of an evening's sun, of a
 * day's sun and of the moon comes through to each point, and how thick the cloud is there. For each hour the picture is turned until its light stands where this museum's own light stands; it
 * is never turned while it is seen. Near: low cloud that lies in the canyons under the Rim, a land of heights, made on the graphics card once, drawn as a fan of rings round the eye. Where the
 * ground stands higher there is none, so that it lies against the slopes and leaves valleys free.
 * Everywhere else the sky is what it was: with `uClouds` at nothing its program takes none of these steps. What the clouds add or take of the sky's brightness is told to the eye as the
 * moon's is (moon.ts), so that nothing on the ground is less lit for them. Nothing is kept from one picture to the next.
 */
import * as THREE from 'three'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'
import { SUN_DAY, SUN_GOLD } from '../world/plan'
import { setting } from '../sutradhar/lines'
import { bytes } from './again'
import { HEAD, LIGHT } from './shaders'

type Uniforms = Record<string, THREE.IUniform>
type Tier = 'low' | 'medium' | 'high'
type Raw = (vs: string, fs: string, u: Uniforms, o?: THREE.ShaderMaterialParameters) => THREE.RawShaderMaterial
export const FAR_AT = { fair: '/world/clouds.e28d5371.ktx2', storm: '/world/storm.daf63849.ktx2' } as const
export type Kind = keyof typeof FAR_AT
const n = (x: number) => { const s = String(+x.toFixed(6)); return /[.e]/.test(s) ? s : `${s}.` }, v3 = (a: readonly number[]) => `vec3(${a.map(n).join(',')})`
const at = (az: number, el: number) => { const a = (az * Math.PI) / 180, e = (el * Math.PI) / 180; return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)] as const }
/** Where the three lights stood when the clouds were made. */
const MADE = { gold: at(292, 13), day: at(140, 42), night: at(332, 27) } as const
/** The picture goes from the horizon up to here, in radians, and once round; its foot is let down a little, for from the Rim the canyons lie below the horizon. */
export const FAR = { up: 0.63, wide: 8192, high: 820, down: 0.035 } as const
const round = (d: readonly number[]) => Math.atan2(d[0]!, -d[2]!)
/** By how much the picture is turned at each hour, in radians: what stands at the azimuth a is looked up at a + this. */
export const TURN = { day: round(MADE.day) - round(SUN_DAY), gold: round(MADE.gold) - round(SUN_GOLD), night: round(MADE.night) - round(SUN_DAY) } as const

/** Metres: how wide the low cloud is before it repeats, between which heights it lies, and the country whose heights are known, as far as it is drawn. */
export const SEA = { wide: 2600, from: -330, to: -66 } as const
const LAND = 5300, LANDS = 512, LAND_AT = [12, 50] as const
/** Points of the low cloud across, and how fine its fan is. */
export const SIZES: Record<Tier, { across: number; fine: number }> = { low: { across: 512, fine: 0.0125 }, medium: { across: 1024, fine: 0.0095 }, high: { across: 1024, fine: 0.0075 } }
/** Whether the low cloud in the canyons is shown. Not yet: seen from less than a kilometre its bodies are thin as glass. While it is not, nothing of it is made. */
export const LOW = false
const GRAIN = 32, CREST = 0.72, TALL = n(SEA.to - SEA.from), LEVEL = n(-SEA.from - 30 - CREST * (SEA.to - SEA.from)), W = n(SEA.wide)

const NOISE = `
vec3 hash3(vec3 p){uvec3 q=uvec3(ivec3(p)+4096)*uvec3(1597334673u,3812015801u,2798796415u);uint h=(q.x^q.y^q.z)*1597334673u;return vec3(uvec3(h,h*3812015801u,h*2798796415u)>>8)/16777215.;}
float soft(vec3 p,float per){vec3 i=floor(p),f=p-i,u=f*f*f*(f*(f*6.-15.)+10.);float s=0.;for(int k=0;k<8;k++){vec3 o=vec3(k&1,(k>>1)&1,(k>>2)&1),g=hash3(mod(i+o,per))*2.-1.,w=mix(1.-u,u,o);s+=dot(g,f-o)*w.x*w.y*w.z;}return s;}
float heap(vec3 p,float per){vec3 i=floor(p),f=p-i;float m=1.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 o=vec3(x,y,z),q=o+hash3(mod(i+o,per)+31.)-f;m=min(m,dot(q,q));}return 1.-m;}
float mound(vec2 p,float per,float z){vec2 i=floor(p),f=p-i;float s=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(x,y),q=o+hash3(vec3(mod(i+o,per),z)+31.).xy-f;s+=exp(-9.*dot(q,q));}return 1.+log(s+1e-5)/9.;}
float puff(vec3 p,float per){return 1.-sqrt(1.-heap(p,per));}
`
const PLAIN = `precision highp float;precision highp int;precision highp sampler3D;\n`
const VS = `${PLAIN}in vec3 position;out vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`
/** The heights, from nothing to one, less CREST: long swells, and heaps upon heaps upon heaps. */
const HEIGHT = `${PLAIN}in vec2 q;out vec4 o;${NOISE}
void main(){vec3 p=vec3(q,0.);float s=soft(p*3.+vec3(.3,.7,.5),3.)*.50+soft(p*7.+vec3(.1,.4,.5),7.)*.50;vec3 w=vec3(soft(p*11.+.5,11.),soft(p*11.+vec3(.5,.2,.7),11.),0.)*.016;p+=w;
float a=mound(p.xy*9.,9.,1.),b=mound(p.xy*22.,22.,2.),c=mound(p.xy*51.,51.,3.),e=mound(p.xy*113.,113.,4.);
o=vec4(clamp(.42+s+(a-.80)*.62+(b-.80)*.33*(.3+a)+(c-.80)*.17*(.3+b)+(e-.80)*.07*(.3+c),0.,1.)-${n(CREST)});}`
/** How much of the three lights comes to each point past the heaps before it, and how open it lies. */
const LITS = `${PLAIN}in vec2 q;out vec4 o;uniform sampler2D uSeaH;
float lit(vec3 l,float soft_,float turn){float h=textureLod(uSeaH,q,0.).r*${TALL},m=1.,s=5.;for(int i=0;i<20;i++){vec2 u=q+l.xz*s/${W};float k=h+l.y*s-textureLod(uSeaH,u,clamp(log2(s*.012),0.,4.)).r*${TALL};m=min(m,.5+k/(s*soft_+2.));s*=1.24;}
float b=0.;for(int k=0;k<2;k++){float r=k==0?9.:42.,m_=k==0?2.:4.;vec2 e=vec2(r/${W},0.);vec3 g=normalize(vec3(textureLod(uSeaH,q-e.xy,m_).r-textureLod(uSeaH,q+e.xy,m_).r,2.*r/${TALL},textureLod(uSeaH,q-e.yx,m_).r-textureLod(uSeaH,q+e.yx,m_).r));b+=(dot(g,l)-l.y)*(k==0?.45:1.05);}
return mix(.22,1.,smoothstep(-.35,1.,m))*clamp(.54+b*turn,.10,1.);}
void main(){float h=textureLod(uSeaH,q,0.).r,a=0.;for(int i=2;i<7;i++)a+=h-textureLod(uSeaH,q,float(i)).r;o=vec4(lit(${v3(at(270, 15))},.55,1.),lit(${v3(SUN_DAY)},.62,1.9),lit(${v3(SUN_DAY)},.60,1.2),clamp(${n(0.1 + CREST * 0.75)}+h*.75+a*.30,0.,1.));}`
const FINE = `${PLAIN}in vec2 q;out vec4 o;uniform float uH;${NOISE}void main(){vec3 p=vec3(q,uH);o=vec4(puff(p*4.,4.)*.55+puff(p*8.,8.)*.30+puff(p*16.,16.)*.15);}`
/** How high the ground stands, in metres, from straight above. */
const LAND_VS = `${PLAIN}in vec3 position;uniform vec3 uLo;uniform float uExt;out float vY;void main(){vec3 w=uLo+position*uExt;vY=w.y;gl_Position=vec4((w.x-(${n(LAND_AT[0])}))/${n(LAND)},(w.z-(${n(LAND_AT[1])}))/${n(LAND)},.5-w.y/4000.,1.);}`
const LAND_FS = `${PLAIN}in float vY;out vec4 o;void main(){o=vec4(vY);}`

/** The light of a cloud: this museum's own sun, moon and sky, which weather and lightning have already changed. l: how much of evening, day and moon comes through; h: how open to the sky the place lies. */
const LIT = `
vec3 cloudGrey(float y){return vec3(dot(uSky,vec3(.3,.55,.15)))*vec3(.95,1.,1.08)*(.72+.75*max(y,0.))*mix(vec3(1.),vec3(.16,.195,.245),max(uStorm.x,.85*uW.z))*(1.-.72*uW.z);}
vec3 cloudLight(vec3 d,vec3 l,float h){
float g=max(dot(d,SUN_G),0.),y=max(dot(d,SUN_D),0.),side=.5+.5*dot(normalize(d.xz+1e-4),normalize(SUN_G.xz));
vec3 c=uSunCol*(uW.x*l.y*(.72+.30*pow(y,9.))+uW.z*l.z*(.60+2.2*pow(y,7.)))+uGoldCol*uW.y*l.x*(.40+.75*pow(g,8.))+uSky*mix(mix(vec3(.30,.32,.36),vec3(.33,.32,.28),uW.x),mix(vec3(.62,.64,.68),vec3(.72,.68,.56),uW.x),h)*(1.+uW.y*(mix(.75,1.25,side)-1.));
if(uCloudy>0.){vec3 k=cloudGrey(.12)*mix(.55,1.08,dot(l,vec3(uW.y,uW.x,uW.z)));
if(uStorm.z>0.){/* each cloud is lit from the side on which the bolt stands */vec3 b=uBolt.xyz-d*.96;float far=length(b);b/=max(far,1e-3);vec3 w=pow(max(.5+.5*vec3(dot(b,SUN_G),dot(b,SUN_D),dot(b,normalize(vec3(-SUN_G.x,.4,-SUN_G.z)))),0.),vec3(4.));k+=vec3(.60,.72,.96)*uStorm.z*(.05+.95*exp(-far*1.9))*(.22+1.10*dot(l,w)/(w.x+w.y+w.z+1e-4));}
c=mix(c,k,min(uCloudy*1.04,1.));}
return c;}
`
/** The far clouds, and the day's sky without the clouds that are painted into its photograph: they would stand behind these as a second weather. How far apart two points of the picture look is reckoned from the lens and never asked of the graphics card, which has no answer behind a choice. */
const FARS = `
uniform vec2 uClouds;uniform vec2 uTurn;uniform sampler2D uFar;uniform vec3 uAcross;uniform vec3 uUpward;uniform vec3 uFore;
/** Fitted to the clear parts of that photograph, by the height over the horizon and the way from the sun. Its lowest degrees stay the haze they are. */
vec3 clearDay(vec3 d){float e=degrees(asin(clamp(d.y,0.,1.))),a=degrees(acos(clamp(dot(d,SUN_D),-1.,1.))),h=exp(-e/18.),b=exp(-a/40.);
vec3 c=max(vec3(-.027,-.025,.081)+vec3(.234,.335,.307)*h+vec3(1.047,1.016,.7)*exp(-a/3.2)+vec3(.188,.464,1.398)*exp(-a/12.)+vec3(.368,.539,.528)*b+vec3(.407,1.035,2.603)*h*b,vec3(.050,.092,.210))*uSkyK.x;
return mix(skyAt(normalize(vec3(d.x,.03,d.z)),5.),c,smoothstep(0.,9.,e));}
vec4 farClouds(vec3 d){float e=asin(clamp(d.y,-1.,1.))+${n(FAR.down)};if(e<=.002||e>${n(FAR.up)})return vec4(0.);
float turn=uTurn.x+.012*sin(uTime*.0028),wide=max(dot(d,uFore),0.)*length(abs(uAcross-d*dot(d,uAcross))+abs(uUpward-d*dot(d,uUpward))),lod=log2(max(wide*${n(FAR.wide / (2 * Math.PI) / Math.SQRT2)},1.))+2.6*uCloudy;/* in the rain their edges are soft */vec4 q=textureLod(uFar,vec2((atan(d.x,-d.z)+turn)*.1591549,e/${n(FAR.up)}),lod);q*=1.-smoothstep(${n(FAR.up * 0.975)},${n(FAR.up * 0.995)},e);if(q.a<.004)return vec4(0.);
vec3 l=q.rgb*q.rgb/q.a;float far=1400./max(sin(e),.01),clear=exp(-pow(far/mix(30000.,17000.,uCloudy),2.))*uClouds.x*mix(1.,mix(.40,.60,uStorm.x),uCloudy);
return vec4(cloudLight(d,l,clamp(dot(l,vec3(.45)),0.,1.)),q.a*clear);}
`
/** The sky's program with the far clouds: the day's painted clouds go before anything shines through them, these come last. */
export function skyWith(fs: string): string {
  const put = (a: string, b: string) => { if (fs.split(a).length !== 2) throw new Error(`the sky has changed: ${a}`); fs = fs.replace(a, () => b) }
  put('void main(){vec3 d=normalize(vD);', `${LIT}${FARS}void main(){vec3 d=normalize(vD);`)
  put('smoothstep(0.,.045,d.y));', 'smoothstep(0.,.045,d.y));vec3 painted=c;if(uClouds.x>0.&&uW.x>.003&&uCloudy<1.)c=mix(c,clearDay(d),uClouds.x*uW.x*(1.-uCloudy));painted-=c;')
  put('o=vec4(c,eye);}', `if(uClouds.x>0.){vec3 was=c+painted;vec4 k=farClouds(d);c=mix(c,k.rgb,k.a);if(uRain<.02){const vec3 L=vec3(.3,.55,.15);float more=4.*clamp(log2(max(dot(was,L),1e-6)/max(dot(c,L),1e-6)),-5.,5.);eye=clamp((eye>78.?eye:100.)+more,80.,120.);}}\no=vec4(c,eye);}`)
  return fs
}

/** The same sky for a ray that polished stone sends up in a photograph; without clouds it is skyAt and nothing else. */
export const SKY_OVER = `uniform float uCloudy;${LIT}${FARS}vec3 skyOver(vec3 d,float lod){vec3 c=skyAt(d,lod);if(uClouds.x<=0.)return c;if(uW.x>.003&&uCloudy<1.)c=mix(c,clearDay(d),uClouds.x*uW.x*(1.-uCloudy));vec4 k=farClouds(d);return mix(c,k.rgb,k.a);}
`

const END = 5200, UNDER = 110, PARTS = 16, LONG = 1.6
const acrossOf = (tier: Tier) => Math.ceil((2 * Math.PI) / PARTS / SIZES[tier].fine)
const SEA_AT = `vec2 seaAt(vec2 p){vec2 w=p+vec2(uTime*1.5,uTime*.5)*(1.+1.6*uStorm.x);return (w+95.*sin(w.yx*.00083+vec2(0.,1.7)))/${W};}`
const SEA_VS = (tier: Tier) => `${HEAD}in vec2 aAt;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;uniform vec3 cameraPosition;uniform float uPart[${PARTS}];uniform sampler2D uSeaH;uniform sampler2D uLand;out vec3 vP;out vec2 vU;out float vDeep;
${LIGHT}${SEA_AT}
void main(){float r=aAt.x,a=mod(aAt.y+uPart[gl_InstanceID],${n(PARTS)})*${n((2 * Math.PI) / PARTS)},l=max(log2(${n((SIZES[tier].fine * SIZES[tier].across) / SEA.wide)}*sqrt(r*r+${n(UNDER ** 2)}))-.8,0.);vec2 p=cameraPosition.xz+vec2(sin(a),-cos(a))*r;vU=seaAt(p);
vP=vec3(p.x,textureLod(uSeaH,vU,l).r*${TALL}-${LEVEL},p.y);vec2 g=(p-vec2(${n(LAND_AT[0])},${n(LAND_AT[1])}))/${n(LAND * 2)}+.5;vDeep=vP.y-textureLod(uLand,g,0.).r;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`
/** Low cloud: where its swell is high and the ground lies deep under it. Its rims, against which one looks flat, thin out. */
const SEA_FS = `${HEAD}#define uRain uCloudy
precision highp sampler3D;in vec3 vP;in vec2 vU;in float vDeep;out vec4 o;uniform vec3 cameraPosition;uniform vec2 uClouds;uniform sampler2D uSeaH;uniform sampler2D uSeaL;uniform sampler3D uFineV;
${LIGHT}${LIT}${SEA_AT}
void main(){vec3 q=vP+vec3(uTime*1.7,0.,uTime*.6);float k=texture(uFineV,q/90.).r*.62+texture(uFineV,q/23.).r*.38;vec4 l=mix(texture(uSeaL,vU,.4),texture(uSeaL,vU,3.4),.40);vec3 d=vP-cameraPosition;float t=length(d),flat_=length(d.xz);d/=t;
float e=7./${W},lod=3.;vec3 N=normalize(vec3(textureLod(uSeaH,vU-vec2(e,0.),lod).r-textureLod(uSeaH,vU+vec2(e,0.),lod).r,14./${TALL},textureLod(uSeaH,vU-vec2(0.,e),lod).r-textureLod(uSeaH,vU+vec2(0.,e),lod).r));
float swell=textureLod(uSeaH,vU*.5+.21,6.).r+.55*textureLod(uSeaH,vU,4.).r,a=smoothstep(-.38,-.18,swell+(k-.5)*.12)*smoothstep(8.,70.,vDeep+(k-.5)*40.)*smoothstep(.0,.30,dot(N,-d)+(k-.5)*.15)*(1.-smoothstep(${n(END * 0.6)},${n(END * 0.97)},flat_))*smoothstep(150.,420.,flat_)*uClouds.y;
if(a<.01)discard;vec3 c=cloudLight(d,l.rgb*(.62+.90*k),min(l.a*(.60+.95*k),1.));c=mix(c,skyAt(normalize(vec3(d.x,.03,d.z)),5.),1.-exp(-t*uHaze*1.4));o=vec4(c,a);}`
/** One part of the fan: rings from the nearest to the farthest, so that a hill hides what lies behind it before that is reckoned; their triangles look up. */
export function fanOf(tier: Tier) {
  const k = SIZES[tier].fine, across = acrossOf(tier), from = Math.asinh(150 / UNDER), to = Math.asinh(END / UNDER), rings = Math.ceil((to - from) / (k * LONG)), points = new Float32Array((rings + 1) * (across + 1) * 2), index = new Uint32Array(rings * across * 6)
  for (let i = 0, m = 0; i <= rings; i++) for (let j = 0; j <= across; j++) { points[m++] = UNDER * Math.sinh(from + (i / rings) * (to - from)); points[m++] = j / across }
  for (let i = 0, m = 0; i < rings; i++) for (let j = 0; j < across; j++) { const a = i * (across + 1) + j, b = a + across + 1; index.set([a, a + 1, b, b, a + 1, b + 1], m); m += 6 }
  return { at: points, index }
}
/** Which parts of the fan the eye can see, counted from the north to the east. */
export function partsBefore(camera: THREE.Camera, out: number[]): number {
  const eye = new THREE.Vector3(), v = new THREE.Vector3(), m = camera.projectionMatrixInverse; eye.setFromMatrixPosition(camera.matrixWorld); const way = (x: number, y: number) => v.set(x, y, 0.5).applyMatrix4(m).applyMatrix4(camera.matrixWorld).sub(eye).normalize()
  way(0, 0); const mid = Math.atan2(v.x, -v.z); let lo = 0, hi = 0, low = 1; const down = v.set(0, -1, 0).transformDirection(camera.matrixWorldInverse), foot = down.z < 0 && Math.abs((down.x / -down.z) * camera.projectionMatrix.elements[0]!) <= 1.05 && Math.abs((down.y / -down.z) * camera.projectionMatrix.elements[5]!) <= 1.05
  for (const [x, y] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]] as const) { way(x, y); low = Math.min(low, v.y); let a = Math.atan2(v.x, -v.z) - mid; a -= 2 * Math.PI * Math.round(a / (2 * Math.PI)); lo = Math.min(lo, a); hi = Math.max(hi, a) }
  if (low > -0.012 && !foot) return 0
  let k = 0; const half = Math.PI / PARTS + 0.03; for (let i = 0; i < PARTS; i++) { let a = ((i + 0.5) * 2 * Math.PI) / PARTS - mid; a -= 2 * Math.PI * Math.round(a / (2 * Math.PI)); if (foot || hi - lo > Math.PI || (a > lo - half && a < hi + half)) out[k++] = i } return k
}

export interface Ground { geometry: THREE.BufferGeometry; lo: THREE.Vector3; ext: number }
/** Seconds in which the clouds come up when one steps out onto the Rim, and in which they go. */
export const RISES = 5, GOES = 1.6
/** Makes the clouds a little in each frame, and lets them come and go. */
export class Clouds {
  /** x: the far clouds, y: the low ones. */
  readonly shown = new THREE.Vector2(0, 0)
  readonly turn = new THREE.Vector2(0, 0)
  readonly uniforms: Uniforms = { uClouds: { value: this.shown }, uTurn: { value: this.turn }, uFar: { value: null }, uAcross: { value: new THREE.Vector3() }, uUpward: { value: new THREE.Vector3() }, uFore: { value: new THREE.Vector3() } }
  private own: Uniforms = { uSeaH: { value: null }, uSeaL: { value: null }, uFineV: { value: null }, uLand: { value: null } }
  readonly sea: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.RawShaderMaterial>
  private made: THREE.WebGLRenderTarget[] = []
  private left: (() => void)[] = []
  private mats: THREE.Material[] = []
  private asked: 'no' | 'waits' | 'ready' = 'no'
  private quad: THREE.Mesh
  private s = new THREE.Scene()
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private ktx: KTX2Loader | null = null
  private gone = false
  constructor(private gl: THREE.WebGLRenderer, u: Uniforms, raw: Raw, tier: Tier, ground: Ground[]) {
    const flat = new THREE.BufferGeometry(); flat.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.quad = new THREE.Mesh(flat); this.quad.frustumCulled = false; this.s.add(this.quad)
    const o = { depthBuffer: false, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, colorSpace: THREE.NoColorSpace } as const, w = SIZES[tier].across
    const fine = new THREE.WebGL3DRenderTarget(GRAIN, GRAIN, GRAIN, { ...o, format: THREE.RGBAFormat, type: THREE.UnsignedByteType }); fine.texture.wrapR = THREE.RepeatWrapping
    const height = new THREE.WebGLRenderTarget(w, w, { ...o, format: THREE.RedFormat, type: THREE.HalfFloatType }), light = new THREE.WebGLRenderTarget(w, w, { ...o, format: THREE.RGBAFormat, type: THREE.UnsignedByteType }), land = new THREE.WebGLRenderTarget(LANDS, LANDS, { format: THREE.RedFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: true, colorSpace: THREE.NoColorSpace })
    this.made.push(fine as unknown as THREE.WebGLRenderTarget, height, light, land)
    const mk = (fs: string, own: Uniforms = {}) => new THREE.RawShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: { uH: { value: 0 }, ...own }, glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false }), keep = <M extends THREE.Material>(m: M) => { this.mats.push(m); return m }
    const draw = (t: THREE.WebGLRenderTarget, scene: THREE.Scene, layer = 0) => { const was = gl.autoClear, to = gl.getRenderTarget(); gl.autoClear = false; gl.setRenderTarget(t, layer); gl.render(scene, this.cam); gl.setRenderTarget(to); gl.autoClear = was }
    const strip = (t: THREE.WebGLRenderTarget, m: THREE.RawShaderMaterial, last: boolean, layer = 0) => { t.texture.generateMipmaps = last; this.quad.material = m; draw(t, this.s, layer); if (last) m.dispose() }
    const grain = keep(mk(FINE)); for (let k = 0; k < GRAIN; k += 4) this.left.push(() => { for (let i = k; i < k + 4; i++) { grain.uniforms.uH!.value = (i + 0.5) / GRAIN; strip(fine as unknown as THREE.WebGLRenderTarget, grain, i === GRAIN - 1, i) } })
    const STRIPS = 32; for (const [t, m] of [[height, keep(mk(HEIGHT))], [light, keep(mk(LITS, { uSeaH: { value: height.texture } }))]] as const) for (let k = 0; k < STRIPS; k++) this.left.push(() => { t.scissorTest = true; t.scissor.set(0, (w / STRIPS) * k, w, w / STRIPS); strip(t, m, k === STRIPS - 1); t.scissorTest = false })
    const all = new THREE.Scene(); for (const g of ground) { const m = new THREE.Mesh(g.geometry, keep(new THREE.RawShaderMaterial({ vertexShader: LAND_VS, fragmentShader: LAND_FS, uniforms: { uLo: { value: g.lo }, uExt: { value: g.ext } }, glslVersion: THREE.GLSL3, side: THREE.DoubleSide }))); m.frustumCulled = false; all.add(m) }
    this.left.push(() => { const was = gl.getClearColor(new THREE.Color()), veil = gl.getClearAlpha(), to = gl.getRenderTarget(); gl.setClearColor(0, 1); gl.setRenderTarget(land); gl.clear(); gl.setClearColor(was, veil); gl.setRenderTarget(to); draw(land, all); for (const m of all.children) ((m as THREE.Mesh).material as THREE.Material).dispose() })
    Object.assign(this.own, { uSeaH: { value: height.texture }, uSeaL: { value: light.texture }, uFineV: { value: fine.texture }, uLand: { value: land.texture } })
    const { at: points, index } = fanOf(tier), g = new THREE.InstancedBufferGeometry(), parts = Array.from({ length: PARTS }, () => 0); g.setAttribute('aAt', new THREE.BufferAttribute(points, 2)); g.setIndex(new THREE.BufferAttribute(index, 1)); g.instanceCount = 0
    this.sea = new THREE.Mesh(g, raw(SEA_VS(tier), SEA_FS, { ...u, ...this.uniforms, ...this.own, uPart: { value: parts } }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }))
    if (!LOW) this.left.length = 0
    this.sea.name = 'low clouds'; this.sea.frustumCulled = false; this.sea.renderOrder = -0.5; this.sea.visible = false; this.sea.onBeforeRender = (_gl, _s, camera) => { g.instanceCount = partsBefore(camera, parts); this.sea.material.uniformsNeedUpdate = true }
  }
  private size = new THREE.Vector4()
  /** What one point of the drawn picture is wide and high, as two ways across the view: asked anew for a mirror or a panorama. */
  lens(camera: THREE.Camera) {
    if (this.shown.x <= 0) return false; const { uAcross, uUpward, uFore } = this.uniforms as Record<string, { value: THREE.Vector3 }>, p = camera.projectionMatrix.elements; this.gl.getCurrentViewport(this.size); camera.matrixWorld.extractBasis(uAcross!.value, uUpward!.value, uFore!.value)
    uAcross!.value.normalize().multiplyScalar(2 / (Math.abs(p[0]!) * this.size.z)); uUpward!.value.normalize().multiplyScalar(2 / (Math.abs(p[5]!) * this.size.w)); uFore!.value.normalize().negate(); return true
  }
  /** The next strip of the low clouds, once the chip has the programs for them; true when nothing is left to make. */
  step() {
    if (this.asked === 'no') { this.asked = 'waits'; const s = new THREE.Scene(); for (const m of this.mats) s.add(new THREE.Mesh(this.quad.geometry, m)); void this.gl.compileAsync(s, this.cam).catch(() => {}).then(() => { this.asked = 'ready' }) }
    if (this.asked === 'ready' && !this.gone) this.left.shift()?.(); return !this.left.length
  }
  /** Draws something without any clouds: what polished stone mirrors is the same wherever one stands. */
  without(draw: () => void) { const k = this.shown.x, on = this.sea.visible; this.shown.set(0, 0); this.sea.visible = false; try { draw() } finally { this.shown.set(k, k); this.sea.visible = on } }
  get whole() { return !this.left.length }
  private kind: Kind | null = null
  private hour: keyof typeof TURN | null = null
  private next: Kind | null = null
  private here: { kind: Kind; t: THREE.Texture } | null = null
  private after = 0
  async bring(kind: Kind) {
    if (this.next === kind || this.kind === kind || performance.now() < this.after) return; this.next = kind; this.here?.t.dispose(); this.here = null
    try {
      const b = (await bytes(FAR_AT[kind])).slice(0); if (this.gone) return; const ktx = (this.ktx ??= new KTX2Loader().setTranscoderPath('/basis/').detectSupport(this.gl)), t = await new Promise<THREE.Texture>((yes, no) => ktx.parse(b, yes, no)); if (this.gone || this.next !== kind) return t.dispose()
      t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; this.gl.initTexture(t); this.here = { kind, t }
    } catch (x) { console.warn('[stone] clouds', x); this.next = null; this.after = performance.now() + 20000 }
  }
  /** Once a picture. `rim`: whether one stands on the Rim or flies over it; `w`: how much of day, evening and night there is; `storm`: how much of the weather is storm; `dt` without end: at once. A picture is changed or turned only while none is seen. */
  update(dt: number, rim: boolean, w: THREE.Vector3, storm: number, set: number) {
    const kind: Kind = storm > 0.02 ? 'storm' : 'fair', hour = w.x >= w.y && w.x >= w.z ? 'day' : w.y >= w.z ? 'gold' : 'night', right = this.kind === kind && this.hour === hour; if (this.kind !== kind) void this.bring(kind)
    const to = rim && right && this.whole ? 1 - set : 0, by = dt / (to > this.shown.x ? RISES : GOES); this.up = to > this.up ? Math.min(to, this.up + by) : Math.max(to, this.up - by)
    const k = this.up * this.up * (3 - 2 * this.up); this.shown.set(k, k); this.sea.visible = LOW && k > 0
    if (k === 0 && !right) { if (this.here?.kind === kind) { (this.uniforms.uFar!.value as THREE.Texture | null)?.dispose(); this.uniforms.uFar!.value = this.here.t; this.kind = kind; this.here = null; this.next = null } if (this.kind === kind) { this.hour = hour; this.turn.x = TURN[hour] } }
  }
  private up = 0
  dispose() { this.gone = true; this.ktx?.dispose(); this.here?.t.dispose(); (this.uniforms.uFar!.value as THREE.Texture | null)?.dispose(); for (const t of this.made) t.dispose(); this.sea.geometry.dispose(); this.sea.material.dispose(); this.quad.geometry.dispose() }
}
/** How much of the clouds the settings leave: where cloud from edge to edge is set for an hour, that sky stays as it is. */
export const covered = (hour: 'day' | 'gold' | 'night') => Math.min(1, setting('sky', 'clouds', { hour }) * 1.5)
export const wanted = () => new URLSearchParams(location.search).get('clouds') !== 'off'
