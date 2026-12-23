/**
 * Gold set in stone: a jade cup inlaid the way the Mughal court's goldsmiths did it. The cup turns once for every stage, so the work is
 * always in front of the visitor; beds, wire and gems are painted from one drawing, worked out in the shader, so they stay sharp however
 * close one comes. Facts: V&A 02522(IS) and "Traditional Indian jewellery making"; Dayton Art Institute 1976.274.
 */
import * as THREE from 'three'
import type { LiveMaker } from '../engine/live'
import { Bag, box, BRASS, chisel, DARKWOOD, PALEWOOD, Rig, rigid, STEEL, TEAK, tube, turned, type Look } from './kitbag'
import { ease, hash, live, mesh, part, polish, present, ramp, stone } from './core'

const DRAW = [0.085, 0.22] as const, CUT = [0.245, 0.435] as const, WIRE = [0.465, 0.615] as const, SET = [0.645, 0.815] as const, RUB = [0.84, 0.94] as const
const TOP = 0.66, BIG = 1.75, FRONT = 0.42, N = 8, GOLD: Look = { color: '#d9a441', kind: 2, polish: 0.95 }, RUBY: Look = { color: '#8d0f1c', polish: 1 }, EMERALD: Look = { color: '#0d6b3a', polish: 1 }
/** The outside of the cup, foot to lip: radius at a height. */
const OUT: [number, number][] = [[0.062, 0], [0.066, 0.006], [0.056, 0.018], [0.046, 0.03], [0.062, 0.044], [0.098, 0.062], [0.128, 0.09], [0.146, 0.125], [0.153, 0.165], [0.152, 0.2], [0.156, 0.232], [0.163, 0.256]]
const curve = new THREE.CatmullRomCurve3(OUT.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal')
const radius = (y: number) => { for (let i = 1; i < OUT.length; i++) if (y <= OUT[i][1]) { const [r0, y0] = OUT[i - 1], [r1, y1] = OUT[i]; return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0) } return OUT[OUT.length - 1][0] }

export const make: LiveMaker = async (_s, kit) => {
  const root = new THREE.Group(), SC = new THREE.Vector3(BIG, BIG, BIG), body = { value: new THREE.Matrix4() }, go = { value: new THREE.Vector4() }, shine = { value: 0 }
  const line = [new THREE.Vector2(0.0001, 0), ...curve.getPoints(90).map((p) => new THREE.Vector2(p.x, p.y)), new THREE.Vector2(0.1605, 0.2595), new THREE.Vector2(0.157, 0.258), ...curve.getPoints(70).reverse().filter((p) => p.y > 0.062).map((p) => new THREE.Vector2(Math.max(0.0002, p.x - 0.006), p.y)), new THREE.Vector2(0.05, 0.056), new THREE.Vector2(0.0001, 0.053)]
  const mat = stone(kit, { color: '#ffffff', uniforms: { uBody: body, uGo: go, uShine: shine }, head: 'uniform mat4 uBody;', bend: 'float ins=dot(n.xz,p.xz)<-1e-5||p.y>.2585?1.:0.;kV=vec4(ins,0.,0.,0.);vC=vec3(ins>.5?mix(.35,.9,smoothstep(.05,.25,p.y)):1.,1.,1.);p=(uBody*vec4(p,1.)).xyz;n=mat3(uBody)*n;',
    paintHead: /* glsl */ `uniform vec4 uGo;uniform float uShine;
float el(vec2 p,vec2 c,float t,vec2 r){p-=c;float s=sin(t),k=cos(t);p=vec2(k*p.x+s*p.y,-s*p.x+k*p.y)/r;return (length(p)-1.)*min(r.x,r.y);}
float seg(vec2 p,vec2 a,vec2 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));}
/** The drawing, in metres on the skin of the cup: x ruby, y emerald, z gold line. Below 0 is inside. */
vec3 plan(float a,float y){float P=6.2831853/${N}.,k=(fract(a/P)-.5)*P,x=k*.15;vec2 p=vec2(x,y);vec3 d=vec3(1.);
vec2 q=p-vec2(0.,.166);float w=1.0471976,t=atan(q.x,q.y),h=(fract(t/w+.5)-.5)*w,l=length(q);vec2 pt=vec2(sin(h)*l,cos(h)*l);float up=clamp((pt.y-.008)/.028,0.,1.);d.x=max(abs(pt.x)-.0098*sin(3.1416*pow(up,.8))*(1.-.25*up),max(.0092-pt.y,pt.y-.0345))*.86; // petals pointed at the tip and narrow where they meet, as the court's flowers are
d.y=l-.0072;
d.y=min(d.y,min(el(p,vec2(.0335,.122),-.75,vec2(.0145,.0062)),el(p,vec2(-.0335,.122),.75,vec2(.0145,.0062))));
float v=.098+.011*cos(k*${N}.);d.z=abs(y-v)*.93-.0021;d.z=min(d.z,seg(p,vec2(0.,.109),vec2(0.,.132))-.0021);d.z=min(d.z,max(abs(p.y-.1085-11.*p.x*p.x)*.9,abs(p.x)-.0255)-.0016);
d.z=min(d.z,min(abs(y-.243),abs(y-.219))-.0021);d.z=min(d.z,abs(y-.031)-.0024);
float P2=P/4.,x2=(fract(a/P2)-.5)*P2*.155;d.x=min(d.x,length(vec2(x2,y-.231))-.0046);
float P3=P/2.,x3=(fract(a/P3+.5)-.5)*P3*.12;d.y=min(d.y,el(vec2(x3,y),vec2(0.,.074),0.,vec2(.0036,.0085)));return d;}`,
    paint: /* glsl */ `float a=atan(vP.x,vP.z),o=a/6.2831853+.5,cl=n3(vP*22.+3.*n3(vP*11.)),e=max(length(fwidth(vP)),1e-5);
float fib=n3(vP*vec3(60.,24.,60.)+5.*cl),fl=smoothstep(.7,.92,n3(vP*vec3(9.,30.,9.)+4.));A=mix(vec3(.125,.19,.115),vec3(.215,.29,.175),cl)*(.86+.28*fib);A=mix(A,vec3(.33,.37,.27),fl*.5);A=mix(A,vec3(.17,.12,.05),smoothstep(.71,.8,n3(vP*vec3(17.,6.,17.)+13.))*.35);A*=mix(.82,1.35,smoothstep(.12,.256,vP.y)*(1.-.5*vK.x));kP=.8+.1*fib;
if(vK.x<.5){vec3 d=plan(a,vP.y);vec4 k=smoothstep(vec4(o)-.004,vec4(o)+.004,uGo*1.008);float set=min(d.x,d.y),bed=min(set-.0027,d.z),in1=smoothstep(e,-e,bed);
float edge=smoothstep(e*1.2+.0004,.0,abs(bed))*k.x*(1.-k.y);A=mix(A,vec3(.30,.075,.035),edge*.85);
float open=in1*k.y,isSet=smoothstep(e,-e,set-.0027),bare=open*(1.-mix(k.z,k.w,isSet));A=mix(A,A*.30+vec3(.02,.022,.016),bare);kP=mix(kP,.05,bare);
float hgt=-.0011*smoothstep(.0009,-.0009,bed)*k.y;
float gold=open*k.z*smoothstep(e,-e,d.z)*(1.-isSet);float round2=isSet*k.y*k.w;gold=max(gold,round2);
hgt+=(.0011+.0016*sqrt(clamp(-d.z/.0021,0.,1.)))*smoothstep(.0004,-.0003,d.z)*k.z*k.y*(1.-isSet);float rim=clamp((.0027-set)/.0027,0.,1.);hgt+=(.0011+.0016*sqrt(4.*rim*(1.-rim)))*smoothstep(.0004,-.0003,set-.0027)*k.w*k.y;
float mtl=n3(vP*260.);A=mix(A,mix(vec3(.92,.56,.16)*(.8+.3*mtl),vec3(1.,.67,.22),uShine),gold);kP=mix(kP,mix(.45,.9,uShine),gold);kM=gold;
float gr=smoothstep(e,-e,d.x)*k.w*k.y,ge=smoothstep(e,-e,d.y)*k.w*k.y;vec3 rc=vec3(.20,.003,.012)*(.35+1.1*n3(vP*210.)+.5*pow(n3(vP*620.),3.))*(.7+.6*h1(floor(atan(vP.x,vP.z)*7.6394)+floor(vP.y*70.)*17.)),ec=vec3(.003,.095,.036)*(.45+1.2*n3(vP*190.+9.));A=mix(A,rc,gr);A=mix(A,ec,ge);kP=mix(kP,1.,max(gr,ge));kM*=1.-max(gr,ge);
hgt+=.0021*sqrt(clamp(-set/.006,0.,1.))*max(gr,ge);
N=bump(N,hgt*1.75*smoothstep(.004,.0008,e));kC.r*=1.-.35*open*(1.-max(k.z,k.w));}` })
  const g = new THREE.LatheGeometry(line, 160); g.deleteAttribute('uv'); root.add(mesh(g, mat)); polish(mat, 0.86)

  // 0 bench, 1 turntable, 2 brush, 3 graver, 4 tweezers, 5 burnisher, 6 the gem on its way
  const bag = new Bag(), rig = new Rig(7)
  bag.add(box(1.24, 0.055, 0.66, 0.01), TEAK, 0, [0, TOP - 0.075, 0]).add(box(1.12, 0.08, 0.54, 0.008), DARKWOOD, 0, [0, TOP - 0.14, 0])
  for (const x of [-0.52, 0.52]) for (const z of [-0.24, 0.24]) bag.add(turned([[0, 0], [0.026, 0], [0.034, 0.02], [0.022, 0.07], [0.034, 0.22], [0.026, 0.34], [0.036, 0.45], [0.036, TOP - 0.16]], 16), DARKWOOD, 0, [x, 0, z])
  bag.add(turned([[0, 0], [0.12, 0], [0.12, 0.012], [0.03, 0.016], [0.03, 0.028], [0.15, 0.03], [0.156, 0.036], [0.156, 0.044], [0.15, 0.047], [0, 0.047]], 40), BRASS, 1)
  // a tray of what is to be set, and a coil of wire
  bag.add(box(0.26, 0.012, 0.18, 0.004), PALEWOOD, 0, [0.42, TOP - 0.041, 0.16]); for (const [w, d, x, z] of [[0.26, 0.008, 0, 0.086], [0.26, 0.008, 0, -0.086], [0.008, 0.18, 0.126, 0], [0.008, 0.18, -0.126, 0], [0.006, 0.17, 0, 0]] as const) bag.add(box(w, 0.018, d, 0.002), PALEWOOD, 0, [0.42 + x, TOP - 0.028, 0.16 + z])
  const gem = (l: Look, x: number, y: number, z: number, r: number, i: number, p = 0) => bag.add(new THREE.SphereGeometry(r, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1.35), l, p, [x, y, z], [0, hash(i) * 6.3, 0])
  for (let i = 0; i < 34; i++) gem(i % 2 ? RUBY : EMERALD, 0.42 + (i % 2 ? -0.064 : 0.064) + (hash(i + 0.2) - 0.5) * 0.1, TOP - 0.035, 0.16 + (hash(i + 0.7) - 0.5) * 0.14, 0.0115, i)
  { const pts: [number, number, number][] = []; for (let i = 0; i <= 90; i++) { const a = (i / 90) * Math.PI * 9, r = 0.055 + 0.004 * Math.sin(i * 1.7); pts.push([-0.42 + Math.sin(a) * r, TOP - 0.044 + i * 0.00016, 0.17 + Math.cos(a) * r]) } bag.add(tube(pts, 0.0019, 220, 6), GOLD, 0) }
  for (let i = 0; i < 5; i++) bag.add(box(0.05, 0.0012, 0.014, 0.0004), GOLD, 0, [-0.4 + i * 0.013, TOP - 0.045 + i * 0.0013, 0.04 + 0.006 * i], [0, 0.3 - i * 0.22, 0])
  bag.add(turned([[0.0004, 0], [0.004, 0.014], [0.0055, 0.03], [0.0045, 0.036]], 10), { color: '#4d1d10', kind: 3 }, 2).add(turned([[0.0045, 0.034], [0.0062, 0.05], [0.0055, 0.2], [0, 0.24]], 10), PALEWOOD, 2)
  chisel(bag, 'point', 3, 0.62); bag.add(turned([[0.007, 0.13], [0.017, 0.142], [0.021, 0.17], [0.014, 0.2], [0, 0.205]], 14), TEAK, 3)
  for (const s of [1, -1]) bag.add(tube([[s * 0.0035, 0, 0], [s * 0.007, 0.04, 0], [s * 0.0085, 0.1, 0], [0, 0.17, 0]], 0.0022, 16, 6), STEEL, 4)
  bag.add(turned([[0, 0], [0.004, 0.003], [0.0055, 0.014], [0.005, 0.028]], 12), { color: '#8d5a3c', polish: 1 }, 5).add(turned([[0.0052, 0.026], [0.0065, 0.034], [0.0062, 0.07], [0.0085, 0.08], [0.0095, 0.17], [0, 0.185]], 12), TEAK, 5)
  gem(RUBY, 0, -0.001, 0, 0.0165, 3, 6)
  root.add(rigid(kit, bag, rig, 'if(kd>1.5&&kd<2.5&&vK.r>vK.b*2.2){A=vec3(1.,.66,.24);kM=1.;kP=.8;}')); root.add(kit.contact(0.62, 0.34))

  const cues: [number, string][] = []; for (let t: number = CUT[0]; t < CUT[1]; t += 0.012) cues.push([t, 'chisel']); for (let t: number = RUB[0]; t < RUB[1]; t += 0.03) cues.push([t, 'polish'])
  /** Heights the hand goes to while the cup turns: the flower, the stem, the leaves, the rows of gems. */
  const HIGH = [0.166, 0.186, 0.1, 0.122, 0.231, 0.074], SPOTS = N * 6
  function pose(t: number, s: number) {
    const k = [DRAW, CUT, WIRE, SET].map((r) => part(t, r)); go.value.set(k[0], k[1], k[2], k[3]); shine.value = ease(t, RUB)
    const now = [DRAW, CUT, WIRE, SET, RUB].findIndex((r) => t < r[1] + 0.012), stage = now < 0 ? RUB : [DRAW, CUT, WIRE, SET, RUB][now], q = part(t, stage)
    const a = (q - 0.5) * Math.PI * 2, idle = t >= RUB[1] ? (s - RUB[1] * 60) * 0.5 : t < DRAW[0] ? (s - DRAW[0] * 60) * 0.35 : 0
    body.value.makeRotationY(FRONT - a + idle).scale(SC).setPosition(0, TOP, 0)
    rig.at(0, 0, 0, 0); rig.at(1, 0, TOP - 0.047, 0, 0, FRONT - a + idle, 0)
    const n = q * SPOTS, i = Math.floor(n), f = n - i, from = HIGH[i % 6], to = HIGH[(i + 1) % 6], y = from + (to - from) * ramp(f, 0.55, 1), r = radius(y) * BIG, away = Math.sin(ramp(f, 0.55, 1) * Math.PI) * 0.025
    const tool = (id: number, span: readonly [number, number], lift: number, lean: number, rest: [number, number, number]) => {
      const on = present(t, span[0], span[1], 0.014); if (on <= 0) { rig.aim(id, rest[0], rest[1], rest[2], 0.95, 0.012, 0.3, 0, 0, 1); return on }
      const rr = r + 0.001 + lift + (1 - on) * 0.22, ca = Math.cos(FRONT), sa = Math.sin(FRONT); rig.aim(id, sa * rr, TOP + y * BIG + (1 - on) * 0.12, ca * rr, sa * 0.8 + 0.35, lean, ca * 0.8, 1, 0, -0.4); return on
    }
    tool(2, DRAW, away, 0.55, [-0.3, TOP - 0.041, 0.25]); tool(3, CUT, away * 0.6 + 0.0015 * Math.abs(Math.sin(s * 19)), 0.75, [-0.18, TOP - 0.036, 0.27])
    const hold = Math.max(tool(4, WIRE, away, 0.6, [-0.05, TOP - 0.044, 0.28]), 0); if (hold <= 0) tool(4, SET, away + 0.004, 0.6, [-0.05, TOP - 0.044, 0.28])
    tool(5, RUB, 0.001, 0.5, [0.1, TOP - 0.04, 0.28])
    // each gem travels in the tweezers until it is pressed home
    if (present(t, SET[0], SET[1], 0.004) >= 1 && f > 0.55) { const rr = r + 0.004 + away; rig.aim(6, Math.sin(FRONT) * rr, TOP + y * BIG, Math.cos(FRONT) * rr, Math.sin(FRONT), 0, Math.cos(FRONT), 0, 1, 0) } else rig.hide(6)
  }
  root.scale.setScalar(1.22)
  return live('making-gold', kit, { root, pose, cues })
}
