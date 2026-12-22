/**
 * The turned vessel. A turned form is one curve and a turn, so the shader keeps the curve: the stone's radius at every height is the smaller
 * of what the rough block had and what the tool has allowed so far, and never less than the finished profile. The same limits place the tool.
 */
import * as THREE from 'three'
import type { LiveMaker } from '../engine/live'
import { Bag, box, type Chip, chips, DARKWOOD, dust, heap, IRON, PALEWOOD, type Puff, Rig, rigid, ROPE, STEEL, TEAK, tube, turned } from './kitbag'
import { clamp, ease, hash, lerp, live, mesh, part, polish, present, ramp, stone } from './core'
import { BANDS, H, inner, outer, R1 } from './sums'
import { SCRIPT } from './words'

const T = SCRIPT['making-lathe'].seconds, TRUE = [0.125, 0.275] as const, CUT = [0.29, 0.462] as const, HOLLOW = [0.485, 0.65] as const, BAND = [0.668, 0.77] as const, SHINE = [0.785, 0.885] as const, OFF = 0.905
const PASS = 5, STEP = (R1 - 0.075) / PASS, TP = 3
/** Where the edge stands along the stone after `go` passes, working mouth to foot and back. */
const front = (go: number) => { const k = Math.floor(go), f = go - k; return k % 2 ? f * (H + 0.03) - 0.015 : H + 0.015 - f * (H + 0.03) }

export const make: LiveMaker = async (_s, kit) => {
  const root = new THREE.Group(), clock = { value: 0 }, grow = { value: 0 }, body = { value: new THREE.Matrix4() }, go = { value: new THREE.Vector4() }, bore = { value: new THREE.Vector4() }
  const NS = 80, NO = 168, NI = 54, NL = 4, pos: number[] = [], nor: number[] = [], aR: number[] = [], aK: number[] = [], idx: number[] = [], e = 0.0022
  const ring = (r: number, y: number, rm: number, rp: number, kind: number, q: number, n: [number, number]) => { for (let i = 0; i <= NS; i++) { const a = (i / NS) * Math.PI * 2; pos.push(Math.sin(a), y, Math.cos(a)); nor.push(Math.sin(a) * n[0], n[1], Math.cos(a) * n[0]); aR.push(r, rm, rp); aK.push(kind, q) } }
  const band = (y: number) => { let d = 0; BANDS.forEach((b) => { d = Math.max(d, 1 - Math.abs(y - b) / 0.0042) }); return clamp(d) }
  for (let j = 0; j <= NO; j++) { const y = (j / NO) * H; ring(outer(y), y, outer(y - e), outer(y + e), 0, band(y), [1, 0]) }
  for (let j = 0; j <= NL; j++) { const k = j / NL; ring(lerp(outer(H), inner(H), k), H, 0, 0, 1, k, [0, 1]) }
  const deep = [...Array(NI + 1)].map((_, j) => { const k = j / NI; return k < 0.72 ? [inner(H - (H - 0.075) * (k / 0.72)), H - (H - 0.075) * (k / 0.72)] : [inner(0.075) * Math.cos(((k - 0.72) / 0.28) * Math.PI / 2), 0.075 - 0.013 * Math.sin(((k - 0.72) / 0.28) * Math.PI / 2)] })
  deep.forEach(([r, y], j) => { const a = deep[Math.max(0, j - 1)], b = deep[Math.min(NI, j + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1; ring(r, y, 0, 0, 2, j / NI, [dy / l, -dr / l]) })
  { const rows = NO + 1 + NL + 1 + NI + 1; for (let j = 0; j < rows - 1; j++) { if (j === NO || j === NO + NL + 1) continue; for (let i = 0; i < NS; i++) { const a = j * (NS + 1) + i, b = a + NS + 1; idx.push(a, a + 1, b, b, a + 1, b + 1) } } 
    const o = pos.length / 3; ring(outer(0), 0, 0, 0, 3, 0, [0, -1]); ring(0, 0, 0, 0, 3, 1, [0, -1]); for (let i = 0; i < NS; i++) idx.push(o + i, o + NS + 1 + i, o + i + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(aR, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(aK, 2)); g.setIndex(idx)
  const f = (n: number) => n.toFixed(5)
  const mat = stone(kit, { color: '#ffffff', uniforms: { uBody: body, uGo: go, uBore: bore },
    head: `in vec3 aR;in vec2 aK;uniform mat4 uBody;uniform vec4 uGo;uniform vec4 uBore;
float over(float go,float y,float so){float k=floor(go),f=go-k;bool odd=mod(k,2.)>.5;float at=odd?f*${f(H + 0.03)}-.015:${f(H + 0.015)}-f*${f(H + 0.03)};return k+smoothstep(-so,so*.2,odd?at-y:y-at);}
/** The block as it was hewn: eight rough flats. */
float hewn(float a,float y){float k=mod(a+.2+.06*sin(y*9.),.7853982)-.3926991;return (${f(R1 + 0.0015)}+.004*sin(a*3.+y*21.)+.0035*sin(a*7.-y*37.))/cos(k)+.002;}
float rad(float y,float rf,float rough){float lim=.302-over(uGo.x,y,.01)*${f((0.302 - R1) / TP)};float c=${f(R1)}-over(uGo.y,y,.012)*${f(STEP)};return min(rough,uGo.y>0.?min(lim,max(rf,c)):lim);}`,
    bend: `float a=atan(p.x,p.z),y=p.y,r=aR.x,R0=hewn(a,y),raw=0.,cutv=0.;vec2 d=vec2(sin(a),cos(a));
if(aK.x<.5){float rr=rad(y,r,R0),r1=rad(y-${f(e)},aR.y,R0),r2=rad(y+${f(e)},aR.z,R0);raw=step(R0-1e-4,rr)*step(uGo.y,.001);float gv=aK.y*.0055*smoothstep(0.,1.,clamp(uGo.z*5.-floor((${f(BANDS[0] + 0.006)}-y)*0.)-(y>.32?0.:y>.293?1.:y>.2?2.:y>.128?3.:4.),0.,1.));rr-=gv;float s=(r2-r1)/${f(2 * e)};n=normalize(vec3(d.x,-s,d.y));r=rr;cutv=smoothstep(.0015,-.0005,rr-aR.x);}
else if(aK.x<1.5){float o=rad(y,${f(outer(H))},R0),i=min(uBore.y,${f(inner(H))});r=mix(o,max(i,.0),aK.y);cutv=step(4.9,uGo.y);raw=step(uGo.x,.001);}
else if(aK.x<2.5){float fl=uBore.x;float open=min(r,uBore.y);if(y<fl){y=fl;r=min(uBore.w,uBore.y)*clamp((1.-aK.y)/max(1.-uBore.z,.02),0.,1.);n=vec3(0.,1.,0.);}else{r=open;if(uBore.y<aR.x-.001)n=vec3(-d.x,0.,-d.y);}cutv=1.;}
else r=rad(0.,r,R0)*(1.-aK.y);
p=vec3(d.x*r,y,d.y*r);kO=p;kN=n;kV=vec4(raw,cutv,aK.x>1.5&&aK.x<2.5?1.+(1.-y/${f(H)}):0.,1.);vC=vec3(aK.x>1.5&&aK.x<2.5?mix(.12,.75,smoothstep(.1,${f(H)},y)):1.,1.,1.);if(aK.x>1.5)vC.gb*=.35;else if(aK.x>.5)vC.b*=.2;
p=(uBody*vec4(p,1.)).xyz;n=mat3(uBody)*n;`,
    paintHead: 'uniform vec4 uGo;uniform mat4 uBody;',
    paint: `vec4 a1=rk(vP*1.9+.35,vO,5.),a2=rk(vP*4.3,vO,6.);float w=n3(vP*7.+3.*n3(vP*5.)),vein=smoothstep(.07,.0,abs(n3(vP*vec3(6.,11.,6.)+2.*n3(vP*9.))-.5))*smoothstep(.35,.7,n3(vP*3.7+8.));
vec3 deepc=mix(vec3(.050,.082,.062),vec3(.125,.165,.115),w);deepc=mix(deepc,vec3(.33,.36,.27),vein*.55);deepc*=.7+.6*a2.a;vec3 chalk=mix(vec3(.27,.31,.25),vec3(.36,.395,.325),w)*(.75+.4*a2.a);chalk=mix(chalk,chalk*1.25,vein*.5);vec3 hew=mix(vec3(.27,.26,.21),vec3(.35,.34,.28),n3(vP*13.))*(.55+.8*a2.a);
float raw=vK.x,sh=smoothstep(0.,.10,uGo.w*1.12-(1.-vP.y/${f(H)}));if(vK.z>.5)sh*=.5;
vec3 fl=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(fl,V)<0.)fl=-fl;N=normalize(mix(N,fl,raw*.85));N=normalize(N+rn(vP*4.3,vO,6.)*raw*1.4);
A=mix(mix(chalk,hew,raw),deepc,sh);float fine=(1.-sh)*(1.-raw)*smoothstep(.0035,.0012,length(fwidth(vP)));
N=normalize(N+normalize(mat3(uBody)*vec3(0.,1.,0.))*(cos(vP.y*2300.)*.16*fine+cos(vP.y*830.+2.*n3(vec3(vP.y*60.)))*.13*(1.-sh)*(1.-raw)*(1.-vK.y*.6)));kP=mix(.02,.88,sh);` })
  root.add(mesh(g, mat))

  /* the lathe, in its own frame: x along the spindle, turned so that the mouth looks past the visitor's right shoulder */
  const YAW = -0.42, AX = 0.86, X0 = -0.2, M0 = new THREE.Matrix4().makeRotationY(YAW), WX = -0.56, WY = 0.56, WZ = -0.68, WR = 0.44, PR = 0.062
  const bag = new Bag(), rig = new Rig(10), at = (x: number, y: number, z: number, w: number, h: number, d: number, l = TEAK, b = 0.008) => bag.add(box(w, h, d, b), l, 0, [x, y, z])
  // 0 frame, 1 spindle, 2 great wheel, 3 cord, 4 rest, 5 turning bar, 6 hooked bar, 7 pointed bar, 8 polishing block, 9 plinth
  for (const z of [0.12, -0.12]) at(0.02, 0.5, z, 1.32, 0.12, 0.07, DARKWOOD)
  for (const x of [-0.6, 0.6]) { for (const z of [0.15, -0.15]) bag.add(box(0.08, 0.5, 0.08, 0.008), DARKWOOD, 0, [x, 0.245, z * 1.25], [z > 0 ? 0.12 : -0.12, 0, 0]); at(x, 0.16, 0, 0.06, 0.06, 0.42, DARKWOOD) }
  for (const x of [-0.41, -0.66]) { at(x, 0.72, 0, 0.075, 0.44, 0.17, TEAK, 0.01); bag.add(turned([[0.036, -0.045], [0.044, -0.045], [0.044, 0.045], [0.036, 0.045]], 18), IRON, 0, [x, AX, 0], [0, 0, Math.PI / 2]) }
  for (const s of [1, -1]) { const x = WX + s * 0.075; bag.add(box(0.05, 0.68, 0.075, 0.006), TEAK, 0, [x, 0.33, WZ + 0.13], [-0.36, 0, 0]).add(box(0.05, 0.68, 0.075, 0.006), TEAK, 0, [x, 0.33, WZ - 0.13], [0.36, 0, 0]).add(box(0.055, 0.06, 0.62, 0.006), DARKWOOD, 0, [x, 0.03, WZ]) }
  bag.add(turned([[0, -0.34], [0.02, -0.34], [0.02, 0.09], [0.02, 0.09], [0.085, 0.09], [0.15, 0.095], [0.15, 0.115], [0.115, 0.13], [0, 0.13]], 28), IRON, 1).add(turned([[PR - 0.012, -0.025], [PR + 0.01, -0.025], [PR, -0.006], [PR, 0.006], [PR + 0.01, 0.025], [PR - 0.012, 0.025]], 24), DARKWOOD, 1, [0, -0.215, 0]).add(turned([[0.108, 0.128], [0.124, 0.128], [0.12, 0.142], [0.1, 0.144]], 28), { color: '#17120e', polish: 0.5 }, 1)
  { const rim: [number, number][] = [[WR - 0.045, -0.028], [WR, -0.028], [WR, -0.02], [WR - 0.012, 0], [WR, 0.02], [WR, 0.028], [WR - 0.045, 0.028], [WR - 0.045, -0.028]]; bag.add(turned(rim, 56), TEAK, 2).add(turned([[0, -0.06], [0.055, -0.06], [0.06, 0], [0.055, 0.06], [0, 0.06]], 20), DARKWOOD, 2).add(turned([[0, -0.13], [0.018, -0.13], [0.018, 0.2], [0, 0.2]], 12), IRON, 2); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; bag.add(box(0.036, 0.03, WR - 0.07, 0.006).translate(0, 0, (WR - 0.07) / 2 + 0.035), PALEWOOD, 2, [0, 0, 0], [0, a, 0]) } bag.add(box(0.03, 0.02, 0.2, 0.004), IRON, 2, [0, -0.13, 0.09]).add(turned([[0, 0], [0.014, 0], [0.017, 0.06], [0.013, 0.12], [0, 0.12]], 12), PALEWOOD, 2, [0, -0.255, 0.175]) }
  { const dz = -WZ, dy = AX - WY, L = Math.hypot(dz, dy), th = Math.atan2(dy, dz), al = Math.acos((WR - PR) / L), pts: [number, number, number][] = []; for (let i = 0; i <= 10; i++) { const a = th + al + ((2 * Math.PI - 2 * al) * i) / 10; pts.push([WX, WY + Math.sin(a) * (WR - 0.006), WZ + Math.cos(a) * (WR - 0.006)]) } for (let i = 0; i <= 6; i++) { const a = th - al + (2 * al * i) / 6; pts.push([WX, AX + Math.sin(a) * PR, Math.cos(a) * PR]) } bag.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), true, 'centripetal'), 120, 0.006, 6, true), ROPE, 3) }
  bag.add(box(0.5, 0.022, 0.04, 0.005), IRON, 4).add(box(0.05, 0.3, 0.05, 0.006), DARKWOOD, 4, [0, -0.16, 0]).add(box(0.16, 0.04, 0.12, 0.006), DARKWOOD, 4, [0, -0.3, -0.03])
  const handle = (p: number, y: number) => bag.add(turned([[0.011, y - 0.01], [0.015, y], [0.018, y + 0.05], [0.0165, y + 0.17], [0.02, y + 0.24], [0.012, y + 0.262], [0, y + 0.264]], 12), TEAK, p)
  bag.add(box(0.022, 0.43, 0.011, 0.002), STEEL, 5, [0, 0.215, 0]); handle(5, 0.42)
  bag.add(tube([[0, 0, 0], [-0.004, 0.018, 0], [0.012, 0.04, 0], [0.03, 0.075, 0], [0.03, 0.14, 0]], 0.0085, 18, 8), STEEL, 6).add(new THREE.CylinderGeometry(0.0095, 0.0095, 0.42, 8), IRON, 6, [0.03, 0.34, 0]); { const o = new THREE.Matrix4().setPosition(0.03, 0, 0); bag.add(turned([[0.011, 0.53], [0.016, 0.54], [0.018, 0.6], [0.0165, 0.72], [0.02, 0.79], [0, 0.81]], 12), TEAK, 6, o) }
  bag.add(turned([[0.0008, 0], [0.008, 0.024], [0.0085, 0.4]], 4), STEEL, 7); handle(7, 0.39)
  bag.add(box(0.075, 0.03, 0.05, 0.01), { color: '#7d776c' }, 8).add(box(0.07, 0.02, 0.045, 0.008), { color: '#c8b893', kind: 3 }, 8, [0, 0.024, 0])
  bag.add(box(0.44, 0.3, 0.38, 0.012), { color: '#4a4038', polish: 0.03 }, 9, [0, 0.15, 0])
  root.add(rigid(kit, bag, rig)); { const c = kit.contact(0.95, 0.62); c.rotation.y = YAW; root.add(c) }

  /* dust and shavings, thrown down in front of wherever the edge is */
  const chip: Chip[] = [], puff: Puff[] = [], cues: [number, string][] = [], few = kit.tier === 'low' ? 0.5 : 1, v = new THREE.Vector3(), tip = { x: 0, y: 0, r: 0 }
  /** Where the edge is at t: distance along the axis from the foot, and radius. */
  const edgeAt = (t: number) => { if (t < TRUE[1] + 0.005) { const n = Math.min(TP - 1e-4, part(t, TRUE) * TP); tip.y = front(n); tip.r = 0.302 - ((Math.floor(n) + 1) * (0.302 - R1)) / TP } else if (t < CUT[1] + 0.005) { const n = Math.min(PASS - 1e-4, part(t, CUT) * PASS); tip.y = clamp(front(n), 0.002, H); tip.r = Math.max(outer(tip.y), R1 - (Math.floor(n) + 1) * STEP) } else if (t < BAND[1] + 0.005) { const n = Math.min(BANDS.length - 1e-4, part(t, BAND) * BANDS.length), i = Math.floor(n), k = n - i; tip.y = lerp(BANDS[Math.max(0, i - 1)], BANDS[i], ramp(k, 0, 0.3)); tip.r = outer(tip.y) + 0.03 * Math.sin(ramp(k, 0, 0.3) * Math.PI) - 0.005 * ramp(k, 0.35, 0.8) } else { tip.y = lerp(H, 0, part(t, SHINE)); tip.r = outer(clamp(tip.y, 0, H)) } return tip }
  const ANG = 0.5, throwing = (a: number, b: number, n: number, size: number, k: number) => { for (let i = 0; i < n * few; i++) { const t = lerp(a, b, (i + hash(i)) / n), p = edgeAt(t), h = i * 3.7 + a * 1000; v.set(X0 + p.y, AX + Math.sin(ANG) * p.r, Math.cos(ANG) * p.r + 0.005).applyMatrix4(M0); chip.push({ x: v.x, y: v.y, z: v.z, at: t * T, vx: (hash(h) - 0.5) * 0.5, vy: -0.2 + 0.9 * hash(h + 1), vz: 0.05 + 0.75 * hash(h + 2), size: size * (0.4 + hash(h + 3)), rest: 0.008 + 0.03 * hash(h + 4) }); if (i % 14 === 0) puff.push({ x: v.x, y: v.y, z: v.z + 0.02, at: t * T, life: 1.3, r: 0.13, vx: 0, vy: -0.25, vz: 0.1, k }) } }
  throwing(TRUE[0], TRUE[1], 620, 0.008, 0.24); throwing(CUT[0], CUT[1], 1000, 0.006, 0.26); throwing(BAND[0], BAND[1], 160, 0.003, 0.12)
  for (let i = 0; i < 420 * few; i++) { const t = lerp(HOLLOW[0] + 0.012, HOLLOW[1], hash(i + 0.6)); v.set(X0 + H + 0.02, AX - 0.06, 0.02).applyMatrix4(M0); chip.push({ x: v.x + (hash(i) - 0.5) * 0.1, y: v.y, z: v.z + (hash(i + 2) - 0.5) * 0.1, at: t * T, vx: 0.15 + 0.6 * hash(i + 3), vy: 0.2 * hash(i + 4), vz: (hash(i + 5) - 0.35) * 0.6, size: 0.005 * (0.4 + hash(i + 7)), rest: 0.008 + 0.02 * hash(i + 8) }); if (i % 16 === 0) puff.push({ x: v.x, y: v.y + 0.04, z: v.z, at: t * T, life: 1.2, r: 0.12, vx: 0.2, vy: -0.15, vz: 0.08, k: 0.22 }) }
  for (const [a, b, c, gap] of [[TRUE[0], CUT[1], 'wheel', 0.035], [HOLLOW[0], HOLLOW[1], 'wheel', 0.035], [SHINE[0], SHINE[1], 'polish', 0.03]] as const) for (let t = a; t < b; t += gap) cues.push([t, c]); cues.sort((a, b) => a[0] - b[0])
  root.add(chips(kit, chip, '#757c69', clock), dust(mat, puff, '#a9ad9b', clock), heap(kit, 0.02, 1.15, (a, k) => 0.036 * (0.55 + 0.45 * Math.cos(a - 0.1)) * Math.cos((Math.PI / 2) * Math.min(1, k * 1.04)), '#6f7663', grow))

  root.scale.setScalar(1.27)
  const spinI = (x: number) => (x < 0 ? 0 : x < 2 ? (x * x) / 4 : x - 1), S = new THREE.Matrix4(), Q = new THREE.Matrix4(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), p0 = new THREE.Vector3(), p1 = new THREE.Vector3(0.2, 0.301, 0.98), one = new THREE.Vector3(1, 1, 1), yy = new THREE.Vector3(0, 1, 0)
  const over1 = (i: number, on: number, x: number, y: number, z: number, ux: number, uy: number, uz: number) => { rig.aim(i, x + ux * (1 - on) * 0.4, y + uy * (1 - on) * 0.4 + (1 - on) * 0.1, z + uz * (1 - on) * 0.4, ux, uy, uz, 1, 0, 0); rig.after(i, M0) }
  function pose(t: number, s: number) {
    polish(mat, ease(t, SHINE)); clock.value = s; grow.value = ramp(t, TRUE[0], CUT[1])
    const W = 7.4, turn = W * (spinI(s - 0.075 * T) - spinI(s - 0.888 * T))
    // how far each cut has gone
    go.value.set(part(t, TRUE) * TP, t > CUT[0] ? Math.max(0.001, part(t, CUT) * PASS) : 0, part(t, BAND), t < SHINE[0] ? 0 : part(t, SHINE)); if (t >= CUT[1]) go.value.y = PASS
    { const k = part(t, HOLLOW), down = ramp(k, 0, 0.4), wide = ramp(k, 0.4, 1), fl = t < HOLLOW[0] ? H : lerp(H, 0.0615, down), r = lerp(0.034, 0.24, wide) * ramp(k, 0, 0.04); let j = 0; while (j < NI && deep[j][1] > fl) j++; bore.value.set(fl, Math.max(1e-4, r), clamp((j - 0.5) / NI), deep[j][0]) }
    // on the spindle, then lifted off and set on the stone
    S.makeRotationZ(-Math.PI / 2).multiply(Q.makeRotationY(turn)).setPosition(X0, AX, 0); body.value.copy(M0).multiply(S)
    const off = ramp(t, OFF, OFF + 0.055)
    if (off > 0) { body.value.decompose(p0, q0, one); one.set(1, 1, 1); q1.setFromAxisAngle(yy, 0.4); q2.slerpQuaternions(q0, q1, ramp(off, 0.15, 0.95)); const u = 1 - (1 - off) ** 2; p0.set(lerp(p0.x, p1.x, ramp(off, 0.1, 0.8)), lerp(p0.y, p1.y, ramp(off, 0.35, 1)) + Math.sin(off * Math.PI) * 0.12, lerp(p0.z, p1.z, u)); body.value.compose(p0, q2, one) }
    rig.at(0, 0, 0, 0); rig.at(3, 0, 0, 0); rig.after(0, M0); rig.after(3, M0); rig.at(9, p1.x, 0, p1.z, 0, 0.25, 0)
    Q.makeRotationZ(-Math.PI / 2); S.makeRotationY(turn); rig.m[1].copy(M0).multiply(R0.makeTranslation(X0 - 0.143, AX, 0)).multiply(Q).multiply(S)
    S.makeRotationY((turn * PR) / WR + 0.6); rig.m[2].copy(M0).multiply(R0.makeTranslation(WX, WY, WZ)).multiply(Q).multiply(S)
    // the rest: in front of the work, and across the mouth while it is hollowed
    { const h = ramp(t, CUT[1] + 0.003, HOLLOW[0] - 0.002) * (1 - ramp(t, HOLLOW[1] + 0.003, BAND[0])), away = ramp(t, BAND[1], SHINE[0]); rig.at(4, lerp(0.04, X0 + H + 0.13, h), lerp(AX + 0.05, AX - 0.035, h) - away * 0.12, lerp(0.325, 0.04, h) + away * 0.12, 0, (h * Math.PI) / 2, 0, 1); rig.after(4, M0) }
    const e0 = edgeAt(t), ca = Math.cos(ANG), sa = Math.sin(ANG), bump = t < TRUE[1] ? 0.0035 * Math.abs(Math.sin(turn * 4)) : 0
    const bar = present(t, TRUE[0], CUT[1], 0.012), point = present(t, BAND[0], BAND[1], 0.012), hook = present(t, HOLLOW[0], HOLLOW[1], 0.012), rub = present(t, SHINE[0], SHINE[1], 0.012)
    const ex = X0 + e0.y, ey = AX + sa * (e0.r + bump), ez = ca * (e0.r + bump)
    if (bar > 0) over1(5, bar, ex, ey, ez, 0.22, 0.12, 0.97); else rig.aim(5, -0.85, 0.02, 1.02, 0.9, 0.005, 0.35, 0, 0, 1)
    if (point > 0) over1(7, point, ex, ey, ez, 0.1, 0.12, 0.98); else rig.aim(7, -0.72, 0.02, 1.18, 0.9, 0.005, 0.28, 0, 0, 1)
    if (hook > 0) { const k = part(t, HOLLOW), fl = bore.value.x, sweep = k < 0.4 ? 0 : 0.5 + 0.5 * Math.cos(((k - 0.4) / 0.6) * 5 * Math.PI * 2), y = k < 0.4 ? fl : lerp(0.09, H - 0.01, sweep), r = Math.min(bore.value.y, inner(clamp(y, 0.07, H))) * 0.96, c = Math.min(0.055, r * 0.4); rig.aim(6, X0 + y + (1 - hook) * 0.7, AX - 0.01, r * 0.98, 1, 0.02, k < 0.4 ? -0.05 : -Math.min(0.32, Math.max(0, r - 0.05 - c * 0.2) * 1.6), 0, 0, -1); rig.after(6, M0) } else rig.aim(6, 0.62, 0.02, 1.2, 0.72, 0.005, -0.62, 0, 1, 0)
    if (rub > 0) { const y = clamp(e0.y, 0.01, H - 0.01), sl = (outer(y + 0.02) - outer(y - 0.02)) / 0.04, l = Math.hypot(1, sl), jx = Math.sin(s * 7) * 0.012, o = 0.014 + (1 - rub) * 0.3; rig.aim(8, X0 + y + jx - (sl / l) * o, AX + sa * (outer(y) + o / l), ca * (outer(y) + o / l), -sl / l, sa / l, ca / l, 1, 0, 0); rig.after(8, M0) } else rig.at(8, 0.6, 0.02, 0.92, 0, 0.7, 0)
  }
  return live('making-lathe', kit, { root, pose, cues })
}
const R0 = new THREE.Matrix4()
