import * as THREE from 'three'
import { clamp, noise, Stage, still, stone } from '../kit'
import { border, copies, empty, MOST, outline, REACH, snap, STONES, under, type Bit, type Design, type Ground, type P, type Shape, type Stone } from './design'

const VS = 'attribute vec4 aS; attribute vec2 aL; varying vec3 vW; varying vec3 vN; varying vec4 vS; varying vec2 vL; void main(){ vS = aS; vL = aL; vN = normal; vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }'
/** Every stone is painted here from noise: nothing is photographed but the sky and the white marble's grain. */
const STONE = `
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); return mix(mix(h1(i), h1(i + vec2(1,0)), f.x), mix(h1(i + vec2(0,1)), h1(i + vec2(1,1)), f.x), f.y); }
float fb(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a*vn(p); p = mat2(.8,.6,-.6,.8)*p*2.03 + 7.1; a *= .5; } return s; }
// a warp and a vein: thin where two slow noises cross
float vein(vec2 p, float w){ float q = abs(fb(p) - .48); return 1. - smoothstep(0., w, q); }
vec3 cut(float id, vec2 p, vec2 l, float r, vec3 V, sampler2D marble){ vec3 o = vec3(0.);
  if (id < .5) { float b = fb(vec2(l.x*2.2 + r*9., l.y*1.4)), g = fb(p*9.); vec3 c = mix(vec3(.30,.022,.008), vec3(.72,.115,.022), smoothstep(.25,.72,b)); o = mix(c, vec3(.86,.30,.09), smoothstep(.62,.8,g)*.4)*(.72 + .55*l.x); }
  else if (id < 1.5) { float c = fb(p*7. + 3.), g = fb(p*24.); vec3 k = mix(vec3(.010,.022,.16), vec3(.022,.065,.36), smoothstep(.3,.7,c)); k = mix(k, vec3(.30,.36,.52), smoothstep(.60,.80,fb(p*5. + 20.))*.55*g*1.6); vec2 s = p*85.; float d = h1(floor(s)); o = mix(k, vec3(.85,.60,.20), step(.972, d)*smoothstep(.5,.15,length(fract(s) - .5))); }
  else if (id < 2.5) { float c = fb(p*4.), g = fb(p*15. + c*3.); vec3 k = mix(vec3(.060,.17,.085), vec3(.27,.44,.25), smoothstep(.25,.75,c*.6 + g*.4)); o = mix(k, vec3(.50,.62,.45), vein(p*3. + 5., .035)*.35); }
  else if (id < 3.5) { float c = fb(p*6.); o = vec3(.0065,.0065,.0075)*(.8 + c) + vec3(.10)*vein(p*2.2 + 9., .012)*.35; }
  else if (id < 4.5) { float a = fb(p*5.)*5. + dot(V.xz, vec2(2.2, 3.1)) + r*6. + fb(p*22.)*1.2; vec3 k = .5 + .5*cos(a + vec3(0.,1.7,3.6)); o = mix(vec3(.66,.62,.56), vec3(.45,.40,.38) + k*vec3(.42,.38,.40), .5)*(.82 + .3*fb(vec2(l.x*3., l.y*26.))); }
  else if (id < 5.5) { float d = length(l*vec2(1.,.7) - vec2(-.25, .15 + r*.3)) + fb(p*5.)*.16, b = .5 + .5*sin(d*44.), e = .5 + .5*sin(d*17. + 2.); o = mix(vec3(.004,.075,.040), vec3(.035,.32,.17), b*.62 + e*.3); }
  else if (id < 6.5) { float c = fb(p*6.); vec3 k = mix(vec3(.56,.29,.065), vec3(.80,.52,.17), smoothstep(.3,.7,c)); o = mix(k, vec3(.27,.07,.03), vein(p*3.4 + 2., .022)*.75); }
  else if (id < 7.5) { float c = fb(p*7.); vec3 k = mix(vec3(.035,.33,.34), vec3(.13,.52,.48), c); o = mix(k, vec3(.09,.045,.022), vein(p*5. + 13., .020)*.85); }
  else if (id < 8.5) { vec3 t = texture2D(marble, p*.42).rgb; float g = dot(t, vec3(.33)); o = vec3(.78,.755,.715)*mix(.72, 1.06, smoothstep(.25,.9,g)) - vec3(.20,.19,.165)*(1. - smoothstep(0., .03, abs(fb(p*1.6 + 31.) - .5)))*.5; }
  else if (id < 9.5) { float d = l.x*1.3 + l.y*l.y*1.5 + fb(p*3. + r*8.)*.55, b = .5 + .5*sin(d*34.), e = .5 + .5*sin(d*13.); o = mix(mix(vec3(.30,.115,.045), vec3(.76,.56,.38), b), vec3(.86,.80,.70), smoothstep(.72,1.,e)*.8); }
  else { float c = fb(p*3.2), g = fb(p*34.); o = mix(vec3(.20,.042,.026), vec3(.33,.085,.050), c)*(.72 + .56*g); }
  return o;
}`
const FS = `
uniform sampler2D uSky, uMarble, uRub; uniform float uAll, uGhost, uJoint, uTime; uniform vec3 uLamp; varying vec3 vW; varying vec3 vN; varying vec4 vS; varying vec2 vL;
${STONE}
vec3 sky(vec3 d){ vec2 u = vec2(atan(d.x, -d.z)/6.2831853 + .5, 1. - clamp(acos(clamp(d.y,0.,1.))/1.5707963, 0., .985)); vec3 t = textureLod(uSky, u, 1.).rgb; return 3.*pow(t, vec3(2.4)); }
// a pierced stone screen: eight-pointed stars and the crosses between them
float hole(vec2 p, float e){ p *= 3.1; vec2 q = abs(fract(p) - .5); float s = min(max(q.x, q.y), (q.x + q.y)*.7071); float star = 1. - smoothstep(.315 - e, .315 + e, s); vec2 c = abs(fract(p + .5) - .5); float cr = min(max(c.x*2.6, c.y), max(c.x, c.y*2.6)); return max(star, 1. - smoothstep(.155 - e, .155 + e, cr)); }
vec3 room(vec3 o, vec3 d, float e){
  vec3 c = mix(vec3(.060,.042,.030), vec3(.026,.020,.017), clamp(d.y*1.2, 0., 1.)); if (d.z > -.02) return c;
  float t = (-2.5 - o.z)/d.z; vec3 h = o + d*t; float x = abs(h.x), y = h.y - .12, top = 2.15 - x*x*.62 - pow(x/1.45, 6.)*.5;
  float in1 = smoothstep(1.38 + e*.4, 1.38 - e*.4, x)*smoothstep(-e*.4, e*.4, y)*smoothstep(-e*.4, e*.4, top - y); float fr = smoothstep(1.52 + e*.4, 1.52 - e*.4, x)*smoothstep(-e*.4, e*.4, top + .14 - y);
  c = mix(c, vec3(.15,.10,.066), fr*step(0., h.y)); vec3 s = sky(normalize(vec3(h.x*.5, h.y*.5 + .10, -2.)))*2.1 + vec3(.05,.035,.03); return mix(c, s, in1*hole(vec2(h.x, y), e)); }
void main(){
  vec2 p = vW.xz; float id = floor(vS.x + .5), top = step(.5, vN.y), r = vS.y; vec3 V = normalize(cameraPosition - vW);
  if (id > 98.5) { float a = id > 99.5 ? .55 : 1.; gl_FragColor = vec4(vec3(.012,.010,.008), mix(.85, .5, uAll)*a); if (uGhost > 0.) gl_FragColor = vec4(1.,.78,.5,.95);
    #include <colorspace_fragment>
    return; }
  float pol = clamp(max(uAll, texture2D(uRub, p/2.6 + .5).r), 0., 1.)*mix(.6, 1., top), ca = cos(r*6.28), sa = sin(r*6.28); vec2 q = id > 9.5 || (id < 8.5 && id > 7.5) || vS.w > .5 ? p : mat2(ca, sa, -sa, ca)*p + r*17.; if (top < .5) q = vec2(atan(p.x, p.y)*1.25, vW.y);
  vec3 col = cut(id, q*1.6, vL, r, mix(vec3(0,1,0), V, pol), uMarble); float g = fb(p*60.), scr = vn(p*mat2(.8,.6,-.6,.8)*vec2(18., 420.));
  // rough stone scatters light at its surface and looks pale and dull; polishing brings the colour up
  float lum = dot(col, vec3(.3,.55,.15)); vec3 dull = mix(col, vec3(lum), .22)*.86 + vec3(.050,.047,.043)*(.85 + .3*scr); col = mix(dull, col, pol);
  vec3 n = normalize(mix(vN, vec3(0,1,0), top)); vec2 b = vec2(vn(p*170.) - .5, vn(p*170. + 40.) - .5)*(1. - pol)*.12; n = normalize(n + vec3(b.x, 0., b.y)*top);
  vec3 L = normalize(uLamp - vW), H = normalize(L + V); float rough = mix(.62, .10, pol), a2 = rough*rough*rough*rough, nh = max(0., dot(n, H)), d = nh*nh*(a2 - 1.) + 1., nl = max(0., dot(n, L)), nv = max(.02, dot(n, V)), F = .045 + .955*pow(1. - nv, 5.);
  vec3 c = col*(vec3(1.,.88,.72)*2.0*nl + vec3(.42,.43,.47)); c += vec3(1.,.9,.75)*nl*F*min(9., a2/(3.1416*d*d))*mix(.6, 1., pol);
  vec3 R = reflect(-V, n); R.y = abs(R.y); vec3 e = room(vW, normalize(R + vec3(g - .5, 0., vn(p*31.) - .5)*.006*pol), mix(.5, .018, pol)); c = mix(c, e, F*mix(.12, 1., pol)*top); c += e*pol*top*.045;
  c *= mix(1., .82 + .18*smoothstep(1.32, .5, length(p)), top); gl_FragColor = vec4(c, uGhost > 0. ? .82 : 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
export type Mode = 'set' | 'swap' | 'lift'
export type Stagey = 'lay' | 'rub' | 'done'

class Cutter { p: number[] = []; s: number[] = []; l: number[] = []; ix: number[] = []
  /** A filled outline; `grow` pushes it out, for the dark joint under each stone. */
  add(o: P[], id: number, r: number, grow = 0, own = 0) {
    let a = 0; for (let i = 0, j = o.length - 1; i < o.length; j = i++) a += o[j][0] * o[i][1] - o[i][0] * o[j][1]; const pts = a < 0 ? o.slice().reverse() : o, n = pts.length
    const v = pts.map((q, i) => { if (!grow) return new THREE.Vector2(q[0], q[1]); const u = pts[(i + n - 1) % n], w = pts[(i + 1) % n], e1 = new THREE.Vector2(q[0] - u[0], q[1] - u[1]).normalize(), e2 = new THREE.Vector2(w[0] - q[0], w[1] - q[1]).normalize(), m = new THREE.Vector2(e1.y + e2.y, -e1.x - e2.x), k = Math.min(3, 2 / Math.max(0.1, m.lengthSq())); return new THREE.Vector2(q[0], q[1]).addScaledVector(m, grow * k) })
    const f = o[0], far = o.reduce((m, q) => (Math.hypot(q[0] - f[0], q[1] - f[1]) > Math.hypot(m[0] - f[0], m[1] - f[1]) ? q : m), o[0]), L = Math.hypot(far[0] - f[0], far[1] - f[1]) || 1, ux = (far[0] - f[0]) / L, uy = (far[1] - f[1]) / L, base = this.p.length / 3
    for (const q of v) { this.p.push(q.x, 0, -q.y); this.s.push(id, r, 0, own); const x = q.x - f[0], y = q.y - f[1]; this.l.push((x * ux + y * uy) / L, (y * ux - x * uy) / L) }
    for (const [x, y, z] of THREE.ShapeUtils.triangulateShape(v, [])) this.ix.push(base + x, base + y, base + z)
  }
  ring(a: number, b: number, id: number) { const n = 160, base = this.p.length / 3; for (let i = 0; i <= n; i++) for (const r of [a, b]) { const t = (i / n) * Math.PI * 2; this.p.push(Math.sin(t) * r, 0, Math.cos(t) * r); this.s.push(id, 0.3, 0, 1); this.l.push((i / n) * 12 % 1, r) } for (let i = 0; i < n; i++) { const k = base + i * 2; this.ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) } }
  to(g: THREE.BufferGeometry) { const n = this.p.length / 3, N = new Float32Array(n * 3); for (let i = 0; i < n; i++) N[i * 3 + 1] = 1; g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(this.s, 4)); g.setAttribute('aL', new THREE.Float32BufferAttribute(this.l, 2)); g.setIndex(this.ix); return g }
}
const gid = (g: Ground) => (g === 'white' ? 8 : g === 'jet' ? 3 : 10), seed = (q: Bit, i: number) => { const v = Math.sin(q.a[0] * 91.7 + q.b[1] * 47.3 + i * 12.99) * 43758.5; return v - Math.floor(v) }

export class InlayScene {
  stage: Stage; design: Design = empty(); shape: Shape = 'petal'; stone: Stone = 'carnelian'; mode: Mode = 'set'; at: Stagey = 'lay'; rubbed = 0; onChange: () => void = () => {}
  private past: Design[] = []; private mat: THREE.ShaderMaterial; private ghostMat: THREE.ShaderMaterial; private work: THREE.Mesh; private ghost: THREE.Mesh; private slab: THREE.Mesh; private pad: THREE.Mesh; private rub = document.createElement('canvas'); private rubT: THREE.CanvasTexture; private from: P | null = null; private cur: { a: P; b: P } = { a: [0, 0.25], b: [0, 0.6] }; private keyed = false; private view = { k: 0, a: 0, e: 0 }; private want = { k: 0, a: 0, e: 0 }; private hand: { x: number; y: number } | null = null; private all = 0; private dead = false; private lastRub = 0; private turns = 0
  constructor(host: HTMLElement) {
    const s = (this.stage = new Stage(host, { label: 'A round table top seen from above. Drag from the foot of a stone to its tip to cut and set it. With the keyboard: arrow keys move the stone, Q and E turn it, plus and minus change its size, Enter sets it, Delete lifts the last one.' })); s.camera.fov = 30; s.renderer.setClearColor('#14110e'); this.rub.width = this.rub.height = 256; this.rubT = new THREE.CanvasTexture(this.rub)
    const blank = new THREE.DataTexture(new Uint8Array([200, 196, 190, 255]), 1, 1); blank.needsUpdate = true
    const U = { uSky: { value: blank as THREE.Texture }, uMarble: { value: blank as THREE.Texture }, uRub: { value: this.rubT }, uAll: { value: 0 }, uGhost: { value: 0 }, uJoint: { value: 0 }, uTime: { value: 0 }, uLamp: { value: new THREE.Vector3(-1.9, 2.6, 0.9) } }
    this.mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide }); this.ghostMat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { ...U, uGhost: { value: 1 } }, transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide })
    const slabMat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: U }), sg = new THREE.CylinderGeometry(1.27, 1.22, 0.11, 160, 1); sg.translate(0, -0.056, 0); this.slab = new THREE.Mesh(sg, slabMat); this.work = new THREE.Mesh(new THREE.BufferGeometry(), this.mat); this.ghost = new THREE.Mesh(new THREE.BufferGeometry(), this.ghostMat); this.work.renderOrder = 1; this.ghost.renderOrder = 2; this.work.frustumCulled = this.ghost.frustumCulled = false; s.scene.add(this.slab, this.work, this.ghost)
    // the floor below, dim, with the table's shadow on it
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.ShaderMaterial({ vertexShader: 'varying vec3 w; void main(){ w = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(w,1.); }', fragmentShader: `varying vec3 w; ${STONE} void main(){ vec2 p = w.xz; float r = length(p - vec2(.22,-.1)), k = exp(-dot(p - vec2(-.9,.2), p - vec2(-.9,.2))*.11); vec2 t = abs(fract(p/1.4 + .5) - .5); float j = smoothstep(.0, .006, min(.5 - t.x, .5 - t.y)); vec3 c = vec3(.105,.072,.050)*(.65 + .7*fb(p*2.4 + floor(p/1.4 + .5)*3.7))*mix(.45, 1., j)*k*mix(.16, 1., smoothstep(1.05, 1.95, r)); gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
      }` })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.75; s.scene.add(floor)
    this.pad = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.155, 0.055, 40), new THREE.MeshStandardMaterial({ color: '#6f6a62', roughness: 0.85 })); this.pad.visible = false; this.pad.renderOrder = 3; s.scene.add(this.pad); const l = new THREE.DirectionalLight('#ffe6c4', 2.6); l.position.set(-2, 3, 1); s.scene.add(l, new THREE.AmbientLight('#8d8a88', 1.6))
    s.resized = () => this.frame(); s.tick = (dt) => this.tick(dt); this.listen(s.canvas); this.build()
    void Promise.all([new THREE.TextureLoader().loadAsync('/world/sky-gold.2k.webp'), stone(3, 'c')]).then(([a, b]) => { if (this.dead) { a.dispose(); b.dispose(); return } a.wrapS = THREE.RepeatWrapping; a.colorSpace = THREE.NoColorSpace; a.generateMipmaps = true; a.minFilter = THREE.LinearMipmapLinearFilter; U.uSky.value = a; U.uMarble.value = b; s.invalidate() }).catch(() => {})
  }
  /** Small pictures of the stones themselves, for the bench. */
  swatches(px = 64): string[] {
    const r = this.stage.renderer, rt = new THREE.WebGLRenderTarget(px, px), sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2), m = new THREE.ShaderMaterial({ uniforms: { uM: { value: this.mat.uniforms.uMarble.value }, id: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `varying vec2 v; uniform float id; uniform sampler2D uM; ${STONE} void main(){ gl_FragColor = vec4(pow(cut(id, v*.62 + id, v, .3, normalize(vec3(v.x,1.,v.y)), uM)*1.25, vec3(.4545)), 1.); }` }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), buf = new Uint8Array(px * px * 4), c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = c.height = px; sc.add(q); q.frustumCulled = false
    const out = STONES.map((_, i) => { m.uniforms.id.value = i; r.setRenderTarget(rt); r.render(sc, cam); r.readRenderTargetPixels(rt, 0, 0, px, px, buf); g.putImageData(new ImageData(new Uint8ClampedArray(buf), px, px), 0, 0); return c.toDataURL('image/png') }); r.setRenderTarget(null); rt.dispose(); m.dispose(); q.geometry.dispose(); return out
  }
  private build() {
    const c = new Cutter(), d = this.design, J = 0.0034, lay = (b: Bit, i: number) => { const o = outline(b); c.add(o, 99, 0, J); c.add(o, STONES.indexOf(b.s), seed(b, i)) }
    for (const b of d.bits) copies(b, d.turn).forEach(lay)
    if (d.border !== 'none') { const [A, B] = d.edge.map((s) => STONES.indexOf(s)); for (const [r0, r1, id] of d.border === 'line' ? [[1.05, 1.066, A], [1.085, 1.145, B], [1.164, 1.18, A]] : [[1.022, 1.034, A], [1.186, 1.198, A]]) { c.ring(r0 - J, r1 + J, 99); c.ring(r0, r1, id) } border(d).forEach(lay) }
    this.work.geometry.dispose(); this.work.geometry = c.to(new THREE.BufferGeometry()); const g = this.slab.geometry, n = g.attributes.position.count, a = new Float32Array(n * 4), id = gid(d.ground); for (let i = 0; i < n; i++) { a[i * 4] = id; a[i * 4 + 3] = 1 } g.setAttribute('aS', new THREE.BufferAttribute(a, 4)); if (!g.attributes.aL) g.setAttribute('aL', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); this.shade()
  }
  private bit(a = this.cur.a, b = this.cur.b): Bit { return { k: this.shape, a, b, s: this.stone, w: ({ petal: 0.58, ogee: 0.68, leaf: 0.4, drop: 0.52, round: 1, lozenge: 0.55, wedge: 0.7, stem: 0.1 } as Record<Shape, number>)[this.shape], c: 0 } }
  /** Shows the stone about to be set, with all its fellows. */
  shade() { const c = new Cutter(); if (this.at === 'lay' && this.mode === 'set' && (this.from || this.keyed || this.hover)) copies(this.bit(), this.design.turn).forEach((b, i) => { const o = outline(b); c.add(o, 99, 0, 0.005); c.add(o, STONES.indexOf(b.s), seed(b, i)) }); this.ghost.geometry.dispose(); this.ghost.geometry = c.to(new THREE.BufferGeometry()); this.stage.invalidate() }
  private hover = false
  private put(d: Design) { this.past.push(this.design); if (this.past.length > 80) this.past.shift(); this.design = d; this.build(); this.onChange() }
  get canUndo() { return this.past.length > 0 } get full() { return this.design.bits.length >= MOST }
  undo() { const d = this.past.pop(); if (d) { this.design = d; this.build(); this.onChange() } }
  load(d: Design, keep = true) { this.keyed = this.hover = false; if (keep) this.put(d); else { this.design = d; this.build(); this.onChange() } }
  change(p: Partial<Design>) { this.put({ ...this.design, ...p }) }
  setNow() { if (this.at !== 'lay' || this.full) return; this.put({ ...this.design, bits: [...this.design.bits, this.bit()] }); noise.set() }
  liftLast() { if (this.design.bits.length) { this.put({ ...this.design, bits: this.design.bits.slice(0, -1) }); noise.set() } }
  private touch(p: P) { const i = under(this.design, p); if (i < 0) return; const bits = this.design.bits.slice(); if (this.mode === 'lift') bits.splice(i, 1); else bits[i] = { ...bits[i], s: this.stone }; this.put({ ...this.design, bits }); noise.set() }
  /** Moves, turns or resizes the stone about to be set, for the keyboard. */
  nudge(x: number, y: number, turn = 0, size = 1) {
    this.keyed = true; const { a, b } = this.cur, m = 0.04, na: P = [clamp(a[0] + x * m, -0.95, 0.95), clamp(a[1] + y * m, -0.95, 0.95)]; let dx = (b[0] - a[0]) * size, dy = (b[1] - a[1]) * size; const L = Math.hypot(dx, dy), k = clamp(L, 0.06, 0.8) / L, t = (turn * Math.PI) / 16; dx *= k; dy *= k
    const c = Math.cos(t), s = Math.sin(t), T = this.design.turn; this.cur = { a: x || y ? na : a, b: snap([na[0] + dx * c - dy * s, na[1] + dx * s + dy * c], T, 0.012) }; if (x || y) this.cur.a = snap(na, T, 0.015); this.shade()
  }
  private spot(e: { clientX: number; clientY: number }): P | null { const r = new THREE.Raycaster(); r.setFromCamera(this.stage.ndc(e), this.stage.camera); const p = r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3()); return p ? [p.x, -p.z] : null }
  /** From laying to polishing: the design is fixed from here. */
  polish() { this.at = 'rub'; this.rubbed = 0; this.keyed = this.hover = false; const g = this.rub.getContext('2d')!; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); this.rubT.needsUpdate = true; this.pad.visible = true; this.pad.position.set(0.7, 0.028, 0.75); this.want = { k: 0.35, a: 0, e: 0 }; this.shade(); this.onChange() }
  /** Rubs one place. */
  rubAt(p: P) {
    if (this.at !== 'rub') return; const r = Math.hypot(...p), q: P = r > 1.2 ? [(p[0] / r) * 1.2, (p[1] / r) * 1.2] : p; this.pad.position.set(q[0], 0.028, -q[1]); const g = this.rub.getContext('2d')!, x = (q[0] / 2.6 + 0.5) * 256, y = (0.5 - q[1] / 2.6) * 256, G = g.createRadialGradient(x, y, 4, x, y, 25); G.addColorStop(0, 'rgba(255,255,255,.2)'); G.addColorStop(0.6, 'rgba(255,255,255,.13)'); G.addColorStop(1, 'rgba(255,255,255,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = G; g.fillRect(x - 26, y - 26, 52, 52); this.rubT.needsUpdate = true
    const now = performance.now(); if (now - this.lastRub > 130) { this.lastRub = now; noise.rub(); const d = g.getImageData(0, 0, 256, 256).data; let s = 0, n = 0; for (let j = 0; j < 256; j += 8) for (let i = 0; i < 256; i += 8) if (Math.hypot(i - 128, j - 128) < 122) { s += Math.min(1, d[(j * 256 + i) * 4] / 200); n++ } this.rubbed = s / n; if (this.rubbed > 0.9) this.finish(); else this.onChange() } this.stage.invalidate()
  }
  get padAt(): P { return [this.pad.position.x, -this.pad.position.z] }
  finish() { if (this.at === 'done') return; this.at = 'done'; this.rubbed = 1; this.pad.visible = false; this.turns = 0; this.want = { k: 1, a: 0, e: 0 }; if (still()) this.all = 1; noise.done(); this.shade(); this.onChange() }
  back() { this.at = 'lay'; this.all = 0; this.pad.visible = false; this.want = { k: 0, a: 0, e: 0 }; this.rub.getContext('2d')!.globalCompositeOperation = 'source-over'; this.rub.getContext('2d')!.fillStyle = '#000'; this.rub.getContext('2d')!.fillRect(0, 0, 256, 256); this.rubT.needsUpdate = true; this.shade(); this.onChange() }
  /** Walks a step round the finished table. */
  walk(x: number, y: number) { this.want.a = clamp(this.want.a + x, -0.7, 0.7); this.want.e = clamp(this.want.e + y, -0.22, 0.5); this.stage.invalidate() }
  private listen(c: HTMLCanvasElement) {
    c.style.cursor = 'crosshair'
    c.addEventListener('pointerdown', (e) => { if (!e.isPrimary) { this.from = null; this.shade(); return } c.setPointerCapture(e.pointerId); this.keyed = false; const p = this.spot(e); this.hand = { x: e.clientX, y: e.clientY }; if (!p) return
      if (this.at === 'rub') this.rubAt(p); else if (this.at === 'lay') { if (this.mode !== 'set') this.touch(p); else if (Math.hypot(...p) < REACH + 0.12 && !this.full) { this.from = snap(p, this.design.turn); this.cur = { a: this.from, b: this.tip(this.from) }; this.shade() } } })
    c.addEventListener('pointermove', (e) => { if (!e.isPrimary) return; const p = this.spot(e); if (!p) return
      if (this.at === 'done') { if (this.hand) { this.walk(-(e.clientX - this.hand.x) * 0.003, (e.clientY - this.hand.y) * 0.002); this.hand = { x: e.clientX, y: e.clientY } } return }
      if (this.at === 'rub') { if (this.hand) { const [a, b] = this.padAt, n = Math.max(1, Math.ceil(Math.hypot(p[0] - a, p[1] - b) / 0.06)); for (let i = 1; i <= n; i++) this.rubAt([a + ((p[0] - a) * i) / n, b + ((p[1] - b) * i) / n]) } else { this.pad.position.set(p[0], 0.05, -p[1]); this.stage.invalidate() } return }
      if (this.from) { const q = snap(p, this.design.turn), L = Math.hypot(q[0] - this.from[0], q[1] - this.from[1]); this.cur = { a: this.from, b: L < 0.045 ? this.tip(this.from) : q }; this.shade() } else if (e.pointerType === 'mouse' && this.mode === 'set') { const on = Math.hypot(...p) < REACH + 0.05; if (on) { const a = snap(p, this.design.turn); this.cur = { a, b: this.tip(a) } } if (on || this.hover) { this.hover = on; this.keyed = false; this.shade() } } })
    const up = (e: PointerEvent) => { this.hand = null; if (this.from && e.type === 'pointerup') { this.from = null; this.setNow(); this.hover = false; this.shade() } else if (this.from) { this.from = null; this.shade() } }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('pointerleave', () => { if (this.hover) { this.hover = false; this.shade() } })
  }
  /** Where a tapped stone points: outward, at a middling size. */
  private tip(a: P): P { const r = Math.hypot(...a), L = this.shape === 'round' ? 0.12 : 0.26; if (r < 0.02) return [0, L]; const k = r + L > REACH ? -1 : 1; return [a[0] + (a[0] / r) * L * k, a[1] + (a[1] / r) * L * k] }
  private frame() { const { w, h } = this.stage.open, c = this.stage.camera, t = Math.tan((c.fov * Math.PI) / 360), v = this.view, d = 1.36 / t / Math.min(h / this.stage.h, (w / this.stage.w) * c.aspect), el = (1.5 - 0.92 * v.k) - v.e, k = d * (1 - 0.1 * v.k), y = -0.05 * v.k; c.position.set(Math.sin(v.a) * Math.cos(el) * k, Math.sin(el) * k + y, Math.cos(v.a) * Math.cos(el) * k); c.lookAt(0, y, 0); c.updateMatrixWorld() }
  private tick(dt: number) {
    const calm = still(), k = calm ? 1 : 1 - Math.exp(-dt * 3.2), v = this.view, w = this.want; let more = false
    if (this.at === 'done' && !calm && !this.hand && this.turns < 9) { this.turns += dt; w.a = Math.sin(this.turns * 0.7) * 0.34 * Math.min(1, (9 - this.turns) / 2); more = true }
    for (const q of ['k', 'a', 'e'] as const) { const d = w[q] - v[q]; if (Math.abs(d) > 0.0008) { v[q] += d * k; more = true } else v[q] = w[q] }
    if (this.at === 'done' && this.all < 1) { this.all = Math.min(1, this.all + dt * 0.9); more = true } this.mat.uniforms.uAll.value = this.all; this.frame(); return more
  }
  save() { return this.stage.save('inlay') }
  dispose() { this.dead = true; this.rubT.dispose(); this.stage.dispose() }
}
