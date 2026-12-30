/**
 * The few works that by night neither the moon nor a lamp of their room reaches (DIM) have a light of their own, and one sees where it comes from: an oil bowl on the stand's
 * front corner; works that would stand wholly in the dark have a second one on the other corner and a standing lamp beside them, so that they are modelled from more than one
 * side. Bowls, lamps, flames and the glow they lay on stand and floor are four draws for a room that has any, and none where the room is not in sight. No light is baked and no material compiled again.
 */
import * as THREE from 'three'
import { type ZoneId } from '../world/plan'
import { doorLamps, wayIn } from '../world/wayin'
import { FLAME_FS, FLAME_VS, HEAD } from './shaders'

/** Where no flame burns: place, and strength 0. Told, for three's own `Vector4` begins with a strength of 1 and stood as a flame at the world's middle, in the Sanctum. */
export const noFlame = () => new THREE.Vector4(0, 0, 0, 0)
/** Which works, by how much light they lack: 1, a little; 3, all of it. Measured on the work itself, from where one stops before it; the memorial by eye, whose pale rim hides how dark its figures are. */
export const DIM: Readonly<Record<string, 1 | 3>> = { nandi: 3, 'amenhotep-lion': 1, 'guardian-lion': 1, 'battle-axe': 1, moai: 1, 'coimbatore-memorial': 1 }
/**
 * Rooms whose stone stays too dark. `stands`: lamps that are put there; their light falls on the room's stone from `from`, where the light of all of them together comes from, `strong` as a flame's.
 * `more`: how many times as bright the lamps burn that hang there already, whose light is in the stone with every shadow. `always`: by day too, where the day never comes in.
 */
export const DUSK: Partial<Record<ZoneId, { stands: [number, number][]; from: [number, number, number]; strong: number; more: number; always?: boolean; /** one lamp more, weaker, with a light of its own, for a corner the others do not reach; it stands among `stands` */ second?: { from: [number, number, number]; strong: number }; /** a row of lamps along a winding way, each with its light: place of the flame, and how strong; the last ones are the `stands`, the others bowls on the ground */ row?: [number, number, number, number][]; /** how strong the `stands` of that row burn by day, where the day hardly comes down to them; its bowls are out then */ day?: number }>> = {
  ante: { stands: [[51.7, -115.7], [51.7, -110.3], [46.2, -127.6]], from: [50, 1.7, -114.5], strong: 0.8, more: 1.2, always: true, second: { from: [47, 1.8, -127.4], strong: 0.4 } /* in the far half of the passage to the Reliefs */ },
  quarry: { stands: [[58.45, 20.55], [65.05, 25.15]], from: [63.6, 3.2, 20.2], strong: 1.1, more: 1.25 },
  court: { stands: [], from: [0, 0, 0], strong: 0, more: 1.7 },
  upper: { stands: [], from: [0, 0, 0], strong: 0, more: 1.7 },
  cleft: { stands: doorLamps(), from: [0, 0, 0], strong: 0, more: 1, row: wayIn(), day: 0.12 },
}
/** A long work whose face is far from the corner has its bowl on the front edge before the face: where along the stand, from -1 to 1, and how many times as strong. */
export const FACING: Readonly<Record<string, { at: number; strong: number }>> = { 'amenhotep-lion': { at: 0.05, strong: 1.6 } }
export interface Lit { /** the copy at true size that stands beside the work, in the stand's frame: its middle and half its width and depth */ copy?: { x: number; z: number; w: number; d: number } | null; /** see FACING */ face?: number;  x: number; z: number; /** the top of its stand, and the floor below it */ y: number; floor: number; yaw: number; along: number; across: number; /** what the work covers of the stand, in the stand's frame */ foot: [number, number, number, number]; /** it lies on a bed carved with the room: no stand to put a bowl on */ bed: boolean; /** the bowl is of brass, not of burnt clay */ brass: boolean; /** one source, or three */ dim: 1 | 3 }
/** Where the bowl stands, in the stand's own frame (z towards the visitor): on the stand's front corner to the left, whence the key light comes; else on the floor beside it. */
export function bowlAt(s: Pick<Lit, 'along' | 'across' | 'foot' | 'bed' | 'face'>): { x: number; z: number; low: boolean } {
  const x = -s.along + 0.15, z = s.across - 0.15, clear = (side: number) => Math.abs(side * -x - s.foot[0]) > s.foot[2] + 0.09 || Math.abs(z - s.foot[1]) > s.foot[3] + 0.09
  if (!s.bed && s.face !== undefined) return { x: s.face * s.along, z: s.across - 0.12, low: false } // set by eye, in front of the work: its foot is known only as a circle, wider than it is
  if (!s.bed) { if (clear(-1)) return { x, z, low: false }; if (clear(1)) return { x: -x, z, low: false } }
  return { x: -s.along - 0.2, z: s.across * 0.75, low: !s.bed }
}

/** The second bowl, on the other corner; where the copy stands there, behind it, so that it lights both. */
export function otherAt(s: Pick<Lit, 'along' | 'across' | 'foot' | 'bed' | 'face' | 'copy'>): { x: number; z: number } {
  const b = bowlAt(s), x = -b.x, c = s.copy; return c && Math.abs(x - c.x) < c.w + 0.12 && Math.abs(b.z - c.z) < c.d + 0.12 ? { x, z: c.z - c.d - 0.16 } : { x, z: b.z }
}
/** The standing lamp, beside the stand and a step back from its front, and how high it carries its bowl. */
export const LAMP_AT = (s: Pick<Lit, 'along' | 'across'>): [number, number] => [-s.along - 0.42, s.across * 0.35], TALL = 1.32
/** A place in the stand's frame, on the floor plan. */
export const placed = (s: Pick<Lit, 'x' | 'z' | 'yaw'>, x: number, z: number): [number, number] => [s.x + x * Math.cos(s.yaw) + z * Math.sin(s.yaw), s.z - x * Math.sin(s.yaw) + z * Math.cos(s.yaw)]
/** The same number between 0 and 1 for the same work, always. */
const chance = (k: number, n: number) => { const v = Math.sin(k * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v) }

// aForm.w: 0 clay; 0.01 clay where little sky comes down; 0.012 clay on a sill, its wick in its middle; 0.014 the same under the open sky; from 1 brass; from 2 the standing lamp of bronze
const BOWL_VS = `${HEAD}in vec3 position;in vec3 normal;in vec4 aAt;in vec4 aForm;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;out vec3 vN;out vec3 vL;out vec3 vW;flat out vec4 vF;void main(){vec3 p=position;bool sill=aForm.w>.011&&aForm.w<.015;vec2 lip=vec2(cos(aAt.w),sin(aAt.w));float a=atan(p.z,p.x)-aAt.w;a-=6.2832*floor(a/6.2832+.5);p.xz*=1.+aForm.z*exp(-a*a*9.)*smoothstep(.04,.075,p.y);/* the lip the wick lies in */
  vec2 foot=sill?vec2(0.):lip*.045;if(aForm.w<1.9&&position.y>.0575&&dot(position.xz,position.xz)<.00007)p.xz+=foot;vN=normal;vL=position;vF=vec4(foot,aForm.w,fract(sin(dot(aAt.xz,vec2(12.99,78.23)))*43758.5));vW=p*aForm.xyx+aAt.xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`
const BOWL_FS = `${HEAD}in vec3 vN;in vec3 vL;in vec3 vW;flat in vec4 vF;out vec4 o;uniform vec3 uLampCol;uniform vec3 uSky;uniform vec3 cameraPosition;
float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float grain(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){float vB=vF.z,y=vL.y;vec3 n=normalize(vN);if(vB>1.5){if(!gl_FrontFacing)n=-n;/* the standing lamp, of dark bronze: lit by its own flame from above; 3: in a room without a sky; 4: browner, for the red light down in the Cleft */o=vec4((vB>3.5?vec3(.185,.088,.058):vec3(.17,.105,.05))*(uLampCol*(.016+.05*smoothstep(.75,1.3,y))*(.65+.35*n.y)+(vB<2.5?uSky:vec3(0.))*(.5+.5*n.y)),1.);return;}
  vec3 V=normalize(cameraPosition-vW),fl=vec3(vF.x,.155,vF.y);float r=length(vL.xz);bool brass=vB>.5;
  if(r<.0084&&y>.0572){o=vec4(vec3(.0022,.0014,.0009)*uLampCol+vec3(.5,.10,.01)*smoothstep(.100,.112,y),1.);return;}/* the wick, burnt, and glowing at its end */
  bool oil=y>.0555&&y<.0568&&r<.0503;float within=oil?1.:smoothstep(-.25,.55,n.y)*smoothstep(.052,.056,y),k=vF.w;
  vec3 q=vL*vec3(1.,1.6,1.)+k*7.;float g=grain(q*95.)*.6+grain(q*310.)*.4,turn=sin(y*820.+grain(q*60.)*3.);/* clay, and the marks of the wheel */
  vec3 clay=mix(vec3(.140,.074,.044),vec3(.215,.122,.074),k*.6+g*.5)*(.72+.5*g)*(1.+.06*turn);clay*=mix(1.,.68,smoothstep(.062,.080,y)*g);/* sooty at the rim */
  if(brass)clay=(vB>1.35&&vB<1.45?vec3(.62,.35,.18):vec3(.62,.42,.16))*(.8+.3*g);
  if(!oil)n=normalize(n+(g-.5)*(brass?.12:.35)*vec3(.6,.3,.6));vec3 L=fl-vL;float d2=dot(L,L);L/=sqrt(d2);float round_=max(dot(n,V),0.);
  vec3 E=uLampCol*(.0052*max(dot(n,L),0.)/(d2+.004))*within;/* its own flame falls into it */
  E+=uLampCol*(1.-within*smoothstep(0.,.35,dot(n,L)))/* the edge that looks outward keeps the light of without, or a dark line runs round the rim */*((brass?.012:.030)*(.42-.42*n.y)*smoothstep(-.02,.05,y)*(.45+.55*round_)/* what the lit stone round it throws back */+(brass?0.:.050)*vec3(1.,.55,.27)*smoothstep(.040,.080,y)*smoothstep(.040,.080,y)/* and through the thin wall */);
  E+=(vB>1.2?0.:vB>.005&&vB<.013?.1:1.)*uSky*(brass?vec3(1.):vec3(1.10,.86,.66))/* in a niche the sky comes by way of the red stone; bare, it turned the clay lilac by day */*(.5+.5*n.y)*mix(.4,1.,smoothstep(0.,.07,y));
  vec3 c=clay*E;if(oil){vec3 R=reflect(-V,vec3(0.,1.,0.));float m=max(dot(fl-vL,R),0.);vec3 miss=fl-vL-R*m;float f=.05+.95*pow(1.-max(V.y,0.),5.);c=vec3(.0135,.0070,.0011)*E*smoothstep(.0503,.0445,r)+uLampCol*(1.1*exp(-dot(miss,miss)*2600.)+.012)*f;vec2 g2=vL.xz-vF.xy*.5-normalize(V.xz+1e-5)*.024;c+=uLampCol*vec3(1.,.82,.48)*.13*exp(-dot(g2,g2)*52000.);}/* dark golden oil, a darker line where it meets the wall, the flame in it, and one bright point where it creeps up the wick */
  else if(brass){vec3 H=normalize(L+V);c+=vec3(1.,.72,.34)*uLampCol*within*.12*pow(max(dot(n,H),0.),40.)+vec3(.62,.42,.16)*uLampCol*(1.-within)*.05*pow(1.-round_,3.);}
  o=vec4(c,1.);}`
/** Where a bowl stands on its sill it takes the light from the stone under it. */
const UNDER_VS = `${HEAD}in vec3 position;in vec4 aAt;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;out vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*viewMatrix*vec4(aAt.xyz+position*.125+vec3(0.,.0025,0.),1.);}`
const UNDER_FS = `${HEAD}in vec2 vP;out vec4 o;void main(){float r=length(vP)*.125;o=vec4(0.,0.,0.,.80*pow(1.-smoothstep(.042,.122,r),1.6));}`
const POOL_VS = `${HEAD}in vec3 position;in vec4 aAt;in vec4 aBox;in vec2 aHow;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;out vec2 vP;flat out vec4 vB;flat out vec2 vH;void main(){vec2 p=position.xz*aBox.xy;vP=p;vB=aBox;vH=aHow;float c=cos(aAt.w),s=sin(aAt.w);gl_Position=projectionMatrix*viewMatrix*vec4(aAt.x+p.x*c+p.y*s,aAt.y,aAt.z-p.x*s+p.y*c,1.);}`
// it brightens the stone that lies there, whose own colour and grain stay
const POOL_FS = `${HEAD}in vec2 vP;flat in vec4 vB;flat in vec2 vH;out vec4 o;uniform vec3 uW;uniform float uTime;void main(){float d=length(vP-vB.zw)/vH.y,g=vH.x/(1.+d*d*3.)*smoothstep(1.,.25,d);vec2 e=(vB.xy-abs(vP));g*=mix(.12,1.,smoothstep(.05,.24,d*vH.y));/* the bowl's own shadow */g*=smoothstep(0.,.02,min(e.x,e.y))*(.97+.03*sin(uTime*7.3+vB.z*9.));o=vec4(vec3(1.,.60,.27)*g*uW.z,0.);}`

type Raw = (vs: string, fs: string, u: Record<string, THREE.IUniform>, o?: THREE.ShaderMaterialParameters) => THREE.RawShaderMaterial
/** A small bowl, 18 cm across, with oil in it and a wick: foot, wall, rim, the wall within, the oil, and by itself the wick. */
const clay = () => {
  const sides = 28, turned = (l: [number, number][], n: number) => new THREE.LatheGeometry(l.map(([a, b]) => new THREE.Vector2(a, b)), n), parts = [turned([[0.034, 0], [0.05, 0.012], [0.069, 0.03], [0.082, 0.05], [0.088, 0.064], [0.09, 0.075], [0.086, 0.079], [0.076, 0.078], [0.06, 0.066], [0.05, 0.056]], sides), turned([[0.0499, 0.056], [0.0001, 0.056]], sides), turned([[0.0052, 0.0576], [0.0044, 0.1], [0.0008, 0.114]], 6)]
  const at: number[] = [], to: number[] = [], ix: number[] = []; for (const g of parts) { const n = at.length / 3; at.push(...g.getAttribute('position').array); to.push(...g.getAttribute('normal').array); for (const i of g.index!.array) ix.push(i + n); g.dispose() }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(to, 3)); g.setIndex(ix); return g
}
export class Alight {
  /** Seen only where its room is. It hangs in a group of its own, for the water's mirror and the stored reflections hide and show that one as they please. */
  readonly group = new THREE.Group()
  private bowls: THREE.Mesh; private poles: THREE.Mesh; private flames: THREE.Mesh; private pools: THREE.Mesh
  constructor(scene: THREE.Scene, u: Record<string, THREE.IUniform>, raw: Raw) {
    const lathe = clay(), add = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendDst: THREE.OneFactor } as const
    const mesh = (from: THREE.BufferGeometry, m: THREE.Material, order: number) => { const g = new THREE.InstancedBufferGeometry(); g.setIndex(from.index); for (const k of ['position', 'normal']) if (from.getAttribute(k)) g.setAttribute(k, from.getAttribute(k)); g.instanceCount = 0; const q = new THREE.Mesh(g, m); q.renderOrder = order; this.group.add(q); return q }
    const quad = (up: boolean) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(up ? [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0] : [-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g }
    this.bowls = mesh(lathe, raw(BOWL_VS, BOWL_FS, u, { side: THREE.DoubleSide }), 0)
    const pole = new THREE.LatheGeometry([[0.17, 0], [0.17, 0.02], [0.1, 0.05], [0.035, 0.11], [0.022, 0.2], [0.03, 0.42], [0.018, 0.46], [0.018, 0.86], [0.03, 0.9], [0.018, 0.94], [0.018, 1.2], [0.045, 1.27], [0.05, TALL]].map(([a, b]) => new THREE.Vector2(a, b)), 12)
    this.poles = mesh(pole, raw(BOWL_VS, BOWL_FS, u, {}), 0)
    this.pools = mesh(quad(false), raw(POOL_VS, POOL_FS, u, { ...add, blendSrc: THREE.DstColorFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 3)
    this.flames = mesh(quad(true), raw(FLAME_VS, FLAME_FS, u, { ...add, blendSrc: THREE.OneFactor }), 21)
    const all = new THREE.Group(); all.name = 'alight'; all.add(this.group); this.group.visible = false; scene.add(all)
  }
  private low = 0
  /** By day the bowls on the ground are out; what stands before them in the list burns on. */
  burn(night: boolean) { const g = this.flames.geometry as THREE.InstancedBufferGeometry; g.instanceCount = (this.bowls.geometry as THREE.InstancedBufferGeometry).instanceCount - (night ? 0 : this.low) }
  /** The works as they stand now. */
  set(all: Lit[], stands: [number, number, number?][] = [], /** the room has no sky, or little of it comes down */ within: boolean | 'deep' = false, /** bowls on the ground */ low: [number, number, number][] = []) {
    this.low = low.length; const at: number[] = [], fl: number[] = [], size: number[] = [], pa: number[] = [], box: number[] = [], how: number[] = [], poles: number[] = []
    const form: number[] = [], one = (x: number, y: number, z: number, k: number, big: number, brass: boolean, /** little sky comes down to it */ deep = false) => { // no two alike: turn, girth, height, lip, wick and flame
      const a = chance(k, 1) * 6.2832 - 3.1416, w = big * (0.88 + 0.26 * chance(k, 2)), h = big * (0.82 + 0.36 * chance(k, 3)), off = 0.045 * w
      at.push(x, y, z, a * 0.98); form.push(w, h, 0.12 + 0.3 * chance(k, 4), brass ? (within === 'deep' ? 1.4 : within ? 1.3 : 1) : deep ? 0.01 : 0); fl.push(x + Math.cos(a) * off, y + 0.078 * h + 0.05 * Math.sqrt(big), z + Math.sin(a) * off, chance(k, 5) * 97); size.push((0.34 + 0.12 * chance(k, 6)) * Math.pow(big, 0.75))
    }
    for (const s of all) {
      const b = bowlAt(s), w = s.along + 1.9, d = s.across + 1.9, y = b.low ? s.floor : s.y, k = s.x * 7.3 + s.z * 3.1, [x, z] = placed(s, b.x, b.z); one(x, y, z, k, 1, s.brass)
      if (s.dim > 1) { const o = otherAt(s), [u, v] = placed(s, o.x, o.z), [p, q] = placed(s, ...LAMP_AT(s)); one(u, y, v, k + 5, 1, s.brass); one(p, s.floor + TALL, q, k + 9, 1.15, s.brass); poles.push(p, s.floor, q) }
      // on the bed itself, as far as its rim, which stands out a hand beyond what it is measured by (stand.ts)
      if (!s.bed) for (const o of s.dim > 1 ? [b, otherAt(s)] : [b]) { pa.push(s.x, s.y + (o === b ? 0.012 : 0.013), s.z, s.yaw); box.push(s.along + s.across * 0.075, s.across * 1.075, o.x, o.z); how.push((b.low ? 1 : 4) * (s.brass ? 0.45 : 1), 1.8) }
      pa.push(s.x, s.floor + 0.02, s.z, s.yaw); box.push(w, d, b.x, b.z); how.push(s.brass ? 1.6 : 3, 2)
      if (s.dim > 1) { pa.push(s.x, s.floor + 0.021, s.z, s.yaw); box.push(w, d, otherAt(s).x, otherAt(s).z); how.push(s.brass ? 1.6 : 3, 2) }
    }
    for (const [x, z, y = 0] of stands) { one(x, y + TALL, z, x * 7.3 + z * 3.1, 1.15, true); poles.push(x, y, z) }
    for (const [x, y, z] of low) { one(x, y, z, x * 7.3 + z * 3.1, 1.2, false, true); pa.push(x, y + 0.03, z, 0); box.push(1.6, 1.6, 0, 0); how.push(1.6, 1.6) }
    const round = new THREE.Box3(); for (const s of all) round.expandByPoint(new THREE.Vector3(s.x, s.floor + 0.7, s.z)); for (const [x, z, y = 0] of stands) round.expandByPoint(new THREE.Vector3(x, y + 0.7, z)); for (const p of low) round.expandByPoint(new THREE.Vector3(...p))
    const where = round.getBoundingSphere(new THREE.Sphere()); where.radius += 1.2 + Math.max(0, ...all.map((s) => Math.hypot(s.along, s.across) + Math.abs(s.y - s.floor) + 1.9)) // outside the picture nothing of it is submitted
    const put = (m: THREE.Mesh, n: number, o: Record<string, [number[], number]>) => { const g = m.geometry as THREE.InstancedBufferGeometry; g.dispose(); g.boundingSphere = where; for (const [k, [v, i]] of Object.entries(o)) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(v), i)); g.instanceCount = n }
    const n = poles.length / 3; put(this.poles, n, { aAt: [Array.from({ length: n }, (_, i) => [...poles.slice(i * 3, i * 3 + 3), 0]).flat(), 4], aForm: [Array.from({ length: n }, () => [1, 1, 0, within === 'deep' ? 4 : within ? 3 : 2]).flat(), 4] })
    put(this.bowls, size.length, { aAt: [at, 4], aForm: [form, 4] }); put(this.flames, size.length, { aAt: [fl, 4], aSize: [size, 1] }); put(this.pools, how.length / 2, { aAt: [pa, 4], aBox: [box, 4], aHow: [how, 2] })
  }
  dispose() { for (const m of [this.bowls, this.poles, this.flames, this.pools]) { m.geometry.dispose(); (m.material as THREE.Material).dispose() } }
}

/**
 * The bodies of a room's small oil bowls, of burnt clay, no two alike, and the shadow under each. The new ones (NIGHT_BOWLS) have no other body; the `older` ones are carved with the room's stone, all of one plain
 * colour, and this one goes over them, a few hundredths larger. Their flames burn with all others of the museum and their light lies in the stone, so they stand there by day too. `open`: the sky stands over the room.
 */
export function sillBowls(bowls: readonly (readonly [number, number, number, ...unknown[]])[], older: readonly (readonly [number, number, number, ...unknown[]])[], open: boolean, u: Record<string, THREE.IUniform>, raw: Raw): THREE.Group {
  const from = clay(), flat = new THREE.BufferGeometry(), at: number[] = [], form: number[] = [], all = [...bowls, ...older]; flat.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1], 3)); flat.setIndex([0, 1, 2, 0, 2, 3])
  for (const [i, [x, y, z]] of all.entries()) { const k = x * 7.3 + z * 3.1, over = i >= bowls.length; at.push(x, y, z, chance(k, 1) * 6.2832 - 3.1416); form.push(over ? 1.06 + 0.08 * chance(k, 2) : 0.92 + 0.16 * chance(k, 2), over ? 1.05 + 0.08 * chance(k, 3) : 0.92 + 0.18 * chance(k, 3), over ? 0 /* a lip would leave the carved one bare beside it */ : 0.12 + 0.3 * chance(k, 4), open ? 0.014 : 0.012) }
  const where = new THREE.Box3().setFromPoints(all.map(([x, y, z]) => new THREE.Vector3(x, y, z))).getBoundingSphere(new THREE.Sphere()), places = new THREE.InstancedBufferAttribute(new Float32Array(at), 4), both = new THREE.Group(); where.radius += 0.2; both.name = 'alight'
  const mesh = (of: THREE.BufferGeometry, m: THREE.Material, order: number) => { const g = new THREE.InstancedBufferGeometry(); g.setIndex(of.index); for (const k of ['position', 'normal']) if (of.getAttribute(k)) g.setAttribute(k, of.getAttribute(k)); g.setAttribute('aAt', places); g.instanceCount = all.length; g.boundingSphere = where; const q = new THREE.Mesh(g, m); q.renderOrder = order; both.add(q); return g }
  mesh(from, raw(BOWL_VS, BOWL_FS, u, { side: THREE.DoubleSide }), 0).setAttribute('aForm', new THREE.InstancedBufferAttribute(new Float32Array(form), 4)); mesh(flat, raw(UNDER_VS, UNDER_FS, u, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), 3); return both
}
