/**
 * Lengths of dyed cotton slung under the ceiling of the Bazaar, on both sides of its skylight. They breathe a little by themselves and lift
 * as somebody walks beneath. More of it hangs folded over the rails in some of the shop bays (world/rails.ts). Where motion is reduced they hang still. One draw for the cloth and one for the poles.
 */
import * as THREE from 'three'
import { C1, inWing, SIDE, STREET } from '../world/plan'
import { RAIL, RAILS } from '../world/rails'
import { HEAD, LIGHT } from './shaders'

type U = Record<string, THREE.IUniform>
type Raw = (vs: string, fs: string, u: U, o?: THREE.ShaderMaterialParameters) => THREE.RawShaderMaterial
/** Bays along the room, height of the poles, how far the cloth hangs between them, and its two edges, measured from the middle of the room. */
export const BAYS = 7, POLE = 5.05, SAG = 0.78, NEAR = 1.2, FAR = 4.95
/** Where each bay begins, and how long it is: over the street between the stands, and none under the dome of the crossing. Two lengths meet on one pole. */
const AT = [...[0, 1, 2, 3].map((k) => SIDE.x0 + 1.2 + k * 3), ...[0, 1, 2].map((k) => STREET.mid + 6.5 + k * 3)], L = 3
/** Old madder, turmeric, indigo, undyed cotton and a grey green, as years in the sun leave them. */
const DYES = ['#74352a', '#a27c40', '#34425a', '#c6b897', '#7a4436', '#5b604a', '#9c8458']
/** What is on a length: 0 nothing but a border, 1 knots tied off before dyeing, 2 a print from blocks, 3 woven stripes. */
const WORK = [1, 0, 2, 3, 2, 1, 0]
const rnd = (k: number) => { const q = Math.sin(k * 127.1 + 11.7) * 43758.5453; return q - Math.floor(q) }
/** How far a length lies under its pole's top, at a share f of the way to the next pole and z across: it sags, is bunched where it was pulled over the poles, slacker on one side, and its free edges hang lowest. */
export function slack(id: number, f: number, z: number) {
  const near = Math.min(f, 1 - f), hold = Math.exp(-near * 9), arc = 4 * f * (1 - f), n = 5 + Math.floor(rnd(id) * 3), t = z + 0.05 * Math.sin(f * 5 + id), wave = 0.5 + 0.5 * Math.cos(t * n * 2 * Math.PI + rnd(id + 3) * 6), edge = Math.min(z, 1 - z)
  return arc * SAG * (0.86 + 0.2 * rnd(id + 5) + 0.16 * (rnd(id + 7) - 0.5) * (z - 0.5) * 2) + arc * 0.13 * Math.exp(-edge * 7) + (0.075 * hold * (1 - Math.exp(-near * 60)) + 0.022 * arc) * wave + 0.012 * arc * Math.sin(t * 41 + f * 7 + id)
}

const vec = (p: readonly number[]) => `vec2(${p.map((v) => v.toFixed(4)).join(',')})`, xz = (out: number) => vec(inWing('bazaar', out)), ACROSS = inWing('bazaar', 0, 1).map((v, i) => v - C1[i])
const LIT = /* glsl */ `${LIGHT}
vec3 lamps(vec3 w,vec3 N,float round){vec3 e=vec3(0.);for(int i=0;i<2;i++){vec3 d=vec3(i==0?${xz(66.5)}:${xz(75.5)},5.1).xzy-w;float r=dot(d,d);e+=uLampCol*(.97+.03*sin(uTime*7.3+float(i)*2.))*min(.34,1.5/r)*(round+(1.-round)*max(0.,dot(N,d/sqrt(r))));}return e;}
/** The slot of day over the middle of the street: strongest right under it, and it comes from above. */
vec3 day(vec3 w,vec3 N){float a=dot(w.xz-${vec(C1)},${vec(ACROSS)}),s=smoothstep(5.2,.4,abs(a)-1.5);vec3 d=normalize(vec3(-a*${vec(ACROSS)}.x,5.5,-a*${vec(ACROSS)}.y));return (uSky*.115+uSunCol*.013+uGoldCol*.008)*s*max(0.,.15+.85*dot(N,d));}
vec3 room(vec3 w,vec3 N){return uSky*.045+uSunCol*.006+uGoldCol*.004+uLampCol*.02+lamps(w,N,.3)+day(w,N);}`
const VS = /* glsl */ `${HEAD}in vec3 position;in vec3 normal;in vec3 aC;in vec3 aK;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;uniform float uTime;uniform vec4 uBy;out vec3 vW;out vec3 vN;out vec3 vC;out vec3 vK;
void main(){vN=normal;vec3 p=position;float k=aK.y,m=4.*k*(1.-k),g=uBy.w*exp(-dot(p.xz-uBy.xy,p.xz-uBy.xy)*.09);
p.y+=m*(.055*sin(uTime*.9+aK.x*1.7+p.z*.5)+.03*sin(uTime*1.7+p.x*1.1-p.z*1.3)+.20*g*sin(uTime*3.1-length(p.xz-uBy.xy)*1.4));
p.z+=m*.05*sin(uTime*.7+aK.x*2.3);vW=p;vC=aC;vK=aK;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`
const FS = /* glsl */ `${HEAD}in vec3 vW;in vec3 vN;in vec3 vC;in vec3 vK;out vec4 o;uniform vec3 cameraPosition;
${LIT}
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW);if(dot(N,V)<0.)N=-N;
float code=floor(vK.x+.5),id=mod(code,100.),z=vK.z;int work=int(code/100.);bool over=id>19.5;vec2 m=over?vec2(z*1.1,vK.y*1.8):vec2(z*3.75,vK.y*3.);float px=max(fwidth(m.x),fwidth(m.y));
vec3 pale=mix(vC,vec3(.66,.58,.44),.72),A=vC;float worn=soft(m*2.3+id*7.),e=min(z,1.-z)*(over?1.1:3.75);
// the border: two lines and a row of small leaves, printed by hand and nowhere quite even
float side_=smoothstep(.008+px,.008,abs(e-.055-.004*worn))+smoothstep(.006+px,.006,abs(e-.20));{vec2 q=vec2(fract(m.y/.09)-.5,(e-.128)/.09);float leaf=smoothstep(.40+px*8.,.34,length(q*vec2(1.5,1.)+vec2(.22*q.y,0.)));side_+=leaf*step(e,.2)*(.55+.45*worn);}
float mark=0.;
if(work==1){ // bandhani: small rings pinched up and tied one by one
vec2 g=m/.105,i=floor(g);for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){vec2 c=i+vec2(a,b),j=vec2(h1(c+id),h1(c+id+9.7))-.5;float r=.10+.12*h1(c+3.1),d=length(g-c-.5-j*.5);float on=step(.14,h1(c*1.7+id));mark=max(mark,on*(smoothstep(r+.10+px*9.,r,d)-.75*smoothstep(r*.5+.04,r*.3,d)));}}
else if(work==2){ // blocks: a flower in a lozenge, every print a little askew and not equally inked
vec2 g=m/.34;g.x+=.5*mod(floor(g.y),2.);vec2 i=floor(g),q=fract(g)-.5+(vec2(h1(i),h1(i+5.))-.5)*.05;float a=atan(q.x,q.y),r=length(q),ink=.45+.55*h1(i+id);float fl=smoothstep(.02+px*3.,0.,r-(.15+.07*cos(a*8.)))*smoothstep(.03,.05+px*3.,r),ring=smoothstep(.018+px*3.,.006,abs(abs(q.x)+abs(q.y)-.42));mark=(fl+.7*ring)*ink*(.55+.45*soft(m*31.));}
else if(work==3){float t=fract(m.x/.30);mark=.8*(smoothstep(.06+px*3.,.05,abs(t-.3))+smoothstep(.02+px*3.,.012,abs(t-.45)));A=mix(A,A*.72,smoothstep(.62,.64,t)*smoothstep(.93,.91,t));}
A=mix(A,pale,clamp((e>.23?mark:0.)+side_*.8,0.,1.)*(.80+.20*worn));
A=mix(A,vec3(dot(A,vec3(.3,.55,.15)))*vec3(1.08,1.,.88),.10+.22*soft(m*.7+id*3.))*(.86+.26*soft(m*1.1+id)); // years of sun and dust
float weave=smoothstep(.0022,.0006,px);A*=1.+weave*(.10*sin(m.x*2600.)*sin(m.y*2600.)+.10*(soft(m*vec2(420.,60.))-.5)+.10*(soft(m*vec2(60.,420.))-.5));
float hem=smoothstep(.026+px,.022,e);A*=1.-.18*hem-.25*smoothstep(.003+px,.001,abs(e-.024));
// small creases catch the light
float c=soft(vec2(m.x*9.+soft(m*2.)*3.,m.y*1.3)+id)-.5;N=normalize(N+.22*c*normalize(vec3(dFdx(vW.x),0.,dFdx(vW.z))+1e-5));
// thin cotton: what falls on its other side comes through, coloured twice by the dye; a doubled hem lets less through
vec3 through=(lamps(vW,-N,.1)+2.1*day(vW,-N))*(1.-.55*hem)*mix(vec3(1.),A*1.9,.75);
o=vec4(haze(A*(room(vW,N)+(over?.25:.80)*through),vW,cameraPosition),.7);}`
const POLE_VS = /* glsl */ `${HEAD}in vec3 position;in vec3 normal;in vec3 aC;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;out vec3 vW;out vec3 vN;out vec3 vC;void main(){vW=position;vN=normal;vC=aC;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`
const POLE_FS = /* glsl */ `${HEAD}in vec3 vW;in vec3 vN;in vec3 vC;out vec4 o;uniform vec3 cameraPosition;
${LIT}
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW);float up=vC.g<.0?1.:0.;vec3 A=abs(vC);
if(up>.5)A*=.62+.38*abs(sin(vW.y*170.+atan(N.z,N.x))); // three strands, twisted
o=vec4(haze(A*room(vW,N)*(1.+.5*pow(max(0.,1.-abs(dot(N,V))),3.)),vW,cameraPosition),1.);}`
/** Bamboo, its joints a hand thicker than the rest, and cotton rope. */
const BAMBOO = [0.40, 0.285, 0.145], ROPE = [0.50, -0.42, 0.29]

export class Cloth {
  readonly root = new THREE.Group()
  private by = new THREE.Vector4(0, 0, 0, 0)
  private last = new THREE.Vector3()
  private time = { value: 0 }
  constructor(scene: THREE.Scene, u: U, raw: Raw, low: boolean) {
    this.root.name = 'cloth'
    const nx = low ? 14 : 34, nz = low ? 18 : 44, p: number[] = [], c: number[] = [], k: number[] = [], ix: number[] = [], col = new THREE.Color()
    for (const s of [-1, 1]) for (let b = 0; b < BAYS; b++) {
      const at = p.length / 3; col.set(DYES[(b * 3 + (s > 0 ? 2 : 0)) % DYES.length])
      const id = b + (s > 0 ? 9 : 0) // closer together at the poles, where the folds are
      for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const u = i / nx, f = u - 0.09 * Math.sin(u * 2 * Math.PI), z = j / nz, wide = 1 - 0.035 * 4 * f * (1 - f); const [px, pz] = inWing('bazaar', AT[b] + f * L, s * (NEAR + (FAR - NEAR) * (0.5 + (z - 0.5) * wide))); p.push(px, POLE + 0.034 - slack(id, f, z), pz); c.push(col.r, col.g, col.b); k.push(id + 100 * WORK[id % 7], f, z) }
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = at + i * (nz + 1) + j, d = a + nz + 1; ix.push(a, d, a + 1, a + 1, d, d + 1) }
    }
    // over a rail: three lengths side by side, each down the front and a shorter way down the back, gathered in soft folds; aK runs from the rail only half the way, so that the hem moves most
    for (const [n, q] of RAILS.filter((q) => q.cloth).entries()) for (let b = 0; b < 3; b++) for (const back of [0, 1]) {
      const at = p.length / 3, wide = (2 * q.half) / 3 - 0.07, lo = q.out - q.half + 0.035 + b * (wide + 0.07), drop = Math.min(RAIL.y - RAIL.clear - 0.3, 0.92 - 0.14 * ((n + b) % 3)) * (back ? 0.6 : 1), toward = back ? Math.sign(q.left) : -Math.sign(q.left); col.set(DYES[(n * 2 + b) % DYES.length])
      for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) { const f = i / nz, z = j / nx, lie = 0.03 + (0.016 + 0.03 * f) * (1 + Math.sin(z * 24 + n * 2.1 + b)) * Math.min(1, f * 6); const [px, pz] = inWing('bazaar', lo + wide * z, q.left + toward * lie); p.push(px, RAIL.y + 0.02 - drop * f, pz); c.push(col.r, col.g, col.b); k.push(20 + n * 3 + b + 100 * WORK[(n * 3 + b) % 7], f * 0.5, z) }
      for (let i = 0; i < nz; i++) for (let j = 0; j < nx; j++) { const a = at + i * (nx + 1) + j, d = a + nx + 1; ix.push(a, d, a + 1, a + 1, d, d + 1) }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 3)); g.setIndex(ix); g.computeVertexNormals(); g.computeBoundingSphere()
    const own = { ...u, uTime: this.time }, m = new THREE.Mesh(g, raw(VS, FS, { ...own, uBy: { value: this.by } }, { side: THREE.DoubleSide }))
    // the poles, each hung from the vault at its inner end and from the arch of the pillars at its outer one, and lashed there
    const pp: number[] = [], pn: number[] = [], pc: number[] = [], pi: number[] = [], S = low ? 6 : 10
    const tube = (line: [number, number, number, number][], colour: number[]) => { // [out along the street, height, across it, radius]
      const at = pp.length / 3, w = line.map(([o, y, a, q]) => { const [x, z] = inWing('bazaar', o, a); return { v: new THREE.Vector3(x, y, z), q } })
      w.forEach(({ v, q }, i) => { const t = w[Math.min(w.length - 1, i + 1)].v.clone().sub(w[Math.max(0, i - 1)].v).normalize(), a = new THREE.Vector3(0.31, 0.83, 0.47).cross(t).normalize(), b = t.clone().cross(a); for (let e = 0; e < S; e++) { const g = (e / S) * Math.PI * 2, n = a.clone().multiplyScalar(Math.cos(g)).addScaledVector(b, Math.sin(g)); pp.push(v.x + n.x * q, v.y + n.y * q, v.z + n.z * q); pn.push(n.x, n.y, n.z); pc.push(...colour) } })
      for (let i = 0; i < w.length - 1; i++) for (let e = 0; e < S; e++) { const f = (e + 1) % S, A = at + i * S; pi.push(A + e, A + f, A + S + e, A + f, A + S + f, A + S + e) }
    }
    for (const s of [-1, 1]) for (const [n, x] of [...AT, AT[3] + L, AT[6] + L].entries()) {
      const from = NEAR - 0.17, to = FAR + 0.55, rod: [number, number, number, number][] = [[x, POLE, s * from, 0.001], [x, POLE, s * from, 0.029]]
      for (let a = from + 0.2 + 0.12 * rnd(n); a < to - 0.1; a += 0.36 + 0.08 * rnd(a + n)) rod.push([x, POLE, s * (a - 0.02), 0.028], [x, POLE, s * a, 0.033], [x, POLE, s * (a + 0.02), 0.028]); rod.push([x, POLE, s * to, 0.029], [x, POLE, s * to, 0.001]); tube(rod, BAMBOO)
      for (const [a, top] of [[from + 0.08, 11.75], [STREET.half, 8.6]]) { const lean = a < 3 ? 0.62 : 0; tube([[x, POLE, s * a, 0.009], [x, top, s * (a + lean), 0.009]], ROPE); for (let k = 0; k < 4; k++) tube([...Array(9)].map((_, e): [number, number, number, number] => { const g = (e / 8) * Math.PI * 2; return [x + Math.cos(g) * 0.037, POLE + Math.sin(g) * 0.037, s * (a - 0.027 + k * 0.018 + e * 0.002), 0.009] }), ROPE) }
    }
    const pg = new THREE.BufferGeometry(); for (const [name, list] of [['position', pp], ['normal', pn], ['aC', pc]] as const) pg.setAttribute(name, new THREE.Float32BufferAttribute(list, 3)); pg.setIndex(pi); pg.computeBoundingSphere()
    this.root.add(m, new THREE.Mesh(pg, raw(POLE_VS, POLE_FS, own, { side: THREE.DoubleSide }))); scene.add(this.root)
  }
  update(dt: number, shown: boolean, walker: THREE.Vector3, still: boolean) {
    this.root.visible = shown; if (!shown || still) return
    this.time.value += dt; const v = Math.hypot(walker.x - this.last.x, walker.z - this.last.z) / Math.max(dt, 1e-3); this.last.copy(walker)
    const e = 1 - Math.exp(-dt * 2.5); this.by.x += (walker.x - this.by.x) * e; this.by.y += (walker.z - this.by.y) * e; this.by.w += ((v > 0.3 && v < 30 ? Math.min(1, v / 5) : 0) - this.by.w) * (1 - Math.exp(-dt * 1.4))
  }
}
