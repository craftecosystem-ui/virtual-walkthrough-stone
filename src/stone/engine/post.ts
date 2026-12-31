/**
 * The camera. The scene arrives in linear HDR; here it gets contact shading, the lens's bloom, exposure, an AgX film curve
 * (bright colours go to white the way film does, instead of turning neon), a slight vignette and grain.
 */
import * as THREE from 'three'
import { graded } from '../sutradhar/light'
import { setting } from '../sutradhar/lines'
import type { Tier } from './state'

const VS = `precision highp float;in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`
const H = `precision highp float;precision highp sampler2D;in vec2 v;out vec4 o;`
/**
 * How far off a point is, from its depth. Nearly all depths lie a hair below one, and the usual way takes them from numbers beside one: what is left over holds few true figures, and on a chip that reckons
 * coarsely it holds none. Flat stone twenty metres off then looks rough, its hollows' shade closes over it, and where no sun falls the wall is black (a OnePlus Pad 4 in the Court). So what is missing to one
 * is taken first, which is exact, and the lens's own small rest is worked out in the page, in long numbers (`rest`).
 */
const FAR = `float off(float d,vec2 z){return z.x/(z.y-2.*(1.-d));}`
export const rest = (cam: THREE.Camera): [number, number] => [cam.projectionMatrix.elements[14]!, 1 + cam.projectionMatrix.elements[10]!]
const AO = `${H}uniform sampler2D uD;uniform mat4 uP;uniform vec2 uZ;uniform vec2 uPx;uniform float uNF;
${FAR}
float z(vec2 u){return off(texture(uD,u).r,uZ);}
/** Where a pixel's surface is, from the centre of the depth texel that is really read: half a texel off, slanted walls show upright stripes. */
vec3 at(vec2 u){vec2 s=vec2(textureSize(uD,0));u=(clamp(floor(u*s),vec2(0.),s-1.)+.5)/s;float q=z(u);return vec3((u*2.-1.)*vec2(1./uP[0][0],1./uP[1][1])*q,-q);}
void main(){vec3 p=at(v);if(!(-p.z<=uNF)){o=vec4(1.,-p.z<6e4?-p.z:6e4,0.,1.);return;}
vec3 l=p-at(v-vec2(uPx.x,0.)),r=at(v+vec2(uPx.x,0.))-p,b=p-at(v-vec2(0.,uPx.y)),t=at(v+vec2(0.,uPx.y))-p;vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));
// sixteen turns of the same looks, one for each pixel of a four by four tile, which the smoothing afterwards takes in exactly: no pattern is left over
ivec2 t4=ivec2(gl_FragCoord.xy)&3;int b4=((t4.x^t4.y)&1)*8+(t4.y&1)*4+(((t4.x^t4.y)>>1)&1)*2+((t4.y>>1)&1);float R=.55,a=(float(b4)+.5)*.3926991,s=0.;float px=min(R*uP[1][1]*.5/-p.z,.18);
for(int i=0;i<12;i++){float f=(float(i)+.5+.9*(fract(float(b4)*.618034)-.5))/12.;float g=a+float(i)*2.39996;vec2 q=vec2(cos(g)*uPx.x/uPx.y,sin(g))*f*px;vec3 d=at(v+q)-p;float d2=dot(d,d);s+=max(0.,dot(d,n)-.012+p.z*.0012)/(d2+.02)*smoothstep(R*R*1.6,0.,d2);}
o=vec4(pow(clamp(1.-s*.115,0.,1.),1.35),-p.z,0.,1.);}`
// A chip that makes "no number" of one point must not lose the picture by it: the glow would carry it over everything, and the eye would never forget it. Such a point counts as dark, and shows the glow about it.
const DOWN = `${H}uniform sampler2D uT;uniform vec2 uPx;uniform float uFirst;vec3 k(vec3 c){c=mix(vec3(0.),min(c,vec3(60.)),greaterThanEqual(c,vec3(-1e4)));return uFirst>.5?c/(1.+dot(c,vec3(.3,.5,.2))*.15):c;}/* the fourth: how bright it is to the eye, the moon left out (moon.ts) */vec4 s(vec2 u){vec4 c=texture(uT,u);return vec4(k(c.rgb),uFirst>.5?dot(k(c.rgb*(c.a>78.?exp2((c.a-100.)*.25):1.)),vec3(.3,.55,.15)):c.a);}void main(){o=(s(v+uPx*vec2(-1.,-1.))+s(v+uPx*vec2(1.,-1.))+s(v+uPx*vec2(-1.,1.))+s(v+uPx*vec2(1.,1.)))*.125+s(v)*.25+(s(v+uPx*vec2(0.,2.))+s(v-uPx*vec2(0.,2.))+s(v+uPx*vec2(2.,0.))+s(v-uPx*vec2(2.,0.)))*.0625;}`
/** Each sheet of the glow laid over the one twice as large. One look between four points is enough: nine looks about it, each a quarter of a point apart, lie on the same slope and come to the same. */
const UP = `${H}uniform sampler2D uT;uniform sampler2D uB;void main(){o=vec4(mix(texture(uB,v).rgb,texture(uT,v).rgb,.62),1.);}`
/** The eye: one pixel that remembers how bright the view has been. */
const EYE = `${H}uniform sampler2D uT;uniform sampler2D uP;uniform float uK;uniform float uMoon;void main(){float s=0.,w=0.;for(int i=0;i<8;i++)for(int j=0;j<6;j++){vec2 u=(vec2(i,j)+.5)/vec2(8.,6.);float g=exp(-dot(u-vec2(.5,.42),u-vec2(.5,.42))*5.);vec4 t=texture(uT,u);s+=g*log2(max(uMoon>.5?t.a:dot(t.rgb,vec3(.3,.55,.15)),1e-5));w+=g;}float b=texture(uP,vec2(.5)).r,n=s/w;if(!(n>-60.&&n<60.))n=b;if(!(b>-60.&&b<60.))b=n;if(!(b>-60.&&b<60.))b=n=0.;o=vec4(mix(b,n,uK),0.,0.,1.);}`
const FINAL = `${H}uniform sampler2D uD;uniform vec2 uZ;uniform sampler2D uE;uniform sampler2D uC;uniform sampler2D uB;uniform sampler2D uA;uniform float uAO;uniform float uExpo;uniform vec2 uPx;uniform float uTime;uniform float uBloom;uniform float uFade;uniform float uLens;uniform vec3 uWB;uniform vec2 uWet;
${FAR}
vec3 agx(vec3 c){c=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*c;c=clamp((log2(max(c,vec3(1e-10)))+12.47393)/(4.026069+12.47393),0.,1.);vec3 x2=c*c,x4=x2*x2;c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;
float l=dot(c,vec3(.2126,.7152,.0722));c=max(l+(c-l)*1.02,0.);c=pow(c,vec3(1.08));
c=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*c;return pow(max(c,0.),vec3(2.2));}
/** Under water the view sways; coming up, it runs down the eyes for a moment. */
vec2 sway(vec2 p){if(uWet.x>.5)p+=vec2(sin(p.y*9.+uTime*1.1),cos(p.x*8.-uTime*.9))*.0022;else if(uWet.y<2.2){float k=1.-uWet.y/2.2;for(int i=0;i<2;i++){vec2 g=i==0?vec2(17.,7.):vec2(9.,4.),q=p*g+vec2(0.,uWet.y*(i==0?2.6:1.5)+3.*float(i));vec2 c=floor(q),f=fract(q)-.5;float r=fract(sin(dot(c,vec2(12.7,78.2)))*4375.5);vec2 d=f-vec2(r-.5,fract(r*7.)-.5)*.5;p+=d*exp(-dot(d,d)*(26.+30.*r))*step(.35,r)*k*vec2(.05,.09);}p.y+=sin(p.x*30.+uWet.y*5.)*.004*k*k;}return p;}
void main(){vec2 v=sway(v);vec3 c=texture(uC,v).rgb;if(!(dot(c,vec3(1.))>-1e4))c=textureLod(uB,v,0.).rgb;
float adapt=clamp(pow(.17/max(exp2(texture(uE,vec2(.5)).r)*uExpo,1e-4),.55),.62,2.3);
float deep=texture(uD,v).r;
// nothing stands in the sky, so no shade is asked for there: at the very end of the depth some chips divide by nought, and "no number" shows black
if(uAO>.5&&deep<.9999){float far=off(deep,uZ),w=0.,s=0.; // the shade is worked out at half the size, but which of its points belong to this one is asked of the full picture: an edge stays as fine as the stone's
for(int i=-2;i<=1;i++)for(int j=-2;j<=1;j++){vec2 q=texture(uA,v+(vec2(i,j)+.5)*uPx*2.).rg;float k=exp(-abs(q.g-far)*10./(1.+far*.12))+1e-5;s+=q.r*k;w+=k;}float a=s/w;if(!(a>=0.&&a<=1.))a=1.;float L=dot(c,vec3(.3,.5,.2))*uExpo*adapt;c*=mix(a,1.,smoothstep(.35,1.6,L)*.65);}
c=mix(c,texture(uB,v).rgb,uBloom);c*=uExpo*adapt*uWB;vec2 q=v-.5;c*=1.-dot(q,q)*.55*uLens;c=agx(c);
c=mix(c*12.92,1.055*pow(max(c,vec3(.0001)),vec3(1./2.4))-.055,step(.0031308,c));c+=uLens*(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.006; // still, and only enough to keep a clear sky from banding

o=vec4(c*uFade,1.);}`

/** Of the points that are near, the share in deep shade; null where too little is near to tell. Rows of the shade's picture: how much light is left, and how far off. */
/** Reading a row of the picture back waits for all that was handed to the chip before it: in the middle of setting up a room that is a second on a laptop, and many where a chip is slow. So a look that is due waits for a quiet moment, but not for ever: a chip that draws wrongly is to be found out. */
export const PUT_OFF = 6000
export const mayLook = (now: number, due: number, busy: boolean) => now >= due && (!busy || now >= due + PUT_OFF)
export function shadeShare(rows: Uint16Array[]): number | null {
  let near = 0, dark = 0, all = 0
  for (const r of rows) for (let i = 0; i < r.length; i += 4) { all++; const a = THREE.DataUtils.fromHalfFloat(r[i]!), z = THREE.DataUtils.fromHalfFloat(r[i + 1]!); if (!(z < 45)) continue; near++; if (!(a > 0.35)) dark++ }
  return near < all * 0.2 ? null : dark / near
}

export class Post {
  scene: THREE.WebGLRenderTarget
  private ao: THREE.WebGLRenderTarget
  private mips: THREE.WebGLRenderTarget[] = []
  private ups: THREE.WebGLRenderTarget[] = []
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private quad: THREE.Mesh
  private s = new THREE.Scene()
  private m: Record<'ao' | 'down' | 'up' | 'final' | 'eye', THREE.RawShaderMaterial>
  /** Every frame is whole in itself: edges are smoothed by the graphics chip, four looks to a pixel, and nothing is carried over from the frame before, so nothing can trail or flicker behind a thing that turns. */
  samples: number
  private eyes: THREE.WebGLRenderTarget[] = []
  /** Jump straight to the right brightness: after a cut, or before a photograph. */
  snap = true
  private last = 0
  /** The eye has got used to the light and keeps to it: a pale side and a dark side of the work in the hand must not make the room pulse. */
  settled = false
  fade = 1
  /** 0 while stone in sight is still on its way. */
  shut = 1
  /** The visitor's own eyelids, on top of the page's fades. */
  lid = 1
  /** The moon is up: the eye sets its opening by the sky as it is without it. */
  moon = false
  /** Vignette and grain; a headset's off-centre eyes get neither. */
  lens = 1
  /** Eyes under water, and seconds since they came out of it. */
  wet = new THREE.Vector2(0, 99)
  /** What the eye takes for white in this room. */
  wb = new THREE.Vector3(1, 1, 1)
  /** The brightness the eye has settled on, one texel, for anything that must undo it. */
  get seen() { return this.eyes[0].texture }
  constructor(private gl: THREE.WebGLRenderer, private tier: Tier, samples = 4) {
    this.samples = samples
    const T = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false } as const
    this.scene = new THREE.WebGLRenderTarget(4, 4, { ...T, depthBuffer: true, samples: this.samples, resolveDepthBuffer: tier !== 'low' /* only the hollows' shade reads it, which low has not */, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) })
    this.ao = new THREE.WebGLRenderTarget(4, 4, { ...T, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
    for (let i = 0; i < 2; i++) this.eyes.push(new THREE.WebGLRenderTarget(1, 1, { ...T, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }))
    for (let i = 0; i < 6; i++) { this.mips.push(new THREE.WebGLRenderTarget(4, 4, T)); if (i < 5) this.ups.push(new THREE.WebGLRenderTarget(4, 4, T)) }
    const mk = (fs: string, u: Record<string, unknown>) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])) }), px = () => new THREE.Vector2()
    this.m = { ao: mk(AO, { uD: null, uP: new THREE.Matrix4(), uZ: new THREE.Vector2(), uPx: px(), uNF: 45 }), down: mk(DOWN, { uT: null, uPx: px(), uFirst: 0 }), up: mk(UP, { uT: null, uB: null }), eye: mk(EYE, { uT: null, uP: null, uK: 1, uMoon: 0 }), final: mk(graded(FINAL, tier), { uD: null, uZ: new THREE.Vector2(), uE: null, uC: null, uB: null, uA: null, uAO: 1, uExpo: 1, uPx: px(), uTime: 0, uBloom: 0.05 * setting('quality', 'glow', { quality: tier }), uFade: 1, uLens: 1, uWet: new THREE.Vector2(0, 99), uWB: new THREE.Vector3(1, 1, 1) }) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.quad = new THREE.Mesh(g, this.m.final); this.quad.frustumCulled = false; this.s.add(this.quad)
  }
  size(w: number, h: number) {
    const r = (x: number) => Math.max(4, Math.round(x)); w = r(w); h = r(h); this.scene.setSize(w, h); this.ao.setSize(w >> 1, h >> 1)
    for (const l of [this.mips, this.ups]) l.forEach((m, i) => m.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))))
  }
  private draw(m: THREE.RawShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.gl.setRenderTarget(to); this.gl.render(this.s, this.cam) }
  run(cam: THREE.PerspectiveCamera, expo: number, time: number, still: THREE.Texture | null = null, to: THREE.WebGLRenderTarget | null = null) {
    const { ao, down, up, final, eye } = this.m, on = this.tier !== 'low' && !still && !this.unshaded
    if (on) { ao.uniforms.uD.value = this.scene.depthTexture; ao.uniforms.uP.value.copy(cam.projectionMatrix); ao.uniforms.uZ.value.set(...rest(cam)); ao.uniforms.uPx.value.set(1 / this.ao.width, 1 / this.ao.height); this.draw(ao, this.ao); void this.judge() }
    const pic = still ?? this.scene.texture; let src: THREE.Texture = pic
    this.mips.forEach((m, i) => { down.uniforms.uT.value = src; down.uniforms.uFirst.value = i === 0 ? 1 : 0; down.uniforms.uPx.value.set(0.5 / m.width, 0.5 / m.height); this.draw(down, m); src = m.texture })
    { const dt = Math.min(0.2, Math.max(0, time - this.last)); this.last = time; eye.uniforms.uT.value = this.mips[5].texture; eye.uniforms.uMoon.value = this.moon ? 1 : 0; eye.uniforms.uP.value = this.eyes[0].texture; eye.uniforms.uK.value = still ? 0 : this.snap ? 1 : this.settled ? 0 : 1 - Math.exp(-dt * 1.4); this.snap = false; this.draw(eye, this.eyes[1]); this.eyes.reverse(); final.uniforms.uE.value = this.eyes[0].texture }
    for (let i = 4; i >= 0; i--) { up.uniforms.uT.value = src; up.uniforms.uB.value = this.mips[i].texture; this.draw(up, this.ups[i]); src = this.ups[i].texture }
    const f = final.uniforms; f.uC.value = pic; f.uB.value = src; f.uA.value = this.ao.texture; f.uAO.value = on ? 1 : 0; f.uD.value = on ? this.scene.depthTexture : null; f.uZ.value.set(...rest(cam)); f.uExpo.value = expo; f.uTime.value = time; f.uFade.value = this.fade * this.lid * this.shut; f.uLens.value = this.lens; f.uWB.value = this.wb; f.uWet.value = this.wet; f.uPx.value.set(1 / this.scene.width, 1 / this.scene.height)
    this.draw(final, to)
  }
  /** The hollows' shade is left out on this chip: it came out wrong. */
  unshaded = false
  /** What the looks at it found: the share of near points that lie in deep shade. */
  readonly found: number[] = []
  private look = { at: 0, busy: false }
  /** Whether the chip has its hands full: a look back then waits. */
  occupied = () => false
  /** Four looks, some seconds apart, at three rows of the shade as this chip worked it out, fetched without waiting for them. In a true picture most stone is flat and has none; where half of all that is near lies in deep shade, twice, the chip cannot do it. */
  private async judge() {
    const k = this.look, now = performance.now(); if (k.busy || this.found.length >= 4 || !mayLook(now, k.at, this.occupied())) return
    k.busy = true; k.at = now + 3000
    try {
      const t = this.ao, w = t.width, rows = await Promise.all([0.25, 0.45, 0.65].map((y) => this.gl.readRenderTargetPixelsAsync(t, 0, Math.floor(y * t.height), w, 1, new Uint16Array(w * 4)) as Promise<Uint16Array>)), s = shadeShare(rows)
      if (s !== null) { this.found.push(s); if (this.found.filter((v) => v > 0.5).length > 1) { this.unshaded = true; console.warn('[stone] the shade in hollows comes out wrong on this chip and is left out', this.found) } }
    } catch { k.at = Infinity /* it cannot be read here */ } finally { k.busy = false }
  }
  dispose() { for (const t of [this.scene, this.ao, ...this.mips, ...this.ups, ...this.eyes]) t.dispose(); this.scene.depthTexture?.dispose(); for (const m of Object.values(this.m)) m.dispose(); this.quad.geometry.dispose() }
}
