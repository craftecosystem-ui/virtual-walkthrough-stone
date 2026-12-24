/**
 * Stone set in stone. The marble, its red wash, scratched lines, beds, paste and final shine are painted from one baked sector of the design;
 * the three hundred pieces are real, one mesh, each carried by the shader from the wheel to the tray and from the tray to its bed.
 */
import * as THREE from 'three'
import type { LiveMaker } from '../engine/live'
import { Bag, box, BRASS, type Chip, chips, chisel, CHISEL, DARKWOOD, dust, hammer, IRON, type Look, PALEWOOD, type Puff, Rig, rigid, STEEL, TEAK, tube, turned } from './kitbag'
import { clamp, ease, hash, lerp, live, mesh, part, polish, present, ramp, span, stone, swing } from './core'
import { FACE, HALF, middle, type P2, PIC, PIECES, SECTORS, turnOf } from './design'
import { SCRIPT } from './words'
import { texture } from '../engine/texture'

const T = SCRIPT['making-inlay'].seconds, WASH = [0.008, 0.042] as const, DRAW = [0.052, 0.135] as const, SAW = [0.15, 0.282] as const, SHAPE = [0.3, 0.41] as const, CUT = [0.43, 0.55] as const, SET = [0.57, 0.735] as const, GRIND = [0.77, 0.872] as const, SHINE = [0.888, 0.985] as const
const LEAN = 0.6, TRAY = 1.2, TH = 0.008, RINGS = [0.095, 0.3, 0.532], RUB = [0.56, 0.33, 0.1], REACH = [0.045, 0.1, 0.055], BLOWS = [16, 40, 48], WAVE = [0.03, 0.09, 0.045]
const f = (n: number) => n.toFixed(5)
/** Shared by both shaders: how far round the rubbing stone and the polishing pad have been at q. */
const SWEEP = /* glsl */ `uniform vec4 uGo;float turnAt(vec2 q){float r=length(q)+.012*sin(q.x*31.+q.y*17.);return ((r>.45?0.:r>.21?1.:2.)+fract(atan(q.x,q.y)/6.2831853+1.))/3.;}float gone(vec2 q,float k){return k<=0.?0.:smoothstep(0.,.03,k*1.03-turnAt(q));}`

export const make: LiveMaker = async (_s, kit) => {
  const pic = await texture('/making/inlay.webp'); pic.flipY = false; pic.colorSpace = THREE.NoColorSpace; pic.generateMipmaps = false; pic.minFilter = THREE.LinearFilter; pic.needsUpdate = true
  let marble!: THREE.Material, gems!: THREE.Material; const root = new THREE.Group(), slab = new THREE.Group(), clock = { value: 0 }, now = { value: 0 }, go = { value: new THREE.Vector4() }, mark = { value: new THREE.Vector4() }
  slab.position.set(0, 0.95, -0.36); slab.rotation.x = -LEAN; slab.updateMatrix(); root.add(slab)
  const F = slab.matrix.clone(), I = F.clone().invert(), v = new THREE.Vector3(), into = (x: number, y: number, z: number) => v.set(x, y, z).applyMatrix4(I).clone()

  /* the marble top: eight sides, its face at z = 0 */
  { const s = new THREE.Shape(), R = (FACE - 0.006) / Math.cos(HALF); for (let i = 0; i < 8; i++) { const a = (i + 0.5) * 2 * HALF; if (i) s.lineTo(Math.sin(a) * R, Math.cos(a) * R); else s.moveTo(Math.sin(a) * R, Math.cos(a) * R) } s.closePath()
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 3, steps: 1 }); g.translate(0, 0, -0.056); g.deleteAttribute('uv')
    const m = marble = stone(kit, { color: '#ffffff', uniforms: { uPic: { value: pic }, uGo: go, uMark: mark }, paintHead: `uniform sampler2D uPic;uniform vec4 uMark;${SWEEP}
vec2 fold(vec2 q,out float s,out mat2 R){float a=atan(q.x,q.y)/${f(2 * HALF)};s=floor(a+.5);float A=s*${f(2 * HALF)};s=mod(s+8.,8.);R=mat2(cos(A),sin(A),-sin(A),cos(A));return R*q;}
vec3 at(vec2 r){return textureLod(uPic,vec2(r.x/${f(PIC.w)}+.5,(r.y+.03)/${f(PIC.h)}),0.).rgb;}
float far(vec2 r){return (at(r).r*255.-128.)/127.*${f(PIC.near)};}`,
      paint: `vec4 a1=rk(vP*1.25+.31,vO,3.);float big=n3(vP*4.+2.*n3(vP*3.));A=mix(vec3(dot(a1.rgb,vec3(.33))),a1.rgb,.45)*.50+vec3(.32,.305,.275);A*=.93+.09*big;kP=.10;
if(vO.z>.6){vec2 q=vP.xy;float s;mat2 R;vec2 r=fold(q,s,R);vec3 t=at(r);float d=(t.r*255.-128.)/127.*${f(PIC.near)},ring=floor(t.b*2.55+.5),o=length(q)<.032?.0625:(s+t.g)/8.;float px=sqrt(max(1e-9,length(cross(vec3(dFdx(q),0.),vec3(dFdy(q),0.)))));
float ground=gone(q,uGo.x),shine=gone(q,uGo.y);
float edge=.05*(n3(vec3(q.y*42.,1.,2.))-.5)+.02*sin(q.y*23.);float wash=smoothstep(0.,.012,uMark.x*1.5-.75-q.x+edge)*(1.-ground);wash*=1.-smoothstep(${f(FACE - 0.02)},${f(FACE - 0.008)},max(max(abs(q.x),abs(q.y)),(abs(q.x)+abs(q.y))*.70711));
float streak=n3(vec3(q.x*6.,q.y*120.,1.))*.5+n3(vec3(q.x*14.,q.y*300.,4.))*.5;vec3 earth=mix(vec3(.20,.050,.024),vec3(.28,.088,.044),streak)*(.82+.3*big);
float drawn=step(.0001,uMark.y)*step(ring+o,uMark.y),w0=max(.0004,px*.1),line=(1.-smoothstep(w0,w0+max(.0009,px*.8),abs(d)))*drawn;
vec3 M=A;A=mix(A,earth,wash*.93);A=mix(A,vec3(.80,.77,.71),line*wash*(.75+.25*n3(vP*300.)));
float c=step(.0001,uMark.z)*smoothstep(0.,.018,uMark.z*1.02-o),se=step(.0001,uMark.w)*smoothstep(0.,.01,uMark.w*1.03-o-.012);float in0=1.-smoothstep(-max(.0006,px*.5),max(.0004,px*.5),d);
float e=.0009;vec2 g=vec2(far(r+vec2(e,0.))-far(r-vec2(e,0.)),far(r+vec2(0.,e))-far(r-vec2(0.,e)))/(2.*e);g=g*R;
if(c>0.){float open=in0*c;vec3 bed=vec3(.62,.60,.56)*(.62+.35*n3(vP*210.)+.12*n3(vP*620.));float up=smoothstep(-.001,.0025,far(R*(q+vec2(-.0012,.0042))));bed*=1.-.62*up;bed=mix(bed,vec3(.50,.45,.37),se*.8);
A=mix(A,bed,open);A=mix(A,vec3(.74,.72,.68),(1.-in0)*c*(1.-ground)*smoothstep(.0045,.0,d)*(.35+.35*n3(vP*240.)));N=dent(N,vec3(g,0.)*(1.-smoothstep(.0,.0022,abs(d+.0008)))*c*.75*(1.-ground));}
A=mix(A,vec3(.56,.51,.43),(1.-in0)*se*(1.-ground)*smoothstep(.0032,.0012,d)*.85);
float joint=(1.-smoothstep(.0002,.0002+max(.0007,px),abs(d)))*ground*se;A=mix(A,vec3(.16,.13,.10),joint*.55);
A=mix(A,A*.93+.03,ground*(1.-shine));A=mix(A,A*1.04,shine);float swirl=sin(length(q-vec2(.11,.07))*900.)*sin(length(q+vec2(.09,.13))*760.);N=normalize(N+(modelMatrix*vec4(normalize(q+.001),0.,0.)).xyz*swirl*.05*ground*(1.-shine)*smoothstep(.003,.001,px));kP=mix(.10,.995,shine);}` })
    slab.add(mesh(g, m)) }

  /* the pieces. First their places in the tray: by colour, tallest first, in rows. */
  interface One { p: P2[]; c: P2; stone: number; o: number; w: number; h: number; spin: number; x: number; y: number; bar: boolean }
  const all: One[] = []; for (const q of PIECES) for (let s = 0; s < (q.once ? 1 : SECTORS); s++) { const A = s * 2 * HALF, ca = Math.cos(A), sa = Math.sin(A), p = q.p.map(([x, y]): P2 => [x * ca + y * sa, -x * sa + y * ca]), c = middle(p); let best = 0, wide = 9, tall = 0; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI, u = p.map(([x, y]) => (x - c[0]) * Math.cos(a) - (y - c[1]) * Math.sin(a)), w = p.map(([x, y]) => (x - c[0]) * Math.sin(a) + (y - c[1]) * Math.cos(a)), W = 2 * Math.max(...u.map(Math.abs)), H = 2 * Math.max(...w.map(Math.abs)); if (W < wide - 1e-6) { wide = W; best = a; tall = H } }
    const bar = tall > 0.14; if (bar) { const m = p[Math.floor(p.length / 4)], a = best + Math.PI / 2; if ((m[0] - c[0]) * Math.sin(a) + (m[1] - c[1]) * Math.cos(a) < 0) best += Math.PI } all.push({ p, c, stone: q.other !== undefined && s % 2 ? q.other : q.stone, o: turnOf(q.p, s), w: bar ? tall : wide, h: bar ? 0.0105 : tall, spin: bar ? best + Math.PI / 2 : best, x: 0, y: 0, bar }) }
  const TW = 1.16, TD = 0.615; { let x = -TW / 2 + 0.02, y = TD / 2 - 0.022, row = 0; const place = (l: One[], gx: number, gy: number) => { for (const a of l) { if (x + a.w > TW / 2 - 0.015) { x = -TW / 2 + 0.02; y -= row + gy; row = 0 } a.x = x + a.w / 2; a.y = y - a.h / 2 - (a.bar ? 0.006 : 0); x += a.w + gx; row = Math.max(row, a.h) } }
    place(all.filter((a) => a.bar), 0.016, 0.005); x = 9; y -= 0.012; place(all.filter((a) => !a.bar).sort((a, b) => Math.round(b.h * 60) - Math.round(a.h * 60) || a.stone - b.stone || b.w - a.w), 0.0055, 0.006); if (y - row < -TD / 2) console.warn('[stone] the tray is too small', y - row + TD / 2) }
  const trayM = new THREE.Matrix4().makeRotationX(-TRAY).setPosition(0, 0.235, 0.66), wheel = into(0.86, 0.6, 0.42)
  { const pos: number[] = [], nor: number[] = [], home: number[] = [], rest: number[] = [], when: number[] = [], kind: number[] = [], idx: number[] = [], tri = (p: P2[]) => THREE.ShapeUtils.triangulateShape(p.map((q) => new THREE.Vector2(q[0], q[1])), [])
    all.forEach((a, i) => { const t = v.set(a.x, a.y, 0.004).applyMatrix4(trayM).applyMatrix4(I).clone(), made = lerp(SHAPE[0], SHAPE[1], hash(i * 1.7)), put = lerp(SET[0], SET[1], a.o), seed = hash(i + 0.3), n = a.p.length
      const vert = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => { pos.push(x, y, z); nor.push(nx, ny, nz); home.push(a.c[0], a.c[1]); rest.push(t.x, t.y, t.z, a.spin); when.push(made, put); kind.push(a.stone, seed); return pos.length / 3 - 1 }
      const top = a.p.map(([x, y]) => vert(x, y, 0, 0, 0, 1)); for (const [x, y, z] of tri(a.p)) idx.push(top[x], top[y], top[z])
      for (let e = 0; e < n; e++) { const b = a.p[e], c = a.p[(e + 1) % n], l = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, nx = (c[1] - b[1]) / l, ny = -(c[0] - b[0]) / l, j = vert(b[0], b[1], 0, nx, ny, 0.35); vert(c[0], c[1], 0, nx, ny, 0.35); vert(c[0], c[1], -TH, nx, ny, 0); vert(b[0], b[1], -TH, nx, ny, 0); idx.push(j, j + 2, j + 1, j, j + 3, j + 2) } })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aH', new THREE.Float32BufferAttribute(home, 2)); g.setAttribute('aY', new THREE.Float32BufferAttribute(rest, 4)); g.setAttribute('aW', new THREE.Float32BufferAttribute(when, 2)); g.setAttribute('aI', new THREE.Float32BufferAttribute(kind, 2)); g.setIndex(idx)
    const m = gems = stone(kit, { color: '#ffffff', uniforms: { uT: now, uGo: go }, head: `in vec2 aH;in vec4 aY;in vec2 aW;in vec2 aI;uniform float uT;${SWEEP}`,
      bend: `float k1=clamp((uT-aW.x)/.02,0.,1.),k2=clamp((uT-aW.y)/.022,0.,1.),e1=smoothstep(0.,1.,k1),e2=smoothstep(0.,1.,k2),gr=gone(p.xy,uGo.x);kO=p;kN=n;kV=vec4(aI.x,aI.y,e2,gr);
vec3 l=vec3(p.xy-aH,p.z+${f(TH)}*(1.-e2));float sp=aY.w*(1.-e2),c=cos(sp),s=sin(sp);l.xy=vec2(l.x*c-l.y*s,l.x*s+l.y*c);n.xy=vec2(n.x*c-n.y*s,n.x*s+n.y*c);
float ti=${f(LEAN - TRAY)}*(1.-e2)+.5*sin(e2*3.14159);c=cos(ti);s=sin(ti);l.yz=vec2(l.y*c-l.z*s,l.y*s+l.z*c);n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c);
l*=smoothstep(0.,.3,k1);vec3 go3=mix(vec3(${f(wheel.x)},${f(wheel.y)},${f(wheel.z)}),aY.xyz,e1)+vec3(0.,.8,.5)*sin(e1*3.14159)*.10;go3=mix(go3,vec3(aH,mix(.0030,.0006,gr)),e2)+vec3(0.,.1,1.)*sin(e2*3.14159)*.16;p=l+go3;vC=vec3(mix(.85,1.,e2),1.,1.);`,
      paintHead: SWEEP, paint: `vec3 q=vP*vec3(1.,1.,2.)+vK.y*vec3(3.7,1.9,5.3);float a=n3(q*42.+2.*n3(q*30.)),b=n3(q*150.),k=vK.x;vec3 C;
if(k<.5){C=mix(vec3(.30,.026,.008),vec3(.60,.135,.035),a);C=mix(C,vec3(.74,.33,.16),smoothstep(.62,.9,n3(vec3(dot(q,vec3(60.,95.,20.)),1.,vK.y*9.)))*.45);}
else if(k<1.5){C=mix(vec3(.008,.020,.125),vec3(.020,.070,.31),a);C=mix(C,vec3(.42,.46,.55),smoothstep(.76,.92,n3(q*75.+4.))*.45);C=mix(C,vec3(.72,.50,.16),smoothstep(.80,.88,n3(q*380.))*.8);}
else if(k<2.5){C=mix(vec3(.020,.085,.036),vec3(.085,.235,.095),a*.7+.3*vK.y);C=mix(C,vec3(.20,.38,.20),smoothstep(.6,.85,b)*.35);}
else if(k<3.5)C=mix(vec3(.46,.215,.040),vec3(.70,.43,.13),a);else if(k<4.5){C=mix(vec3(.035,.23,.235),vec3(.11,.40,.37),a);C=mix(C,vec3(.14,.09,.05),smoothstep(.72,.8,n3(q*120.+9.))*.5);}else C=mix(vec3(.010,.009,.010),vec3(.035,.031,.030),a);
float sh=gone(vP.xy,uGo.y)*vK.w;A=mix(C*.80+.055,C*1.12,max(sh,.35*(1.-vK.z)));kP=mix(.30,.995,sh);if(vK.w<.5)kP=.38;` })
    slab.add(mesh(g, m)) }

  /* furniture and tools. 0 fixed, 1 brush, 2 stylus, 3-5 chisels, 6-8 hammers, 9 bow, 10-12 slices, 13 wheel, 14 rubbing stone, 15 pad, 16 a piece held to the wheel */
  const bag = new Bag(), rig = new Rig(17), LP: Look = { color: '#1d2f6e', polish: 0.12 }, m4 = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z), onSlab = (x: number, y: number, z: number, rz = 0) => F.clone().multiply(m4(x, y, z, 0, 0, rz)), fix = (g: THREE.BufferGeometry, l: Look, at: THREE.Matrix4) => bag.add(g, l, 0, at)
  for (const s of [1, -1]) { fix(box(0.07, 1.36, 0.07, 0.006), TEAK, onSlab(s * 0.34, -0.06, -0.093)); fix(box(0.07, 1.2, 0.07, 0.006), DARKWOOD, m4(s * 0.34, 0.53, -0.93, 0.3)); fix(box(0.06, 0.06, 0.95, 0.006), DARKWOOD, m4(s * 0.34, 0.13, -0.5)); fix(box(0.05, 0.05, 0.12, 0.005), DARKWOOD, onSlab(s * 0.26, -FACE - 0.03, -0.02)) }
  fix(box(0.86, 0.06, 0.05, 0.006), DARKWOOD, onSlab(0, -0.52, -0.15)); fix(box(0.86, 0.06, 0.05, 0.006), DARKWOOD, onSlab(0, 0.45, -0.15))
  { const at = (x: number, y: number, z: number) => trayM.clone().multiply(m4(x, y, z)), e = 0.022; fix(box(TW + 0.05, TD + 0.05, 0.016, 0.004), { color: '#3a2413', kind: 1, polish: 0 }, at(0, 0, -0.005)); for (const s of [1, -1]) { fix(box(TW + 0.05, e, 0.04, 0.004), TEAK, at(0, (s * (TD + 0.05 + e)) / 2, 0.004)); fix(box(e, TD + 0.05 + 2 * e, 0.04, 0.004), TEAK, at((s * (TW + 0.05 + e)) / 2, 0, 0.004)); fix(box(0.05, 0.3, 0.05, 0.005), DARKWOOD, m4(s * 0.5, 0.14, 0.46)); fix(box(0.05, 0.14, 0.05, 0.005), DARKWOOD, m4(s * 0.5, 0.06, 0.84)); fix(box(0.04, 0.04, 0.4, 0.005), DARKWOOD, m4(s * 0.5, 0.07, 0.65)) } }
  const CX = -1.03, CY = 0.42, CZ = 0.18, WX = 1.03, WY = 0.62, WZ = 0.2
  for (const x of [CX, WX]) { fix(box(0.5, 0.045, 0.4, 0.006), TEAK, m4(x, CY - 0.0225, 0.2)); for (const a of [1, -1]) for (const b of [1, -1]) fix(box(0.05, 0.4, 0.05, 0.005), DARKWOOD, m4(x + a * 0.2, 0.19, 0.2 + b * 0.15)) }
  // the lump of lapis in its clamp
  const lump = (d: number, back = 0) => { const s = new THREE.Shape(), P: P2[] = [[-0.075, 0], [-0.088, 0.05], [-0.07, 0.115], [-0.028, 0.15], [0.03, 0.143], [0.072, 0.108], [0.085, 0.045], [0.07, 0]]; P.forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p))); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: back > 0, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1 }); g.deleteAttribute('uv'); return g }
  const SL = 0.011, ZF = CZ + 0.05; fix(lump(0.09, 1), LP, m4(CX, CY + 0.004, ZF - 0.094 - 3 * SL)); for (let i = 0; i < 3; i++) bag.add(lump(SL - 0.0012), LP, 10 + i)
  for (const s of [1, -1]) fix(box(0.03, 0.09, 0.13, 0.004), DARKWOOD, m4(CX + s * 0.105, CY + 0.045, ZF - 0.11)); fix(box(0.24, 0.02, 0.03, 0.003), IRON, m4(CX, CY + 0.1, ZF - 0.182)); for (const s of [1, -1]) fix(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 8).rotateZ(Math.PI / 2), IRON, m4(CX + s * 0.135, CY + 0.05, ZF - 0.1))
  ;([['#7a2413', -0.17, 0.33, 0.034], ['#2f5a3a', -0.09, 0.355, 0.026], ['#a8742c', 0.19, 0.34, 0.03], ['#2d7f7c', 0.12, 0.36, 0.022]] as const).forEach(([color, x, z, r], i) => { const g = new THREE.IcosahedronGeometry(r, 1), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const h = 0.8 + 0.4 * hash(Math.round(p.getX(j) * 900) * 3 + Math.round(p.getY(j) * 900) * 7 + Math.round(p.getZ(j) * 900) * 13 + i); p.setXYZ(j, p.getX(j) * h * 1.2, p.getY(j) * h * 0.85, p.getZ(j) * h) } g.computeVertexNormals(); g.deleteAttribute('uv'); fix(g, { color, polish: 0.1 }, m4(CX + x, CY + r * 0.7, z)) })
  bag.add(tube([[-0.3, 0, 0], [-0.31, 0.05, 0], [-0.2, 0.17, 0], [0, 0.215, 0], [0.2, 0.17, 0], [0.31, 0.05, 0], [0.3, 0, 0]], 0.0095, 34, 8), PALEWOOD, 9).add(new THREE.CylinderGeometry(0.0016, 0.0016, 0.6, 5).rotateZ(Math.PI / 2), STEEL, 9)
  // the wheel, turned by a crank
  for (const s of [1, -1]) fix(box(0.05, 0.27, 0.03, 0.004), DARKWOOD, m4(WX, CY + 0.115, WZ + s * 0.07))
  bag.add(turned([[0, -0.022], [0.15, -0.022], [0.154, -0.016], [0.154, 0.016], [0.15, 0.022], [0, 0.022]], 48).rotateX(Math.PI / 2), { color: '#8a7f70' }, 13).add(turned([[0, 0.022], [0.04, 0.022], [0.04, 0.032], [0, 0.034]], 20).rotateX(Math.PI / 2), BRASS, 13).add(new THREE.CylinderGeometry(0.011, 0.011, 0.26, 10).rotateX(Math.PI / 2), IRON, 13).add(box(0.026, 0.12, 0.012, 0.003), IRON, 13, [0, 0.05, 0.13]).add(turned([[0, 0], [0.012, 0], [0.015, 0.04], [0.011, 0.085], [0, 0.085]], 12).rotateX(Math.PI / 2), TEAK, 13, [0, 0.1, 0.135])
  { const s = new THREE.Shape(); [[0, 0], [0.02, 0.018], [0.022, 0.034], [0.012, 0.055], [0, 0.07], [-0.012, 0.055], [-0.022, 0.034], [-0.02, 0.018]].forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); const g = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false }); g.deleteAttribute('uv'); bag.add(g, { color: '#8c2c14', polish: 0.3 }, 16); for (const z of [-0.004, 0.0095]) bag.add(box(0.012, 0.2, 0.003, 0.001), BRASS, 16, [0, 0.15, z]) }
  bag.add(box(0.075, 0.035, 0.016, 0.003), { color: '#54301f' }, 1, [0, 0.018, 0]).add(box(0.085, 0.035, 0.022, 0.004), TEAK, 1, [0, 0.05, 0]).add(turned([[0.01, 0.06], [0.013, 0.09], [0.011, 0.2], [0, 0.205]], 10), TEAK, 1); chisel(bag, 'point', 2, 0.72)
  for (let i = 0; i < 3; i++) { chisel(bag, i % 2 ? 'point' : 'flat', 3 + i, 0.6); hammer(bag, 'hammer', 6 + i, 0.52) }
  bag.add(box(0.12, 0.04, 0.075, 0.008), { color: '#6d675e' }, 14, [0, 0.02, 0]); bag.add(turned([[0, 0], [0.055, 0], [0.066, 0.012], [0.062, 0.03], [0.035, 0.045], [0, 0.048]], 24), { color: '#c9b79a', kind: 3 }, 15).add(turned([[0.02, 0.04], [0.025, 0.07], [0.02, 0.095], [0, 0.1]], 14), TEAK, 15)
  root.add(rigid(kit, bag, rig), kit.contact(1.15, 0.72))

  /* white dust from the beds, coloured from the saw and wheel */
  const chip: Chip[] = [], puff: Puff[] = [], few = kit.tier === 'low' ? 0.5 : 1, spot = (r: number, a: number) => v.set(Math.sin(a) * r, Math.cos(a) * r, 0.004).applyMatrix4(F)
  for (let h = 0; h < 3; h++) for (let i = 0; i < 240 * few; i++) { const k = (i + hash(i)) / (240 * few), e = i * 7.1 + h * 400; spot(RINGS[h] * (0.85 + 0.25 * hash(e)), k * Math.PI * 2); chip.push({ x: v.x, y: v.y, z: v.z, at: lerp(CUT[0], CUT[1], k) * T, vx: (hash(e + 1) - 0.5) * 0.7, vy: 0.3 + 0.6 * hash(e + 2), vz: 0.2 + 0.7 * hash(e + 3), size: 0.0045 * (0.5 + hash(e + 4)), rest: 0.008 + 0.01 * hash(e + 5) }); if (i % 24 === 0) puff.push({ x: v.x, y: v.y, z: v.z + 0.03, at: lerp(CUT[0], CUT[1], k) * T, life: 1.2, r: 0.1, vx: 0, vy: -0.1, vz: 0.1, k: 0.16 }) }
  for (let i = 0; i < 9; i++) { puff.push({ x: CX, y: CY + 0.1, z: ZF, at: lerp(SAW[0], SAW[1], i / 9) * T, life: 1.4, r: 0.09, vx: 0.02, vy: -0.06, vz: 0.07, k: 0.12 }, { x: WX - 0.1, y: WY + 0.1, z: WZ + 0.03, at: lerp(SHAPE[0], SHAPE[1], i / 9) * T, life: 1.4, r: 0.12, vx: -0.12, vy: 0.02, vz: 0.05, k: 0.14 }) }
  const like = (slab.children[0] as THREE.Mesh).material as THREE.RawShaderMaterial; root.add(chips(kit, chip, '#cfc8ba', clock), dust(like, puff, '#cfc6b6', clock))
  const cues: [number, string][] = []; for (const [w, c, n] of [[SAW, 'saw', 6], [SHAPE, 'wheel', 4], [CUT, 'chisel', 22], [GRIND, 'polish', 6], [SHINE, 'polish', 5]] as const) for (let i = 0; i < n; i++) cues.push([lerp(w[0], w[1], i / n), c]); cues.sort((a, b) => a[0] - b[0])

  function pose(t: number, s: number) {
    clock.value = s; now.value = t; go.value.set(part(t, GRIND), part(t, SHINE), 0, 0); mark.value.set(ease(t, WASH), t >= DRAW[1] ? 9 : part(t, DRAW) * 3, part(t, CUT), span(t, SET[0], SET[1] + 0.012)); rig.at(0, 0, 0, 0); { const k = ease(t, SHINE); polish(marble, k); polish(gems, 0.4 + 0.6 * k) }
    { const on = present(t, WASH[0], WASH[1], 0.009); if (on > 0) { const x = ease(t, WASH) * 1.5 - 0.75 - 0.02, y = Math.sin(s * 9) * Math.max(0.05, Math.min(0.55, 0.9 - Math.abs(x))); rig.aim(1, x, y, 0.002 + (1 - on) * 0.35, 0.3, 0.1 + Math.cos(s * 9) * 0.3, 1, 0, 1, 0); rig.after(1, F) } else rig.aim(1, 0.72, 0.02, 1.02, 0.9, 0.02, 0.2, 0.2, 0, -0.9) }
    { const on = present(t, DRAW[0], DRAW[1], 0.009); if (on > 0) { const k = clamp(part(t, DRAW) * 3, 0, 2.9999), h = Math.floor(k), a = (k - h) * Math.PI * 2, r = RINGS[h] + Math.sin(s * 8) * REACH[h], aa = a + (Math.cos(s * 13) * 0.02) / RINGS[h]; rig.aim(2, Math.sin(aa) * r, Math.cos(aa) * r, 0.001 + (1 - on) * 0.4, 0.55, 0.25 + Math.cos(s * 8) * 0.12, 0.8, 1, 0, 0); rig.after(2, F) } else rig.aim(2, -0.72, 0.012, 1.02, 0.9, 0.03, 0.25, 0, 1, 0) }
    { // the wire bow: down through the lump three times, each slice tips forward onto the bench
      const on = present(t, SAW[0], SAW[1], 0.009), k = part(t, SAW) * 3, n = Math.min(2, Math.floor(k)), j = Math.min(1, (k - n) / 0.72), up = ramp(k - n, 0.78, 1) * (n < 2 ? 1 : 0), y = lerp(0.165, 0.004, j) * (1 - up) + 0.175 * up, z = ZF - (n + 1) * SL - (n < 2 ? up * SL : 0)
      if (on > 0) rig.at(9, CX + Math.sin(s * 8) * 0.12, CY + y + (1 - on) * 0.3, z, Math.sin(s * 8) * 0.03); else rig.aim(9, CX + 0.12, CY - 0.14, 0.44, 0, 1, 0.12, 1, 0, 0)
      for (let i = 0; i < 3; i++) { const g = ramp(k, i + 0.72, i + 0.95), fall = g * g * (Math.PI / 2); rig.at(10 + i, CX + g * (i - 1) * 0.012, CY + g * (0.002 + i * SL) + Math.sin(g * Math.PI) * 0.01, ZF - (i + 1) * SL + g * ((i + 1) * SL - 0.005 + i * 0.006), 0, g * (i - 1) * 0.2, 0); R4.makeRotationX(fall); rig.m[10 + i].multiply(R4) } }
    { const on = present(t, SHAPE[0], SHAPE[1], 0.009), x = span(t, SHAPE[0] - 0.008, SHAPE[1] + 0.012) * (SHAPE[1] - SHAPE[0] + 0.02) * T, tot = (SHAPE[1] - SHAPE[0] + 0.02) * T; rig.at(13, WX, WY, WZ, 0, 0, -11 * (x < 1 ? (x * x) / 2 : x > tot - 1 ? tot - 1 - ((tot - x) * (tot - x)) / 2 + 0 : x - 0.5))
      const a = 0.62 + Math.sin(s * 2.4) * 0.05, px = WX - Math.sin(a) * 0.156, py = WY + Math.cos(a) * 0.156; rig.aim(16, px - (1 - on) * 0.25, py + (1 - on) * 0.12, WZ - 0.003, -Math.sin(a) + Math.sin(s * 3.1) * 0.5, Math.cos(a), 0.12, 1, 0.6, 0); if (on <= 0) rig.aim(16, WX - 0.13, CY + 0.01, WZ + 0.17, 0.95, 0.005, 0.2, 0.2, 0, -0.9) }
    { const on = present(t, CUT[0], CUT[1], 0.009), k = part(t, CUT); for (let h = 0; h < 3; h++) { if (on <= 0) { rig.aim(3 + h, 0.86 + h * 0.06, 0.012, 0.62 + h * 0.06, 0.3, 0.02, 0.9, 1, 0, 0); rig.aim(6 + h, -0.9 + h * 0.03, 0.03, 0.66 + h * 0.1, -0.9, 0.05, 0.3, 0.3, 0, 0.9); continue }
      const n = BLOWS[h], b = k * n, bk = b - Math.floor(b), kk = (Math.floor(b) + ramp(bk, 0, 0.35)) / n, a = kk * Math.PI * 2, r = RINGS[h] + Math.sin(Math.floor(b) * 2.4) * WAVE[h] * (1 - ramp(bk, 0, 0.35)) + Math.sin((Math.floor(b) + 1) * 2.4) * WAVE[h] * ramp(bk, 0, 0.35), x = Math.sin(a) * r, y = Math.cos(a) * r, L = CHISEL * 0.6 + 0.001, ux = 0.35, uy = 0.3, l = Math.hypot(ux, uy, 1), off = (1 - on) * 0.4
      rig.aim(3 + h, x, y, off, ux, uy, 1, 1, 0, 0); rig.after(3 + h, F); rig.strike(6 + h, x + (ux / l) * L, y + (uy / l) * L, off + L / l, ux, uy, 1, 0.8, -0.7, 0.2, Math.max(swing(bk), 1 - on) * 0.7, 0.17, 0.9); rig.after(6 + h, F) } }
    for (let i = 0; i < 2; i++) { const W: readonly [number, number] = i ? SHINE : GRIND, on = present(t, W[0], W[1], 0.009), p = 14 + i; if (on > 0) { const k = clamp(part(t, W) * 3, 0, 2.9999), h = Math.floor(k), a = (k - h) * Math.PI * 2, q = s * 9, r = lerp(RUB[h], RUB[Math.min(2, h + 1)], ramp(k - h, 0.9, 1)) + Math.sin(q) * (h === 2 ? 0.05 : 0.07), aa = a + (Math.cos(q) * 0.05) / Math.max(0.2, r); rig.aim(p, Math.sin(aa) * r, Math.cos(aa) * r, 0.0035 + (1 - on) * 0.4, 0, 0, 1, Math.cos(a), -Math.sin(a), 0); rig.after(p, F) } else rig.at(p, i ? -0.86 : 0.78, 0.004, i ? 0.62 : 0.88, 0, 0.5 + i, 0) }
  }
  return live('making-inlay', kit, { root, pose, cues, dispose: () => pic.dispose() })
}
const R4 = new THREE.Matrix4()
