import * as THREE from 'three'
import { clamp, Stage, still, stone, studio, wall } from '../kit'
import { get } from '../../engine/state'

export interface LL { lat: number; lon: number }
const R = Math.PI / 180, RISE = 0.014
/** A place on a ball of radius r. Longitude 0 faces +z. */
export const spot = (p: LL, r = 1) => new THREE.Vector3(Math.cos(p.lat * R) * Math.sin(p.lon * R), Math.sin(p.lat * R), Math.cos(p.lat * R) * Math.cos(p.lon * R)).multiplyScalar(r)
export const lonLat = (v: THREE.Vector3): LL => { const n = v.clone().normalize(); return { lat: Math.asin(clamp(n.y, -1, 1)) / R, lon: Math.atan2(n.x, n.z) / R } }

/** Coast, water and lines drawn flat: red the land, green rivers, lakes and the net of lines, softened by the card's own smaller copies. */
async function chart(size: number): Promise<THREE.Texture> {
  const w = (await (await fetch('/games/world.json')).json()) as { q: number; land: number[][]; lakes: number[][]; rivers: number[][] }, c = document.createElement('canvas'), g = c.getContext('2d')!, W = (c.width = size), H = (c.height = size / 2)
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H)
  const path = (l: number[][], shut: boolean) => { g.beginPath(); for (const p of l) { let x = 0, y = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; y += p[i + 1]; const a = (x / w.q / 360 + 0.5) * W, b = (0.5 - y / w.q / 180) * H; if (i) g.lineTo(a, b); else g.moveTo(a, b) } if (shut) g.closePath() } }
  g.fillStyle = '#f00'; path(w.land, true); g.fill('evenodd'); g.fillStyle = '#000'; path(w.lakes, true); g.fill()
  g.globalCompositeOperation = 'lighter'; g.strokeStyle = '#0f0'; g.lineJoin = g.lineCap = 'round'; g.lineWidth = W / 2400; path(w.rivers, false); g.stroke()
  g.strokeStyle = '#00f'; g.lineWidth = W / 3000; g.beginPath(); for (let k = 0; k < 24; k++) { g.moveTo((k / 24) * W, H / 18); g.lineTo((k / 24) * W, (H * 17) / 18) } for (let k = 1; k < 12; k++) { g.moveTo(0, (k / 12) * H); g.lineTo(W, (k / 12) * H) } g.stroke()
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.flipY = true; return t
}
const VS = `uniform sampler2D uMap; varying vec3 vO; varying vec3 vE; varying vec3 vW; void main(){ vec3 n = normalize(position); vec2 uv = vec2(atan(n.x, n.z)/6.2831853 + .5, asin(clamp(n.y,-1.,1.))/3.1415927 + .5); float h = textureLod(uMap, uv, 2.5).r; vO = n; vec4 w = modelMatrix*vec4(n*(1. + ${RISE}*h), 1.); vW = w.xyz; vE = cameraPosition - w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`
const FS = `
uniform sampler2D uMap, uC, uS, uN; uniform vec3 uL; uniform mat3 uR; uniform vec4 uHint; uniform float uSize; varying vec3 vO; varying vec3 vE; varying vec3 vW;
vec2 at(vec3 n){ return vec2(atan(n.x, n.z)/6.2831853 + .5, asin(clamp(n.y,-1.,1.))/3.1415927 + .5); }
vec4 S(vec2 u, float l){ return textureLod(uMap, u, l); }
float H(vec2 u, float l){ vec4 a = S(u, l), b = S(u, l + 2.2); return a.r*.55 + b.r*.45 - a.g*.5*a.r - a.b*.16; }
vec3 tri(sampler2D t, vec3 p, vec3 w){ return texture2D(t, p.zy).rgb*w.x + texture2D(t, p.xz).rgb*w.y + texture2D(t, p.xy).rgb*w.z; }
void main(){
  vec3 o = normalize(vO), w = pow(abs(o), vec3(5.)); w /= w.x + w.y + w.z; vec2 u = at(o); float cl = max(.12, sqrt(1. - o.y*o.y));
  // the texture's own size on the screen, worked out from the ball so that the seam at the date line does not show
  float l = clamp(log2(length(fwidth(o))*uSize/6.2831853*.8), 0., 6.), e = exp2(l)*1.1/uSize; vec2 ex = vec2(e/cl, 0.), ey = vec2(0., e*2.);
  vec4 m = S(u, l); float hx = H(u + ex, l) - H(u - ex, l), hy = H(u + ey, l) - H(u - ey, l), land = smoothstep(.35, .65, m.r);
  vec3 east = normalize(vec3(o.z, 0., -o.x)), north = cross(o, east); float k = .0105/(2.*e*6.2831853);
  vec3 g = tri(uN, o*2.6, w)*2. - 1.; vec3 n = normalize(o - (east*hx + north*hy)*k + (east*g.x + north*g.y)*mix(.05, .3, land));
  float hollow = clamp(S(u, l + 3.4).r - m.r, 0., 1.)*(1. - land), rub = tri(uC, o*1.9, w).g/.42;
  vec3 stone = mix(vec3(.46,.33,.21), vec3(.56,.43,.29), S(u, 5.).r)*mix(.62, 1.12, clamp(rub, 0., 1.4)/1.4), sea = vec3(.040,.066,.074)*(.55 + .75*tri(uS, o*1.5, w).g/.06); vec3 col = mix(sea, stone, land); col = mix(col, vec3(.05,.085,.09), m.g*land*.85); col = mix(col, mix(vec3(.30,.22,.12), stone*.62, land), m.b*.5);
  n = normalize(uR*n); vec3 V = normalize(vE), L = normalize(uL), Hf = normalize(L + V); float nl = max(0., dot(n, L)), rough = mix(.26, .8, land), a = rough*rough, nh = max(0., dot(n, Hf)), d = nh*nh*(a*a - 1.) + 1., fr = .04 + .96*pow(1. - max(0., dot(V, Hf)), 5.);
  float ao = 1. - hollow*.75; vec3 amb = mix(vec3(.12,.085,.06), vec3(.24,.24,.27), n.y*.5 + .5); vec3 c = col*(vec3(1.,.84,.64)*1.75*nl + amb*ao) + vec3(1.,.9,.75)*2.7*nl*fr*a*a/(3.1416*d*d);
  vec3 r = reflect(-V, n); float win = smoothstep(.72, .80, dot(r, normalize(vec3(-.75,.45,.5)))); c += (vec3(1.,.82,.6)*win*.8 + vec3(.12,.10,.09)*smoothstep(-.3, .9, r.y))*(.05 + .7*pow(1. - max(0., dot(n, V)), 4.))*mix(1., .1, land);
  if (uHint.w > 0.) { float h = dot(o, uHint.xyz), q = smoothstep(uHint.w - .004, uHint.w + .004, h); c = mix(c*.42, c, q) + vec3(1.,.66,.3)*.6*(1. - smoothstep(.0, .006, abs(h - uHint.w))); }
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

export class AtlasScene {
  stage: Stage; onPick: (p: LL) => void = () => {}; ready = false
  private ball: THREE.Mesh; private mat: THREE.ShaderMaterial; private root = new THREE.Group(); private pin = this.nail('#f2ac5c'); private home = this.nail('#f7e6c0'); private arc: THREE.Mesh | null = null; private arcT = 0; private at = { lon: 40, lat: 24 }; private to = { lon: 40, lat: 24 }; private near = 1; private nearTo = 1; private fingers = new Map<number, { x: number; y: number }>(); private moved = 0; private spread = 0; private dead = false; private aim: THREE.Mesh; private sun = new THREE.DirectionalLight('#ffe2bd', 3)
  private drop = 0
  constructor(host: HTMLElement) {
    const s = (this.stage = new Stage(host, { label: 'A globe carved in stone. Drag to turn it, tap to put your pin. With the keyboard: arrow keys turn it under the ring in the middle, Enter puts the pin there, plus and minus come nearer and go back.' })), r = s.renderer, size = Math.min(get().tier === 'low' ? 2048 : 4096, r.capabilities.maxTextureSize)
    const blank = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1); blank.needsUpdate = true
    this.mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uMap: { value: blank }, uC: { value: blank }, uS: { value: blank }, uN: { value: blank }, uL: { value: new THREE.Vector3(-0.62, 0.55, 0.62) }, uR: { value: new THREE.Matrix3() }, uHint: { value: new THREE.Vector4() }, uSize: { value: size } } })
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(1, 192, 128), this.mat); this.ball.visible = false; this.root.add(this.ball, this.pin, this.home); this.pin.visible = this.home.visible = false; s.scene.add(this.root); s.scene.background = wall(0.3, 0.42); s.scene.environment = studio(r); this.sun.position.set(-3, 2.7, 3); s.scene.add(this.sun)
    // a brass meridian and a turned foot
    const brass = new THREE.MeshStandardMaterial({ color: '#a87b3d', metalness: 1, roughness: 0.34 }), ring = new THREE.Mesh(new THREE.TorusGeometry(1.115, 0.017, 12, 160), brass), foot = new THREE.Mesh(new THREE.LatheGeometry([[0, -1.62], [0.5, -1.62], [0.5, -1.57], [0.44, -1.55], [0.3, -1.52], [0.12, -1.42], [0.07, -1.3], [0.1, -1.24], [0.055, -1.19], [0.05, -1.11]].map(([x, y]) => new THREE.Vector2(x, y)), 64), new THREE.MeshStandardMaterial({ color: '#4b4038', roughness: 0.42 })); ring.rotation.y = Math.PI / 2 - 0.42; ring.scale.set(1, 1, 1); s.scene.add(ring, foot)
    this.aim = new THREE.Mesh(new THREE.RingGeometry(0.026, 0.031, 48), new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, depthTest: false })); this.aim.visible = false; s.scene.add(this.aim)
    s.resized = () => this.frame(); s.tick = (dt) => this.tick(dt); this.listen(s.canvas)
  }
  async load() { const [m, c, sea, n] = await Promise.all([chart(this.mat.uniforms.uSize.value as number), stone(3, 'c'), stone(5, 'c'), stone(1, 'n')]); if (this.dead) { [m, c, sea, n].forEach((t) => t.dispose()); return } const u = this.mat.uniforms; c.colorSpace = sea.colorSpace = THREE.LinearSRGBColorSpace; u.uMap.value = m; u.uC.value = c; u.uS.value = sea; u.uN.value = n; this.ball.visible = true; this.ready = true; this.stage.invalidate() }
  private nail(c: string) { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: c, metalness: 0.85, roughness: 0.28, emissive: c, emissiveIntensity: 0.12 }), a = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0022, 0.075, 10), m), b = new THREE.Mesh(new THREE.SphereGeometry(0.0145, 20, 14), m); a.position.y = 0.0375; b.position.y = 0.08; g.add(a, b); return g }
  private stick(g: THREE.Group, p: LL) { const v = spot(p); g.position.copy(v); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); g.visible = true }
  put(p: LL) { this.stick(this.pin, p); this.drop = still() ? 0 : 1; this.stage.invalidate() }
  /** The place under the ring in the middle. */
  middle(): LL { return { ...this.to } }
  turn(x: number, y: number) { const k = 7 / this.nearTo; this.to.lon += x * k; this.to.lat = clamp(this.to.lat + y * k, -80, 80); this.aim.visible = true; this.stage.invalidate() }
  zoom(k: number) { this.nearTo = clamp(this.nearTo * k, 1, 4); this.stage.invalidate() }
  hint(p: LL | null, off = 0) { const u = this.mat.uniforms.uHint.value as THREE.Vector4; if (!p) u.set(0, 0, 0, 0); else { const v = spot({ lat: clamp(p.lat + 7 * Math.sin(off), -80, 80), lon: p.lon + 11 * Math.cos(off) }); u.set(v.x, v.y, v.z, Math.cos(21 * R)); this.look({ lat: p.lat, lon: p.lon }) } this.stage.invalidate() }
  look(p: LL, near?: number) { let d = (((p.lon - this.to.lon) % 360) + 540) % 360 - 180; if (d === -180) d = 180; this.to = { lon: this.to.lon + d, lat: clamp(p.lat, -60, 60) }; if (near) this.nearTo = near; this.stage.invalidate() }
  /** The answer: a second pin, and a line of gold laid between the two. */
  reveal(guess: LL, truth: LL, d: number) {
    this.aim.visible = false; this.hint(null); this.stick(this.home, truth); const a = spot(guess), b = spot(truth), w = a.angleTo(b), pts: THREE.Vector3[] = []
    if (w > 0.012 && w < 3.1) { const s = Math.sin(w); for (let i = 0; i <= 72; i++) { const t = i / 72; pts.push(a.clone().multiplyScalar(Math.sin((1 - t) * w) / s).addScaledVector(b, Math.sin(t * w) / s).multiplyScalar(1.017 + Math.min(0.2, w * 0.13) * Math.sin(t * Math.PI))) } this.arc = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 110, 0.0042, 8), (this.home.children[0] as THREE.Mesh).material); this.root.add(this.arc); this.arcT = still() ? 1 : 0; this.arc.geometry.setDrawRange(0, still() ? Infinity : 0) }
    const mid = lonLat(a.add(b).lengthSq() > 0.01 ? a : b); this.look(mid, d < 700 ? 2.1 : d < 2500 ? 1.45 : 1); this.stage.invalidate()
  }
  clear() { this.pin.visible = this.home.visible = false; if (this.arc) { this.root.remove(this.arc); this.arc.geometry.dispose(); this.arc = null } this.hint(null); this.nearTo = 1; this.stage.invalidate() }
  private frame() { const { w, h } = this.stage.open, c = this.stage.camera, t = Math.tan((c.fov * Math.PI) / 360), d = Math.max(1.3 / t / (h / this.stage.h), 1.24 / (t * c.aspect) / (w / this.stage.w)); this.far = d; this.view() }
  private far = 6
  private view() { const c = this.stage.camera, d = 1.02 + (this.far - 1.02) / this.near, y = -0.13 / this.near; c.position.set(0, y, d); c.near = 0.02; c.lookAt(0, y, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(); this.aim.position.set(0, 0, 1.03); this.aim.scale.setScalar(1.3 / this.near) }
  private hit(e: { clientX: number; clientY: number }): LL | null { const r = new THREE.Raycaster(); r.setFromCamera(this.stage.ndc(e), this.stage.camera); const p = r.ray.intersectSphere(new THREE.Sphere(new THREE.Vector3(), 1.006), new THREE.Vector3()); return p ? lonLat(p.applyQuaternion(this.root.quaternion.clone().invert())) : null }
  private listen(c: HTMLCanvasElement) {
    c.style.cursor = 'grab'
    c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (this.fingers.size === 1) this.moved = 0; else { const [a, b] = [...this.fingers.values()]; this.spread = Math.hypot(a.x - b.x, a.y - b.y); this.moved = 99 } })
    c.addEventListener('pointermove', (e) => { const f = this.fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; this.moved += Math.abs(dx) + Math.abs(dy)
      if (this.fingers.size > 1) { const [a, b] = [...this.fingers.values()], q = Math.hypot(a.x - b.x, a.y - b.y); if (this.spread > 0) this.zoom(q / this.spread); this.spread = q; return }
      if (this.moved > 5) { this.aim.visible = false; const k = 118 / (Math.min(this.stage.open.h, this.stage.open.w) * this.near); this.to.lon -= dx * k; this.to.lat = clamp(this.to.lat + dy * k, -80, 80); this.stage.invalidate() } })
    const up = (e: PointerEvent) => { if (!this.fingers.delete(e.pointerId)) return; if (this.moved <= 6 && e.type === 'pointerup') { const p = this.hit(e); if (p) this.onPick(p) } }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up)
    c.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY * 0.0014)) }, { passive: false })
  }
  private tick(dt: number) {
    const k = still() ? 1 : 1 - Math.exp(-dt * (this.fingers.size ? 26 : 5.5)), a = this.at, t = this.to; a.lon += (t.lon - a.lon) * k; a.lat += (t.lat - a.lat) * k; this.near += (this.nearTo - this.near) * k; let more = Math.abs(t.lon - a.lon) + Math.abs(t.lat - a.lat) > 0.02 || Math.abs(this.nearTo - this.near) > 0.002
    this.root.quaternion.setFromEuler(new THREE.Euler(a.lat * R, 0, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a.lon * R)); this.root.updateMatrixWorld(); (this.mat.uniforms.uR.value as THREE.Matrix3).setFromMatrix4(this.root.matrixWorld); this.view()
    if (this.drop > 0) { this.drop = Math.max(0, this.drop - dt * 4.5); more = true } this.pin.children.forEach((m, i) => { m.position.y = (i ? 0.08 : 0.0375) + 0.16 * this.drop * this.drop }); const g = 1.25 / Math.sqrt(this.near); this.pin.scale.setScalar(g); this.home.scale.setScalar(g)
    if (this.arc && this.arcT < 1) { this.arcT = Math.min(1, this.arcT + dt * 0.9); const n = this.arc.geometry.index!.count; this.arc.geometry.setDrawRange(0, Math.floor((n / 48) * this.arcT) * 48); more = true }
    return more
  }
  dispose() { this.dead = true; this.stage.dispose() }
}
