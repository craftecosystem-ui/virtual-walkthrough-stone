import { tr } from '../../i18n'
import { games } from '../../i18n/more/games'
import * as THREE from 'three'
import { cueTool } from './sounds'
import { clamp, Stage, still, stone, studio } from '../kit'
import { image } from '../../engine/again'
import { Block, H, TALL, toGuide, W, type Rect, type Tool } from './block'
import { setting } from '../../sutradhar/lines'

export type Rock = 'marble' | 'sandstone'
const THICK = 0.42
const VS = `
uniform highp sampler2D uD; attribute vec4 kind; varying vec3 vP; varying vec3 vN; varying float vSide; varying vec3 vE;
void main() {
  vec2 uv = vec2(position.x + .5, position.y / ${TALL.toFixed(4)} + .5);
  float d = texelFetch(uD, ivec2(clamp(uv * vec2(${W}., ${H}.), vec2(0.), vec2(${W - 1}., ${H - 1}.))), 0).r;
  vec3 p = vec3(position.xy, kind.w > 1.5 ? -${THICK} : -d);
  vP = p; vN = kind.xyz; vSide = kind.w; vec4 w = modelViewMatrix * vec4(p, 1.); vE = (vec4(0., 0., 0., 1.) - w).xyz; gl_Position = projectionMatrix * w;
}`
const FS = `
precision highp float;
uniform highp sampler2D uD; uniform highp sampler2D uG; uniform sampler2D uF, uC, uN, uSoft, uSkinC; uniform vec3 uL, uTint, uMean, uEye; uniform float uShow, uChalk, uPower; uniform vec2 uCursor; uniform float uR;
varying vec3 vP; varying vec3 vN; varying float vSide; varying vec3 vE;
const vec2 SZ = vec2(${W}., ${H}.);
#ifdef LINEAR
float D(vec2 u) { return texture2D(uD, u).r; }
float G(vec2 u) { return texture2D(uG, u).r; }
#else
float fetch4(highp sampler2D t, vec2 u) { vec2 q = clamp(u * SZ - .5, vec2(0.), SZ - 1.001), f = fract(q); ivec2 i = ivec2(q); return mix(mix(texelFetch(t, i, 0).r, texelFetch(t, i + ivec2(1, 0), 0).r, f.x), mix(texelFetch(t, i + ivec2(0, 1), 0).r, texelFetch(t, i + ivec2(1, 1), 0).r, f.x), f.y); }
float D(vec2 u) { return fetch4(uD, u); }
float G(vec2 u) { return fetch4(uG, u); }
#endif
float hash(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
void main() {
  bool side = vSide > .5; vec2 uv = vec2(vP.x + .5, vP.y / ${TALL.toFixed(4)} + .5), px = 1. / SZ;
  vec4 fin = side ? vec4(0., 0., 1., 1.) : texture2D(uF, uv); float d = -vP.z, ao = 1., sh = 1.;
  vec3 n = normalize(vN), soft = n;
  // the stone is one solid thing: its veins run on into the depth
  vec2 tc = side ? (abs(vN.x) > .5 ? vP.zy : vP.xz) * 1.15 : vP.xy * 1.15 + vec2(.55, .8) * d;
  vec3 rock = texture2D(uC, tc).rgb / uMean, grit = texture2D(uN, tc * 2.3).xyz * 2. - 1.;
  if (!side) {
    d = D(uv);
    float e = D(uv + vec2(px.x, 0.)) - D(uv - vec2(px.x, 0.)), g = D(uv + vec2(0., px.y)) - D(uv - vec2(0., px.y));
    n = normalize(vec3(e, g, 2. * px.x));
    vec2 q = px * 9.; vec2 far = texture2D(uSoft, uv).rg; float sx = texture2D(uSoft, uv + vec2(q.x, 0.)).r - texture2D(uSoft, uv - vec2(q.x, 0.)).r, sy = texture2D(uSoft, uv + vec2(0., q.y)).r - texture2D(uSoft, uv - vec2(0., q.y)).r; soft = normalize(vec3(sx, sy, 18. * px.x));
    // hollows are darker: how far this lies below the stone around it, near and wide
    ao = 1. / (1. + 26. * max(0., d - far.r) + 7. * max(0., d - far.g)); ao = mix(ao, 1., .12);
    float lz = max(uL.z, .08), reach = min(d / lz, .75), j = hash(gl_FragCoord.xy); vec2 stepv = uL.xy * vec2(1., 1. / ${TALL.toFixed(4)});
    float m = 1.; for (int i = 0; i < STEPS; i++) { float t = reach * pow((float(i) + .35 + j * .65) / float(STEPS), 1.6) + .0016; vec2 u = uv + stepv * t; if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) break; float gap = (-d + uL.z * t) + D(u); m = min(m, .5 + gap / (t * .11 + .0012)); if (m <= 0.) break; } sh = smoothstep(0., 1., m);
  }
  float skin = side ? .75 : fin.b, polish = fin.r, bruise = fin.g;
  n = normalize(n + vec3(grit.xy * mix(.16, .015, polish) + (skin * .42) * (texture2D(uN, tc * .9).xy * 2. - 1.), 0.) * (side ? 1.6 : 1.));
  vec3 col = uTint * mix(rock, vec3(1.), .25);
  col = mix(col, col * mix(vec3(.62, .55, .47), vec3(1.), texture2D(uSkinC, tc * .7).g) * .8, skin);
  col = mix(col, min(col * 1.1 + .03, vec3(.86)), bruise * .5); col *= mix(1., .9, polish);
  vec3 V = normalize(uEye - vP), Hv = normalize(uL + V); float nl = dot(n, uL), ns = dot(soft, uL);
  // light goes a little way into the stone and comes out warm
  vec3 wrap = vec3(.34, .22, .15), diff = max(vec3(0.), (mix(vec3(nl), vec3(ns), vec3(.42, .24, .14)) + wrap) / (1. + wrap)); vec3 shc = pow(vec3(sh), vec3(.72, .92, 1.08)); diff *= mix(shc, vec3(1.), .03);
  vec3 sky = mix(vec3(.17, .125, .09), vec3(.36, .39, .46), n.y * .5 + .5) * .52 + vec3(.30, .21, .12) * max(0., dot(n, normalize(vec3(-uL.x, .1, .5)))) * .34;
  vec3 c = col * (vec3(1., .87, .70) * uPower * diff + sky * ao * mix(vec3(1.), vec3(1.08, .98, .9), 1. - ao));
  float rough = mix(.72, .2, polish), a = rough * rough, nh = max(dot(n, Hv), 0.), dn = nh * nh * (a * a - 1.) + 1., fr = .04 + .96 * pow(1. - max(dot(V, Hv), 0.), 5.);
  c += vec3(1., .9, .76) * uPower * fr * min(a * a / (3.1416 * dn * dn), 30.) * max(nl, 0.) * sh * mix(.35, 1., polish);
  c += mix(vec3(.05), vec3(.5, .42, .34), smoothstep(-.2, .8, reflect(-V, n).y)) * (.04 + .5 * pow(1. - max(dot(n, V), 0.), 5.)) * polish * ao;
  if (!side) {
    float g0 = G(uv), gx = G(uv + vec2(px.x * 1.6, 0.)) - G(uv - vec2(px.x * 1.6, 0.)), gy = G(uv + vec2(0., px.y * 1.6)) - G(uv - vec2(0., px.y * 1.6)), line = smoothstep(.007, .02, length(vec2(gx, gy)));
    c = mix(c, vec3(.42, .055, .03), uChalk * line * smoothstep(.25, .9, skin) * (.62 + .38 * grit.x) * .85); // the master's drawing, in red chalk on the raw face
    float off = g0 - d; vec3 over = vec3(.02, .34, .52), left = vec3(.95, .42, .05); float hatch = step(.5, fract((gl_FragCoord.x + gl_FragCoord.y) / 9.));
    c = mix(c, off > 0. ? left * (.25 + .75 * diff.g) : over * (.35 + .65 * diff.g) * (.6 + .6 * hatch), uShow * (off > 0. ? .62 * smoothstep(.004, .05, off) + .16 * step(.004, off) : .75 * step(.004, -off)));
    float ring = abs(length((uv - uCursor) * vec2(1., ${TALL.toFixed(4)})) - uR); c = mix(c, vec3(1., .78, .5), (1. - smoothstep(.0009, .0026, ring)) * .75 * step(0., uCursor.x));
  }
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

/** Surface, four rough sides. kind = outward normal, and 0 face, 1 upper edge of a side, 2 its far edge. */
function shape() {
  const nx = 208, ny = 260, pos: number[] = [], kind: number[] = [], ix: number[] = [], v = (x: number, y: number, n: number[], k: number) => { pos.push(x, y, 0); kind.push(...n, k); return pos.length / 3 - 1 }
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v(i / nx - 0.5, (j / ny - 0.5) * TALL, [0, 0, 1], 0)
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; ix.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1) }
  const edge = (n: number, f: (t: number) => [number, number], m: number[]) => { let p = -1, q = -1; for (let i = 0; i <= n; i++) { const [x, y] = f(i / n), a = v(x, y, m, 1), b = v(x, y, m, 2); if (i) ix.push(p, q, b, p, b, a); p = a; q = b } }
  const t = TALL / 2; edge(nx, (k) => [k - 0.5, -t], [0, -1, 0]); edge(nx, (k) => [0.5 - k, t], [0, 1, 0]); edge(ny, (k) => [0.5, k * TALL - t], [1, 0, 0]); edge(ny, (k) => [-0.5, t - k * TALL], [-1, 0, 0])
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('kind', new THREE.Float32BufferAttribute(kind, 4)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2); return g
}
const SW = W / 4, SH = H / 4
const REACH: Record<Tool, number> = { point: 0.045, claw: 0.062, flat: 0.062, abrasive: 0.085 }
const PACE: Record<Tool, number> = { point: 9, claw: 11, flat: 12, abrasive: 26 }

export class CarveScene {
  stage: Stage; block = new Block(); tool: Tool = 'point'; size = 1; turn = 0; light = { x: -0.62, y: 0.5 }; busy = false
  /** Told when a stroke ends or the picture changes in a way the page shows. */
  onChange: () => void = () => {}
  private mat!: THREE.ShaderMaterial; private body: THREE.Mesh; private root = new THREE.Group(); private dT: THREE.DataTexture; private fT: THREE.DataTexture; private sT: THREE.DataTexture; private gT: THREE.DataTexture; private soft = new Float32Array(SW * SH * 4); private softH = new Uint16Array(SW * SH * 4)
  private dirty: Rect | null = null; private cur = { x: W / 2, y: H / 2, on: false }; private aim = { x: W / 2, y: H / 2 }; private down = false; private wait = 0; private dir = { x: 0, y: -1 }; private shown = 0; private hit = 0
  private chips: THREE.InstancedMesh; private bits: { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Euler; s: number; life: number }[] = []; private dust: THREE.Points; private puffs: Float32Array; private puffV: THREE.Vector3[] = []; private next = 0; private nextP = 0; private hand = new THREE.Group(); private key = new THREE.DirectionalLight('#ffe0b8', 3.2); private wall: THREE.ShaderMaterial; private dead = false; private turnNow = 0
  constructor(host: HTMLElement) {
    const s = (this.stage = new Stage(host, { label: tr().part(games)('carve.canvas') })), r = s.renderer, gl = r.getContext() as WebGL2RenderingContext, linear = !!gl.getExtension('OES_texture_float_linear')
    const f32 = (a: Float32Array) => { const t = new THREE.DataTexture(a, W, H, THREE.RedFormat, THREE.FloatType); t.minFilter = t.magFilter = linear ? THREE.LinearFilter : THREE.NearestFilter; t.needsUpdate = true; return t }
    this.dT = f32(this.block.d); this.gT = f32(new Float32Array(W * H).fill(0.5)); this.fT = new THREE.DataTexture(this.block.f, W, H); this.fT.minFilter = this.fT.magFilter = THREE.LinearFilter; this.fT.needsUpdate = true
    this.sT = new THREE.DataTexture(this.softH, SW, SH, THREE.RGBAFormat, THREE.HalfFloatType); this.sT.minFilter = this.sT.magFilter = THREE.LinearFilter; this.blur({ x0: 0, y0: 0, x1: W, y1: H })
    const blank = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); blank.needsUpdate = true
    this.mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, defines: { STEPS: linear ? 13 : 8, ...(linear ? { LINEAR: 1 } : {}) }, uniforms: { uD: { value: this.dT }, uG: { value: this.gT }, uF: { value: this.fT }, uSoft: { value: this.sT }, uC: { value: blank }, uN: { value: blank }, uSkinC: { value: blank }, uL: { value: new THREE.Vector3() }, uTint: { value: new THREE.Color(0.7, 0.66, 0.6) }, uMean: { value: new THREE.Color(0.21, 0.21, 1) }, uEye: { value: new THREE.Vector3() }, uShow: { value: 0 }, uChalk: { value: 0 }, uPower: { value: 1.75 }, uCursor: { value: new THREE.Vector2(-1, -1) }, uR: { value: 0.05 } } })
    this.body = new THREE.Mesh(shape(), this.mat); this.body.frustumCulled = false; this.root.add(this.body); s.scene.add(this.root); s.scene.background = new THREE.Color('#15110e'); s.scene.environment = studio(r); s.scene.environmentIntensity = 0.5; s.scene.add(this.key)
    // the bench it stands on, and the wall behind, falling into the dark
    const wood = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 1.5), new THREE.MeshLambertMaterial({ color: '#5a4230' })); wood.position.set(0, -TALL / 2 - 0.06, -0.1); s.scene.add(wood)
    this.wall = new THREE.ShaderMaterial({ uniforms: { uAt: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform vec2 uAt; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); } void main(){ float g = exp(-dot(v-uAt,v-uAt)*.42); vec3 c = mix(vec3(.012,.009,.007), vec3(.20,.135,.082), g); c *= .93 + .07*sin(v.y*9.+sin(v.x*2.3)*1.4); c += (h(gl_FragCoord.xy)-.5)*.004; gl_FragColor = vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), this.wall); wall.position.set(0, 0.6, -1.25); s.scene.add(wall)
    const contact = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; void main(){ vec2 q = max(abs(v)-vec2(.56,.36),0.)/vec2(.44,.64); gl_FragColor = vec4(.02,.014,.01,.85*pow(max(0.,1.-length(q)),2.2)); }' })); contact.rotation.x = -Math.PI / 2; contact.position.set(0, -TALL / 2 + 0.002, -0.2); s.scene.add(contact)
    // chips and dust
    this.chips = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1), new THREE.MeshStandardMaterial({ color: '#ded5c6', roughness: 0.9, flatShading: true }), 140); this.chips.frustumCulled = false; const none = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < 140; i++) { this.chips.setMatrixAt(i, none); this.bits.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), s: 0, life: 0 }) } s.scene.add(this.chips)
    this.puffs = new Float32Array(90 * 4); for (let i = 0; i < 90; i++) this.puffV.push(new THREE.Vector3()); const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(270), 3)); pg.setAttribute('life', new THREE.BufferAttribute(new Float32Array(90), 1))
    this.dust = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uS: { value: 1 } }, vertexShader: 'attribute float life; varying float a; uniform float uS; void main(){ a = life; vec4 p = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*p; gl_PointSize = life > 0. ? uS*(.05+.16*(1.-life))/-p.z : 0.; }', fragmentShader: 'varying float a; void main(){ float r = length(gl_PointCoord-.5)*2.; gl_FragColor = vec4(vec3(.72,.62,.5), .15*a*a*pow(max(0.,1.-r),1.6)); }' })); this.dust.frustumCulled = false; s.scene.add(this.dust)
    s.scene.add(this.hand); this.make()
    s.resized = () => this.frame(); s.tick = (dt) => this.tick(dt); this.listen(s.canvas); void this.dress('marble')
  }
  /** Looks of the two stones, from the museum's own scanned textures. */
  async dress(k: Rock) {
    const m = k === 'marble', [c, n, sk] = await Promise.all([stone(m ? 3 : 2, 'c'), stone(m ? 8 : 1, 'n'), stone(8, 'c')]); if (this.dead) { [c, n, sk].forEach((t) => t.dispose()); return }
    const u = this.mat.uniforms; u.uC.value = c; u.uN.value = n; u.uSkinC.value = sk; const mean = m ? [0.4185, 0.4233, 0.471] : [0.2181, 0.1011, 0.0608]; u.uMean.value.setRGB(mean[0], mean[1], mean[2]); u.uTint.value.setRGB(...((m ? [0.62, 0.585, 0.53] : [0.56, 0.3, 0.175]) as [number, number, number])); (this.chips.material as THREE.MeshStandardMaterial).color.set(m ? '#ded5c6' : '#c98f66'); this.stage.invalidate()
  }
  /** The master to follow, or null for a free hand. */
  async master(id: string | null) {
    this.block.guide = null
    if (id) { const img = await image(`/games/relief/${id}.webp`); const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(img, 0, 0); if (this.dead) return; this.block.guide = toGuide(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height); (this.gT.image.data as unknown as Float32Array).set(this.block.guide) } else (this.gT.image.data as unknown as Float32Array).fill(0.5)
    this.gT.needsUpdate = true; this.mat.uniforms.uChalk.value = id ? 1 : 0; this.fresh()
  }
  fresh() { this.busy = false; this.block.fresh(); this.mark({ x0: 0, y0: 0, x1: W, y1: H }); this.onChange() }
  undo() { const r = this.block.undo(); if (r) { this.mark(r); this.onChange() } }
  /** The apprentice takes the bulk away with a point, the way a workshop shares the labour. */
  help() { if (this.block.guide) { this.busy = true; this.stage.invalidate(); this.onChange() } }
  set show(on: boolean) { this.mat.uniforms.uShow.value = on ? 1 : 0; this.stage.invalidate() }
  pick(tool: Tool) { this.tool = tool; this.make(); this.stage.invalidate() }
  private frame() { const { w, h } = this.stage.open, c = this.stage.camera, t = Math.tan((c.fov * Math.PI) / 360), need = Math.max((TALL * 1.16) / 2 / t / (h / this.stage.h), (1.34 / 2 / t / (this.stage.w / this.stage.h)) / (w / this.stage.w)); c.position.set(0, 0.06, need + 0.12); c.lookAt(0, 0, 0); if (this.dust) ((this.dust.material as THREE.ShaderMaterial).uniforms.uS.value = (this.stage.h * this.stage.renderer.getPixelRatio()) / 2 / t) }
  private make() { // the tool in the hand
    this.hand.children.slice().forEach((o) => { this.hand.remove(o); (o as THREE.Mesh).geometry.dispose(); ((o as THREE.Mesh).material as THREE.Material).dispose() })
    const steel = () => new THREE.MeshStandardMaterial({ color: '#7e7a76', metalness: 0.9, roughness: 0.38 }), add = (g: THREE.BufferGeometry, m: THREE.Material, y: number) => { const o = new THREE.Mesh(g, m); o.position.y = y; this.hand.add(o); return o }
    if (this.tool === 'abrasive') { add(new THREE.BoxGeometry(0.13, 0.05, 0.075), new THREE.MeshStandardMaterial({ color: '#6d6157', roughness: 1 }), 0.03); return }
    add(new THREE.CylinderGeometry(0.013, 0.013, 0.34, 8), steel(), 0.24); add(new THREE.CylinderGeometry(0.017, 0.015, 0.03, 8), steel(), 0.42)
    if (this.tool === 'point') add(new THREE.ConeGeometry(0.013, 0.07, 8).rotateX(Math.PI), steel(), 0.035)
    else { const w = this.tool === 'claw' ? 0.034 : 0.04, g = new THREE.CylinderGeometry(0.013, w, 0.07, 4, 1); g.rotateY(Math.PI / 4).scale(1, 1, 0.42); add(g, steel(), 0.04); if (this.tool === 'claw') for (let i = -2; i <= 2; i++) add(new THREE.ConeGeometry(0.005, 0.016, 4).rotateX(Math.PI), steel(), -0.002).position.x = i * 0.0105 }
  }
  private listen(c: HTMLCanvasElement) {
    c.addEventListener('pointerdown', (e) => { if (e.button || !e.isPrimary || !this.place(e)) return; c.setPointerCapture(e.pointerId); this.cur.x = this.aim.x; this.cur.y = this.aim.y; this.busy = false; this.down = true; this.wait = 0; this.stage.invalidate() })
    c.addEventListener('pointermove', (e) => { if (e.isPrimary) { this.place(e); this.stage.invalidate() } })
    const up = () => { if (this.down) { this.down = false; this.block.end(); this.onChange() } }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('pointerleave', () => { if (!this.down) { this.cur.on = false; this.stage.invalidate() } })
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.size = clamp(this.size * Math.exp(-e.deltaY * 0.0012), 0.45, 2.2); this.onChange(); this.stage.invalidate() }, { passive: false })
  }
  private ray = new THREE.Raycaster(); private inv = new THREE.Matrix4()
  /** Finds the point of the carved surface under the pointer. */
  private place(e: PointerEvent): boolean {
    this.ray.setFromCamera(this.stage.ndc(e), this.stage.camera); this.root.updateMatrixWorld(); const r = this.ray.ray.clone().applyMatrix4(this.inv.copy(this.root.matrixWorld).invert()), o = r.origin, v = r.direction; if (v.z > -0.05) return false
    let t = -o.z / v.z; for (let i = 0; i < 90; i++) { const x = o.x + v.x * t, y = o.y + v.y * t, z = o.z + v.z * t; if (z <= -this.block.at((x + 0.5) * W, (y / TALL + 0.5) * H)) break; t += 0.003 }
    const x = (o.x + v.x * t + 0.5) * W, y = ((o.y + v.y * t) / TALL + 0.5) * H, on = x > -20 && y > -20 && x < W + 20 && y < H + 20; if (on || this.down) { this.aim.x = x; this.aim.y = y } this.cur.on = on; if (!this.down) { this.cur.x = this.aim.x; this.cur.y = this.aim.y } return on
  }
  /** Keyboard: move the tool by a share of its own size. */
  nudge(x: number, y: number) { const r = this.r * 0.4; this.aim.x = clamp(this.aim.x + x * r, 0, W); this.aim.y = clamp(this.aim.y + y * r, 0, H); this.dir = { x, y }; this.cur = { x: this.aim.x, y: this.aim.y, on: true }; this.stage.invalidate() }
  private lift = 0
  blow() { this.cur.on = true; this.busy = false; this.blowAt(this.cur.x, this.cur.y); clearTimeout(this.lift); this.lift = window.setTimeout(() => { this.block.end(); this.onChange() }, 260) }
  private get r() { return REACH[this.tool] * this.size * W }
  private mark(r: Rect) { const d = this.dirty; this.dirty = d ? { x0: Math.min(d.x0, r.x0), y0: Math.min(d.y0, r.y0), x1: Math.max(d.x1, r.x1), y1: Math.max(d.y1, r.y1) } : { ...r }; this.stage.invalidate() }
  private blowAt(x: number, y: number, force = 1, quiet = false) {
    // rubbed harder than 1.7 the stone would go below its neighbours
    const s = this.block.strike(this.tool, x, y, this.r, this.dir.x, this.dir.y, this.tool === 'abrasive' ? Math.min(1.7, force * setting('games', 'carve')) : force * setting('games', 'carve')); if (!s) return
    this.mark(s.r); this.hit = 1; if (!quiet) cueTool(this.tool, s.gone); if (!still() && !quiet && s.gone > 0.02) this.fly(x, y, Math.min(1, s.gone / 6))
  }
  private fly(x: number, y: number, k: number) {
    const p = new THREE.Vector3(x / W - 0.5, (y / H - 0.5) * TALL, -this.block.at(x, y) + 0.012).applyMatrix4(this.root.matrixWorld), n = this.tool === 'abrasive' ? 0 : this.tool === 'point' ? 2 + Math.round(k * 5) : 2
    for (let i = 0; i < n; i++) { const b = this.bits[(this.next = (this.next + 1) % this.bits.length)]; b.p.copy(p); b.v.set((Math.random() - 0.5) * 0.9 + this.dir.x * 0.5, Math.random() * 0.9 + this.dir.y * 0.3, 0.5 + Math.random() * 1.1); b.r.set(Math.random() * 6, Math.random() * 6, 0); b.s = (this.tool === 'point' ? 0.005 + 0.012 * Math.random() ** 2 : 0.003 + Math.random() * 0.004) * Math.sqrt(this.size); b.life = 1.6 }
    for (let i = 0; i < (this.tool === 'abrasive' ? 1 : 2); i++) { const j = (this.nextP = (this.nextP + 1) % 90); this.puffs[j * 4 + 3] = 1; this.dust.geometry.attributes.position.setXYZ(j, p.x + (Math.random() - 0.5) * 0.04, p.y + (Math.random() - 0.5) * 0.04, p.z + 0.02); this.puffV[j].set((Math.random() - 0.5) * 0.16, 0.02 + Math.random() * 0.1, 0.14 + Math.random() * 0.16) }
  }
  private tick(dt: number): boolean {
    let more = false; const calm = still()
    if (this.down || this.busy) {
      more = true
      if (this.busy) this.apprentice(calm ? 4000 : 26)
      else {
        const dx = this.aim.x - this.cur.x, dy = this.aim.y - this.cur.y, far = Math.hypot(dx, dy), gap = this.r * (this.tool === 'point' ? 0.42 : this.tool === 'abrasive' ? 0.3 : 0.24); if (far > 1.5) { const q = Math.min(1, far / 14); this.dir.x += (dx / far - this.dir.x) * q; this.dir.y += (dy / far - this.dir.y) * q }
        const n = Math.min(14, Math.floor(far / gap)); for (let i = 0; i < n; i++) { this.cur.x += (dx / far) * gap; this.cur.y += (dy / far) * gap; const j = this.tool === 'point' ? this.r * 0.16 : 0; this.blowAt(this.cur.x + (Math.random() - 0.5) * j, this.cur.y + (Math.random() - 0.5) * j) }
        this.wait -= dt; if (n) this.wait = 1 / PACE[this.tool]; else if (this.wait <= 0) { this.wait = 1 / PACE[this.tool]; this.cur.x = this.aim.x; this.cur.y = this.aim.y; const j = this.tool === 'point' ? this.r * 0.4 : 0; this.blowAt(this.cur.x + (Math.random() - 0.5) * j, this.cur.y + (Math.random() - 0.5) * j) }
      }
    }
    const k = calm ? 1 : 1 - Math.exp(-dt * 9); this.turnNow += (this.turn - this.turnNow) * k; if (Math.abs(this.turn - this.turnNow) > 0.001) more = true; else this.turnNow = this.turn; this.root.rotation.y = this.turnNow; this.root.position.x = 0; this.root.updateMatrixWorld()
    // chips and dust
    let any = false; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), floor = -TALL / 2 + 0.006
    this.bits.forEach((b, i) => { if (b.life <= 0) return; any = true; b.life -= dt; b.v.y -= 4.6 * dt; b.p.addScaledVector(b.v, dt); b.r.x += dt * 9 * b.v.z; if (b.p.y < floor && b.p.z < 0.62) { b.p.y = floor; b.v.set(b.v.x * 0.3, -b.v.y * 0.22, b.v.z * 0.3) } const s = b.s * Math.min(1, b.life * 3); m.compose(b.p, q.setFromEuler(b.r), new THREE.Vector3(s, s * 0.55, s)); if (b.life <= 0) m.makeScale(0, 0, 0); this.chips.setMatrixAt(i, m) }); if (any) { this.chips.instanceMatrix.needsUpdate = true; more = true }
    let dusty = false; const P = this.dust.geometry.attributes.position, L = this.dust.geometry.attributes.life; for (let i = 0; i < 90; i++) { let a = this.puffs[i * 4 + 3]; if (a <= 0) continue; dusty = true; a = Math.max(0, a - dt * 0.75); this.puffs[i * 4 + 3] = a; const v = this.puffV[i]; v.multiplyScalar(Math.exp(-dt * 1.2)); P.setXYZ(i, P.getX(i) + v.x * dt, P.getY(i) + v.y * dt, P.getZ(i) + v.z * dt); L.setX(i, a) } if (dusty) { P.needsUpdate = L.needsUpdate = true; more = true }
    // the tool leans against the way it is pushed, and jumps a little at each blow
    const u = this.mat.uniforms; this.hit = Math.max(0, this.hit - dt * 14); if (this.hit > 0) more = true; this.shown += ((this.cur.on || this.down ? 1 : 0) - this.shown) * (calm ? 1 : 1 - Math.exp(-dt * 18)); this.hand.visible = this.shown > 0.3
    const tip = new THREE.Vector3(this.cur.x / W - 0.5, (this.cur.y / H - 0.5) * TALL, -this.block.at(this.cur.x, this.cur.y) + 0.004).applyMatrix4(this.root.matrixWorld); this.hand.position.copy(tip); this.hand.scale.setScalar(this.tool === 'abrasive' ? this.size * 1.05 : 0.7 + 0.45 * this.size)
    if (this.tool === 'abrasive') this.hand.rotation.set(Math.PI / 2 - 0.12, 0, 0); else { const up = new THREE.Vector3(0.42 - this.dir.x * 0.34, 0.44 - this.dir.y * 0.26, 0.62).normalize(); this.hand.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up); if (this.down && !calm) this.hand.position.addScaledVector(up, 0.012 * (1 - this.hit)) }
    u.uCursor.value.set(this.cur.on || this.down ? this.cur.x / W : -9, this.cur.y / H); u.uR.value = this.r / W
    const el = Math.sqrt(Math.max(0.03, 1 - Math.min(0.97, this.light.x ** 2 + this.light.y ** 2))), lw = new THREE.Vector3(this.light.x, this.light.y, el).normalize(); this.wall.uniforms.uAt.value.set(lw.x * 1.5, lw.y * 1.1 - 0.35); this.key.position.copy(lw).multiplyScalar(4); u.uL.value.copy(lw).applyQuaternion(q.copy(this.root.quaternion).invert()).normalize(); u.uEye.value.copy(this.stage.camera.position).applyMatrix4(this.inv.copy(this.root.matrixWorld).invert())
    this.flush(); return more
  }
  private apprentice(n: number) {
    const was = this.tool, size = this.size; this.tool = 'point'; this.size = 1.25
    let k = 0; for (; k < n; k++) { const at = this.block.most(0.02); if (!at) break; const a = Math.random() * 6.28; this.dir = { x: Math.cos(a), y: Math.sin(a) }; this.blowAt(at[0], at[1], 1.7, k % 9 !== 0); this.cur = { x: at[0], y: at[1], on: true } }
    this.tool = was; this.size = size; if (k < n) { this.busy = false; this.cur.on = false; this.block.end(); this.onChange() }
  }
  /** Heights averaged over a small and a large neighbourhood, for hollows and for light that travels in the stone. */
  private blur(r: Rect) {
    const { d } = this.block, s = this.soft, x0 = Math.max(0, (r.x0 >> 2) - 1), x1 = Math.min(SW, (r.x1 >> 2) + 2), y0 = Math.max(0, (r.y0 >> 2) - 1), y1 = Math.min(SH, (r.y1 >> 2) + 2), at = (x: number, y: number) => s[(clamp(y, 0, SH - 1) * SW + clamp(x, 0, SW - 1)) * 4 + 3]
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { let v = 0; for (let j = 0; j < 4; j++) { const a = (y * 4 + j) * W + x * 4; v += d[a] + d[a + 1] + d[a + 2] + d[a + 3] } s[(y * SW + x) * 4 + 3] = v / 16 }
    const px0 = Math.max(0, x0 - 12), px1 = Math.min(SW, x1 + 12), py0 = Math.max(0, y0 - 12), py1 = Math.min(SH, y1 + 12)
    for (let y = py0; y < py1; y++) for (let x = px0; x < px1; x++) { let a = 0, b = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { a += at(x + i * 2, y + j * 2); b += at(x + i * 6, y + j * 6) + at(x + i * 11, y + j * 11) } const k = (y * SW + x) * 4; this.softH[k] = THREE.DataUtils.toHalfFloat(a / 9); this.softH[k + 1] = THREE.DataUtils.toHalfFloat(b / 18); this.softH[k + 3] = 15360 }
    this.sT.needsUpdate = true
  }
  private flush() {
    const r = this.dirty; if (!r) return; this.dirty = null; this.blur(r)
    const R = this.stage.renderer, gl = R.getContext() as WebGL2RenderingContext, st = R.state as unknown as { bindTexture: (t: number, x: WebGLTexture) => void; pixelStorei: (n: number, v: number) => void; activeTexture: (u?: number) => void }
    for (const [t, data, fmt, type] of [[this.dT, this.block.d, gl.RED, gl.FLOAT], [this.fT, this.block.f, gl.RGBA, gl.UNSIGNED_BYTE]] as const) {
      const g = (R.properties.get(t) as { __webglTexture?: WebGLTexture }).__webglTexture; if (!g || (r.x1 - r.x0) * (r.y1 - r.y0) > W * H * 0.6) { t.needsUpdate = true; continue }
      st.activeTexture(); st.bindTexture(gl.TEXTURE_2D, g); st.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0); st.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0); st.pixelStorei(gl.UNPACK_ALIGNMENT, 1); st.pixelStorei(gl.UNPACK_ROW_LENGTH, W); st.pixelStorei(gl.UNPACK_SKIP_PIXELS, r.x0); st.pixelStorei(gl.UNPACK_SKIP_ROWS, r.y0)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, r.x0, r.y0, r.x1 - r.x0, r.y1 - r.y0, fmt, type, data as ArrayBufferView); st.pixelStorei(gl.UNPACK_ROW_LENGTH, 0); st.pixelStorei(gl.UNPACK_SKIP_PIXELS, 0); st.pixelStorei(gl.UNPACK_SKIP_ROWS, 0)
    }
  }
  /** A clean picture: no tool, no ring. */
  async save() { const on = this.cur.on, a = this.hand.visible; this.hand.visible = false; this.mat.uniforms.uCursor.value.set(-9, 0); const show = this.mat.uniforms.uShow.value; this.mat.uniforms.uShow.value = 0; const ok = await this.stage.save('carving'); this.cur.on = on; this.hand.visible = a; this.mat.uniforms.uShow.value = show; this.stage.invalidate(); return ok }
  dispose() { this.dead = true; clearTimeout(this.lift); this.sT.dispose(); this.stage.dispose() }
}
