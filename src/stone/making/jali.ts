/**
 * The pierced screen. Six-pointed stars touching at their tips, with lozenges between them: the lattice equal circles give by themselves.
 * Every opening is in the mesh from the start, shut to a point. The shader lets each grow to a drilled hole, then outwards to its line,
 * then slants its edge. When the screen stands up, the sun behind it is worked out from the same pattern.
 */
import * as THREE from 'three'
import type { LiveMaker } from '../engine/live'
import { Bag, box, type Chip, chips, chisel, CHISEL, DARKWOOD, dust, hammer, heap, IRON, PALEWOOD, type Puff, Rig, rigid, ROPE, STEEL, TEAK, tube, turned, BRASS } from './kitbag'
import { clamp, hash, lerp, live, mesh, ramp, span, stone, swing } from './core'
import { A, BAR, cells, D, DRILL_R, EDGE, HX, HY, inset, type P2, ROW, TIP } from './sums'
import { SCRIPT } from './words'

/** Along an opening's edge, 0 to 1 all the way round. */
const round = (p: P2[], k: number, o: { x: number; y: number }) => { const v = clamp(k, 0, 0.9999) * p.length, i = Math.floor(v), a = p[i], b = p[(i + 1) % p.length]; o.x = lerp(a[0], b[0], v - i); o.y = lerp(a[1], b[1], v - i) }

const T = SCRIPT['making-jali'].seconds, CIRCLE = [0.012, 0.145] as const, LINES = [0.155, 0.27] as const, DR = [0.295, 0.455] as const, OP = [0.475, 0.675] as const, BV = [0.69, 0.85] as const, UP = 0.865, LEAN = 0.27, FOOT = 0.13, SUN = new THREE.Vector3(0.34, 0.74, -0.82).normalize(), HANDS = 3
const PATTERN = /* glsl */ `const float LA=${A.toFixed(5)};const float LT=${TIP.toFixed(5)};const float LR=${ROW.toFixed(5)};
vec2 star(vec2 q,out vec2 id){float j=floor(q.y/LR+.5);float bd=9.;vec2 r=q;id=vec2(0.);for(int e=-1;e<=1;e++){float J=j+float(e),s=mod(J,2.)*.5,i=floor(q.x/LA-s+.5);vec2 c=vec2((i+s)*LA,J*LR);float d=length(q-c);if(d<bd){bd=d;r=q-c;id=vec2(i,J);}}return r;}
/** Distance to the nearest line of the lattice: as drawn (keep 0), or only where a bar was left standing (keep 1). */
float lattice(vec2 q,float keep){vec2 id,r=star(q,id);float d=9.;for(int k=0;k<6;k++){float a=(30.+60.*float(k))*.0174533;vec2 n=vec2(cos(a),sin(a)),t=vec2(-n.y,n.x);float al=max(abs(dot(r,t))-LT*.866,0.)+keep*max(LT*.2887-abs(dot(r,t)),0.);d=min(d,length(vec2(dot(r,n)-LT*.5,al)));}return d;}`

export const make: LiveMaker = async (_s, kit) => {
  const list = cells(), root = new THREE.Group(), now = { value: 0 }, clock = { value: 0 }, grow = { value: 0 }, sun = { value: 0 }, body = { value: new THREE.Matrix4() }
  /* three pairs of hands, each with its own third of the slab, from the top down */
  const jobs: number[][] = [[], [], []]; list.forEach((c, i) => jobs[Math.min(HANDS - 1, Math.floor(((c.c[0] + HX) / (2 * HX)) * HANDS))].push(i)); for (const j of jobs) j.sort((a, b) => Math.round((list[b].c[1] - list[a].c[1]) * 9) || list[a].c[0] - list[b].c[0])
  const when = list.map(() => [0, 0, 0, 0]); for (const j of jobs) { let w = 0; const all = j.reduce((s, i) => s + (list[i].star ? 1.7 : 1), 0); j.forEach((i, k) => { const own = list[i].star ? 1.7 : 1; when[i] = [lerp(DR[0], DR[1], (k + 0.75) / j.length), lerp(OP[0], OP[1], w / all), ((OP[1] - OP[0]) * own) / all, lerp(BV[0], BV[1], w / all)]; w += own }) }

  /* the slab */
  const pos: number[] = [], nor: number[] = [], cen: number[] = [], edge: number[] = [], tim: number[] = [], kind: number[] = [], idx: number[] = []
  const v = (p: number[], n: number[], c: P2, e: number[], t: number[], k: number) => { pos.push(...p); nor.push(...n); cen.push(c[0], c[1]); edge.push(e[0], e[1], e[2]); tim.push(...t); kind.push(k); return pos.length / 3 - 1 }
  list.forEach((c, ci) => { const m = c.tile.length, bev = inset(c.tile, BAR * 0.2)
    for (let e = 0; e < m; e++) { const f = (e + 1) % m, n = Math.max(2, Math.ceil(Math.hypot(c.tile[f][0] - c.tile[e][0], c.tile[f][1] - c.tile[e][1]) / 0.026)), dx = c.open[f][0] - c.open[e][0], dy = c.open[f][1] - c.open[e][1], l = Math.hypot(dx, dy), nn = [-dy / l, dx / l]; let last: number[] = []
      for (let i = 0; i <= n; i++) { const k = i / n, O = [lerp(c.tile[e][0], c.tile[f][0], k), lerp(c.tile[e][1], c.tile[f][1], k)], B = [lerp(bev[e][0], bev[f][0], k), lerp(bev[e][1], bev[f][1], k)], W = [lerp(c.open[e][0], c.open[f][0], k), lerp(c.open[e][1], c.open[f][1], k)], fr = (e + k) / m, E = [W[0], W[1], fr], t = when[ci]
        // kinds: 0 fixed, 1 opening's front edge as part of the face, 2 the same as part of the wall, 3 the wall's back edge, 4 the back face's edge
        const r = [v([O[0], O[1], D], [0, 0, 1], c.c, E, t, 0), v([B[0], B[1], D], [0, 0, 1], c.c, E, t, 0), v([B[0], B[1], D], [nn[0], nn[1], 1], c.c, E, t, 5), v([W[0], W[1], D], [nn[0], nn[1], 1], c.c, E, t, 1), v([W[0], W[1], D], [nn[0], nn[1], 0], c.c, E, t, 2), v([W[0], W[1], -D], [nn[0], nn[1], 0], c.c, E, t, 3), v([W[0], W[1], -D], [0, 0, -1], c.c, E, t, 4), v([O[0], O[1], -D], [0, 0, -1], c.c, E, t, 0)]
        if (i) for (let s = 0; s < 8; s += 2) idx.push(last[s], r[s], last[s + 1], r[s], r[s + 1], last[s + 1]); last = r } } })
  { // the border, and the slab's own edges
    const X = HX + EDGE, Y0 = -EDGE, Y1 = HY + EDGE, z4 = [0, 0, 0, 0], q = (a: number[], b: number[], c: number[], d: number[], n: number[], cut = 8) => { for (let i = 0; i < cut; i++) { const at = (p: number[], r: number[], k: number) => p.map((x, e) => lerp(x, r[e], k)), o = [at(a, b, i / cut), at(a, b, (i + 1) / cut), at(d, c, (i + 1) / cut), at(d, c, i / cut)].map((p) => v(p, n, [0, 0], [0, 0, 0], z4, 0)); idx.push(o[0], o[1], o[2], o[0], o[2], o[3]) } }
    for (const s of [1, -1]) { const z = s * (D - 0.0004), n = [0, 0, s], f = (x0: number, y0: number, x1: number, y1: number) => (s > 0 ? q([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], n) : q([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], n)), g = 0.0015; f(-X, Y0, X, g); f(-X, HY - g, X, Y1); f(-X, 0, -HX + g, HY); f(HX - g, 0, X, HY) }
    q([-X, Y1, D], [X, Y1, D], [X, Y1, -D], [-X, Y1, -D], [0, 1, 0]); q([-X, Y0, -D], [X, Y0, -D], [X, Y0, D], [-X, Y0, D], [0, -1, 0]); q([X, Y0, D], [X, Y0, -D], [X, Y1, -D], [X, Y1, D], [1, 0, 0]); q([-X, Y0, -D], [-X, Y0, D], [-X, Y1, D], [-X, Y1, -D], [-1, 0, 0])
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(cen, 2)); g.setAttribute('aE', new THREE.Float32BufferAttribute(edge, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(tim, 4)); g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1)); g.setIndex(idx)
  const f = (n: number) => n.toFixed(5), mat = stone(kit, { color: '#ffffff', polish: 0.05, uniforms: { uT: now, uBody: body, uSun: sun },
    head: `in vec2 aC;in vec3 aE;in vec4 aT;in float aKind;uniform float uT;uniform mat4 uBody;uniform float uSun;`,
    bend: `float dr=smoothstep(aT.x-.004,aT.x,uT)*step(1e-4,aT.x),op=clamp((uT-aT.y)/max(aT.z,1e-5),0.,1.)*step(1e-4,aT.x),bv=clamp((uT-aT.w)/max(aT.z*.8,1e-5),0.,1.)*step(1e-4,aT.x);
float o=smoothstep(0.,1.,clamp(op*1.5-aE.z*.5,0.,1.)),b=smoothstep(0.,1.,clamp(bv*1.5-aE.z*.5,0.,1.));vec2 dir=normalize(aE.xy-aC+1e-6);vec2 rim=mix(aC+dir*${f(DRILL_R)}*dr,aE.xy,o);
rim-=dir*.0045*(1.-b)*o*fract(sin(dot(floor(aE.xy*70.),vec2(12.9,78.2)))*437.5);
if(aKind>.5&&aKind<4.5)p.xy=rim;float k=aKind;
if(k>.5&&k<2.5)p.z-=.017*b;if(k>4.5||(k>.5&&k<1.5))n=normalize(mix(vec3(0.,0.,1.),vec3(n.xy*.9,.75),b));if(k>1.5&&k<3.5)n=normalize(mix(vec3(-dir,0.),n,o));
if(k>2.5&&k<4.5)p.z=${f(-D)};
kO=p;kN=n;float wall=k>1.5&&k<3.5?1.:0.;kV=vec4(dr,o,b,wall);vC=vec3(wall>.5?(k>2.5?.55:.8):1.,wall>.5?.75:1.,1.+wall*uSun*9.);p=(uBody*vec4(p,1.)).xyz;n=mat3(uBody)*n;`,
    paintHead: `${PATTERN}uniform float uT;`,
    paint: `vec4 a1=rk(vP*1.1+vec3(.2,.1,.4),vO,2.),a2=rk(vP*3.3,vO,2.);float bed=n3(vec3(vP.x*1.5+vP.y*3.4,vP.y*1.3-vP.x*2.,vP.z*3.)*2.2+3.),sp=smoothstep(.62,.80,n3(vP*31.)*.55+n3(vP*67.+3.)*.45);
vec3 red=mix(vec3(.185,.056,.031),vec3(.26,.092,.052),bed);red=mix(red,vec3(.50,.29,.17),smoothstep(.70,.84,bed)*.30+sp*.30);A=red*(.55+.65*a1.a+.45*a2.a);N=normalize(N+rn(vP*3.3,vO,2.)*mix(.9,.35,vK.z));
float fresh=max(vK.w,0.)*(1.-vK.z*.7);A=mix(A,A*1.3+.03,fresh);
if(vO.z>.4){vec2 q=vP.xy;float in1=step(abs(q.x),${f(HX + 0.02)})*step(-.02,q.y)*step(q.y,${f(HY + 0.02)});float wear=1.-smoothstep(${f(BV[0])},${f(BV[1])},uT);
float px=length(fwidth(vP.xy))*.75,w0=max(.0007,px*.12),w1=w0+max(.0013,px*.85);float ln=0.;vec2 id,c0=star(q,id);float n=clamp((uT-${f(CIRCLE[0])})/${f(CIRCLE[1] - CIRCLE[0])},0.,1.)*22.;
for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){float J=id.y+float(j),s=mod(J,2.)*.5;float I=floor((q.x-0.)/LA-s+.5)+float(i);vec2 c=vec2((I+s)*LA,J*LR);if(J<-.5||J>5.5||abs(c.x)>${f(HX + 0.01)})continue;
float od=(5.-J)*3.5+mod(J,2.)*.0+(I+s+1.5)-(mod(J,2.)>.5?0.:.0);vec2 r=q-c;float gone=clamp(n-od,0.,1.);float an=fract(atan(r.y,r.x)/6.28318+.25);ln=max(ln,(1.-smoothstep(w0,w1,abs(length(r)-LT)))*step(an,gone));ln=max(ln,(1.-smoothstep(.004,.006,length(r)))*step(.001,gone));}
float go=clamp((uT-${f(LINES[0])})/${f(LINES[1] - LINES[0])},0.,1.);float la=(1.-smoothstep(w0*1.4,w1*1.4,lattice(q,0.)))*step(.0001,go)*step(1.-q.y/${f(HY)},go*1.02-.0);
float faint=1.-.55*smoothstep(${f(LINES[0])},${f(LINES[1])},uT);
vec2 bq=min(vec2(${f(HX)})-abs(q.xx),vec2(q.y,${f(HY)}-q.y));float fr=(1.-smoothstep(w0,w1,min(abs(bq.x),min(abs(bq.y),abs(bq.y)))))*step(.0,min(min(bq.x,q.y),${f(HY)}-q.y)+.004);
A=mix(A,vec3(.78,.68,.56),clamp(ln*.95*faint*in1+la*in1+fr*.8*step(.01,uT),0.,1.)*wear*(.55+.5*n3(vP*170.))*(1.-vK.z));}
if(vK.y>.5&&vK.w>.5)N=dent(N,vec3(0.,0.,cos(vP.z*420.+n3(vP*20.)*6.)*.30*(1.-vK.z)));kP=.10*vK.z;if(vK.w>.5)A*=mix(vec3(1.),vec3(1.25,.95,.55),step(1.5,kC.b));` })
  root.add(mesh(g, mat))

  /* tools: 0-2 spindles, 3-5 bows, 6-8 chisels, 9-11 mallets, 12-14 files, 15 compasses, 16 rule, 17 scriber, 18 sill and struts */
  const bag = new Bag(), rig = new Rig(19)
  for (let i = 0; i < HANDS; i++) {
    bag.add(turned([[0, 0], [0.012, 0.012], [0.0125, 0.02], [0.007, 0.03], [0.007, 0.09]], 8), STEEL, i).add(turned([[0.007, 0.07], [0.014, 0.075], [0.016, 0.1], [0.016, 0.2], [0.02, 0.205], [0.02, 0.215], [0.012, 0.225], [0.01, 0.29]], 12), DARKWOOD, i).add(turned([[0.0, 0.285], [0.02, 0.287], [0.027, 0.3], [0.024, 0.318], [0, 0.325]], 14), PALEWOOD, i)
    bag.add(tube([[-0.24, 0.0, 0.002], [-0.15, 0.052, 0], [0, 0.075, 0], [0.15, 0.052, 0], [0.24, 0.0, 0.002]], 0.0075, 26, 8), TEAK, 3 + i).add(new THREE.CylinderGeometry(0.0024, 0.0024, 0.47, 5).rotateZ(Math.PI / 2), ROPE, 3 + i).add(new THREE.TorusGeometry(0.0172, 0.0026, 5, 16), ROPE, 3 + i, [0, -0.0165, 0])
    chisel(bag, 'flat', 6 + i, 0.95); hammer(bag, 'mallet', 9 + i, 0.95)
    bag.add(box(0.02, 0.19, 0.006, 0.0015), IRON, 12 + i, [0, 0.095, 0]).add(turned([[0.006, 0.18], [0.013, 0.2], [0.015, 0.25], [0.011, 0.3], [0, 0.305]], 12), TEAK, 12 + i)
  }
  { const h = 0.33, a = Math.asin(TIP / 2 / h); for (const s of [1, -1]) bag.add(turned([[0.0008, 0], [0.004, 0.03], [0.0055, 0.06], [0.0075, h - 0.02], [0.007, h]], 8), s > 0 ? IRON : BRASS, 15, [(s * TIP) / 2, 0, 0], [0, 0, s * a]); bag.add(turned([[0, -0.012], [0.015, -0.012], [0.015, 0.012], [0, 0.012]], 14), BRASS, 15, [0, h * Math.cos(a), 0], [Math.PI / 2, 0, 0]).add(turned([[0.006, 0], [0.006, 0.03], [0, 0.032]], 8), BRASS, 15, [0, h * Math.cos(a) + 0.01, 0]) }
  bag.add(box(1.24, 0.05, 0.008, 0.0015), PALEWOOD, 16); chisel(bag, 'point', 17, 0.8)
  const W = HX + EDGE
  bag.add(box(2 * W + 0.24, 0.1, 0.3, 0.008), DARKWOOD, 18, [0, 0.05, -0.02])
  for (const s of [1, -1]) { bag.add(box(0.075, 0.075, 0.95, 0.006), TEAK, 18, [s * (W - 0.12), 0.04, -0.56]).add(box(0.07, 0.95, 0.06, 0.006), TEAK, 18, [s * (W - 0.12), 0.48, -0.5], [0.42, 0, 0]).add(box(0.06, 0.16, 0.1, 0.006), DARKWOOD, 18, [s * (W + 0.055), 0.16, -0.02]) }
  root.add(rigid(kit, bag, rig)); root.add(kit.contact(0.95, 0.5))

  /* chips, dust, heap: thrown forward off the leaning slab */
  const chip: Chip[] = [], puff: Puff[] = [], cues: [number, string][] = [], few = kit.tier === 'low' ? 0.5 : 1, lean = new THREE.Matrix4().makeRotationX(-LEAN).setPosition(0, FOOT + EDGE, 0), w3 = new THREE.Vector3()
  list.forEach((c, i) => { const [d, o, len, b] = when[i]; w3.set(c.c[0], c.c[1], D).applyMatrix4(lean); if (i % 3 === 0) cues.push([d - 0.004, 'drill']); if (i % 2) cues.push([o + len * 0.3, 'chisel'])
    puff.push({ x: w3.x, y: w3.y, z: w3.z + 0.02, at: d * T - 0.25, life: 1, r: 0.07, vx: 0, vy: -0.12, vz: 0.06, k: 0.28 })
    const n = Math.round((c.star ? 26 : 10) * few), throwOff = (m: number, at: number, dur: number, size: number) => { for (let e = 0; e < m; e++) { const h = i * 61 + e * 5.3 + at * 1000, r = hash(h), k = e / m, q = { x: 0, y: 0 }; round(c.open, k, q); const p = new THREE.Vector3(lerp(c.c[0], q.x, 0.8), lerp(c.c[1], q.y, 0.8), D).applyMatrix4(lean); chip.push({ x: p.x, y: p.y, z: p.z + 0.01, at: (at + dur * (0.1 + 0.85 * k)) * T, vx: (r - 0.5) * 0.7, vy: 0.2 + 0.6 * hash(h + 1), vz: 0.12 + 0.75 * hash(h + 2) * hash(h + 3), size: size * (0.5 + hash(h + 4)), rest: 0.01 + 0.018 * hash(h + 6) }) } }
    throwOff(n, o, len, 0.011); throwOff(Math.round(n * 0.7), b, len * 0.8, 0.005)
    if (c.star) puff.push({ x: w3.x, y: w3.y, z: w3.z + 0.05, at: (o + len * 0.4) * T, life: 1.3, r: 0.15, vx: 0, vy: -0.2, vz: 0.12, k: 0.2 }) })
  cues.sort((a, b) => a[0] - b[0])
  root.add(chips(kit, chip, '#8c4028', clock, { layer: 2 }), dust(mat, puff, '#c07a58', clock), heap(kit, 0.02, 1.25, (a, k) => 0.028 * Math.max(0, Math.cos(a)) * Math.sin(Math.PI * Math.min(1, k * 1.05)), '#6b3a28', grow))

  /* the sun: the pattern on the floor, and the shafts between */
  const up = new THREE.Matrix4().setPosition(0, FOOT + EDGE, 0), sp: number[] = [], sk: number[] = [], si: number[] = [], floor = 0.03
  { const o = 0; sp.push(-1.55, floor, 0.12, 1.55, floor, 0.12, 1.55, floor, 1.6, -1.55, floor, 1.6); sk.push(...Array(16).fill(-1)); si.push(o, o + 2, o + 1, o, o + 3, o + 2) }
  for (const c of list) c.open.forEach((a, i) => { const b = c.open[(i + 1) % c.open.length], n = sp.length / 3; for (const [q, e] of [[a, 0], [b, 0], [b, 1], [a, 1]] as const) { const y = q[1] + FOOT + EDGE, k = e ? (y - floor) / SUN.y : 0; sp.push(q[0] - SUN.x * k, y - SUN.y * k, -SUN.z * k); const l = Math.hypot(b[0] - a[0], b[1] - a[1]); sk.push(e, -(b[1] - a[1]) / l, (b[0] - a[0]) / l, 0) } si.push(n, n + 1, n + 2, n, n + 2, n + 3) })
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('aS', new THREE.Float32BufferAttribute(sk, 4)); sg.setIndex(si)
  const rays = new THREE.Mesh(sg, new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uSun: sun, uKey: mat.uniforms.uKey, cameraPosition: { value: null } },
    vertexShader: 'precision highp float;in vec3 position;in vec4 aS;uniform mat4 modelMatrix;uniform mat4 viewMatrix;uniform mat4 projectionMatrix;out vec3 vP;out vec4 vS;out vec3 vW;void main(){vP=position;vS=aS;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `precision highp float;in vec3 vP;in vec4 vS;in vec3 vW;out vec4 o;uniform float uSun;uniform vec3 uKey;${PATTERN}
void main(){if(uSun<.002)discard;if(vS.x<-.5){float k=vP.z/${f(-SUN.z)};vec2 q=vec2(vP.x+${f(SUN.x)}*k,vP.y+${f(SUN.y)}*k-${f(FOOT + EDGE)});float s=.003+k*.0055;
float w=smoothstep(-s,s,${f(HX - BAR / 2)}-abs(q.x))*smoothstep(-s,s,q.y-${f(BAR / 2)})*smoothstep(-s,s,${f(HY - BAR / 2)}-q.y);float m=w*smoothstep(${f(BAR / 2)}-s,${f(BAR / 2)}+s,lattice(q,1.))*smoothstep(1.55,1.45,length(vP.xz));o=vec4(uKey*vec3(1.05,.92,.72)*m*uSun*.42,0.);return;}
float a=pow(max(1.-vS.x,0.),1.3)*smoothstep(0.,.05,vS.x+.02);o=vec4(uKey*vec3(1.05,.9,.68)*a*uSun*.012,0.);}` }))
  delete (rays.material as THREE.RawShaderMaterial).uniforms.cameraPosition; rays.renderOrder = 5; rays.frustumCulled = false; root.add(rays)

  const M = body.value, R = new THREE.Matrix4(), q = { x: 0, y: 0 }
  const order: P2[] = []; for (let j = 5; j >= 0; j--) for (let i = -2; i <= 2; i++) { const x = (i + (j % 2 ? 0.5 : 0)) * A; if (Math.abs(x) <= HX + 0.01) order.push([x, j * ROW]) }
  function pose(t: number, s: number) {
    now.value = t; clock.value = s; grow.value = ramp(t, DR[0], BV[1]); sun.value = ramp(t, UP + 0.045, UP + 0.095); rays.visible = sun.value > 0.002
    M.copy(up).multiply(R.makeRotationX(-LEAN * (1 - ramp(t, UP, UP + 0.05))))
    rig.at(18, 0, 0, 0)
    { // compasses walk from centre to centre and turn; the shader draws the same circles in the same order
      const n = span(t, CIRCLE[0], CIRCLE[1]) * 22, on = ramp(t, 0.002, CIRCLE[0]) * (1 - ramp(t, CIRCLE[1], CIRCLE[1] + 0.012)); let best = 0, bd = 99; for (let i = 0; i < order.length; i++) { const J = Math.round(order[i][1] / ROW), od = (5 - J) * 3.5 + order[i][0] / A + 1.5, d = n - od; if (d >= -0.02 && d < bd) { bd = d; best = i } }
      if (on > 0) { const a = (clamp(bd) - 0.25) * Math.PI * 2, hop = bd > 1 ? 1 : 0, c = order[best], ca = Math.cos(a), sa = Math.sin(a); rig.aim(15, c[0] + (ca * TIP) / 2, c[1] + (sa * TIP) / 2, D + (1 - on) * 0.4 + hop * 0.02, 0, 0, 1, ca, sa, 0); rig.after(15, M) } else rig.aim(15, 0.98, 0.012, 0.88, 0.8, 0.03, -0.5, 0.5, 0, 0.8) }
    { const on = ramp(t, LINES[0] - 0.008, LINES[0]) * (1 - ramp(t, LINES[1], LINES[1] + 0.012)), k = span(t, LINES[0], LINES[1]); if (on > 0) { const y = HY * (1 - k * 1.02) - 0.03, sweep = Math.sin(s * 5) * HX * 0.95; rig.aim(16, 0, y, D + 0.005 + (1 - on) * 0.4, 0, 1, 0, 1, 0, 0); rig.after(16, M); rig.aim(17, sweep, y + 0.028, D + (1 - on) * 0.4, Math.cos(s * 5) * 0.4, 0.45, 0.8, 1, 0, 0); rig.after(17, M) } else { rig.aim(16, -0.62, 0.035, 0.98, 0.55, 0.3, 0.1, 0.8, 0, 0.35, 0.55); rig.aim(17, -0.95, 0.012, 0.9, 0.7, 0.03, 0.6, 0, 1, 0) } }
    for (let h = 0; h < HANDS; h++) { const J = jobs[h]
      const d0 = ramp(t, DR[0] - 0.012, DR[0]), d1 = ramp(t, DR[1], DR[1] + 0.012), v0 = clamp(span(t, DR[0], DR[1]) * J.length, 0, J.length - 1e-3), i0 = Math.floor(v0), k0 = v0 - i0
      if (d0 > 0 && d1 < 1) { const a = list[J[Math.max(0, i0 - 1)]].c, b = list[J[i0]].c, m = ramp(k0, 0, 0.24), x = lerp(a[0], b[0], m), y = lerp(a[1], b[1], m), off = Math.sin(m * Math.PI) * 0.045 + (1 - d0 + d1) * 0.45, z = D + off - 0.03 * span(k0, 0.3, 0.8) * (1 - ramp(k0, 0.86, 1)) + 0.0, go = Math.sin(s * 15 + h * 2) * 0.13
        rig.aim(h, x, y, z, 0, 0, 1, Math.cos(go / 0.0165), Math.sin(go / 0.0165), 0); rig.after(h, M); rig.aim(3 + h, x + go, y + 0.0165, z + 0.15, 0.02, 1, 0, 1, 0.02, 0); rig.after(3 + h, M) }
      else { rig.aim(h, -1.18 + h * 0.07, 0.022, 0.42 + h * 0.13, 0.8, 0.02, 0.35, 0, 1, 0); rig.aim(3 + h, -1.12 + h * 0.1, 0.035 + h * 0.012, 0.62 + h * 0.1, 0.35, 0.1, -0.9, 0.9, 0, 0.35) }
      const cutting = t < (OP[1] + BV[0]) / 2, P = cutting ? OP : BV, c0 = ramp(t, P[0] - 0.01, P[0]), c1 = ramp(t, P[1], P[1] + 0.012), hidden = c0 <= 0 || c1 >= 1
      let job = J[0]; for (const i of J) if (when[i][cutting ? 1 : 3] <= t) job = i
      const w = when[job], k = clamp((t - w[cutting ? 1 : 3]) / (w[2] * (cutting ? 1 : 0.8))), filing = !cutting && h === 1
      if (hidden || filing) { rig.aim(6 + h, 1.12 - h * 0.09, 0.013, 0.6 + h * 0.13, 0.5, 0.02, -0.8, 0, 1, 0); rig.aim(9 + h, 1.24 - h * 0.17, 0.048, 0.34 + h * 0.36, 0.9, 0.05, 0.3, -0.3, 0, 0.9) }
      if (!(filing && !hidden)) rig.aim(12 + h, 0.55 + h * 0.06, 0.01, 1.2 - h * 0.03, 0.7, 0.01, 0.4, 0.4, 0, -0.7)
      if (hidden) continue
      const c = list[job], blows = c.star ? 9 : 5, b = k * blows, bk = b - Math.floor(b), kk = (Math.floor(b) + ramp(bk, 0, 0.4)) / blows; round(c.open, filing ? k : kk, q); const ax = c.c[0] - q.x, ay = c.c[1] - q.y, al = Math.hypot(ax, ay) || 1, off = (1 - c0 + c1) * 0.4 + D
      if (filing) { const j2 = Math.sin(s * 13) * 0.05; rig.aim(13, q.x + (ax / al) * 0.012, q.y + (ay / al) * 0.012, off - 0.1 + j2, (ax / al) * 0.35, (ay / al) * 0.35, 1, -ay, ax, 0); rig.after(13, M); continue }
      const ux = (ax / al) * 0.45, uy = (ay / al) * 0.45 + 0.12, L = CHISEL * 0.95 + 0.001; const l = Math.hypot(ux, uy, 1); rig.aim(6 + h, q.x, q.y, off - 0.004, ux, uy, 1, -ay, ax, 0); rig.after(6 + h, M)
      rig.strike(9 + h, q.x + (ux / l) * L, q.y + (uy / l) * L, off + L / l, ux, uy, 1, 0.8 - h * 0.35, -0.8, 0.25, Math.max(swing(bk), 1 - c0, c1) * 0.8, 0.28, 0.9); rig.after(9 + h, M)
    }
  }
  return live('making-jali', kit, { root, pose, cues })
}
