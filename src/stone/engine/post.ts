/**
 * The camera. The scene arrives in linear HDR; here it gets contact shading, the lens's bloom, exposure, an AgX film curve
 * (bright colours go to white the way film does, instead of turning neon), a slight vignette and grain.
 */
import * as THREE from 'three'
import type { Tier } from './state'

const VS = `precision highp float;in vec3 position;out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`
const H = `precision highp float;in vec2 v;out vec4 o;`
const AO = `${H}uniform sampler2D uD;uniform mat4 uP;uniform vec2 uPx;uniform float uNF;uniform float uN;
float z(vec2 u){float d=texture(uD,u).r*2.-1.;return uP[3][2]/(d+uP[2][2]);}
/** Where a pixel's surface is, from the centre of the depth texel that is really read: half a texel off, slanted walls show upright stripes. */
vec3 at(vec2 u){vec2 s=vec2(textureSize(uD,0));u=(clamp(floor(u*s),vec2(0.),s-1.)+.5)/s;float q=z(u);return vec3((u*2.-1.)*vec2(1./uP[0][0],1./uP[1][1])*q,-q);}
void main(){vec3 p=at(v);if(-p.z>uNF){o=vec4(1.,-p.z,0.,1.);return;}
vec3 l=p-at(v-vec2(uPx.x,0.)),r=at(v+vec2(uPx.x,0.))-p,b=p-at(v-vec2(0.,uPx.y)),t=at(v+vec2(0.,uPx.y))-p;vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r,abs(b.z)<abs(t.z)?b:t));
float R=.55,a=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy)+5.588238*uN,vec2(.06711056,.00583715))))*6.2831,s=0.;float px=min(R*uP[1][1]*.5/-p.z,.18);
for(int i=0;i<8;i++){float f=(float(i)+.5)/8.;float g=a+float(i)*2.39996;vec2 q=vec2(cos(g)*uPx.x/uPx.y,sin(g))*f*px;vec3 d=at(v+q)-p;float d2=dot(d,d);s+=max(0.,dot(d,n)-.012+p.z*.0012)/(d2+.02)*smoothstep(R*R*1.6,0.,d2);}
o=vec4(pow(clamp(1.-s*.1725,0.,1.),1.35),-p.z,0.,1.);}`
const DOWN = `${H}uniform sampler2D uT;uniform vec2 uPx;uniform float uFirst;vec3 s(vec2 u){vec3 c=texture(uT,u).rgb;c=min(c,vec3(60.));return uFirst>.5?c/(1.+dot(c,vec3(.3,.5,.2))*.15):c;}void main(){o=vec4((s(v+uPx*vec2(-1.,-1.))+s(v+uPx*vec2(1.,-1.))+s(v+uPx*vec2(-1.,1.))+s(v+uPx*vec2(1.,1.)))*.125+s(v)*.25+(s(v+uPx*vec2(0.,2.))+s(v-uPx*vec2(0.,2.))+s(v+uPx*vec2(2.,0.))+s(v-uPx*vec2(2.,0.)))*.0625,1.);}`
const UP = `${H}uniform sampler2D uT;uniform sampler2D uB;uniform vec2 uPx;void main(){vec3 c=texture(uT,v).rgb*4.;for(int i=0;i<4;i++){float s=i<2?1.:-1.;vec2 d=i%2==0?vec2(s,0.):vec2(0.,s);c+=texture(uT,v+d*uPx).rgb*2.;c+=texture(uT,v+vec2(d.x+d.y,d.y-d.x)*uPx).rgb;}o=vec4(mix(texture(uB,v).rgb,c/16.,.62),1.);}`
/** The eye: one pixel that remembers how bright the view has been. */
const EYE = `${H}uniform sampler2D uT;uniform sampler2D uP;uniform float uK;void main(){float s=0.,w=0.;for(int i=0;i<8;i++)for(int j=0;j<6;j++){vec2 u=(vec2(i,j)+.5)/vec2(8.,6.);float g=exp(-dot(u-vec2(.5,.42),u-vec2(.5,.42))*5.);s+=g*log2(max(dot(texture(uT,u).rgb,vec3(.3,.55,.15)),1e-5));w+=g;}o=vec4(mix(texture(uP,vec2(.5)).r,s/w,uK),0.,0.,1.);}`
/**
 * Every frame looks at the world from a hair's breadth to one side, and this gathers those looks into one picture at the size of the canvas:
 * finer than any single frame, and still where a single frame would crawl. Each point is followed back to where it was a moment ago (from its
 * depth and the last camera); what the past cannot know (things that moved, corners just turned) is held to the colours round it now.
 */
const GATHER = `${H}uniform sampler2D uC;uniform sampler2D uD;uniform sampler2D uH;uniform mat4 uBack;uniform vec2 uIn;uniform vec2 uOut;uniform vec2 uJit;uniform float uNew;uniform sampler2D uA;uniform float uAO;
vec3 yc(vec3 c){c=min(c,vec3(60.));c/=1.+dot(c,vec3(.25,.5,.25));return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25)));}
vec3 cy(vec3 c){vec3 q=vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z);return max(q,0.)/max(1.-c.x,.004);}
vec3 past(vec2 u){vec2 p=u*uOut,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,a=(c-1.)/uOut,b=(c+w2/w)/uOut,d=(c+2.)/uOut;
vec3 s=yc(texture(uH,vec2(b.x,b.y)).rgb)*w.x*w.y+yc(texture(uH,vec2(b.x,a.y)).rgb)*w.x*w0.y+yc(texture(uH,vec2(a.x,b.y)).rgb)*w0.x*w.y+yc(texture(uH,vec2(d.x,b.y)).rgb)*w3.x*w.y+yc(texture(uH,vec2(b.x,d.y)).rgb)*w.x*w3.y;return s/(w.x*w.y+w.x*w0.y+w0.x*w.y+w3.x*w.y+w.x*w3.y);}
void main(){vec2 p=v*uIn+uJit,c=floor(p)+.5;vec3 sum=vec3(0.),m1=vec3(0.),m2=vec3(0.);float ws=0.,best=0.,z=1.,calm=1.;vec2 zu=c/uIn;
for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 q=c+vec2(i,j),u=q/uIn,d=q-p;vec4 k4=texture(uC,u);vec3 k=yc(k4.rgb);calm=min(calm,k4.a);float w=exp(-2.6*dot(d,d));sum+=k*w;ws+=w;best=max(best,w);m1+=k;m2+=k*k;float e=texture(uD,u).r;if(e<z){z=e;zu=u;}}
float ao=1.;if(uAO>.5){vec2 t=2./uIn,g=p/uIn;float z0=texture(uA,g).g,w=1e-3,q=w;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 e=texture(uA,g+vec2(i,j)*t).rg;float k=exp(-abs(e.g-z0)*10./(1.+z0*.12));q+=e.r*k;w+=k;}ao=q/w;}
vec3 now=sum/ws;m1/=9.;vec3 sd=sqrt(max(m2/9.-m1*m1,0.));
vec4 h=uBack*vec4(vec3(v,z)*2.-1.,1.);vec2 was=h.xy/h.w*.5+.5;vec2 go=(v-was)*uOut;float fast=length(go);
if(uNew>.5||h.w<=0.||any(lessThan(was,vec2(0.)))||any(greaterThan(was,vec2(1.)))){o=vec4(cy(now),ao);return;}
vec3 old=past(was),half_=sd*mix(1.6,1.0,clamp(fast*.05,0.,1.))+vec3(.0015),dv=old-m1,a=abs(dv/half_);float far=max(a.x,max(a.y,a.z));if(far>1.)old=m1+dv/far;
float ratio=uIn.x*uIn.y/(uOut.x*uOut.y),k=clamp(mix(.055,.11,clamp(fast*.08,0.,1.))*(.35+best)*max(ratio,.45),.02,.35);k=mix(max(k,.6),k,clamp(calm,0.,1.)); // birds, fish and water would be averaged away
o=vec4(cy(mix(old,now,k)),mix(clamp(texture(uH,was).a,ao-.2,ao+.2),ao,k));}`
const FINAL = `${H}uniform sampler2D uE;uniform sampler2D uC;uniform sampler2D uB;uniform sampler2D uA;uniform float uAO;uniform float uExpo;uniform vec2 uPx;uniform float uTime;uniform float uBloom;uniform float uFade;uniform float uLens;uniform vec3 uWB;uniform vec2 uWet;uniform vec2 uOut;uniform float uEdge;
vec3 agx(vec3 c){c=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104)*c;c=clamp((log2(max(c,vec3(1e-10)))+12.47393)/(4.026069+12.47393),0.,1.);vec3 x2=c*c,x4=x2*x2;c=15.5*x4*x2-40.14*x4*c+31.96*x4-6.868*x2*c+.4298*x2+.1191*c-.00232;
float l=dot(c,vec3(.2126,.7152,.0722));c=max(l+(c-l)*1.10,0.);c=pow(c,vec3(1.08));
c=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116)*c;return pow(max(c,0.),vec3(2.2));}
/** Under water the view sways; coming up, it runs down the eyes for a moment. */
vec2 sway(vec2 p){if(uWet.x>.5)p+=vec2(sin(p.y*9.+uTime*1.1),cos(p.x*8.-uTime*.9))*.0022;else if(uWet.y<2.2){float k=1.-uWet.y/2.2;for(int i=0;i<2;i++){vec2 g=i==0?vec2(17.,7.):vec2(9.,4.),q=p*g+vec2(0.,uWet.y*(i==0?2.6:1.5)+3.*float(i));vec2 c=floor(q),f=fract(q)-.5;float r=fract(sin(dot(c,vec2(12.7,78.2)))*4375.5);vec2 d=f-vec2(r-.5,fract(r*7.)-.5)*.5;p+=d*exp(-dot(d,d)*(26.+30.*r))*step(.35,r)*k*vec2(.05,.09);}p.y+=sin(p.x*30.+uWet.y*5.)*.004*k*k;}return p;}
void main(){vec2 v=sway(v);vec3 c=texture(uC,v).rgb;
if(uEdge>0.){vec2 e=1./uOut;vec3 a=texture(uC,v+vec2(e.x,0.)).rgb,b=texture(uC,v-vec2(e.x,0.)).rgb,d=texture(uC,v+vec2(0.,e.y)).rgb,f=texture(uC,v-vec2(0.,e.y)).rgb,lo=min(c,min(min(a,b),min(d,f))),hi=max(c,max(max(a,b),max(d,f)));c=clamp(c+(c*4.-a-b-d-f)*uEdge,lo,hi);}
float adapt=clamp(pow(.17/max(exp2(texture(uE,vec2(.5)).r)*uExpo,1e-4),.55),.62,2.3);
if(uAO>1.5){float a=texture(uC,v).a,L=dot(c,vec3(.3,.5,.2))*uExpo*adapt;c*=mix(a,1.,smoothstep(.35,1.6,L)*.65);}
else if(uAO>.5){vec2 c0=texture(uA,v).rg;float w=0.,s=0.;for(int i=-2;i<=1;i++)for(int j=-2;j<=1;j++){vec2 q=texture(uA,v+(vec2(i,j)+.5)*uPx*2.).rg;float k=exp(-abs(q.g-c0.g)*10./(1.+c0.g*.12));s+=q.r*k;w+=k;}float a=s/max(w,.001);float L=dot(c,vec3(.3,.5,.2))*uExpo*adapt;c*=mix(a,1.,smoothstep(.35,1.6,L)*.65);}
c=mix(c,texture(uB,v).rgb,uBloom);c*=uExpo*adapt*uWB;vec2 q=v-.5;c*=1.-dot(q,q)*.55*uLens;c=agx(c);
c=mix(c*12.92,1.055*pow(max(c,vec3(.0001)),vec3(1./2.4))-.055,step(.0031308,c));float n=fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.9898,78.233)))*43758.5453)-.5;c+=uLens*n*mix(.022,.008,dot(c,vec3(.33)));
o=vec4(c*uFade,1.);}`

export class Post {
  scene: THREE.WebGLRenderTarget
  private ao: THREE.WebGLRenderTarget
  private mips: THREE.WebGLRenderTarget[] = []
  private ups: THREE.WebGLRenderTarget[] = []
  private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private quad: THREE.Mesh
  private s = new THREE.Scene()
  /** The gathered picture, now and a frame ago; none for a headset, whose two eyes would share it. */
  private past: THREE.WebGLRenderTarget[] = []
  private backs = { was: new THREE.Matrix4(), now: new THREE.Matrix4(), inv: new THREE.Matrix4(), at: new THREE.Vector3(), ahead: new THREE.Vector3(), n: 0, empty: true }
  readonly jitter = new THREE.Vector2()
  private m: Record<'ao' | 'down' | 'up' | 'final' | 'eye' | 'gather', THREE.RawShaderMaterial>
  samples = 4
  private eyes: THREE.WebGLRenderTarget[] = []
  /** Jump straight to the right brightness: after a cut, or before a photograph. */
  snap = true
  private last = 0
  fade = 1
  /** The visitor's own eyelids, on top of the page's fades. */
  lid = 1
  /** Vignette and grain; a headset's off-centre eyes get neither. */
  lens = 1
  /** Eyes under water, and seconds since they came out of it. */
  wet = new THREE.Vector2(0, 99)
  /** What the eye takes for white in this room. */
  wb = new THREE.Vector3(1, 1, 1)
  /** The brightness the eye has settled on, one texel, for anything that must undo it. */
  get seen() { return this.eyes[0].texture }
  constructor(private gl: THREE.WebGLRenderer, private tier: Tier) {
    const T = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false } as const
    this.samples = 0 // edges are smoothed by gathering frames; a headset asks for its own
    this.scene = new THREE.WebGLRenderTarget(4, 4, { ...T, depthBuffer: true, samples: this.samples, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) })
    this.ao = new THREE.WebGLRenderTarget(4, 4, { ...T, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
    for (let i = 0; i < 2; i++) this.past.push(new THREE.WebGLRenderTarget(4, 4, T))
    for (let i = 0; i < 2; i++) this.eyes.push(new THREE.WebGLRenderTarget(1, 1, { ...T, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }))
    for (let i = 0; i < 6; i++) { this.mips.push(new THREE.WebGLRenderTarget(4, 4, T)); if (i < 5) this.ups.push(new THREE.WebGLRenderTarget(4, 4, T)) }
    const mk = (fs: string, u: Record<string, unknown>) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])) }), px = () => new THREE.Vector2()
    this.m = { ao: mk(AO, { uD: null, uP: new THREE.Matrix4(), uPx: px(), uNF: 45, uN: 0 }), down: mk(DOWN, { uT: null, uPx: px(), uFirst: 0 }), up: mk(UP, { uT: null, uB: null, uPx: px() }), gather: mk(GATHER, { uC: null, uD: null, uH: null, uBack: new THREE.Matrix4(), uIn: px(), uOut: px(), uJit: px(), uNew: 1, uA: null, uAO: 0 }), eye: mk(EYE, { uT: null, uP: null, uK: 1 }), final: mk(FINAL, { uE: null, uC: null, uB: null, uA: null, uAO: 1, uExpo: 1, uPx: px(), uTime: 0, uBloom: 0.05, uFade: 1, uLens: 1, uOut: px(), uEdge: 0, uWet: new THREE.Vector2(0, 99), uWB: new THREE.Vector3(1, 1, 1) }) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); this.quad = new THREE.Mesh(g, this.m.final); this.quad.frustumCulled = false; this.s.add(this.quad)
  }
  /** `w`, `h`: what is drawn each frame. `W`, `H`: what is shown. Only the first pair follows the machine's strength, so the canvas is never emptied. */
  size(w: number, h: number, W = w, H = h) {
    const r = (x: number) => Math.max(4, Math.round(x)); w = r(w); h = r(h); W = r(W); H = r(H); this.scene.setSize(w, h); this.ao.setSize(w >> 1, h >> 1)
    if (this.past[0].width !== W || this.past[0].height !== H) { for (const t of this.past) t.setSize(W, H); this.backs.empty = true }
    this.mips.forEach((m, i) => m.setSize(Math.max(2, W >> (i + 1)), Math.max(2, H >> (i + 1)))); this.ups.forEach((m, i) => m.setSize(Math.max(2, W >> (i + 1)), Math.max(2, H >> (i + 1))))
  }
  /** Set the camera a fraction of a pixel aside for this frame, and put it back. Everything drawn between the two is one look. */
  aside(cam: THREE.PerspectiveCamera) {
    cam.updateMatrixWorld() // where it is now, not where it was drawn last
    const halton = (i: number, b: number) => { let f = 1, q = 0; while (i > 0) { f /= b; q += f * (i % b); i = Math.floor(i / b) } return q }, e = cam.projectionMatrix.elements, n = (this.backs.n = (this.backs.n % 32) + 1)
    this.jitter.set(halton(n, 2) - 0.5, halton(n, 3) - 0.5); this.backs.now.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    e[8] -= (2 * this.jitter.x) / this.scene.width; e[9] -= (2 * this.jitter.y) / this.scene.height; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  }
  straight(cam: THREE.PerspectiveCamera) { const e = cam.projectionMatrix.elements; e[8] += (2 * this.jitter.x) / this.scene.width; e[9] += (2 * this.jitter.y) / this.scene.height; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert() }
  private gather(cam: THREE.PerspectiveCamera) {
    const g = this.m.gather.uniforms, b = this.backs, look = cam.getWorldDirection(new THREE.Vector3()), jump = b.empty || this.snap || b.at.distanceTo(cam.position) > 2.5 || look.dot(b.ahead) < 0.5
    g.uC.value = this.scene.texture; g.uD.value = this.scene.depthTexture; g.uH.value = this.past[0].texture; g.uBack.value.multiplyMatrices(b.was, b.inv.copy(b.now).invert()); g.uIn.value.set(this.scene.width, this.scene.height); g.uOut.value.set(this.past[0].width, this.past[0].height); g.uJit.value.copy(this.jitter); g.uA.value = this.ao.texture; g.uAO.value = this.tier === 'low' ? 0 : 1; g.uNew.value = jump ? 1 : 0
    this.draw(this.m.gather, this.past[1]); this.past.reverse(); b.was.copy(b.now); b.at.copy(cam.position); b.ahead.copy(look); b.empty = false
    return this.past[0].texture
  }
  private draw(m: THREE.RawShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.gl.setRenderTarget(to); this.gl.render(this.s, this.cam) }
  run(cam: THREE.PerspectiveCamera, expo: number, time: number, still: THREE.Texture | null = null, to: THREE.WebGLRenderTarget | null = null) {
    const { ao, down, up, final, eye } = this.m, on = this.tier !== 'low' && !still
    if (on) { ao.uniforms.uD.value = this.scene.depthTexture; ao.uniforms.uP.value.copy(cam.projectionMatrix); ao.uniforms.uN.value = to ? 0 : this.backs.n; ao.uniforms.uPx.value.set(1 / this.ao.width, 1 / this.ao.height); this.draw(ao, this.ao) }
    const whole = !still && !to, pic = still ?? (whole ? this.gather(cam) : this.scene.texture); let src: THREE.Texture = pic
    this.mips.forEach((m, i) => { down.uniforms.uT.value = src; down.uniforms.uFirst.value = i === 0 ? 1 : 0; down.uniforms.uPx.value.set(0.5 / m.width, 0.5 / m.height); this.draw(down, m); src = m.texture })
    { const dt = Math.min(0.2, Math.max(0, time - this.last)); this.last = time; eye.uniforms.uT.value = this.mips[5].texture; eye.uniforms.uP.value = this.eyes[0].texture; eye.uniforms.uK.value = still ? 0 : this.snap ? 1 : 1 - Math.exp(-dt * 1.4); this.snap = false; this.draw(eye, this.eyes[1]); this.eyes.reverse(); final.uniforms.uE.value = this.eyes[0].texture }
    for (let i = 4; i >= 0; i--) { up.uniforms.uT.value = src; up.uniforms.uB.value = this.mips[i].texture; up.uniforms.uPx.value.set(0.5 / this.ups[i].width, 0.5 / this.ups[i].height); this.draw(up, this.ups[i]); src = this.ups[i].texture }
    const f = final.uniforms; f.uC.value = pic; f.uB.value = src; f.uA.value = this.ao.texture; f.uAO.value = on ? (whole ? 2 : 1) : 0; f.uExpo.value = expo; f.uOut.value.set(this.past[0].width, this.past[0].height); f.uEdge.value = whole ? 0.16 : 0; f.uTime.value = time; f.uFade.value = this.fade * this.lid; f.uLens.value = this.lens; f.uWB.value = this.wb; f.uWet.value = this.wet; f.uPx.value.set(1 / this.scene.width, 1 / this.scene.height)
    this.draw(final, to)
  }
  dispose() { for (const t of [this.scene, this.ao, ...this.mips, ...this.ups, ...this.eyes, ...this.past]) t.dispose(); this.scene.depthTexture?.dispose(); for (const m of Object.values(this.m)) m.dispose(); this.quad.geometry.dispose() }
}
