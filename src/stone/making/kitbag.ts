/**
 * Tools, benches, chips and dust. Everything rigid in a demonstration is one mesh and one draw: each vertex names the part it
 * belongs to, and the shader moves it by that part's matrix. Chips are one instanced draw whose whole flight is worked out from the clock.
 */
import * as THREE from 'three'
import type { LiveKit } from '../engine/live'
import { hash, mesh, stone } from './core'

const V = THREE.Vector3
export const WOOD = 1, METAL = 2, CORD = 3
export interface Look { color: string; kind?: 0 | 1 | 2 | 3; polish?: number }
export const TEAK: Look = { color: '#7c5a3b', kind: WOOD, polish: 0.25 }, DARKWOOD: Look = { color: '#553a28', kind: WOOD, polish: 0.3 }, PALEWOOD: Look = { color: '#b98d5c', kind: WOOD, polish: 0.15 }, IRON: Look = { color: '#5c5a58', kind: METAL, polish: 0.62 }, STEEL: Look = { color: '#a3a19c', kind: METAL, polish: 0.8 }, ROPE: Look = { color: '#b59a6c', kind: CORD, polish: 0 }, BRASS: Look = { color: '#b98a3e', kind: METAL, polish: 0.7 }

/** Gathers shapes into one geometry. */
export class Bag {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private k: number[] = []; /** which way the grain of this piece runs, and a number of its own */ private g: number[] = []; private i: number[] = []; private m = new THREE.Matrix4(); private col = new THREE.Color(); private v = new V(); private nm = new THREE.Matrix3()
  add(g: THREE.BufferGeometry, look: Look, part: number, at?: THREE.Matrix4 | [number, number, number], turn?: [number, number, number]) {
    const M = at instanceof THREE.Matrix4 ? at : this.m.compose(new V(...(at ?? [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(turn ?? [0, 0, 0]))), new V(1, 1, 1)), P = g.getAttribute('position'), N = g.getAttribute('normal'), o = this.p.length / 3, ix = g.index
    this.nm.getNormalMatrix(M); this.col.set(look.color); const w = (look.kind ?? 0) + (look.polish ?? 0) * 0.9
    g.computeBoundingBox(); const size = g.boundingBox!.getSize(new V()), along = new V(size.x > size.y && size.x >= size.z ? 1 : 0, size.y >= size.x && size.y >= size.z ? 1 : 0, size.z > size.x && size.z > size.y ? 1 : 0).transformDirection(M), own = hash(o * 0.37 + 0.11)
    for (let i = 0; i < P.count; i++) { this.v.fromBufferAttribute(P, i).applyMatrix4(M); this.p.push(this.v.x, this.v.y, this.v.z); this.v.fromBufferAttribute(N, i).applyMatrix3(this.nm).normalize(); this.n.push(this.v.x, this.v.y, this.v.z); this.c.push(this.col.r, this.col.g, this.col.b, w); this.k.push(part); this.g.push(along.x, along.y, along.z, own) }
    if (ix) for (let i = 0; i < ix.count; i++) this.i.push(o + ix.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(o + i)
    g.dispose(); return this
  }
  /** Everything another bag holds, moved as one. */
  join(b: Bag, M: THREE.Matrix4) {
    const o = this.p.length / 3; this.nm.getNormalMatrix(M)
    for (let i = 0; i < b.p.length; i += 3) { this.v.fromArray(b.p, i).applyMatrix4(M); this.p.push(this.v.x, this.v.y, this.v.z); this.v.fromArray(b.n, i).applyMatrix3(this.nm).normalize(); this.n.push(this.v.x, this.v.y, this.v.z) }
    for (let i = 0; i < b.g.length; i += 4) { this.v.fromArray(b.g, i).transformDirection(M); this.g.push(this.v.x, this.v.y, this.v.z, b.g[i + 3]) }
    for (const x of b.c) this.c.push(x); for (const x of b.k) this.k.push(x); for (const x of b.i) this.i.push(o + x); return this
  }
  build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('aLook', new THREE.Float32BufferAttribute(this.c, 4)); g.setAttribute('aGrain', new THREE.Float32BufferAttribute(this.g, 4)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(this.k, 1)); g.setIndex(this.i); return g }
}
/** A box with its edges taken off. */
export function box(w: number, h: number, d: number, b = 0.004) {
  const P: number[] = [], I: number[] = [], s = [w / 2, h / 2, d / 2], N: number[] = [], put = (q: number[][], n: number[]) => { const o = P.length / 3; for (const v of q) { P.push(...v); N.push(...n) } for (let i = 1; i < q.length - 1; i++) I.push(o, o + i, o + i + 1) }
  b = Math.min(b, w / 3, h / 3, d / 3)
  for (let a = 0; a < 3; a++) for (const g of [1, -1]) { const u = (a + 1) % 3, v = (a + 2) % 3, n = [0, 0, 0]; n[a] = g; const c = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([x, y]) => { const r = [0, 0, 0]; r[a] = g * s[a]; r[u] = x * (s[u] - b); r[v] = y * (s[v] - b); return r }); put(g > 0 ? c : c.reverse(), n) }
  for (let a = 0; a < 3; a++) for (const g of [1, -1]) for (const f of [1, -1]) { const u = (a + 1) % 3, v = (a + 2) % 3, n = [0, 0, 0]; n[u] = g * Math.SQRT1_2; n[v] = f * Math.SQRT1_2; const e = (l: number, first: boolean) => { const r = [0, 0, 0]; r[a] = l * (s[a] - b); r[u] = g * (first ? s[u] : s[u] - b); r[v] = f * (first ? s[v] - b : s[v]); return r }, q = [e(-1, true), e(1, true), e(1, false), e(-1, false)]; put(g * f > 0 ? q.reverse() : q, n) }
  for (const x of [1, -1]) for (const y of [1, -1]) for (const z of [1, -1]) { const k = 1 / Math.sqrt(3), q = [[x * s[0], y * (s[1] - b), z * (s[2] - b)], [x * (s[0] - b), y * s[1], z * (s[2] - b)], [x * (s[0] - b), y * (s[1] - b), z * s[2]]]; put(x * y * z > 0 ? q : q.reverse(), [x * k, y * k, z * k]) }
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); r.setIndex(I); return r
}
/** Turned about y: [radius, y] from the bottom up; a repeated point keeps a hard edge. */
export function turned(pts: [number, number][], seg = 14) {
  const P: number[] = [], N: number[] = [], I: number[] = []; let row = 0
  for (let j = 0; j < pts.length - 1; j++) { const [r0, y0] = pts[j], [r1, y1] = pts[j + 1], l = Math.hypot(r1 - r0, y1 - y0); if (l < 1e-6) continue; const nr = (y1 - y0) / l, ny = -(r1 - r0) / l
    for (const [r, y] of [[r0, y0], [r1, y1]]) for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2; P.push(Math.sin(a) * r, y, Math.cos(a) * r); N.push(Math.sin(a) * nr, ny, Math.cos(a) * nr) }
    for (let i = 0; i < seg; i++) { const a = row + i, b = row + seg + 1 + i; I.push(a, a + 1, b, b, a + 1, b + 1) } row += 2 * (seg + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g
}
export const tube = (pts: [number, number, number][], r: number, seg = 24, round = 7, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V(...p)), closed, 'centripetal'), seg, r, round, closed)
const oval = (g: THREE.BufferGeometry, y0: number, y1: number, x: number, z: number) => { const p = g.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const k = 1 - Math.min(1, Math.max(0, (p.getY(i) - y0) / (y1 - y0))); p.setX(i, p.getX(i) * (1 + (x - 1) * k)); p.setZ(i, p.getZ(i) * (1 + (z - 1) * k)) } g.computeVertexNormals(); return g }

/* ---- hand tools. A chisel's edge is at the origin and its shank runs up +y; a hammer's face is at the origin, striking down -y, its handle along +x. */
export const CHISEL = 0.25
export function chisel(b: Bag, kind: 'punch' | 'point' | 'claw' | 'flat' | 'drill' | 'bar', part: number, k = 1) {
  const L = CHISEL * k, r = 0.0115 * k, oct = kind === 'punch' ? 8 : kind === 'drill' ? 8 : 6
  if (kind === 'punch' || kind === 'point') { b.add(turned([[0.0006, 0], [r * 0.55, 0.018 * k], [r * 0.95, 0.05 * k]], oct), STEEL, part); b.add(turned([[r * 0.95, 0.05 * k], [r, 0.06 * k], [r, L - 0.01], [r, L - 0.01], [r * 1.18, L - 0.004], [r * 1.1, L], [0, L]], oct), IRON, part) }
  else if (kind === 'drill') { b.add(turned([[0, 0], [r * 1.15, 0.002], [r * 1.15, 0.016], [r * 1.15, 0.016], [r * 0.85, 0.03]], 6), STEEL, part); b.add(turned([[r * 0.85, 0.03], [r * 0.85, L - 0.01], [r * 1.12, L - 0.004], [r * 1.05, L], [0, L]], oct), IRON, part) }
  else {
    const w = kind === 'claw' ? 0.03 * k : 0.024 * k
    b.add(oval(turned([[r * 0.9, 0.012 * k], [r * 0.92, 0.035 * k], [r * 0.95, 0.075 * k]], 12), 0.012 * k, 0.075 * k, w / r / 1.9, 0.32), STEEL, part)
    if (kind === 'claw') for (let i = 0; i < 6; i++) b.add(new THREE.ConeGeometry(w * 0.105, 0.016 * k, 4).rotateX(Math.PI).rotateY(Math.PI / 4), STEEL, part, [(i - 2.5) * w * 0.18, 0.008 * k, 0])
    else b.add(box(w * 0.98, 0.014 * k, 0.0026 * k, 0.0009), STEEL, part, [0, 0.007 * k, 0])
    b.add(turned([[r * 0.95, 0.075 * k], [r, 0.085 * k], [r, L - 0.01], [r * 1.18, L - 0.004], [r * 1.1, L], [0, L]], oct), IRON, part)
  }
}
export function hammer(b: Bag, kind: 'sledge' | 'hammer' | 'mallet', part: number, k = 1) {
  const L = (kind === 'sledge' ? 0.42 : 0.29) * k
  if (kind === 'mallet') { b.add(turned([[0, 0], [0.036 * k, 0], [0.04 * k, 0.006 * k], [0.046 * k, 0.05 * k], [0.04 * k, 0.098 * k], [0.036 * k, 0.104 * k], [0, 0.104 * k]], 18), PALEWOOD, part); b.add(turned([[0.0465 * k, 0.044 * k], [0.0475 * k, 0.05 * k], [0.0465 * k, 0.056 * k]], 18), IRON, part) }
  else { const w = (kind === 'sledge' ? 0.056 : 0.04) * k, h = (kind === 'sledge' ? 0.13 : 0.1) * k; b.add(box(w, h * 0.62, w, 0.005 * k), IRON, part, [0, h / 2, 0]); for (const s of [0, 1]) b.add(turned([[0, 0], [w * 0.42, 0], [w * 0.5, 0.005 * k], [w * 0.5, h * 0.2], [w * 0.44, h * 0.26]], 12), STEEL, part, [0, s ? h : 0, 0], [s ? Math.PI : 0, 0, 0]) }
  const y = (kind === 'mallet' ? 0.052 : kind === 'sledge' ? 0.065 : 0.05) * k
  b.add(oval(turned([[0, -0.03 * k], [0.0125 * k, -0.03 * k], [0.0125 * k, 0.05 * k], [0.0105 * k, L * 0.45], [0.0135 * k, L * 0.78], [0.0155 * k, L * 0.96], [0.012 * k, L], [0, L]], 12), -9, -8, 1, 1).scale(1.25, 1, 0.9), TEAK, part, [0, y, 0], [0, 0, -Math.PI / 2])
}

/* ---- moving them */
const X = new V(), Y = new V(), Z = new V(), Q = new V(), M1 = new THREE.Matrix4(), M2 = new THREE.Matrix4()
export class Rig {
  m: THREE.Matrix4[]
  constructor(n: number) { this.m = [...Array(n)].map(() => new THREE.Matrix4()) }
  hide(i: number) { this.m[i].makeScale(0, 0, 0).setPosition(0, -3, 0) }
  /** Put part i at (x,y,z), turned by Euler angles, at a scale. */
  at(i: number, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s = 1) { E.set(rx, ry, rz); this.m[i].compose(Q.set(x, y, z), QU.setFromEuler(E), Y.set(s, s, s)); return this.m[i] }
  /** Stand part i with its +y along `up` and its +x as near `side` as that allows. */
  aim(i: number, x: number, y: number, z: number, ux: number, uy: number, uz: number, sx: number, sy: number, sz: number, s = 1) { Y.set(ux, uy, uz).normalize(); X.set(sx, sy, sz); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); this.m[i].makeBasis(X, Y, Z).scale(Q.set(s, s, s)).setPosition(x, y, z); return this.m[i] }
  /** A hammer whose face meets the point (x,y,z) coming down along -u, its handle towards s; `lift` 0 to 1 raises it about the hand. */
  strike(i: number, x: number, y: number, z: number, ux: number, uy: number, uz: number, sx: number, sy: number, sz: number, lift: number, reach = 0.3, open = 0.85) { this.aim(i, x, y, z, ux, uy, uz, sx, sy, sz); M1.makeTranslation(reach, 0.05, 0).multiply(M2.makeRotationZ(-lift * open)).multiply(TR.makeTranslation(-reach, -0.05, 0)); this.m[i].multiply(M1) }
  after(i: number, parent: THREE.Matrix4) { this.m[i].premultiply(parent) }
}
const E = new THREE.Euler(), QU = new THREE.Quaternion(), TR = new THREE.Matrix4()

/** The one material for everything rigid: wood with its grain, iron with its wear, cord, and plain stone. */
export function rigid(kit: LiveKit, bag: Bag, rig: Rig, extra = '') {
  const m = stone(kit, { color: '#ffffff', head: `in vec4 aLook;in vec4 aGrain;flat out vec4 vG;in float aPart;uniform mat4 uPart[${rig.m.length}];`, uniforms: { uPart: { value: rig.m } },
    bend: 'mat4 M=uPart[int(aPart+.5)];p=(M*vec4(p,1.)).xyz;n=mat3(M)*n;kV=aLook;vG=aGrain;',
    paintHead: `flat in vec4 vG;
/** Sawn wood: the board is cut from a trunk whose heart lies beside it, so the rings show as long arches on the face and as arcs on the end. x how late in the year, y pores, z slow change along the board. */
vec3 wood(vec3 p,vec4 g){vec3 u=normalize(cross(g.xyz,abs(g.y)>.7?vec3(0.,0.,1.):vec3(0.,1.,0.))),w=cross(g.xyz,u);float l=dot(p,g.xyz)+g.w*7.;vec2 q=vec2(dot(p,u),dot(p,w))+(vec2(g.w,fract(g.w*7.3))-.5)*.3+vec2(.05,.16);
q+=.016*(vec2(n3(vec3(l*2.6,g.w*40.,1.)),n3(vec3(l*2.1,g.w*40.,8.)))-.5);float r=length(q)*105.+1.3*n3(vec3(q*26.,l*2.4)),f=fract(r),fw=min(1.,fwidth(r)*1.4);float late=mix(smoothstep(.15,.86,f)*smoothstep(1.,.93,f),.42,fw);
float pore=n3(vec3(q*1500.,l*22.)),fine=length(fwidth(q))*1500.;return vec3(late*(.6+.7*n3(vec3(floor(r),3.,g.w*9.))),mix(smoothstep(.66,.86,pore),.13,smoothstep(.4,1.6,fine)),n3(vec3(q*9.,l*1.3)));}`,
    paint: `float kd=floor(vK.w+.02);kP=clamp((vK.w-kd)/.9,0.,1.);A=vK.rgb;
if(kd>.5&&kd<1.5){vec3 w=wood(vP,vG);float hand=n3(vP*7.+vG.w*20.);A=mix(A,vec3(dot(A,vec3(.3,.55,.15))),.16)*(.86+.3*w.z)*mix(1.,.58,w.x)*mix(1.,.42,w.y);A*=mix(vec3(1.),vec3(.62,.56,.52),smoothstep(.55,.9,hand)*.55);kP=clamp(kP*(1.-.5*w.x)+.22*smoothstep(.35,.7,hand)-.12*w.y,0.,.6);N=bump(N,-.00035*w.y-.00016*w.x);}
else if(kd>1.5&&kd<2.5){float g=n3(vP*90.),s=n3(vP*vec3(700.,60.,700.));A*=.55+.5*g+.3*s;kP=clamp(kP-.35*smoothstep(.55,.8,g),0.,1.);A=mix(A,vec3(.16,.075,.035),smoothstep(.62,.86,n3(vP*34.+7.))*.5);}
else if(kd>2.5){A*=.6+.7*n3(vP*vec3(300.,300.,300.));}
else{vec4 c=rk(vP*2.2,vO,6.);A*=.55+1.0*c.a;}kC.b*=.3;${extra}` })
  const o = mesh(bag.build(), m); return o
}

/* ---- chips and dust, both a pure function of the seconds since each was struck off */
export interface Chip { x: number; y: number; z: number; /** seconds */ at: number; vx: number; vy: number; vz: number; size: number; /** where it comes to rest */ rest?: number }
export function chips(kit: LiveKit, list: Chip[], color: string, clock: THREE.IUniform, o: { layer?: number; gain?: number } = {}) {
  const n = list.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 4), g = new THREE.InstancedBufferGeometry()
  list.forEach((c, i) => {
    let { vx, vz } = c; const y1 = c.rest ?? 0.006, d = c.vy * c.vy + 2 * 9.81 * Math.max(0, c.y - y1), T = (c.vy + Math.sqrt(d)) / 9.81, end = Math.hypot(c.x + vx * T * 1.1, c.z + vz * T * 1.1)
    if (end > 1.52) { const k = 1.52 / end; vx = ((c.x + vx * T * 1.1) * k - c.x) / (T * 1.1); vz = ((c.z + vz * T * 1.1) * k - c.z) / (T * 1.1) }
    A.set([c.x, c.y, c.z, c.at], i * 4); B.set([vx, c.vy, vz, c.size], i * 4); C.set([T, hash(i + 0.3), hash(i + 0.7), hash(i + 0.1)], i * 4)
  })
  // one broken flake, flat-sided
  const pts = [[1, 0.1, 0.1], [0.15, 0.28, 0.75], [-0.8, 0.05, 0.4], [-0.7, 0.2, -0.55], [0.3, 0.12, -0.8], [0.05, 0.42, 0], [0.1, -0.22, 0.05]], tri = [[5, 1, 0], [5, 2, 1], [5, 3, 2], [5, 4, 3], [5, 0, 4], [6, 0, 1], [6, 1, 2], [6, 2, 3], [6, 3, 4], [6, 4, 0]], P: number[] = [], N: number[] = [], a = new V(), b = new V(), c = new V()
  for (const t of tri) { a.fromArray(pts[t[0]]); b.fromArray(pts[t[1]]); c.fromArray(pts[t[2]]); P.push(...a.toArray(), ...b.toArray(), ...c.toArray()); b.sub(a); c.sub(a); b.cross(c).normalize(); for (let i = 0; i < 3; i++) N.push(b.x, b.y, b.z) }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(C, 4)); g.instanceCount = n
  const m = stone(kit, { color, head: 'in vec4 aA;in vec4 aB;in vec4 aC;uniform float uS;mat3 rotY(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}mat3 rotX(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}',
    uniforms: { uS: clock }, bend: `float q=uS-aA.w;if(q<0.){p=vec3(0.,-9.,0.);}else{float f=min(q,aC.x),r=1.-exp(-max(q-aC.x,0.)*7.);mat3 R=rotY(aC.y*6.28+f*(aC.z-.5)*22.)*rotX((aC.w-.5)*.7+(f-aC.x)*(6.+aC.y*14.));vec3 s=vec3(1.,.55+.6*aC.z,.7+.5*aC.w);p=R*(p*s)*aB.w;n=normalize(R*(n/s));kO=p*3.+aC.yzw*7.;p+=aA.xyz+vec3(aB.x,0.,aB.z)*(f+.1*aC.x*r);p.y+=aB.y*f-4.905*f*f;}kV=vec4(aC.yzw,0.);vC=vec3(.72+.28*n.y,1.,1.);`,
    paint: `vec4 c=rk(vP*1.3,vO,${(o.layer ?? 6).toFixed(1)});A=A*(.45+${(o.gain ?? 0.9).toFixed(2)}*c.a)*(.78+.44*vK.x);kP=0.;` })
  return mesh(g, m)
}
export interface Puff { x: number; y: number; z: number; at: number; life: number; r: number; vx: number; vy: number; vz: number; k: number }
/** Stone dust: soft lit billows, laid over the picture. */
export function dust(like: THREE.RawShaderMaterial, list: Puff[], color: string, clock: THREE.IUniform) {
  const n = list.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 3), g = new THREE.InstancedBufferGeometry(), c = new THREE.Color(color), u = like.uniforms
  list.forEach((d, i) => { A.set([d.x, d.y, d.z, d.at], i * 4); B.set([d.vx, d.vy, d.vz, d.r], i * 4); C.set([d.life, d.k, hash(i + 0.5)], i * 3) })
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(C, 3)); g.instanceCount = n
  const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uS: clock, uKey: u.uKey, uProbe: u.uProbe, uProbeT: u.uProbeT, uSky: u.uSky, uLampCol: u.uLampCol, uCol: { value: new V(c.r, c.g, c.b) } },
    vertexShader: 'precision highp float;in vec3 position;in vec4 aA;in vec4 aB;in vec3 aC;uniform mat4 modelMatrix;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;uniform float uS;out vec2 vU;out vec2 vA;void main(){float q=(uS-aA.w)/aC.x;vU=position.xy;vA=vec2(0.,aC.z);if(q<=0.||q>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}float e=1.-exp(-q*3.);vec3 p=aA.xyz+aB.xyz*e+vec3(0.,.05*q,0.);vA.x=aC.y*smoothstep(0.,.06,q)*pow(1.-q,1.6);vec4 v=viewMatrix*modelMatrix*vec4(p,1.);float a=aC.z*6.28+q*.6;v.xy+=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*aB.w*(.35+.9*e);gl_Position=projectionMatrix*v;}',
    fragmentShader: 'precision highp float;in vec2 vU;in vec2 vA;out vec4 o;uniform vec3 uKey;uniform vec4 uProbe[6];uniform vec4 uProbeT[6];uniform vec3 uSky;uniform vec3 uLampCol;uniform vec3 uCol;float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float r=length(vU);vec2 q=vU*1.6+vA.y*37.;float a=smoothstep(1.,.1,r)*smoothstep(.1,.85,n(q)*.6+n(q*2.3)*.4)*vA.x;if(a<.002)discard;vec4 P=(uProbe[2]+uProbe[4])*.5;vec3 e=uKey*.42+P.w*uLampCol+(uProbeT[2].w+uProbeT[4].w)*.5*uSky;o=vec4(uCol*e*a,a);}' })
  const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.renderOrder = 6; return x
}
/** A low heap of spall and dust, `grow` 0 to 1. Height comes from `shape(angle, 0..1 from inner to outer edge)`. */
export function heap(kit: LiveKit, r0: number, r1: number, shape: (a: number, k: number) => number, color: string, grow: THREE.IUniform) {
  const S = 72, R = 14, P: number[] = [], N: number[] = [], I: number[] = [], f = (a: number, k: number) => shape(a, k) * (1 + 0.4 * Math.min(1, k * 3) * (hash(Math.round(a * 30) + Math.round(k * 9) * 77) - 0.5)) - 0.003 - (k > 0.93 ? 0.02 : 0)
  for (let j = 0; j <= R; j++) for (let i = 0; i <= S; i++) { const a = ((i % S) / S) * Math.PI * 2, k = j / R, r = r0 + (r1 - r0) * k; P.push(Math.sin(a) * r, f(a, k), Math.cos(a) * r); N.push(0, 1, 0) }
  for (let j = 0; j < R; j++) for (let i = 0; i < S; i++) { const a = j * (S + 1) + i, b = a + S + 1; I.push(a, b, a + 1, b, b + 1, a + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); g.computeVertexNormals()
  const m = stone(kit, { color, head: 'uniform float uGrow;', uniforms: { uGrow: grow }, bend: 'p.y=p.y*uGrow-.012*(1.-min(1.,uGrow*12.));n=normalize(vec3(n.x*uGrow,n.y,n.z*uGrow));vC=vec3(.8,1.,1.);', paint: `float r=length(vP.xz),e=smoothstep(${(r0 + (r1 - r0) * 0.3).toFixed(3)},${r1.toFixed(3)},r+(n3(vP*vec3(4.,0.,4.))-.5)*.6);e=max(e,1.-uGrow*1.6);float gr=n3(vP*vec3(75.,9.,75.))*.5+n3(vP*vec3(26.,9.,26.))*.5;if(gr<e*.86+.04)discard;vec4 c=rk(vP*2.3,vO,7.),c2=rk(vP*7.,vO,7.);A=A*(.16+.75*c.a+.45*c2.a)*(.72+.5*n3(vP*vec3(9.,9.,9.)));N=normalize(N+rn(vP*2.3,vO,7.)*1.6+rn(vP*7.,vO,7.)*.8);kP=0.;kC.r*=.35+.65*smoothstep(${r0.toFixed(3)},${(r0 + 0.42).toFixed(3)},r);`, paintHead: 'uniform float uGrow;' })
  return mesh(g, m)
}
