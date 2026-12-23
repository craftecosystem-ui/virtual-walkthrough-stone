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
export const BAYS = 7, POLE = 5.05, SAG = 0.5, NEAR = 1.2, FAR = 4.95
/** Out along the room and across it (plan.ts, inWing), and as numbers for the shader: its two lamps, and which way across is. */
/** Where each bay begins, and how long it is: over the street between the stands, and none under the dome of the crossing. */
const AT = [...[0, 1, 2, 3].map((k) => SIDE.x0 + 1.2 + k * 3), ...[0, 1, 2].map((k) => STREET.mid + 6.5 + k * 3)], L = 2.9
/** Madder, turmeric, indigo and undyed cotton. */
const DYES = ['#7c2b20', '#b67d2c', '#26364f', '#cdbb98', '#7c2b20', '#46573a', '#b67d2c']

const vec = (p: readonly number[]) => `vec2(${p.map((v) => v.toFixed(4)).join(',')})`, xz = (out: number) => vec(inWing('bazaar', out)), ACROSS = inWing('bazaar', 0, 1).map((v, i) => v - C1[i])
const LIT = /* glsl */ `${LIGHT}
vec3 room(vec3 w,vec3 N){vec3 e=uSky*.05+uSunCol*.006+uGoldCol*.004+uLampCol*.02;for(int i=0;i<2;i++){vec3 d=vec3(i==0?${xz(66.5)}:${xz(75.5)},5.1).xzy-w;float r=dot(d,d);e+=uLampCol*(.97+.03*sin(uTime*7.3+float(i)*2.))*min(.34,1.5/r)*(.35+.65*abs(dot(N,d/sqrt(r))));}
float s=smoothstep(5.,.4,abs(dot(w.xz-${vec(C1)},${vec(ACROSS)}))-1.5);return e+(uSky*.09+uSunCol*.010+uGoldCol*.006)*s;}`
const VS = /* glsl */ `${HEAD}in vec3 position;in vec3 aC;in vec3 aK;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;uniform float uTime;uniform vec4 uBy;out vec3 vW;out vec3 vC;out vec3 vK;
void main(){vec3 p=position;float k=aK.y,m=4.*k*(1.-k),g=uBy.w*exp(-dot(p.xz-uBy.xy,p.xz-uBy.xy)*.09);
p.y+=m*(.055*sin(uTime*.9+aK.x*1.7+p.z*.5)+.03*sin(uTime*1.7+p.x*1.1-p.z*1.3)+.20*g*sin(uTime*3.1-length(p.xz-uBy.xy)*1.4));
p.z+=m*.05*sin(uTime*.7+aK.x*2.3);vW=p;vC=aC;vK=aK;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`
const FS = /* glsl */ `${HEAD}in vec3 vW;in vec3 vC;in vec3 vK;out vec4 o;uniform vec3 cameraPosition;
${LIT}
void main(){vec3 N=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(N,cameraPosition-vW)<0.)N=-N;
float z=vK.z,far=length(cameraPosition-vW),fine=smoothstep(9.,2.,far);
float edge=step(z,.045)+step(.955,z),line=step(abs(z-.075),.008)+step(abs(z-.925),.008);
vec2 q=vec2(vK.y*9.,z*10.);vec2 c=abs(fract(q)-.5);float bud=smoothstep(.13,.09,length(c*vec2(1.,1.1)))*step(.12,z)*step(z,.88);
vec3 A=mix(vC,vec3(.72,.60,.40),clamp(line+bud*.7,0.,1.));A=mix(A,vC*.35,edge);
A*=.93+.07*fine*sin(vW.x*900.)*sin(vW.z*900.);A*=.90+.10*sin(vW.z*17.+sin(vW.x*3.)*1.2);
o=vec4(haze(A*room(vW,N),vW,cameraPosition),.7);}`
const POLE_VS = /* glsl */ `${HEAD}in vec3 position;in vec3 normal;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;out vec3 vW;out vec3 vN;void main(){vW=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`
const POLE_FS = /* glsl */ `${HEAD}in vec3 vW;in vec3 vN;out vec4 o;uniform vec3 cameraPosition;
${LIT}
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vW);o=vec4(haze(vec3(.62,.38,.12)*room(vW,N)*(.7+2.*pow(max(0.,1.-abs(dot(N,V))),2.)),vW,cameraPosition),1.);}`

export class Cloth {
  readonly root = new THREE.Group()
  private by = new THREE.Vector4(0, 0, 0, 0)
  private last = new THREE.Vector3()
  private time = { value: 0 }
  constructor(scene: THREE.Scene, u: U, raw: Raw, low: boolean) {
    this.root.name = 'cloth'
    const nx = low ? 12 : 26, nz = low ? 8 : 20, p: number[] = [], c: number[] = [], k: number[] = [], ix: number[] = [], col = new THREE.Color()
    for (const s of [-1, 1]) for (let b = 0; b < BAYS; b++) {
      const at = p.length / 3; col.set(DYES[(b * 3 + (s > 0 ? 2 : 0)) % DYES.length])
      for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const f = i / nx, z = j / nz; const [px, pz] = inWing('bazaar', AT[b] + f * L, s * (NEAR + (FAR - NEAR) * z)); p.push(px, POLE - SAG * 4 * f * (1 - f), pz); c.push(col.r, col.g, col.b); k.push(b + (s > 0 ? 9 : 0), f, z) }
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = at + i * (nz + 1) + j, d = a + nz + 1; ix.push(a, d, a + 1, a + 1, d, d + 1) }
    }
    // over a rail: three lengths side by side, each down the front and a shorter way down the back, gathered in soft folds; aK runs from the rail only half the way, so that the hem moves most
    for (const [n, q] of RAILS.filter((q) => q.cloth).entries()) for (let b = 0; b < 3; b++) for (const back of [0, 1]) {
      const at = p.length / 3, wide = (2 * q.half) / 3 - 0.07, lo = q.out - q.half + 0.035 + b * (wide + 0.07), drop = Math.min(RAIL.y - RAIL.clear - 0.3, 0.92 - 0.14 * ((n + b) % 3)) * (back ? 0.6 : 1), toward = back ? Math.sign(q.left) : -Math.sign(q.left); col.set(DYES[(n * 2 + b) % DYES.length])
      for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) { const f = i / nz, z = j / nx, lie = 0.03 + (0.016 + 0.03 * f) * (1 + Math.sin(z * 24 + n * 2.1 + b)) * Math.min(1, f * 6); const [px, pz] = inWing('bazaar', lo + wide * z, q.left + toward * lie); p.push(px, RAIL.y + 0.02 - drop * f, pz); c.push(col.r, col.g, col.b); k.push(20 + n * 3 + b, f * 0.5, z) }
      for (let i = 0; i < nz; i++) for (let j = 0; j < nx; j++) { const a = at + i * (nx + 1) + j, d = a + nx + 1; ix.push(a, d, a + 1, a + 1, d, d + 1) }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(k, 3)); g.setIndex(ix); g.computeBoundingSphere()
    const own = { ...u, uTime: this.time }, m = new THREE.Mesh(g, raw(VS, FS, { ...own, uBy: { value: this.by } }, { side: THREE.DoubleSide }))
    const pp: number[] = [], pn: number[] = [], pi: number[] = [], S = 8
    for (const s of [-1, 1]) for (const x of [...AT, AT[3] + L, AT[6] + L]) { const at = pp.length / 3; for (const z of [NEAR - 0.15, FAR + 0.55]) for (let i = 0; i < S; i++) { const a = (i / S) * Math.PI * 2; const [px, pz] = inWing('bazaar', x + Math.cos(a) * 0.03, s * z), u = inWing('bazaar', 1).map((v, k) => v - C1[k]); pp.push(px, POLE + Math.sin(a) * 0.03, pz); pn.push(Math.cos(a) * u[0], Math.sin(a), Math.cos(a) * u[1]) } for (let i = 0; i < S; i++) { const j = (i + 1) % S; pi.push(at + i, at + j, at + S + i, at + j, at + S + j, at + S + i) } }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); pg.setAttribute('normal', new THREE.Float32BufferAttribute(pn, 3)); pg.setIndex(pi); pg.computeBoundingSphere()
    this.root.add(m, new THREE.Mesh(pg, raw(POLE_VS, POLE_FS, own, { side: THREE.DoubleSide }))); scene.add(this.root)
  }
  update(dt: number, shown: boolean, walker: THREE.Vector3, still: boolean) {
    this.root.visible = shown; if (!shown || still) return
    this.time.value += dt; const v = Math.hypot(walker.x - this.last.x, walker.z - this.last.z) / Math.max(dt, 1e-3); this.last.copy(walker)
    const e = 1 - Math.exp(-dt * 2.5); this.by.x += (walker.x - this.by.x) * e; this.by.y += (walker.z - this.by.y) * e; this.by.w += ((v > 0.3 && v < 30 ? Math.min(1, v / 5) : 0) - this.by.w) * (1 - Math.exp(-dt * 1.4))
  }
}
