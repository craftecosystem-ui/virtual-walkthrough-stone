/**
 * What lives here: pigeons on the floor of the court that burst up when somebody walks at them, flocks wheeling over the court and the
 * stepwell by day, and fish in the pool. Nothing is scripted to a visitor's path. Where motion is reduced, the pigeons stay on the floor.
 */
import * as THREE from 'three'
import { groundY, WELL } from '../world/plan'
import { HEAD, LIGHT } from './shaders'
import { tell } from './events'

type U = Record<string, THREE.IUniform>
type Raw = (vs: string, fs: string, u: U, o?: THREE.ShaderMaterialParameters) => THREE.RawShaderMaterial
const smooth = (a: number, b: number, x: number) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
const TAU = Math.PI * 2, hash = (n: number) => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x) }

/** Where pigeons settle: middle of a patch of open floor, clear of the works, the moat and the way in. Exported for its test. */
export const PATCHES: readonly [number, number][] = [[-7, 22], [12, 22], [-20, -14], [20, -14]]
export const PATCH = 2.2
/** What they fly round: the tower. */
/** The pigeons keep to the floor of the court, whatever is built over it. */
const paving = (x: number, z: number) => groundY(x, z, 0)
const C = [0, -4] as const, WIDE = 18, HIGH = 23

const VS = /* glsl */ `${HEAD}in vec3 position;in vec3 normal;in vec3 color;in float aW;in vec4 aA;in vec4 aB;in vec3 aC;
uniform mat4 viewMatrix;uniform mat4 projectionMatrix;uniform float uTime;uniform float uFish;out vec3 vW;out vec3 vN;out vec3 vC;
mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}
void main(){vec3 p=position,n=normal;
if(uFish>.5){float w=smoothstep(.12,-.2,p.z);p.x+=sin(uTime*(5.+3.*aC.y)+aC.y*40.+p.z*11.)*.035*w;}
else if(aW!=0.){float s=abs(aW),g=sign(aW),x=abs(p.x)-.028,a=aB.w,b=a*1.25-.35*cos(aC.y*50.+uTime*9.)*min(1.,abs(a)*2.);
vec3 q=vec3(g*(.028+x*cos(a)),p.y+x*sin(a)+s*s*.07*sin(b),p.z);vec3 r=vec3(g*(.034+.010*sin(s*3.14)),p.y+.018-.022*s,p.z*.55-.02-.13*s);p=mix(q,r,aC.x);n=mix(normalize(vec3(-g*sin(a),cos(a),0.)),normalize(vec3(g,.5,0.)),aC.x);}
mat3 R=ry(aB.x)*rx(-aB.y)*rz(aB.z);vN=R*n;vW=R*p*aA.w+aA.xyz;vC=color*(.8+.45*aC.z);gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}`
const FS = /* glsl */ `${HEAD}in vec3 vW;in vec3 vN;in vec3 vC;out vec4 o;
${LIGHT}
uniform vec3 cameraPosition;uniform float uFish;
void main(){vec3 V=normalize(cameraPosition-vW),N=normalize(vN)*(gl_FrontFacing?1.:-1.),L=vec3(.62+.38*N.y);
float d=uW.x+uW.z>.01?shadowOf(uMapD,uShD,vW,N,SUN_D):0.,g=uW.y>.01?shadowOf(uMapG,uShG,vW,N,SUN_G):0.,thin=.28*(1.-uFish);
vec3 E=uSky*.30*L+(uSunCol*SUN_D.y+uGoldCol*SUN_G.y)*.07+uLampCol*.003;
vec3 c=vC*mix(.62,1.,uFish)*(E*(1.+uFish)+uSunCol*d*max(max(dot(N,SUN_D),0.),thin*max(dot(-N,SUN_D),0.))+uGoldCol*g*max(max(dot(N,SUN_G),0.),thin*max(dot(-N,SUN_G),0.)));
float r=mix(.6,.25,uFish);c+=(uSunCol*d*ggx(N,V,SUN_D,r)+uGoldCol*g*ggx(N,V,SUN_G,r))*.6;o=vec4(haze(c,vW,cameraPosition),.15);/* alpha tells the gathering that this moves */}`

/** Rings along z, closed at both ends. */
function hull(rows: [number, number, number, number, string][], sides: number, out: { p: number[]; c: number[]; w: number[]; i: number[] }) {
  const at = out.p.length / 3, col = new THREE.Color()
  for (const [z, rx, ry, y, hex] of rows) { col.set(hex); for (let k = 0; k < sides; k++) { const a = (k / sides) * TAU; out.p.push(Math.cos(a) * rx, y + Math.sin(a) * ry, z); out.c.push(col.r, col.g, col.b); out.w.push(0) } }
  for (let r = 0; r < rows.length - 1; r++) for (let k = 0; k < sides; k++) { const a = at + r * sides + k, b = at + r * sides + ((k + 1) % sides); out.i.push(a, b, a + sides, b, b + sides, a + sides) }
}
function finish(o: { p: number[]; c: number[]; w: number[]; i: number[] }) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(o.c, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(o.w, 1)); g.setIndex(o.i); g.computeVertexNormals(); return g
}
function bird(dark: boolean) {
  const o = { p: [] as number[], c: [] as number[], w: [] as number[], i: [] as number[] }, [body, neck, head, tail, wing, bar] = dark ? ['#4a4139', '#4a4139', '#3a332d', '#332d28', '#3d362f', '#2f2a25'] : ['#8f8c88', '#4f6257', '#5a5a5c', '#4d4b49', '#a8a5a0', '#35332f']
  hull([[-0.195, 0.03, 0.002, 0, tail], [-0.1, 0.022, 0.011, 0, tail], [-0.06, 0.034, 0.03, 0, body], [0, 0.045, 0.046, 0, body], [0.055, 0.04, 0.042, 0.008, body], [0.092, 0.024, 0.028, 0.026, neck], [0.115, 0.022, 0.024, 0.04, neck], [0.135, 0.02, 0.021, 0.046, head], [0.152, 0.012, 0.012, 0.044, head], [0.156, 0.005, 0.005, 0.041, '#2b2725'], [0.176, 0.001, 0.001, 0.036, '#2b2725']], 9, o)
  const col = new THREE.Color()
  for (const s of [1, -1]) {
    const at = o.p.length / 3, W: [number, number, number][] = [[0.028, 0.058, -0.06], [0.1, 0.082, -0.058], [0.17, 0.078, -0.05], [0.24, 0.045, -0.042], [0.33, -0.035, -0.052]]
    W.forEach(([x, a, b], k) => [0, 0.55, 0.72, 1].forEach((v) => { o.p.push(s * x, 0.018, a + (b - a) * v); col.set(k === 4 || v === 1 ? bar : v === 0.72 && k < 3 ? bar : wing); o.c.push(col.r, col.g, col.b); o.w.push(s * Math.max(0.02, k / 4)) }))
    for (let k = 0; k < 4; k++) for (let v = 0; v < 3; v++) { const a = at + k * 4 + v; o.i.push(a, a + 1, a + 4, a + 1, a + 5, a + 4) }
  }
  return finish(o)
}
function fish() {
  const o = { p: [] as number[], c: [] as number[], w: [] as number[], i: [] as number[] }, b = '#b8864a', t = '#8a5a2c'
  hull([[-0.21, 0.002, 0.062, 0, t], [-0.17, 0.003, 0.035, 0, t], [-0.13, 0.008, 0.016, 0, t], [-0.06, 0.024, 0.042, 0, b], [0.02, 0.034, 0.056, 0, b], [0.09, 0.03, 0.046, 0, b], [0.14, 0.018, 0.026, 0, b], [0.165, 0.004, 0.006, 0, t]], 8, o); return finish(o)
}

class Group {
  mesh: THREE.Mesh
  a: Float32Array; b: Float32Array; c: Float32Array
  private g: THREE.InstancedBufferGeometry
  constructor(readonly n: number, g: THREE.InstancedBufferGeometry, m: THREE.Material) {
    this.g = g; const at = (k: number, name: string) => { const x = new THREE.InstancedBufferAttribute(new Float32Array(n * k), k); x.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, x); return x.array as Float32Array }
    this.a = at(4, 'aA'); this.b = at(4, 'aB'); this.c = at(3, 'aC'); g.instanceCount = n; for (let i = 0; i < n; i++) { this.c[i * 3 + 1] = hash(i + 0.3); this.c[i * 3 + 2] = hash(i + 0.8) }
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.name = 'life'
  }
  put(i: number, x: number, y: number, z: number, size: number, yaw: number, pitch: number, roll: number, flap: number, fold: number) { this.a.set([x, y, z, size], i * 4); this.b.set([yaw, pitch, roll, flap], i * 4); this.c[i * 3] = fold }
  /** Facing along the way it has just gone. */
  fly(i: number, x: number, y: number, z: number, size: number, flap: number, fold: number, dt: number) {
    const a = this.a, b = this.b, k = i * 4, dx = x - a[k], dy = y - a[k + 1], dz = z - a[k + 2], h = Math.hypot(dx, dz)
    let yaw = b[k], roll = b[k + 2]; if (h > 1e-4 && h < 4) { const w = Math.atan2(dx, dz), t = Math.atan2(Math.sin(w - yaw), Math.cos(w - yaw)), e = 1 - Math.exp(-dt * 9); yaw += t * e; roll += (Math.max(-0.9, Math.min(0.9, (-t * 0.5) / Math.max(dt, 0.008) / 4)) - roll) * (1 - Math.exp(-dt * 3)) }
    this.put(i, x, y, z, size, yaw, h > 1e-4 ? Math.atan2(dy, h) * 0.7 : 0, roll, flap, fold)
  }
  sent() { for (const n of ['aA', 'aB', 'aC']) this.g.getAttribute(n).needsUpdate = true }
}

interface Pigeon { x: number; z: number; tx: number; tz: number; yaw: number; wait: number; peck: number; off: number; long: number; from: [number, number]; to: [number, number]; turns: number; /** coming back after rain, out of the air */ back?: boolean }

export class Life {
  private ground: Group; private sky: Group; private pool: Group | null
  private birds: Pigeon[] = []
  private patch = 0
  /** 0 while they are about, 1 while rain keeps them under some eave out of sight, between the two on their way there or back. */
  private away = 0
  private last = new THREE.Vector3(0, -999, 0)
  private t = 0
  constructor(scene: THREE.Scene, u: U, raw: Raw, few: boolean) {
    const mat = (f: number) => raw(VS, FS, { ...u, uFish: { value: f } }, { side: THREE.DoubleSide }), m = mat(0)
    this.ground = new Group(few ? 12 : 26, bird(false), m); this.sky = new Group(few ? 18 : 44, bird(true), m); this.pool = few ? null : new Group(22, fish(), mat(1))
    for (let i = 0; i < this.ground.n; i++) { const [x, z] = this.spot(0, i); this.birds.push({ x, z, tx: x, tz: z, yaw: hash(i) * TAU, wait: hash(i + 0.5) * 5, peck: 0, off: -1, long: 0, from: [x, z], to: [x, z], turns: 1 }) }
    for (const g of [this.ground, this.sky, this.pool]) if (g) scene.add(g.mesh)
  }
  private spot(p: number, i: number): [number, number] { const a = hash(i + p * 31 + 0.17) * TAU, r = PATCH * Math.sqrt(hash(i + p * 17 + 0.61)); return [PATCHES[p][0] + Math.sin(a) * r, PATCHES[p][1] + Math.cos(a) * r] }
  /** How many are in the air. */
  get aloft() { return this.birds.filter((b) => b.off >= 0).length }

  /** Put the whole flock down on one patch at once; only while nobody sees it (the view is dark, or elsewhere). */
  settle(p: number) { this.patch = p; this.birds.forEach((b, i) => { const [x, z] = this.spot(p, i); Object.assign(b, { x, z, tx: x, tz: z, off: -1, wait: 1 + 4 * hash(i + 0.5), peck: 0 }) }) }
  /** The middle of the flock's patch. */
  get where(): readonly [number, number] { return PATCHES[this.patch] }

  /** `day` is 1 in daylight and 0 at night; `rain` says how hard it rains: they leave before it and come back after it; `walker` is the visitor's body, or null while nobody walks. */
  update(dt: number, day: number, rain: number, walker: THREE.Vector3 | null, court: boolean, well: boolean, still: boolean) {
    this.ground.mesh.visible = court; this.sky.mesh.visible = (court || well) && day > 0.3 && !still; if (this.pool) this.pool.mesh.visible = well
    if (!court && !well) return
    this.weather(rain, court, still)
    this.t += dt; const t = this.t
    if (court && this.ground.mesh.visible) this.floor(dt, t, walker, still)
    if (this.sky.mesh.visible) {
      const n = this.sky.n, over = well && !court, size = 0.95 * (1 - smooth(0.05, 0.5, rain)); if (size < 0.01) this.sky.mesh.visible = false
      for (let i = 0; i < n; i++) {
        const w = t * 0.36 + (i % 2) * 2.6, h = hash(i + 0.4), spread = 1.2 + 2.6 * hash(i + 0.9), o = t * (0.5 + 0.4 * h) + i * 2.4, r = 14 + 4 * Math.sin(w * 0.37)
        const x = (over ? 0 : C[0]) + Math.sin(w - h * 0.22) * r + Math.sin(o) * spread, z = (over ? WELL.zc : C[1]) + Math.cos(w - h * 0.22) * r + Math.cos(o * 0.83) * spread, y = (over ? 15 : 29) + 3.5 * Math.sin(w * 0.61) + Math.sin(o * 1.21) * 1.6
        const glide = smooth(0.1, 0.6, Math.sin(t * 0.9 + h * 9)); this.sky.fly(i, x, y, z, size, Math.sin(t * (30 + 7 * h) + i) * 0.85 * (1 - glide) + 0.16, 0, dt)
      }
      this.sky.sent()
    }
    if (well && this.pool) {
      for (let i = 0; i < this.pool.n; i++) { const h = hash(i + 0.21), s = Math.floor(i / 6), w = t * (0.13 + 0.03 * s) * (s % 2 ? 1 : -1) - (i % 6) * 0.09, r = 3.4 + s * 0.9 + 0.8 * Math.sin(t * 0.17 + h * 9); this.pool.fly(i, Math.sin(w + s * 1.9) * r + Math.sin(t * 0.4 + h * 30) * 0.3, WELL.water - 1.1 - s * 0.8 - 0.7 * h + 0.2 * Math.sin(t * 0.3 + h * 20), WELL.zc + Math.cos(w + s * 1.9) * r, 0.8 + h * 0.6, 0, 0, dt) }
      this.pool.sent()
    }
  }

  /** Rain comes: they go up as if somebody had walked at them, and are out of sight before they would come down. It stops: they come in over the court and settle. */
  private weather(rain: number, court: boolean, still: boolean) {
    if (rain > 0.35 && !this.away && (rain >= 0.95 || this.birds.every((b) => b.off < 0))) { this.away = 1; if (court && !still && rain < 0.95) this.rise(this.patch, null) }
    else if (rain < 0.05 && this.away) { this.away = 0; if (!still) this.birds.forEach((b, i) => { b.to = this.spot(this.patch, i); b.from = b.to; b.long = 15 + 5 * hash(i); b.off = b.long * 0.5; b.wait = 0; b.turns = 1; b.back = true }) }
    if (this.away && (still || rain >= 0.95 && this.birds.every((b) => b.off < 0 || b.off > b.long * 0.5))) this.birds.forEach((b) => (b.off = -1))
    if (this.away && this.birds.every((b) => b.off < 0)) this.ground.mesh.visible = false
  }
  private rise(next: number, walker: THREE.Vector3 | null) {
    const [px, pz] = PATCHES[this.patch], at = walker ?? { x: px, z: pz }
    this.birds.forEach((b, i) => { b.wait = 0.02 + Math.hypot(b.x - at.x, b.z - at.z) * 0.05; b.off = 0; b.from = [b.x, b.z]; b.to = this.spot(next, i); b.long = 15 + 5 * Math.random(); b.turns = i % 5 ? 1 : 2 })
    this.patch = next; tell({ k: 'flock', x: px, y: paving(px, pz) + 1.5, z: pz })
  }

  private floor(dt: number, t: number, walker: THREE.Vector3 | null, still: boolean) {
    const [px, pz] = PATCHES[this.patch], home = this.birds.every((b) => b.off < 0)
    if (walker && home && !still && !this.away) {
      const d = Math.hypot(walker.x - px, walker.z - pz), v = Math.hypot(walker.x - this.last.x, walker.z - this.last.z) / Math.max(dt, 1e-3)
      if (Math.abs(walker.y - paving(px, pz)) < 4 && d < PATCH + 1.6 + Math.min(3, v * 0.45) && v > 0.4 && v < 30) {
        // up, once round the tower at least, and down where the visitor is not
        const next = PATCHES.map((q, k) => ({ k, d: k === this.patch ? -1 : Math.hypot(q[0] - walker.x, q[1] - walker.z) * (0.6 + 0.4 * Math.random()) })).sort((a, b) => b.d - a.d)[0].k
        this.rise(next, walker)
      }
    }
    if (walker) this.last.copy(walker)
    this.birds.forEach((b, i) => {
      const h = hash(i + 0.37)
      if (b.off >= 0) {
        if (b.wait > 0) { b.wait -= dt; this.ground.put(i, b.x, paving(b.x, b.z) + 0.085, b.z, 1.05, b.yaw, 0.1, 0, 0, 1); return }
        b.off += dt; const k = Math.min(1, b.off / b.long), a0 = Math.atan2(b.from[0] - C[0], b.from[1] - C[1]), r0 = Math.hypot(b.from[0] - C[0], b.from[1] - C[1]), a1 = Math.atan2(b.to[0] - C[0], b.to[1] - C[1]), r1 = Math.hypot(b.to[0] - C[0], b.to[1] - C[1])
        const way = ((a1 - a0) % TAU + TAU) % TAU + TAU * b.turns, a = a0 + way * smooth(0, 1, k), wide = WIDE + 5 * (h - 0.5), r = r0 + (wide - r0) * smooth(0, 0.3, k) + (r1 - wide) * smooth(0.72, 1, k), up = (HIGH + 6 * (h - 0.5)) * smooth(-0.05, 0.36, k) * (1 - smooth(0.6, 1, k))
        const lift = up - (HIGH + 6 * (h - 0.5)) * smooth(-0.05, 0.36, 0) * (1 - k) ** 8, x = C[0] + Math.sin(a) * r + Math.sin(t * 1.3 + i) * 0.7 * smooth(0, 0.2, k) * smooth(1, 0.85, k), z = C[1] + Math.cos(a) * r + Math.cos(t * 1.1 + i * 2) * 0.7 * smooth(0, 0.2, k) * smooth(1, 0.85, k)
        const work = 1 - 0.85 * smooth(0.35, 0.5, k) * smooth(0.95, 0.8, k) * smooth(-0.2, 0.6, Math.sin(t * 0.8 + h * 7))
        this.ground.fly(i, x, paving(b.to[0], b.to[1]) + 0.085 + Math.max(0, lift), z, 1.05 * (this.away ? 1 - smooth(0.3, 0.5, k) : smooth(0.5, 0.62, k) + (b.back ? 0 : 1 - smooth(0.5, 0.62, k))), Math.sin(t * (46 + 8 * h) + i * 2) * 1.05 * work + 0.18, 0, dt)
        if (k >= 1) { b.off = -1; b.back = false; b.x = b.tx = b.to[0]; b.z = b.tz = b.to[1]; b.yaw = this.ground.b[i * 4]; b.wait = 1 + 4 * Math.random(); b.peck = 0 }
        return
      }
      // on the floor: a few steps, a look round, a peck
      const dx = b.tx - b.x, dz = b.tz - b.z, d = Math.hypot(dx, dz); let pitch = 0.08
      if (!still) {
        if (d > 0.03) { const w = Math.atan2(dx, dz), e = Math.atan2(Math.sin(w - b.yaw), Math.cos(w - b.yaw)); b.yaw += e * (1 - Math.exp(-dt * 8)); if (Math.abs(e) < 0.7) { const s = Math.min(d, dt * 0.38); b.x += (dx / d) * s; b.z += (dz / d) * s } pitch += 0.05 * Math.sin(t * 17 + i) }
        else if ((b.wait -= dt) <= 0) { if (hash(i + Math.floor(t)) < 0.55) { b.peck = 1.5; b.wait = 1.8 + 2.5 * Math.random() } else { const a = Math.random() * TAU, r = PATCH * Math.sqrt(Math.random()); b.tx = px + Math.sin(a) * r; b.tz = pz + Math.cos(a) * r; b.wait = 1 + 5 * Math.random() } }
        if (b.peck > 0) { b.peck -= dt; pitch = -0.75 * Math.max(0, Math.sin(b.peck * 12.5)) }
      }
      this.ground.put(i, b.x, paving(b.x, b.z) + 0.085 + Math.min(0, pitch) * 0.02, b.z, 1.05, b.yaw, pitch, 0, 0, 1)
    })
    this.ground.sent()
  }
}
