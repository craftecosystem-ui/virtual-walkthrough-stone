/**
 * Rain over the mountain. A map of the world seen from straight above says how high the topmost surface is at every spot, so
 * a drop ends on the roof, stair or water it meets, a splash stands there, and rooms under the rock stay dry.
 * The wet stone, the grey sky and the rings on the pools are in shaders.ts, all driven by one number, uRain.
 */
import * as THREE from 'three'
import { HEAD, LIGHT } from './shaders'
import { setting } from '../sutradhar/settings'

type U = Record<string, THREE.IUniform>
type Raw = (vs: string, fs: string, u: U, o?: THREE.ShaderMaterialParameters) => THREE.RawShaderMaterial
export const rainUniforms = (): U => ({ uRain: { value: 0 }, uTorch: { value: new THREE.Vector4() }, uMapR: { value: null }, uShR: { value: new THREE.Matrix4() } })

const TOP = /* glsl */ `uniform sampler2D uMapR;uniform mat4 uShR;uniform float uRain;uniform float uTime;uniform vec3 uEye;
/** Height of the topmost surface over a spot; far below the world where the map does not reach. */
float top(vec2 p){vec4 a=uShR*vec4(p.x,0.,p.y,1.),b=uShR*vec4(p.x,1.,p.y,1.);vec2 u=a.xy*.5+.5;if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.))))return -99.;float d=textureLod(uMapR,u,0.).r*2.-1.;return d>.9999?-99.:(d-a.z)/(b.z-a.z);}
float h1(float n){return fract(sin(n*12.9898)*43758.5453);}`
const FALL_VS = /* glsl */ `${HEAD}in vec3 position;in vec4 aA;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;${TOP}out vec2 v;out vec3 vW;out float vK;
void main(){vec3 box=vec3(22.,16.,22.),vel=vec3(.9,-8.2-1.6*aA.w,.45);vec3 p=(fract(aA.xyz+(vel*uTime-uEye)/box)-.5)*box+uEye;v=position.xy;
float t=top(p.xz);vec3 q=p-normalize(vel)*position.y*.24;vec3 s=normalize(cross(vel,p-uEye));float d=length(p-uEye),w=max(.0022,d*.0009);vW=q+s*position.x*w;
vK=(.0022/w)*smoothstep(11.,7.,d)*smoothstep(.4,1.4,d);bool off=p.y<t||aA.w>uRain;gl_Position=off?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vW,1.);}`
const SPLASH_VS = /* glsl */ `${HEAD}in vec3 position;in vec4 aA;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;${TOP}out vec2 v;out vec3 vW;out float vK;
void main(){float t=uTime*(2.3+aA.w)+aA.x*7.,n=floor(t),k=fract(t);vec2 r=vec2(h1(n+aA.y*91.),h1(n*1.7+aA.z*57.)),box=vec2(20.);vec2 p=(fract(r-uEye.xz/box)-.5)*box+uEye.xz;float y=top(p);
v=position.xy;vec3 e=vec3(p.x,y,p.y);float d=length(e-uEye);vW=e;vec4 q;
if(aA.z<.5){v=position.xy;float s=mix(.008,.075,sqrt(k));q=viewMatrix*vec4(e+vec3(position.x*s,.012,position.y*s),1.);vK=(1.-k)*(1.-k)*.55;} // a ring spreading on the wet stone
else{v=position.xy*.3+vec2(9.,0.);float up=.30*k*(1.-k)*4.*(.5+aA.y);vec2 out_=(vec2(aA.x,fract(aA.y*7.))-.5)*.22*k;q=viewMatrix*vec4(e+vec3(out_.x,up*.35+.01,out_.y),1.);q.xy+=position.xy*max(.0035,d*.0008);vK=.8*(1.-k);} // and a drop thrown up from it
vK*=smoothstep(10.,6.,d);
gl_Position=y<-90.||aA.w>uRain||abs(y-uEye.y)>9.?vec4(2.,2.,2.,1.):projectionMatrix*q;}`
const FS = (a: string) => /* glsl */ `${HEAD}in vec2 v;in vec3 vW;in float vK;out vec4 o;
${LIGHT}
void main(){float a=vK*(${a});vec3 l,c=uSky*1.25+uLampCol*.012;c+=torch(vW,l)*.5;o=vec4(c*a,a);}`

export class Rain {
  private eye = { value: new THREE.Vector3() }
  private group = new THREE.Group()
  /** What was asked for, and how hard it rains now. */
  private now = 0
  constructor(scene: THREE.Scene, private u: U, raw: Raw, tier: 'low' | 'medium' | 'high') {
    const n = { low: 900, medium: 2200, high: 4200 }[tier]; this.group.name = 'rain'; this.group.visible = false; scene.add(this.group)
    const put = (count: number, vs: string, a: string) => {
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aA', new THREE.InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, () => Math.random()), 4)); g.instanceCount = count
      const m = new THREE.Mesh(g, raw(vs, FS(a), { ...u, uEye: this.eye }, { transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = 23; this.group.add(m)
    }
    put(n, FALL_VS, '.62*(1.-v.x*v.x)*(1.-v.y*v.y)'); put(n, SPLASH_VS, 'v.x>5.?smoothstep(.3,.1,length(v-vec2(9.,0.))):smoothstep(.5,.8,length(v))*smoothstep(1.,.86,length(v))')
  }
  /** Returns true while the weather is turning, when the light has to be set again. */
  update(dt: number, on: boolean, eye: THREE.Vector3, outside: boolean, dry: boolean) {
    const want = on ? 1 : 0, was = this.now; this.now = want > was ? Math.min(1, was + dt / 5) : Math.max(0, was - dt / 7)
    this.u.uRain.value = this.now * this.now * (3 - 2 * this.now) * setting('sky', 'rainStrength'); this.eye.value.copy(eye); this.group.visible = this.now > 0.01 && outside && !dry
    return was !== this.now
  }
}
