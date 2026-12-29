/**
 * Pointing at the museum. What the pointer is over (a work, something to do, or the floor), the ring that lies on the floor under it, and
 * the mark a click leaves: the ring stays where one is going and two ripples run out from it.
 */
import * as THREE from 'three'
import { setting } from '../sutradhar/lines'
import { pressOf, stationsShown } from '../sutradhar/shown'
import { groundY, poolAt, POOLS } from '../world/plan'
import { plainId } from '../world/twins'
import { STEP } from '../world/body'
import type { Collider } from '../world/collide'
import type { Engine, Placed } from './engine'
import { struck } from './struck'
import { HEAD } from './shaders'

const V = THREE.Vector3
export type Aim =
  | { k: 'work'; id: string; /** a relief or the colossus: what it was carved after stands elsewhere, so there is nothing to walk to */ far: boolean }
  | { k: 'station'; id: string }
  | { k: 'floor'; p: THREE.Vector3; n: THREE.Vector3; wet: boolean }
const ray = new THREE.Raycaster(), face = new V(), DEEP = 90

/** How far along the ray an upright cylinder is met, or Infinity. */
function cylinder(o: THREE.Vector3, d: THREE.Vector3, x: number, z: number, r: number, y0: number, y1: number): number {
  const px = o.x - x, pz = o.z - z, a = d.x * d.x + d.z * d.z, b = px * d.x + pz * d.z, c = px * px + pz * pz - r * r
  const top = d.y < 0 && o.y > y1 ? (y1 - o.y) / d.y : Infinity; if (top < Infinity && Math.hypot(px + d.x * top, pz + d.z * top) <= r) return top
  const q = b * b - a * c; if (a < 1e-9 || q < 0) return Infinity; const t = (-b - Math.sqrt(q)) / a, y = o.y + d.y * t; return t > 0 && y >= y0 && y <= y1 ? t : Infinity
}
/**
 * The step whose front was met at `p`, or null where that is no step. From the foot of a flight one sees little but fronts, and a click on one means the
 * step above it. A step is no higher than a visitor climbs, has room above it, and a flat top a hand behind its front.
 */
export function stepOver(c: Collider, p: THREE.Vector3, n: THREE.Vector3): { p: THREE.Vector3; n: THREE.Vector3 } | null {
  const l = Math.hypot(n.x, n.z); if (l < 0.5) return null; const x = -n.x / l, z = -n.z / l, y = p.y + STEP + 0.02
  if (c.cast(new V(p.x - x * 0.06, y, p.z - z * 0.06), new V(x, 0, z), 0.18) !== Infinity) return null // the wall goes on above it
  const top = new V(), q = c.cast(new V(p.x + x * 0.1, y, p.z + z * 0.1), new V(0, -1, 0), STEP + 0.04, top)
  return q === Infinity || top.y < 0.72 ? null : { p: new V(p.x + x * 0.1, y - q, p.z + z * 0.1), n: top }
}
/** Met far from its middle: such a one is opened from where one stands. */
function aside(q: Placed, o: THREE.Vector3, d: THREE.Vector3) { const dx = q.slot.x - o.x, dz = q.slot.z - o.z, l = Math.hypot(d.x, d.z) || 1; return Math.abs(dx * d.z - dz * d.x) / l > q.radius * 1.5 + 0.3 || dx * d.x + dz * d.z < 0 }
/** The ray stays clear of a stand and of all the floor it takes: that floor is asked for only near the ray, for all of them it takes too long for each picture. */
export function beyond(s: Placed, o: THREE.Vector3, d: THREE.Vector3) { const dx = s.slot.x - o.x, dz = s.slot.z - o.z, l = Math.hypot(d.x, d.z) || 1, r = Math.max(s.slot.r * 2, s.radius * 1.2) * 2.4 + (s.foot ? Math.abs(s.foot[0]) + s.foot[2] : 0) + 1.5; return Math.abs(dx * d.z - dz * d.x) / l > r || (dx * d.x + dz * d.z) / l < -r }
/** What lies under a point of the picture. Stone hides what is behind it. */
export function aimAt(e: Engine, ndc: THREE.Vector2): Aim | null {
  const c = e.visitor.body?.c; if (!c) return null
  ray.setFromCamera(ndc, e.camera); const { origin: o, direction: d } = ray.ray, wall = c.cast(o, d, DEEP, face), up = face.y > 0.6
  // the form that is drawn under the pointer is meant, whatever the boxes of others reach over; stone hides it, and a stand before it means the work on that
  const works = [...e.placed.values()], far = Math.min(40, wall + 0.05), sees = works.length ? e.seen() : [], met = struck(works.filter((q) => sees.includes(q.slot.zone)), ray.ray, far)
  if (met && pressOf(plainId(met.q.piece.id)) !== 'none') {
    let t0 = met.t - 0.4, q = met.q; for (const s of works) { if (s === met.q || beyond(s, o, d) || pressOf(plainId(s.piece.id)) === 'none') continue; const y = groundY(s.slot.x, s.slot.z, s.slot.y); for (const f of e.floorOf(s)) { const t = cylinder(o, d, f.x, f.z, (f.r / 1.15) * 0.85, y, s.slot.y); if (t < t0) { t0 = t; q = s } } }
    return { k: 'work', id: plainId(q.piece.id), far: q === met.q && aside(q, o, d) }
  }
  const q = e.pick(ndc, 40)
  if (q && pressOf(plainId(q.piece.id)) !== 'none') {
    const dx = q.slot.x - o.x, dz = q.slot.z - o.z, l = Math.hypot(d.x, d.z) || 1, far = aside(q, o, d)
    if (far ? true : Math.hypot(dx, dz) - q.radius * 1.3 < wall * l + 0.3) return { k: 'work', id: plainId(q.piece.id), far }
  }
  let best = Math.min(wall + 0.05, DEEP), hit: Aim | null = null
  // the stand under a work means the work, as its table did in the museum of clay
  for (const s of works) { if (beyond(s, o, d) || pressOf(plainId(s.piece.id)) === 'none') continue; const y = groundY(s.slot.x, s.slot.z, s.slot.y); for (const f of e.floorOf(s)) { const t = cylinder(o, d, f.x, f.z, f.r / 1.15, y, s.slot.y); if (t < best) { best = t; hit = { k: 'work', id: plainId(s.piece.id), far: false } } } }
  for (const s of stationsShown()) { const t = cylinder(o, d, s.x, s.z, s.r, s.y, s.y + (s.kind === 'making' ? 1.7 : 1.25)); if (t < best && Math.abs(s.x - o.x) + Math.abs(s.z - o.z) < 60) { best = t; hit = { k: 'station', id: s.id } } }
  if (hit) return hit
  if (d.y < 0) for (const w of POOLS) { const t = (w.y - o.y) / d.y; if (o.y > w.y && t < wall && t < DEEP) { const p = o.clone().addScaledVector(d, t); if (poolAt(p.x, p.z, p.y) === w) return { k: 'floor', p, n: new V(0, 1, 0), wet: true } } }
  if (wall === Infinity) return null
  let p = o.clone().addScaledVector(d, wall); if (!up) { const s = face.y > -0.2 ? stepOver(c, p, face.clone()) : null; if (!s) return null; p = s.p; face.copy(s.n) }
  const w = poolAt(p.x, p.z, p.y); return { k: 'floor', p, n: face.clone(), wet: !!w && p.y < w.y }
}

const VS = /* glsl */ `${HEAD}in vec3 position;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;uniform vec3 cameraPosition;uniform vec3 uAt;uniform vec3 uN;uniform vec4 uK;out vec2 vP;
void main(){if(uK.x+uK.y+uK.z<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
vec3 t=normalize(cross(uN,vec3(0.,0.,1.)+uN.zxy*.01)),b=cross(t,uN);float far=distance(cameraPosition,uAt),s=min(clamp(far/9.,1.,2.4),far*.46/projectionMatrix[0][0]); // never wider than a tenth of the picture, however near the eye: a swimmer's is a hand above the water
vP=position.xy*1.15;
vec4 v=viewMatrix*vec4(uAt+(t*vP.x+b*vP.y)*s,1.);float l=length(v.xyz);v.xyz*=1.-min(.25,.08+.02*l)/max(l,.3); // a little nearer the eye, along the line of sight: it stays where it is in the picture and never sinks into uneven stone
gl_Position=projectionMatrix*v;}`
/** uK: the ring; the ripples; the cross of a place one cannot go to; and how far the ripples have run, 0 to 1. The ring has the size and colour of the one in the museum of clay. */
const FS = /* glsl */ `${HEAD}in vec2 vP;out vec4 o;uniform vec4 uK;uniform float uExpo;
float band(float r,float at,float half_,float w){float h=max(half_,w*.75);return smoothstep(h+w,h-w*.2,abs(r-at))*min(1.,.35+half_/h);}
void main(){float r=length(vP),w=max(fwidth(r),1e-4);if(r>1.15)discard;
float a=band(r,.2175,.0175,w)*uK.x,dark=smoothstep(.085,.01,abs(r-.2175))*uK.x*.55; // a dark edge either side, so that it shows on sunlit marble too
float k1=uK.w,k2=clamp(uK.w*1.35-.35,0.,1.);vec2 e=1.-(1.-vec2(k1,k2))*(1.-vec2(k1,k2));
float f1=(1.-k1)*(1.-k1)*uK.y;a+=band(r,mix(.2,1.05,e.x),mix(.022,.006,k1),w)*f1;dark+=smoothstep(.07,.0,abs(r-mix(.2,1.05,e.x)))*f1*.45;if(k2>0.)a+=band(r,mix(.2,.72,e.y),mix(.018,.005,k2),w)*(1.-k2)*(1.-k2)*.7*uK.y;
a+=smoothstep(.2,.0,r)*.22*(1.-k1)*uK.y;
vec2 q=abs(vec2(vP.x+vP.y,vP.x-vP.y))*.7071;float x=min(max(q.x,q.y-.12),max(q.y,q.x-.12));a+=smoothstep(.016+w,.016-w*.3,x)*uK.z;dark+=smoothstep(.06,.0,x)*uK.z*.45;
a=min(a,1.);dark=min(dark,1.);vec3 c=mix(vec3(1.,.955,.87),vec3(1.,.42,.24),clamp(uK.z,0.,1.));
o=vec4(c*a*1.05/uExpo,min(.95,a*.9+dark*(1.-a)));}`

/** One ring lying on the floor. */
class Ring {
  readonly at = new V()
  readonly n = new V(0, 1, 0)
  readonly k = new THREE.Vector4()
  constructor(e: Engine, expo: THREE.IUniform) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3])
    const m = new THREE.Mesh(g, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VS, fragmentShader: FS, uniforms: { uAt: { value: this.at }, uN: { value: this.n }, uK: { value: this.k }, uExpo: expo }, transparent: true, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, depthWrite: false, side: THREE.DoubleSide }))
    m.frustumCulled = false; m.renderOrder = 19; m.name = 'marks' /* left out of mirrors and reflections, as the masons' marks are */; e.scene.add(m)
  }
}
const RIPPLE = 1.1
/** The ring under the pointer, and the mark of a click. */
export class FloorMarks {
  private expo = { value: 1 }
  private over: Ring
  private goal: Ring
  private nay: Ring
  private want = 0
  private since = 9
  private refused = 9
  private going = false
  /** Nothing of this belongs in a photograph. */
  veiled = false
  constructor(private e: Engine) { this.over = new Ring(e, this.expo); this.goal = new Ring(e, this.expo); this.nay = new Ring(e, this.expo) }
  hover(p: THREE.Vector3 | null, n?: THREE.Vector3) { this.want = p ? 0.55 : 0; if (p && n) { this.over.at.copy(p); this.over.n.copy(n) } }
  /** Somebody is going there. */
  go(p: { x: number; y: number; z: number }, n?: THREE.Vector3) { this.goal.at.set(p.x, p.y, p.z); if (n) this.goal.n.copy(n); else this.goal.n.set(0, 1, 0); this.since = 0; this.going = true }
  /** The goal has moved to the nearest place there is; the ripple goes on. */
  shift(p: { x: number; y: number; z: number }) { this.goal.at.set(p.x, p.y, p.z); this.goal.n.set(0, 1, 0) }
  no(p: THREE.Vector3, n: THREE.Vector3) { this.nay.at.copy(p); this.nay.n.copy(n); this.refused = 0 }
  /** Arrived, or changed one's mind. */
  end() { this.going = false }
  clear() { this.end(); this.want = 0; this.since = this.refused = 9; for (const r of [this.over, this.goal, this.nay]) r.k.set(0, 0, 0, 1) }
  get showing() { return { over: this.over.k.x, goal: this.goal.k.x, ripple: this.since / RIPPLE, no: this.nay.k.z, at: this.goal.at.toArray() } }
  update(dt: number) {
    this.expo.value = Math.max(0.05, this.e.expo); this.since += dt; this.refused += dt; if (this.veiled) { for (const r of [this.over, this.goal, this.nay]) r.k.set(0, 0, 0, 1); return }
    const soft = (v: number, to: number, s: number) => { const q = v + (to - v) * (1 - Math.exp(-dt * s)); return to === 0 && q < 0.01 ? 0 : q }
    this.over.k.x = soft(this.over.k.x, this.want, 13) // clay: a fifth of the way each frame
    const run = Math.min(1, this.since / RIPPLE); this.goal.k.set(this.going ? Math.max(soft(this.goal.k.x, 0.7, 10), 0.9 * (1 - run)) : soft(this.goal.k.x, 0, 7), run < 1 && setting('walking', 'ripple') ? 0.95 : 0, 0, run)
    const q = this.refused / 0.9; this.nay.k.set(q < 1 ? 0.6 * (1 - q) : 0, 0, q < 1 ? 0.95 * Math.min(1, (1 - q) * 2) : 0, 1)
  }
}
