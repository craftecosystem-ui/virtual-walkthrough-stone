/**
 * Rain over the mountain, and the monsoon's storm. A map of the world seen from straight above says how high the topmost surface is at every spot, so
 * a drop ends on the roof, stair or water it meets, a splash stands there, and rooms under the rock stay dry. Where that map falls away sharply there is an
 * eave, a ledge or a spout, and water runs off it. The wet stone, the grey sky and the rings on the pools are in shaders.ts, driven by uCloudy (cloud
 * gathers before the first drop and goes after the last), uRain (how hard it rains)
 * and uStorm (x: how much of it is storm, y: the gust of this moment, z: the lightning's light in the clouds, w: the mist that stays behind).
 */
import * as THREE from 'three'
import { HEAD, LIGHT } from './shaders'

type U = Record<string, THREE.IUniform>
type Raw = (vs: string, fs: string, u: U, o?: THREE.ShaderMaterialParameters) => THREE.RawShaderMaterial
export const rainUniforms = (): U => ({ uRain: { value: 0 }, /** how wet the rain has made a stone: each room has its own (drenched.ts) */ uSoak: { value: 0 }, uCloudy: { value: 0 }, uStorm: { value: new THREE.Vector4() }, uBolt: { value: new THREE.Vector4(0, 1, 0, 8) }, uFlare: { value: 0 }, uTorch: { value: new THREE.Vector4() }, uMapR: { value: null }, uShR: { value: new THREE.Matrix4() } })

const TOP = /* glsl */ `uniform sampler2D uMapR;uniform mat4 uShR;uniform float uRain;uniform vec4 uStorm;uniform float uTime;uniform vec3 uEye;uniform vec4 uBlow;
/** Height of the topmost surface over a spot; far below the world where the map does not reach. */
float top(vec2 p){vec4 a=uShR*vec4(p.x,0.,p.y,1.),b=uShR*vec4(p.x,1.,p.y,1.);vec2 u=a.xy*.5+.5;if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))return -99.;float d=textureLod(uMapR,u,0.).r*2.-1.;return d>.9999?-99.:(d-a.z)/(b.z-a.z);}
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}`
/** One drop drawn out along its way. uBlow: how far the wind has carried the rain so far, how far it has fallen, and the wind now, so that a gust bends it without a jump. */
const fall = (box: string, up: string, wide: string, long: string, seen: string, some: string) => /* glsl */ `${HEAD}in vec3 position;in vec4 aA;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;${TOP}out vec2 v;out vec3 vW;out float vK;
void main(){vec3 box=${box},eye=uEye+vec3(0.,${up},0.);float sp=8.2+1.6*aA.w;vec3 vel=vec3(uBlow.w*.9,-sp*(1.+.3*uStorm.x),uBlow.w*.45);vec3 p=(fract(aA.xyz+(vec3(uBlow.x*.9,-sp*uBlow.z,uBlow.x*.45)-eye)/box)-.5)*box+eye;v=position.xy;
float t=top(p.xz);vec3 q=p-normalize(vel)*position.y*${long};vec3 s=normalize(cross(vel,p-uEye));float d=length(p-uEye),w=${wide};vW=q+s*position.x*w;
vK=${seen};bool off=p.y<t||aA.w>uRain*${some};gl_Position=off?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vW,1.);}`
const NEAR_VS = fall('vec3(22.,16.,22.)', '0.', 'max(.0014,d*.0008)+.0010*smoothstep(3.,1.,d)', 'mix(.10,.15,uStorm.x)', 'min(1.,.0018/w)*smoothstep(11.,7.,d)*smoothstep(.9,2.8,d)', 'mix(.6,1.,uStorm.x)')
const MID_VS = fall('vec3(64.,26.,64.)', '5.', 'max(.006,d*.0008)', 'mix(.10,.17,uStorm.x)', '(.006/w)*smoothstep(32.,22.,d)*smoothstep(6.,11.,d)', 'mix(.35,1.,uStorm.x)')
const SPLASH_VS = /* glsl */ `${HEAD}in vec3 position;in vec4 aA;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;${TOP}out vec2 v;out vec3 vW;out float vK;
void main(){float t=uTime*(2.3+aA.w)+aA.x*7.,n=floor(t),k=fract(t);vec2 r=vec2(h1(n+aA.y*91.),h1(n*1.7+aA.z*57.)),box=vec2(20.);vec2 p=(fract(r-uEye.xz/box)-.5)*box+uEye.xz;float y=top(p);
v=position.xy;vec3 e=vec3(p.x,y,p.y);float d=length(e-uEye);vW=e;vec4 q;
float up=.26*k*(1.-k)*4.*(.4+aA.y)*(1.+.5*uStorm.x);vec2 out_=(vec2(aA.x,fract(aA.y*7.))-.5)*.20*k;q=viewMatrix*vec4(e+vec3(out_.x,up*.35+.008,out_.y),1.);q.xy+=position.xy*max(.0026,d*.0007);vK=.42*(1.-k);
vK*=smoothstep(7.,4.,d);
gl_Position=y<-90.||aA.w>uRain*mix(.6,1.,uStorm.x)||abs(y-uEye.y)>9.?vec4(2.,2.,2.,1.):projectionMatrix*q;}`
/** Water off an eave, a ledge, a stair's cheek or a spout: spots that lie still in the world are tried, and those just inside a sharp edge of the map let a string of drops down to what lies below. */
const EAVE_VS = /* glsl */ `${HEAD}in vec3 position;in vec4 aA;uniform float uDrip;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;${TOP}out vec2 v;out vec3 vW;out float vK;
void main(){v=vec2(0.);vW=vec3(0.);vK=0.;gl_Position=vec4(2.,2.,2.,1.);vec2 box=vec2(30.),p=(fract(aA.xy-uEye.xz/box)-.5)*box+uEye.xz;float d=length(p-uEye.xz);if(uDrip<.02||d>15.)return;float y=top(p);if(y<-90.||y<uEye.y-4.||y>uEye.y+14.)return;
float low=y;vec2 to=vec2(0.);for(int i=0;i<4;i++){float a=(float(i)+.5*step(.5,aA.z))*1.5708;vec2 q=vec2(cos(a),sin(a));float t=top(p+q*.34);if(t<low&&t>-90.){low=t;to=q;}}
float drop=y-low;if(drop<.7)return;p+=to*.36;drop=min(drop,9.);float h=position.y*.5+.5,down=(1.-h)*drop;vec3 e=vec3(p.x,y-.04-down,p.y);e.xz+=vec2(.9,.45)*uBlow.w*down*.035;vec3 s=normalize(cross(vec3(0.,1.,0.),e-uEye));float near=length(e-uEye),w=max(.0013+.0022*fract(aA.w*7.),near*.0008);
vW=e+s*position.x*w;v=vec2(position.x,down*(1.+.25*sqrt(down))*-1.);vK=floor(aA.w*50.)+.95*(.35+.65*uStorm.x)*smoothstep(15.,10.,d)*smoothstep(1.,4.5,near)*step(aA.w,uDrip*uDrip);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`
/** A curtain of rain some way off, in gusts one can watch come over the court. */
const VEIL_VS = /* glsl */ `${HEAD}in vec3 position;in vec4 aA;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;${TOP}out vec2 v;out vec3 vW;out float vK;
void main(){vec2 box=vec2(130.),p=(fract(aA.xy+(uBlow.x*vec2(.9,.45)*.6-uEye.xz)/box)-.5)*box+uEye.xz;vec2 to=p-uEye.xz;float d=length(to);vec2 s=vec2(-to.y,to.x)/max(d,.1);float h=position.y*16.+9.;vW=vec3(p.x+s.x*position.x*17.,uEye.y+h,p.y+s.y*position.x*17.);
v=vec2(position.x,h);float k=smoothstep(16.,28.,d)*smoothstep(64.,48.,d)*uStorm.x*min(1.,uRain*1.5);vK=floor(aA.z*40.)+.95*k;gl_Position=k<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vW,1.);}`
const LIT = /* glsl */ `void main(){float a=A;if(a<.004)discard;vec3 l,c=uSky*mix(1.05,.62,uStorm.x)+uLampCol*.004+uSunCol*.10+uGoldCol*.10;c+=torch(vW,l)*.5;o=vec4(c*a,a);}`
const FS = (a: string, more = '') => /* glsl */ `${HEAD}in vec2 v;in vec3 vW;in float vK;out vec4 o;
${LIGHT}${more}
${LIT.replace('=A;', `=${a};`)}`
const VEIL = /* glsl */ `uniform sampler2D uMapR;uniform mat4 uShR;uniform vec4 uBlow;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float veil(){vec4 a=uShR*vec4(vW,1.);float air=0.;for(int i=0;i<4;i++){vec2 q=vec2(i<2?-1.:1.,(i&1)==0?-1.:1.)*(i==0||i==3?.35:1.)*.011;air+=step(a.z*.5+.5-.002,textureLod(uMapR,a.xy*.5+.5+q,0.).r)*.25;}if(air<=0.)return 0.;float own=floor(vK),x=v.x*17.+v.y*.05*uBlow.w,y=v.y+uBlow.z*9.;
float st=n2(vec2(x*.7+own*13.,y*.06))*.6+n2(vec2(x*2.1+own*7.,y*.10))*.4,g=n2(vec2(x*.16+own*3.,v.y*.07+uTime*.35));return air*fract(vK)*.075*mix(1.,.5,uW.z)*(.35+.65*smoothstep(.1,.9,st))*smoothstep(.2,.8,g)*smoothstep(1.,.25,abs(v.x))*smoothstep(-7.,-2.,v.y)*smoothstep(25.,5.,v.y+9.*n2(vec2(x*.23+own*5.,1.)));}`
const EAVE = /* glsl */ `float eave(){float own=floor(vK),x=v.y*2.1+uTime*(3.6+.02*own)+own*.37,f=fract(x);return fract(vK)*.42*(1.-v.x*v.x)*smoothstep(0.,.10,f)*smoothstep(.55+.3*fract(own*.37),.12,f)*step(.25,fract(sin(floor(x)*12.9+own*4.1)*437.5));}`

/** How many of its parts the first drop needs. */
export const LEAD = 2

export class Rain {
  private eye = { value: new THREE.Vector3() }
  /** How much still runs off the eaves: it goes on for a while after the last drop has fallen, thinner and thinner. */
  private drip = { value: 0 }
  private blow = { value: new THREE.Vector4() }
  private group = new THREE.Group()
  private veils: THREE.Mesh
  /** What was asked for, and how hard it rains now, and how much of that is storm. */
  private now = 0
  private cover = 0
  private hard = 0
  constructor(scene: THREE.Scene, private u: U, raw: Raw, tier: 'low' | 'medium' | 'high') {
    const n = { low: 1400, medium: 3400, high: 6400 }[tier]; this.group.name = 'rain'; this.group.visible = false; scene.add(this.group)
    const put = (count: number, vs: string, a: string, more = '') => {
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aA', new THREE.InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, () => Math.random()), 4)); g.instanceCount = count
      const m = new THREE.Mesh(g, raw(vs, FS(a, more), { ...u, uEye: this.eye, uBlow: this.blow, uDrip: this.drip }, { transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 23; this.group.add(m); return m
    }
    const streak = '*(1.-v.x*v.x)*(1.-v.y*v.y)'
    this.veils = put({ low: 7, medium: 11, high: 16 }[tier], VEIL_VS, 'veil()', VEIL); put(Math.round(n * 2.4), MID_VS, `vK*.20${streak}`); put(n, EAVE_VS, 'eave()', EAVE)
    put(Math.round(n * 1.6), NEAR_VS, `vK*.24${streak}`); put(n, SPLASH_VS, 'vK*smoothstep(1.,.3,length(v))')
  }
  /** The falling drops first, near and further off: rain begins with these two (LEAD). */
  get parts() { const c = this.group.children as THREE.Mesh[]; return [3, 1, 4, 2, 0].map((i) => c[i]!) }
  /** Full storm about a place, for one drawing nobody sees; what it gives back undoes it. */
  shown(eye: THREE.Vector3) {
    const s = this.u.uStorm.value as THREE.Vector4, was = [this.u.uRain.value as number, s.clone(), this.eye.value.clone(), this.drip.value] as const; this.drip.value = 1; this.u.uRain.value = 1; s.set(1, 1, 0, 1); this.eye.value.copy(eye)
    return () => { this.u.uRain.value = was[0]; s.copy(was[1]); this.eye.value.copy(was[2]); this.drip.value = was[3] }
  }
  /** How far the storm has come up, 0 to 1. */
  get storm() { return this.hard }
  /** 2 while the weather is turning, when light and reflections have to be set again; 1 while only the mist goes, which asks for the light alone. `open`: open sky can be seen from here; `dry`: the eye is under water; `ready`: the drops can be drawn: until then only cloud gathers. */
  update(dt: number, on: boolean, storm: boolean, eye: THREE.Vector3, open: boolean, dry: boolean, ready = true) {
    const go = (was: number, want: number, up: number, down: number) => (want > was ? Math.min(want, was + dt / up) : Math.max(want, was - dt / down)), was = this.now, rough = this.hard, s = this.u.uStorm.value as THREE.Vector4, misty = s.w, dull = this.cover
    this.now = go(was, on && ready && dull >= 0.2 ? 1 : 0, 5, 7); this.cover = Math.max(this.now, go(dull, on || this.now > 0.3 ? 1 : 0, 3.5, 8)); this.hard = go(rough, on && storm && this.now > 0 ? 1 : 0, 7, 6); s.w = this.hard >= misty ? this.hard : Math.max(0, misty - dt / 100)
    if (this.now === 0 && was === 0 && misty === 0 && this.cover === 0 && dull === 0 && this.drip.value === 0) { this.group.visible = false; return 0 }
    const t = this.u.uTime.value as number, wave = 0.5 + 0.28 * Math.sin(t * 0.41) + 0.22 * Math.sin(t * 0.97 + 1.7 * Math.sin(t * 0.23)), b = this.blow.value
    s.x = this.hard * this.hard * (3 - 2 * this.hard); s.y = s.x * wave * wave; b.w = 1 + s.x * (0.8 + 4.2 * wave * wave); b.x += b.w * dt; b.z += dt * (1 + 0.3 * s.x)
    this.u.uRain.value = this.now * this.now * (3 - 2 * this.now); this.u.uCloudy.value = this.cover * (2 - this.cover) /* seen to begin at once */; this.drip.value = Math.max(this.u.uRain.value as number, this.drip.value - dt / 16); this.eye.value.copy(eye); this.group.visible = Math.max(this.now, this.drip.value) > 0.01 && open && !dry; this.veils.visible = this.hard > 0.02
    return was !== this.now || rough !== this.hard || dull !== this.cover ? 2 : misty !== s.w ? 1 : 0
  }
}
