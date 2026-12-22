/**
 * Splitting the rock. The boulder is two halves from the start, sharing every point along the crack, so before it opens there is
 * nothing to see. The holes are already in the mesh too, closed; the shader opens each half-round as the drill goes down.
 */
import * as THREE from 'three'
import type { LiveMaker } from '../engine/live'
import { Bag, type Chip, chips, chisel, dust, hammer, heap, IRON, type Puff, Rig, rigid, ROPE, STEEL, turned, box } from './kitbag'
import { clamp, hash, live, mesh, ramp, span, stone, swing } from './core'
import { SCRIPT } from './words'

const HOLES = [-0.4, -0.24, -0.08, 0.08, 0.24, 0.4], R = 0.024, DEEP = 0.1, TURN = 0.5, CU = Math.cos(TURN), SU = Math.sin(TURN)
/** Rock frame (u across the crack, y up, w along it) to the platform. The left half's new face is turned towards the visitor. */
const X = (u: number, w: number) => u * CU - w * SU, Z = (u: number, w: number) => u * SU + w * CU
const noise = (x: number, y: number, z: number) => { let v = 0, a = 1, f = 1; for (let o = 0; o < 4; o++) { v += a * Math.sin(x * f * 2.1 + 1.3 * o + 1.7 * Math.sin(y * f * 1.7 + o)) * Math.sin(y * f * 1.9 + 2.1 * o + 1.5 * Math.sin(z * f * 1.6 + 2 * o)) * Math.sin(z * f * 2.3 + 0.7 * o + 1.1 * Math.sin(x * f * 1.3 + 3 * o)); a *= 0.5; f *= 2.13 } return v }
/** The outside of the whole boulder: a and b and c run -1 to 1 over a cube, softened and weathered. */
function skin(a: number, b: number, c: number): [number, number, number] {
  const k = 0.42, l = Math.sqrt(1 - (b * b) / 2 - (c * c) / 2 + (b * b * c * c) / 3), m = Math.sqrt(1 - (c * c) / 2 - (a * a) / 2 + (c * c * a * a) / 3), n = Math.sqrt(1 - (a * a) / 2 - (b * b) / 2 + (a * a * b * b) / 3)
  let x = a * (1 - k + k * l), y = b * (1 - k + k * m), z = c * (1 - k + k * n); const d = 1 + 0.075 * noise(x * 1.6 + 3, y * 1.4, z * 1.5 + 1) + 0.03 * Math.abs(noise(x * 4.1, y * 4.7 + 2, z * 4.3)) + 0.05 * Math.sin(y * 7 + x * 1.2)*0.35
  x *= d * (1 + 0.06 * Math.sin(z * 2 + 1)); y *= 1 + (d - 1) * 0.7; z *= d
  return [x * 1.02, Math.max(-0.002, 0.27 + y * (0.36 + 0.03 * x) - 0.1 * z * clamp(y + 0.5)), z * 0.6]
}
const crackU = (y: number, w: number) => 0.06 + 0.02 * noise(y * 3 + 5, w * 2.6, 2) * clamp((0.6 - y) * 4) + 0.006 * noise(y * 13, w * 11, 4) * clamp((0.58 - y) * 6)

export function boulder() {
  const cols: number[] = []; { const e = (w: number) => w / 0.5; let last = -1; for (const h of HOLES) { const a = e(h - R), n = 4; for (let i = 0; i < n; i++) cols.push(last + ((a - last) * i) / n); for (let i = 0; i < 8; i++) cols.push(a + ((e(h + R) - a) * i) / 8); last = e(h + R) } for (let i = 0; i <= 6; i++) cols.push(last + ((1 - last) * i) / 6) }
  const NR = 26, NA = 26, rows = [...Array(NR + 1)].map((_, i) => -1 + 2 * Math.pow(i / NR, 0.8)), P: number[] = [], K: number[] = [], H: number[] = [], S: number[] = [], I: number[] = [], topY: number[] = []
  const start = new Map<string, number>(), from = (b: number, c: number) => { const k = b + ',' + c; let a = start.get(k); if (a === undefined) { a = 0.06; for (let i = 0; i < 7; i++) { const p = skin(a, b, c); a += (crackU(p[1], p[2]) - p[0]) * 0.8 } start.set(k, a) } return a }
  const seam = (b: number, c: number) => skin(from(b, c), b, c)
  // hole spacing is meant in metres on the finished top: read off where the columns really land
  const grid = (nu: number, nv: number, f: (i: number, j: number) => { p: number[]; fresh: number; d: number; path: number; rec: number; dw: number; hole: number; dep: number }, side: number, flip: boolean) => { const o = P.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const v = f(i, j); P.push(...v.p); K.push(v.fresh, v.d, v.path, side); H.push(v.rec, v.dw, v.hole, v.dep); S.push(side) } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; if (flip) I.push(a, c, b, b, c, d); else I.push(a, b, c, b, d, c) } }
  const wTop = cols.map((c) => seam(1, c)), hole = (w: number) => { for (let h = 0; h < HOLES.length; h++) if (Math.abs(w - HOLES[h]) <= R * 1.0001) return h; return -1 }
  // nudge the columns so that each hole is round in metres
  for (let i = 0; i < cols.length; i++) { const scale = wTop[i][2] / (cols[i] || 1e-9); if (Math.abs(cols[i]) < 0.98) cols[i] = clamp((cols[i] * 0.5) / Math.max(0.3, scale), -0.985, 0.985) }
  for (const h of HOLES) { let k = 0; cols.forEach((c, i) => { if (Math.abs(seam(1, c)[2] - h) < Math.abs(seam(1, cols[k])[2] - h)) k = i }); topY.push(seam(1, cols[k])[1]) }
  const rec = (w: number) => { const h = hole(w); if (h < 0) return [0, 0, 0]; const d = w - HOLES[h]; return [Math.sqrt(Math.max(0, R * R - d * d)), d, h] }
  const NC = cols.length - 1, plain = { rec: 0, dw: 0, hole: 0, dep: 1 }
  for (const side of [-1, 1]) {
    const A = (i: number) => { const k = i / NA; return Math.pow(k, 1.6) }, at = (i: number, b: number, c: number) => { const k = A(i), a0 = from(b, c), p = skin(a0 + (side - a0) * k, b, c), s = seam(b, c); return { p, d: Math.abs(p[0] - s[0]) } }
    const path = (b: number, c: number) => { const s = seam(b, c); return b > 0.999 ? Math.abs(s[2]) : Math.abs(seam(1, Math.sign(c) || 1)[2]) + (seam(1, Math.sign(c) || 1)[1] - s[1]) }
    grid(NA, NC, (i, j) => { const q = at(i, 1, cols[j]), r = i === 0 ? rec(q.p[2]) : [0, 0, 0]; return { p: q.p, fresh: 0, d: q.d, path: path(1, cols[j]), rec: r[0], dw: r[1], hole: r[2], dep: 0 } }, side, side > 0)
    grid(NA, NC, (i, j) => { const q = at(i, -1, cols[j]); return { p: q.p, fresh: 0, d: 1, path: 9, ...plain } }, side, side < 0)
    for (const c of [1, -1]) grid(NA, NR, (i, j) => { const q = at(i, rows[j], c); return { p: q.p, fresh: 0, d: q.d, path: path(rows[j], c), ...plain } }, side, side * c < 0)
    grid(NC, NR, (i, j) => ({ p: skin(side, rows[j], cols[i]), fresh: 0, d: 1, path: 9, ...plain }), side, side > 0)
    // the new face, stretched between the four edges of the crack
    const E = (b: number, c: number) => seam(b, c), mix = (a: number, b: number, k: number) => a + (b - a) * k
    grid(NC, NR, (i, j) => { const c = cols[i], b = rows[j], s = (c + 1) / 2, t = (b + 1) / 2, L = E(b, -1), Q = E(b, 1), B = E(-1, c), T = E(1, c), c0 = E(-1, -1), c1 = E(-1, 1), c2 = E(1, -1), c3 = E(1, 1), v = [1, 2].map((e) => mix(L[e], Q[e], s) + mix(B[e], T[e], t) - mix(mix(c0[e], c1[e], s), mix(c2[e], c3[e], s), t)), r = rec(v[1]), dep = T[1] - v[0]; return { p: [crackU(v[0], v[1]), v[0], v[1]], fresh: 1, d: 0, path: 0, rec: r[0], dw: r[1], hole: r[2], dep } }, side, side < 0)
  }
  const g = new THREE.BufferGeometry(), n = P.length / 3, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = X(P[i * 3], P[i * 3 + 2]); pos[i * 3 + 1] = P[i * 3 + 1]; pos[i * 3 + 2] = Z(P[i * 3], P[i * 3 + 2]) }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(I)
  // normals: joined across everything outside, whichever half it belongs to, so the closed crack does not show in the light
  const N = new Float32Array(n * 3), key = new Map<string, number>(), id = new Int32Array(n), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
  for (let i = 0; i < n; i++) { const k = `${K[i * 4] ? S[i] * 2 : 0},${Math.round(pos[i * 3] * 5e3)},${Math.round(pos[i * 3 + 1] * 5e3)},${Math.round(pos[i * 3 + 2] * 5e3)}`; let v = key.get(k); if (v === undefined) key.set(k, (v = i)); id[i] = v }
  for (let t = 0; t < I.length; t += 3) { a.fromArray(pos, I[t] * 3); b.fromArray(pos, I[t + 1] * 3); c.fromArray(pos, I[t + 2] * 3); b.sub(a); c.sub(a); b.cross(c); for (let e = 0; e < 3; e++) { const v = id[I[t + e]] * 3; N[v] += b.x; N[v + 1] += b.y; N[v + 2] += b.z } }
  for (let i = 0; i < n; i++) { const v = id[i] * 3, l = Math.hypot(N[v], N[v + 1], N[v + 2]) || 1; a.set(N[v] / l, N[v + 1] / l, N[v + 2] / l); if (i !== id[i]) a.toArray(N, i * 3) } for (let i = 0; i < n; i++) if (i === id[i]) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; N[i * 3] /= l; N[i * 3 + 1] /= l; N[i * 3 + 2] /= l }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 4)); g.setAttribute('aH', new THREE.Float32BufferAttribute(H, 4))
  return { g, topY }
}

const T = SCRIPT['making-quarry'].seconds, DRILL = [0.145, 0.372] as const, HIT = [0.51, 0.695] as const, PER = 7, ROUNDS = 3, OPEN = 0.805
export const make: LiveMaker = async (_s, kit) => {
  const { g, topY } = boulder(), root = new THREE.Group(), deep = { value: [0, 0, 0, 0, 0, 0] }, half = { value: [new THREE.Matrix4(), new THREE.Matrix4()] }, line = { value: 0 }, run = { value: 0 }, clock = { value: 0 }, grow = { value: 0 }, n = HOLES.length
  const mat = stone(kit, { color: '#ffffff', head: 'in vec4 aK;in vec4 aH;uniform float uDeep[6];uniform mat4 uHalf[2];', uniforms: { uDeep: deep, uHalf: half, uLine: line, uCrack: run },
    bend: `float o=uDeep[int(aH.z+.5)]*step(1e-5,aH.x)*smoothstep(uDeep[int(aH.z+.5)]+.004,uDeep[int(aH.z+.5)]-.002,aH.w);o=o>0.?1.:0.;vec3 U=vec3(${CU.toFixed(5)},0.,${SU.toFixed(5)}),W=vec3(${(-SU).toFixed(5)},0.,${CU.toFixed(5)});
p+=U*aH.x*o*aK.w;if(aK.x>.5&&o>.5)n=normalize(-U*aK.w*aH.x/${R}-W*aH.y/${R});kO=p;kN=n;vC=vec3(1.,1.,1.);
if(aK.x>.5)vC=vec3(mix(.6,1.,smoothstep(0.,.25,p.y))*mix(1.,.55,o),1.,.2);else vC=vec3(mix(.30,1.,smoothstep(-.02,.2,p.y)),1.,1.);
kV=vec4(aK.x,aK.y,aK.z,o);mat4 M=uHalf[aK.w>0.?1:0];p=(M*vec4(p,1.)).xyz;n=mat3(M)*n;`,
    paintHead: 'uniform float uLine;uniform float uCrack;',
    paint: `vec4 a1=rk(vP*.62,vO,1.),a2=rk(vP*2.1+.3,vO,1.);float big=n3(vP*2.3+4.),mid=n3(vP*7.);
vec3 old=mix(vec3(dot(a1.rgb,vec3(.3,.55,.15))),a1.rgb,.62)*(.42+.75*a2.a)*mix(vec3(1.05,.93,.82),vec3(.84,.86,.83),smoothstep(.35,.7,big));old=mix(old,vec3(.27,.22,.16),smoothstep(.55,.95,vO.y)*.45*mid);old=mix(old,vec3(.15,.165,.105),smoothstep(.60,.74,n3(vP*5.+9.)*.6+n3(vP*19.)*.4)*.5);
vec4 b1=rk(vP*.9+.4,vO,8.),b2=rk(vP*2.6,vO,2.);float bed=.5+.5*sin(vP.y*46.+n3(vP*6.)*5.);vec3 nu=mix(vec3(.56,.36,.23),vec3(.66,.49,.34),bed*.5+.3*big)*(.70+.55*b2.a)*(.80+.4*b1.a);
A=mix(old,nu,vK.x);vec3 d=mix(rn(vP*.62,vO,1.)*1.0+rn(vP*2.1+.3,vO,1.)*.5,rn(vP*.9+.4,vO,8.)*.9+rn(vP*2.6,vO,2.)*.5,vK.x);N=normalize(N+d);kP=0.;
if(vK.w>.5&&vK.x>.5)A*=.8;
if(vK.x<.5){float w=dot(vP,vec3(${(-SU).toFixed(5)},0.,${CU.toFixed(5)}));float ink=(1.-smoothstep(.0045,.0085,vK.y+.003*n3(vP*160.)))*step(w,uLine)*step(.55,vO.y);A=mix(A,vec3(.34,.035,.018),ink*.85*(.45+.7*n3(vP*210.)));
float go=smoothstep(uCrack,uCrack-.05,vK.z)*step(.001,uCrack);float ck=(1.-smoothstep(.0012,.0045,vK.y))*go;A*=1.-.93*ck;kC.r*=1.-.8*ck;
float h=1.-smoothstep(.02,.05,vK.y);A=mix(A,nu*1.3,h*vK.w*0.);}` })
  root.add(mesh(g, mat, 2))

  /* tools: 0 1 string, 2 drill, 3 hammer, 4-9 wedges, 10-15 feathers, 16 crowbar, 17 loose stones it stands on */
  const bag = new Bag(), rig = new Rig(18), Kd = 1.15
  for (const s of [0, 1]) bag.add(new THREE.CylinderGeometry(0.0035, 0.0035, 0.72, 5).rotateZ(Math.PI / 2), { color: '#7d1a10', kind: 3 }, s, [0.36, 0, 0])
  chisel(bag, 'drill', 2, Kd); hammer(bag, 'sledge', 3, 1.05)
  for (let i = 0; i < n; i++) {
    bag.add(turned([[0.005, -0.085], [0.0145, 0.04], [0.0145, 0.04], [0.019, 0.045], [0.019, 0.062], [0.015, 0.068], [0, 0.068]], 10), STEEL, 4 + i)
    for (const s of [1, -1]) { bag.add(box(0.0075, 0.11, 0.03, 0.002), IRON, 10 + i, [s * 0.0165, -0.045, 0]); bag.add(box(0.028, 0.007, 0.032, 0.002), IRON, 10 + i, [s * 0.031, 0.013, 0], [0, 0, s * 0.35]) }
  }
  bag.add(turned([[0.003, 0], [0.011, 0.04], [0.012, 0.09], [0.012, 1.0], [0.013, 1.08], [0.004, 1.12]], 8), IRON, 16)
  for (const [x, z, r] of [[-1.12, 0.32, 0.07], [-0.95, 0.52, 0.045], [1.22, 0.2, 0.06], [-0.3, 0.72, 0.03]]) bag.add(new THREE.IcosahedronGeometry(r, 0).scale(1.3, 0.6, 1), { color: '#6e5c49' }, 17, [x, 0.015, z])
  void ROPE
  root.add(rigid(kit, bag, rig)); const shadeA = kit.contact(1.05, 0.78); shadeA.rotation.y = -TURN; root.add(shadeA)

  const list: Chip[] = [], puffs: Puff[] = [], cues: [number, string][] = [], few = kit.tier === 'low' ? 0.5 : 1, hx = HOLES.map((w) => X(crackU(0.6, w), w)), hz = HOLES.map((w) => Z(crackU(0.6, w), w))
  for (let i = 0; i < n * PER; i++) { const h = Math.floor(i / PER), at = (DRILL[0] + ((DRILL[1] - DRILL[0]) * (i + 1)) / (n * PER)) * T; cues.push([at / T, 'chisel']); puffs.push({ x: hx[h], y: topY[h] + 0.01, z: hz[h], at, life: 0.9, r: 0.075, vx: (hash(i) - 0.5) * 0.1, vy: 0.06, vz: 0.05, k: 0.3 })
    for (let c = 0; c < 9 * few; c++) { const q = hash(c + i * 31), a = q * 6.28, sp = 0.12 + 0.35 * hash(c * 3 + i), over = sp > 0.42; list.push({ x: hx[h], y: topY[h] + 0.005, z: hz[h], at: at + 0.01 * q, vx: Math.cos(a) * sp * (over ? 2.6 : 0.55), vy: 0.5 + 0.7 * hash(c + i * 7), vz: Math.sin(a) * sp * (over ? 2.6 : 0.55), size: 0.0035 + 0.005 * hash(c * 5 + i), rest: over ? 0.004 : topY[h] - 0.004 }) } }
  for (let i = 0; i < n * ROUNDS; i++) { const h = i % n, at = HIT[0] + ((HIT[1] - HIT[0]) * (i + 1)) / (n * ROUNDS); cues.push([at, 'chisel']); puffs.push({ x: hx[h], y: topY[h] + 0.02, z: hz[h], at: at * T, life: 0.7, r: 0.05, vx: 0, vy: 0.05, vz: 0, k: 0.2 }) }
  cues.push([0.715, 'split'], [OPEN + 0.02, 'split'])
  for (let i = 0; i < 46; i++) { const w = (hash(i) - 0.5) * 1.05, y = 0.05 + 0.5 * hash(i + 9), u = crackU(y, w) + 0.02, low = i % 2; puffs.push({ x: X(u + (low ? 0.5 * hash(i + 3) : 0), w), y: low ? 0.05 : y, z: Z(u, w), at: (low ? OPEN + 0.045 : OPEN) * T + hash(i + 5) * 0.5, life: 2 + 1.8 * hash(i + 7), r: 0.24 + 0.2 * hash(i + 1), vx: (hash(i + 2) - 0.3) * 0.35, vy: low ? 0.05 : -0.06, vz: 0.12 + 0.25 * hash(i + 4), k: 0.3 }) }
  for (let i = 0; i < 520 * few; i++) { const w = (hash(i + 0.2) - 0.5) * 1.1, y = 0.03 + 0.55 * hash(i + 11), u = crackU(y, w) + 0.012, r = hash(i + 21), b = i % 23 === 0 ? 3 : 1; list.push({ x: X(u, w), y, z: Z(u, w), at: (OPEN + 0.012 * r) * T + (0.6 - y) * 0.15, vx: X((hash(i + 41) - 0.2) * 0.5, 0) + (hash(i + 6) - 0.5) * 0.2, vy: 0.1 + 0.6 * hash(i + 51), vz: 0.15 + 0.75 * hash(i + 31) * Math.sign(w + 0.12), size: (0.006 + 0.012 * r * r) * b }) }
  cues.sort((a, b) => a[0] - b[0])
  root.add(chips(kit, list, '#c08a5e', clock), dust(mat, puffs, '#cfa580', clock), heap(kit, 0.02, 0.95, (a, k) => 0.026 * (1 - k) * (0.7 + 0.5 * Math.sin(a * 2 + 1)), '#a58462', grow))

  const pivot = new THREE.Matrix4(), back = new THREE.Matrix4(), spin = new THREE.Matrix4(), axis = new THREE.Vector3(-SU, 0, CU)
  function pose(t: number, s: number) {
    clock.value = s; grow.value = ramp(t, OPEN, OPEN + 0.05)
    // the string: stretched, lifted in the middle, let go
    { const on = t < 0.128, y = Math.max(topY[0], topY[5]) + 0.006, pull = 0.09 * ramp(t, 0.045, 0.072) * (t < 0.076 ? 1 : 0) + (t >= 0.076 && t < 0.11 ? 0.03 * Math.exp(-(t - 0.076) * T * 3.2) * Math.sin((t - 0.076) * T * 42) : 0), lift = (1 - ramp(t, 0.008, 0.032)) * 0.5 + ramp(t, 0.108, 0.128) * 0.6; line.value = t < 0.076 ? -1 : 1
      for (const e of [0, 1]) if (!on) rig.hide(e); else { const w = e ? 0.72 : -0.72, a = Math.atan2(pull, 0.72); rig.aim(e, X(crackU(0.6, 0), w), y + lift, Z(crackU(0.6, 0), w), 0, 1, 0, -SU * -Math.sign(w), 0, CU * -Math.sign(w)); rig.m[e].multiply(spin.makeRotationZ(a)) } }
    // drilling
    const v = span(t, DRILL[0], DRILL[1]) * n * PER, b = Math.min(n * PER - 1, Math.floor(v)), k = Math.min(1, v - b), h = Math.floor(b / PER), done = t >= DRILL[1]
    for (let i = 0; i < n; i++) { const q = clamp((v - i * PER) / PER, 0, 1), f = Math.floor(q * PER) / PER; deep.value[i] = f * DEEP }
    const strike = span(t, HIT[0], HIT[1]) * n * ROUNDS, sb = Math.min(n * ROUNDS - 1, Math.floor(strike)), sk = Math.min(1, strike - sb), sh = sb % n
    const come = ramp(t, DRILL[0] - 0.012, DRILL[0]), gone = ramp(t, DRILL[1], DRILL[1] + 0.012)
    if (come > 0 && gone < 1) { const near = b % PER === 0 && b ? ramp(k, 0, 0.45) : 1, x = hx[Math.max(0, h - 1)] + (hx[h] - hx[Math.max(0, h - 1)]) * near, z = hz[Math.max(0, h - 1)] + (hz[h] - hz[Math.max(0, h - 1)]) * near, y = topY[h] - deep.value[h] * (near < 1 ? 0 : 1) + Math.sin(near * Math.PI) * 0.05 + (1 - come + gone) * 0.5, a = b * 0.9 + ramp(k, 0.1, 0.4) * 0.9; rig.aim(2, x, y, z, 0.02, 1, 0.02, Math.cos(a), 0, Math.sin(a)) } else rig.aim(2, -1.12, 0.014, 0.92, 0.9, 0.02, 0.5, 0, 1, 0)
    const hs = ramp(t, HIT[0] - 0.012, HIT[0]), he = ramp(t, HIT[1], HIT[1] + 0.012), L = 0.25 * Kd
    if (come > 0 && gone < 1) rig.strike(3, hx[h] + 0.02 * 0, topY[h] - deep.value[h] + L + (1 - come + gone) * 0.5, hz[h], 0.02, 1, 0.02, 0.62, 0, 0.78, Math.max(swing(k), 1 - come, gone), 0.44, 1.1)
    else if (hs > 0 && he < 1) { const p0 = Math.max(0, sb - 1) % n, m = ramp(sk, 0, 0.55), sink = 0.012 * Math.floor(sb / n); rig.strike(3, hx[p0] + (hx[sh] - hx[p0]) * m, topY[sh] + 0.103 - sink + (1 - hs + he) * 0.4, hz[p0] + (hz[sh] - hz[p0]) * m, 0, 1, 0, 0.62, 0, 0.78, Math.max(swing(sk), 1 - hs, he), 0.44, 0.9) }
    else rig.aim(3, -0.72, 0.034, 1.16, 0.4, 0.04, 0.9, 0.9, -0.05, -0.4)
    // wedges and feathers, and where they fall when the rock lets go of them
    for (let i = 0; i < n; i++) {
      const a0 = 0.385 + i * 0.0165, on = ramp(t, a0, a0 + 0.02), hits = done ? Math.floor(clamp((strike - i - 1) / n + 1, 0, ROUNDS)) : 0, drop = Math.max(0, (t - OPEN - 0.004 - i * 0.0012) * T), fall = Math.min(topY[i] - 0.03, 4.9 * drop * drop), side = i % 2 ? 1 : -1, down = fall / (topY[i] - 0.03), y = topY[i] + (1 - on) * 0.35, w = HOLES[i] * (1 + 0.25 * down), u = crackU(0.6, HOLES[i]) + 0.16 * down
      if (on <= 0) { const lx = 0.98 + (i % 3) * 0.075, lz = 0.86 - Math.floor(i / 3) * 0.13; rig.aim(4 + i, lx, 0.016, lz, 0.3, 0.03, 0.9, 0, 1, 0); rig.aim(10 + i, lx + 0.02, 0.022, lz + 0.22 - 0.0, 0.9, 0.03, 0.3, 0, 1, 0); continue }
      const tilt = down * 1.5 * side
      for (const part of [10 + i, 4 + i]) { const wedge = part < 10, late = wedge ? ramp(t, a0 + 0.008, a0 + 0.028) : on; rig.at(part, X(u + (wedge ? 0.03 : 0) * down, w), y - fall + (wedge ? (1 - late) * 0.25 + 0.035 - 0.012 * hits * (1 - down) - 0.02 * down : 0.002), Z(u, w), tilt * 0.6, -TURN, tilt) }
    }
    run.value = 1.9 * ramp(t, 0.708, 0.775)
    // the halves
    const o = ramp(t, 0.708, 0.78) * 0.004 + 0.27 * ramp(t, OPEN, OPEN + 0.055) + 0.05 * ramp(t, OPEN + 0.05, OPEN + 0.1), q = (t - OPEN - 0.045) * T, lean = 0.075 * ramp(t, OPEN - 0.004, OPEN + 0.03) - (q > 0 ? 0.05 * (1 - Math.exp(-q * 3) * Math.cos(q * 13)) : 0)
    pivot.makeTranslation(X(0.95 + o, 0), 0, Z(0.95 + o, 0)); back.makeTranslation(-X(0.95, 0), 0, -Z(0.95, 0)); half.value[1].copy(pivot).multiply(spin.makeRotationAxis(axis, -lean)).multiply(back)
    const l2 = 0.012 * ramp(t, OPEN, OPEN + 0.04); pivot.makeTranslation(X(-0.9 - l2, 0), 0, Z(-0.9 - l2, 0)); back.makeTranslation(X(0.9, 0), 0, Z(0.9, 0)); half.value[0].copy(pivot).multiply(spin.makeRotationAxis(axis, l2 * 0.6)).multiply(back)
    // the bar: set in the gap behind, leaned on, laid by
    { const on = ramp(t, 0.782, 0.8) * (1 - ramp(t, 0.875, 0.905)), push = ramp(t, OPEN - 0.003, OPEN + 0.045); if (on > 0.001) { const u = crackU(0.55, 0.5) + 0.04 * push, w = -0.5; rig.aim(16, X(u, w), 0.42 + (1 - on) * 0.6, Z(u, w), X(-0.55 * push - 0.1, -0.3), 0.9 - 0.2 * push, Z(-0.55 * push - 0.1, -0.3), 1, 0, 0) } else rig.aim(16, -0.62, 0.015, 1.36, 1, 0.001, -0.12, 0, 1, 0) }
    rig.at(17, 0, 0, 0)
    shadeA.scale.x = 1.05 + 0.6 * o
  }
  return live('making-quarry', kit, { root, pose, cues })
}
