/**
 * Block to figure. One mesh from first to last: scripts/making/figure.mjs worked out where every point of a scanned sculpture lay on
 * the block, on the first big planes, on the furrowed surface left by the point and on the skin left by the claw. The shader moves each
 * point inward as the tool passes over it, band by band from the top; the same function places the tools, so they are always at the edge of the work.
 */
import * as THREE from 'three'
import type { LiveMaker } from '../engine/live'
import { chips, chisel, CHISEL, type Chip, dust, hammer, heap, type Puff, Bag, box, Rig, rigid, turned, TEAK, PALEWOOD } from './kitbag'
import { clamp, hash, lerp, live, mesh, ramp, span, stone, swing } from './core'
import { SCRIPT } from './words'
import { texture } from '../engine/texture'
import DATA from '../../../public/making/figure.json'

const [BX, BY, BZ] = DATA.block, [FW, FH] = DATA.grid
/** The passes: when, how many bands, how many blows, which surface they leave. */
interface Pass { a: number; b: number; bands: number; blows: number; soft: number }
export const PASSES: Pass[] = [
  { a: 0.125, b: 0.325, bands: 6, blows: 34, soft: 0.028 },
  { a: 0.335, b: 0.515, bands: 8, blows: 46, soft: 0.02 },
  { a: 0.525, b: 0.675, bands: 8, blows: 48, soft: 0.02 },
  { a: 0.685, b: 0.825, bands: 9, blows: 48, soft: 0.02 },
  { a: 0.835, b: 0.945, bands: 7, blows: 0, soft: 0.03 },
]
const f = (n: number) => n.toFixed(4)
/** How far along its pass a point lies: bands from the top, worked left to right and back. */
const ORDER = `float ord(vec3 q,float B){float v=(${f(BY)}-q.y)/${f(BY)}*B+.22*sin(q.x*9.+q.z*7.)+.10*sin(q.x*31.+q.y*17.);v=clamp(v,0.,B-.001);float b=floor(v),x=clamp(q.x/${f(BX * 2)}+.5,0.,1.);if(mod(b,2.)>.5)x=1.-x;return (b+x*.94+.03)/B;}`
const place = (pass: Pass, k: number, out: { x: number; y: number }) => { const v = Math.min(pass.bands - 1e-4, clamp(k) * pass.bands), b = Math.floor(v); let x = clamp((v - b - 0.03) / 0.94); if (b % 2) x = 1 - x; out.x = (x - 0.5) * 2 * BX; out.y = BY * (1 - (b + 0.5) / pass.bands); return out }

export const make: LiveMaker = async (_s, kit) => {
  const [g0, draw] = await Promise.all([kit.load('/making/figure.glb'), texture('/making/figure-drawing.webp')])
  let src!: THREE.Mesh; g0.traverse((o) => { if ((o as THREE.Mesh).isMesh) src = o as THREE.Mesh })
  const geo = src.geometry, map = (src.material as THREE.MeshStandardMaterial).map!; map.anisotropy = 4; draw.flipY = false; draw.needsUpdate = true; draw.anisotropy = 4;
  (src.material as THREE.Material).dispose()
  const root = new THREE.Group(), prog = { value: [0, 0, 0, 0, 0] }, drawn = { value: 0 }, wet = { value: 0 }, clock = { value: 0 }, grow = { value: 0 }
  const S = DATA.scale.toFixed(1)
  const mat = stone(kit, { map, polish: 0.1, uniforms: { uGo: prog, uDrawn: drawn, uWet: wet, uDraw: { value: draw } },
    head: `in vec4 _na;in vec4 _nb;in vec4 _sh;in vec4 _s0;in vec4 _s1;in vec4 _s2;in vec4 _s3;uniform float uGo[5];${ORDER}
vec3 oct(vec2 e){vec3 v=vec3(e,1.-abs(e.x)-abs(e.y));if(v.z<0.)v.xy=(1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.);return normalize(v);}
float cut(vec3 q,float B,float go,float s){return smoothstep(0.,s,go*(1.+s)-ord(q,B));}`,
    bend: `vec3 a=_s0.xyz*${S},b=_s1.xyz*${S},c=_s2.xyz*${S},d=_s3.xyz*${S},e=p;
${PASSES.map((q, i) => `float w${i}=cut(${['b', 'c', 'd', 'e', 'e'][i]},${q.bands}.,uGo[${i}],${f(q.soft)});`).join('')}
vec3 rough=a+oct(_na.xy)*(.004*sin(a.x*23.+a.y*17.)*sin(a.y*29.+a.z*21.)-.003);
p=mix(mix(mix(mix(rough,b,w0),c,w1),d,w2),e,w3);n=normalize(mix(mix(mix(mix(oct(_na.xy),oct(_na.zw),w0),oct(_nb.xy),w1),oct(_nb.zw),w2),n,w3));
vec3 fin=vC;vC=mix(mix(mix(vec3(1.),vec3(_sh.xy,1.),w0),vec3(_sh.zw,1.),w1),fin,max(w2*.6,w3));
kO=p;kN=n;kV=vec4(w0+w1+w2+w3,w4,max(max(4.*w0*(1.-w0),4.*w1*(1.-w1)),0.),0.);`,
    paintHead: `uniform float uDrawn;uniform float uWet;uniform sampler2D uDraw;`,
    paint: `float st=vK.x,f0=fwidth(st);vec3 scan=A;vec4 rc=rk(vP*1.15,vO,6.),rf=rk(vP*3.4+3.,vO,6.);
float lum=dot(rc.rgb,vec3(.3,.55,.15));vec3 pale=vec3(.60,.515,.41)*(.62+.75*rc.a)*(.86+.28*rf.a);
float c1=smoothstep(.0,.5,st),c2=smoothstep(1.,2.,st),c3=smoothstep(2.,3.,st),c4=smoothstep(3.,4.,st);
vec3 skin=mix(vec3(.50,.37,.255)*(.55+.9*rc.a),pale,.35);A=mix(skin,pale*1.08,c1);
vec3 flat3=normalize(cross(dFdx(vW),dFdy(vW)));if(dot(flat3,V)<0.)flat3=-flat3;N=normalize(mix(N,flat3,clamp(vK.z*1.6,0.,.9)));
float near=smoothstep(5.,1.5,dist);vec2 u=face2(vP,vO);vec3 g1=strokes(u,.019,.9,.085),g2=strokes(u,.0058,.5,.07);
float h=0.;
h+=(1.-c1)*(.0035*rf.a+.0025*n3(vP*26.));                       // the block's sawn and weathered face
h+=c1*(1.-c2)*(.010*abs(n3(vP*vec3(17.,11.,17.))-.5)+.004*rf.a);  // broken planes
h+=c2*(1.-c3)*(.003*n3(vP*34.)+.002*rf.a); // the point's furrows
h+=c3*(1.-c4)*(.0008*rf.a);            // the claw's teeth
h+=c4*(1.-vK.y)*.0007*n3(vP*60.);
N=bump(N,h*mix(.4,.8,near));N=dent(N,face3(g1.yz*.0036*c2*(1.-c3)+g2.yz*.00115*c3*(1.-c4),vO)*mix(.45,1.,near));
A*=1.+(c2*(1.-c3)*(g1.x-.4)*.22+c3*(1.-c4)*(g2.x-.4)*.24)*near;
// the drawing: a measured grid, then the figure, in red earth
float blk=1.-smoothstep(.05,.4,st);if(blk>0.){vec2 q=abs(vO.z)>.6?vec2(vP.x*sign(vO.z)/${f(BX * 2)}+.5,1.-vP.y/${f(BY)}):vec2(vP.z*sign(-vO.x)/${f(BZ * 2)}+.5,1.-vP.y/${f(BY)});float side=abs(vO.z)>.6?1.:0.,ok=step(abs(vO.y),.6);
vec4 d=texture(uDraw,vec2(q.x,q.y));float ln=side>.5?d.r:d.g;float go=smoothstep(0.,.05,uDrawn*1.35-.30-q.y);
vec2 gd=vec2(vP.x*side+vP.z*(1.-side),vP.y)/${f(BY / 9)};vec2 ga=abs(fract(gd+vec2(.5,0.))-.5)*${f(BY / 9)};float gr=1.-smoothstep(.0009,.0030,min(ga.x,ga.y));float gg=smoothstep(0.,.1,uDrawn*5.-q.y);
float brk=.55+.6*n3(vP*140.);A=mix(A,vec3(.30,.045,.020),clamp((smoothstep(.22,.7,ln)*go+gr*gg*.42)*brk,0.,.92)*blk*ok);}
A=mix(A,mix(vec3(dot(scan,vec3(.35,.5,.15))),scan,.55)*1.16+.035,c4*.9);A=mix(A,scan,vK.y);
kP=mix(0.,.52,vK.y);float w=uWet*vK.y*smoothstep(.35,.6,n3(vP*7.)+.25);A*=1.-.35*w;kP=mix(kP,.95,w*.8);kC.r=mix(kC.r,1.,.12*(1.-c4));` })
  const body = mesh(geo, mat, 2); body.scale.setScalar(1); geo.boundingSphere!.center.set(0, 0.8, 0); root.add(body)
  // a scan's quantised positions come with a matrix on the node; ours are written in plain halves (figure.mjs), so undo that in one place
  geo.setAttribute('position', scaled(geo.getAttribute('position'), DATA.scale))

  /* the surfaces' fronts, for the hands */
  const front = DATA.depth.map((d) => { const r = atob(d), a = new Float32Array(FW * FH); for (let i = 0; i < a.length; i++) { const v = r.charCodeAt(i); a[i] = v ? ((v - 1) / 254 - 0.5) * 2 * BZ : -9 } return a })
  const deep = (k: number, x: number, y: number) => { const c = clamp(x / (2 * BX) + 0.5, 0, 0.999) * FW, r = clamp(1 - y / BY, 0, 0.999) * FH, j = Math.floor(r); let i = Math.floor(c); const s = i < FW / 2 ? 1 : -1; for (let q = 0; q < FW / 2; q++) { const z = front[k][j * FW + i]; if (z > -8) return z; i += s } return 0 }

  const P0 = { x: 0, y: 0 }, hitAt = (pi: number, i: number, out: Float32Array) => { const q = PASSES[pi]; place(q, (i + 0.35) / q.blows, P0); let x = P0.x; const y = clamp(P0.y + (hash(i * 3.1 + pi * 17) - 0.5) * (BY / q.bands) * 0.7, 0.05, BY - 0.03)
    for (let e = 0; e < 14 && !seen(pi + 1, x, y); e++) x *= 0.9
    const z = deep(pi + 1, x, y), d = 0.05; out[0] = x; out[1] = y; out[2] = z; out[3] = clamp((deep(pi + 1, x - d, y) - deep(pi + 1, x + d, y)) / (2 * d), -1.1, 1.1); out[4] = clamp((deep(pi + 1, x, y - d) - deep(pi + 1, x, y + d)) / (2 * d), -0.8, 0.9); return out }
  const seen = (k: number, x: number, y: number) => front[k][Math.floor(clamp(1 - y / BY, 0, 0.999) * FH) * FW + Math.floor(clamp(x / (2 * BX) + 0.5, 0, 0.999) * FW)] > -8
  const track = PASSES.slice(0, 4).map((q, pi) => [...Array(q.blows + 1)].map((_, i) => hitAt(pi, i, new Float32Array(5))))

  /* chips, dust and the heap are struck off by the same blows */
  const T = SCRIPT['making-figure'].seconds, few = kit.tier === 'low' ? 0.45 : 1, list: Chip[] = [], puffs: Puff[] = [], cues: [number, string][] = []
  const mound = (a: number, k: number) => (0.06 + 0.03 * Math.sin(a * 3 + 1) + 0.022 * Math.sin(a * 5)) * Math.sin(Math.PI * Math.pow(k, 0.62)) * (0.75 + 0.35 * Math.cos(a))
  PASSES.slice(0, 4).forEach((q, pi) => { for (let i = 0; i < q.blows; i++) { const at = (q.a + ((q.b - q.a) * (i + 1)) / q.blows) * T, p = track[pi][i], n = Math.round([34, 20, 13, 8][pi] * few), size = [0.034, 0.018, 0.009, 0.0055][pi]
    if (i % (pi === 0 ? 1 : 2) === 0) cues.push([at / T, 'chisel'])
    for (let c = 0; c < n; c++) { const h = c * 7.7 + i * 131 + pi * 977, r = hash(h), r2 = hash(h + 1), r3 = hash(h + 2), a = (r - 0.5) * 2.4 + p[3] * 0.8, sp = 0.35 + 1.15 * r2 * r2, vx = Math.sin(a) * sp, vz = Math.cos(a) * sp * 0.8 + 0.12, big = c < 3 && pi < 2 ? 2.2 : 1
      const x = p[0] + (r - 0.5) * 0.14, z = p[2] + 0.015; const fall = Math.sqrt((2 * p[1]) / 9.81), ex = x + vx * fall, ez = z + vz * fall, rr = Math.hypot(ex / 1.0, ez / 0.72), k = clamp((rr - 0.62) / 0.85), rest = rr > 0.62 ? mound(Math.atan2(ex, ez), k) * clamp((at / T - 0.12) / 0.5) * 0.9 + 0.004 : 0.03
      list.push({ x, y: p[1] + (r3 - 0.5) * 0.1, z, at: at + r3 * 0.02, vx, vy: 0.3 + 1.3 * r3, vz, size: size * big * (0.45 + 0.9 * r2), rest }) }
    puffs.push({ x: p[0], y: p[1], z: p[2] + 0.04, at, life: 1.1 + 0.9 * hash(i), r: [0.2, 0.15, 0.12, 0.09][pi], vx: p[3] * 0.1 + (hash(i * 5) - 0.5) * 0.12, vy: -0.05, vz: 0.16, k: [0.34, 0.26, 0.24, 0.16][pi] }) } })
  const flakes = chips(kit, list, '#c9b48f', clock), fog = dust(mat, puffs, '#cdbb9c', clock), spall = heap(kit, 0.45, 1.42, mound, '#bda983', grow); spall.scale.set(1, 1, 0.92); root.add(flakes, fog, spall)

  /* tools: 0 brush, 1 punch, 2 sledge, 3 point, 4 hammer, 5 claw, 6 mallet, 7 flat, 8 mallet, 9 rubbing stone, 10 low bench of battens */
  const bag = new Bag(), rig = new Rig(11), K = 1.25
  bag.add(turned([[0, 0], [0.009, 0.012], [0.008, 0.045]], 10), { color: '#4a1a10' }, 0).add(turned([[0.0085, 0.045], [0.0075, 0.06], [0.006, 0.22], [0, 0.225]], 10), PALEWOOD, 0)
  chisel(bag, 'punch', 1, K * 1.15); hammer(bag, 'sledge', 2, K); chisel(bag, 'point', 3, K); hammer(bag, 'hammer', 4, K); chisel(bag, 'claw', 5, K); hammer(bag, 'mallet', 6, K); chisel(bag, 'flat', 7, K); hammer(bag, 'mallet', 8, K)
  bag.add(box(0.13, 0.045, 0.075, 0.012), { color: '#6d6a66', polish: 0.05 }, 9)
  for (const x of [-0.42, 0.42]) bag.add(box(0.1, 0.05, 0.86, 0.006), TEAK, 10, [x, 0.026, 0])
  const tools = rigid(kit, bag, rig); root.add(tools)
  const LIFT = 0.052; body.position.y = LIFT
  const shade = kit.contact(0.86, 0.66); root.add(shade)
  const pair = [[1, 2], [3, 4], [5, 6], [7, 8]], side = new THREE.Vector3(), up = new THREE.Vector3()
  const lay = [[-1.05, 0.98], [-0.82, 1.16], [-0.42, 1.28], [-0.18, 1.33], [0.24, 1.33], [0.46, 1.27], [0.85, 1.13], [1.06, 0.95]] // where each rests when its work is done

  function pose(t: number, s: number) {
    clock.value = s; grow.value = ramp(t, 0.13, 0.6); drawn.value = span(t, 0.01, 0.115); wet.value = ramp(t, 0.84, 0.88) * (1 - ramp(t, 0.945, 0.985)); shade.position.y = 0.004
    for (let i = 0; i < 5; i++) prog.value[i] = span(t, PASSES[i].a, PASSES[i].b)
    rig.at(10, 0, 0, 0)
    // the drawing hand
    if (t > 0.03 && t < 0.118) { const y = BY * (1 - clamp((drawn.value * 1.35 - 0.3) / 1)), x = Math.sin(s * 3.4) * BX * 0.45 * (0.5 + 0.5 * Math.sin(y * 3)) + Math.sin(s * 9) * 0.02; rig.aim(0, x, Math.min(BY - 0.02, y) + LIFT, BZ + 0.002, 0.45, 0.35, 0.85, 1, 0, 0) } else rig.aim(0, -1.24, 0.015, 0.7, 0.9, 0.02, 0.42, 0, 1, 0)
    for (let i = 0; i < 4; i++) {
      const q = PASSES[i], [c, h] = pair[i], L = CHISEL * (i ? K : K * 1.15)
      const come = ramp(t, q.a - 0.012, q.a), go = ramp(t, q.b, q.b + 0.012), on = come * (1 - go)
      if (on < 0.001) { for (let e = 0; e < 2; e++) { const [x, z] = lay[i * 2 + e], a = i * 1.7 + e * 0.9 + 0.4; const y = grow.value * mound(Math.atan2(x, z), 0.8) * 0.8 + 0.016; if (e) rig.aim(h, x, y + 0.028, z, Math.sin(a) * 0.98, 0.05, Math.cos(a) * 0.98, Math.cos(a), -0.06, -Math.sin(a)); else rig.aim(c, x, y, z, Math.cos(a), 0.03, Math.sin(a), 0, 1, 0) } continue }
      const v = span(t, q.a, q.b) * q.blows, b = Math.min(q.blows - 1, Math.floor(v)), k = Math.min(1, v - b), A = track[i][Math.max(0, b - 1)], B = track[i][b], m = ramp(k, 0.08, 0.6)
      const x = lerp(A[0], B[0], m), y = lerp(A[1], B[1], m) + LIFT, nx = lerp(A[3], B[3], m), ny = lerp(A[4], B[4], m), away = Math.sin(clamp(k / 0.65) * Math.PI) * 0.02 + (1 - on) * 0.35, z = lerp(A[2], B[2], m) + away, dir = Math.floor(((b + 0.35) / q.blows) * q.bands) % 2 ? 1 : -1
      up.set(nx * 0.7 + dir * 0.42, ny * 0.5 + 0.62, 0.92).normalize(); const hit = k > 0.94 ? (k - 0.94) / 0.06 : 0, sink = -0.006 * hit
      side.set(dir * 0.75 + 0.25, -0.25, 0.65)
      rig.aim(c, x + up.x * sink, y + up.y * sink, z + up.z * sink, up.x, up.y, up.z, 1, 0, -0.3)
      const l = L + 0.001 + sink; rig.strike(h, x + up.x * l, y + up.y * l, z + up.z * l, up.x, up.y, up.z, side.x, side.y, side.z, Math.max(swing(k), 1 - on), i === 0 ? 0.48 : 0.34, i === 0 ? 1.25 : 0.95)
    }
    // rubbing down: small circles along the same bands
    { const q = PASSES[4], on = ramp(t, q.a - 0.01, q.a) * (1 - ramp(t, q.b, q.b + 0.01)); if (on < 0.001) rig.at(9, 1.2, 0.03, 0.72, 0, 0.5, 0); else { place(q, span(t, q.a, q.b), P0); let x = P0.x * 0.8 + Math.sin(s * 11) * 0.035; const y = P0.y + Math.cos(s * 11) * 0.035; for (let e = 0; e < 14 && !seen(4, x, y); e++) x *= 0.88; const d = 0.06, nx = clamp((deep(4, x - d, y) - deep(4, x + d, y)) / (2 * d), -1.2, 1.2), ny = clamp((deep(4, x, y - d) - deep(4, x, y + d)) / (2 * d), -1, 1); up.set(nx, ny, 1).normalize(); const o = 0.03 + (1 - on) * 0.4; rig.aim(9, x + up.x * o, y + LIFT + up.y * o, deep(4, x, y) + up.z * o, up.x, up.y, up.z, 1, 0.2, 0) } }
  }
  return live('making-figure', kit, { root, pose, cues, dispose: () => { map.dispose(); draw.dispose() } })
}
function scaled(a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, k: number) { const o = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { o[i * 3] = a.getX(i) * k; o[i * 3 + 1] = a.getY(i) * k; o[i * 3 + 2] = a.getZ(i) * k } return new THREE.BufferAttribute(o, 3) }
