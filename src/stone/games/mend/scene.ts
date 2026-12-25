import { tr } from '../../i18n'
import { games } from '../../i18n/more/games'
import * as THREE from 'three'
import { setting } from '../../sutradhar/lines'
import { clamp, model, noise, Stage, still, stone, studio, wall } from '../kit'
import { about, answer, away, muddle, mul, neighbours, STEP, type Answer, type Level, type Quat } from './rules'

/** Fresh breaks show the stone's own colour, lighter than its old skin. */
const RAW: Record<string, string> = { 'cycladic-figure': '#fff3df', octavia: '#ffffff', mourner: '#fff0d8', gudea: '#8d867c' }
interface Bit { o: THREE.Group; home: THREE.Vector3; seat: THREE.Vector3; to: THREE.Vector3; q: THREE.Quaternion; low: number; size: number; set: boolean; ghost: THREE.Mesh; meshes: THREE.Mesh[]; volume: number }
const Q = (q: THREE.Quaternion): Quat => [q.x, q.y, q.z, q.w]

export class MendScene {
  stage: Stage; level: Level = 'gentle'; held = -1; onChange: () => void = () => {}; onSay: (a: Answer | 'back') => void = () => {}
  private bits: Bit[] = []; private near: boolean[][] = []; private table = new THREE.Group(); private figure = new THREE.Group(); private key: THREE.DirectionalLight; private orbit = { a: 0, e: 0.3, ta: 0, te: 0.3 }; private drag: { id: number; mode: 'move' | 'turn' | 'orbit'; x: number; y: number; off: THREE.Vector3 } | null = null; private flash = 0; private dead = false; private round = 0; private spin = 0; private done = false; private second: { x: number; y: number } | null = null
  constructor(host: HTMLElement) {
    const s = (this.stage = new Stage(host, { shadows: true, label: tr().part(games)('mend.canvas') })), sc = s.scene
    sc.background = wall(); sc.environment = studio(s.renderer); sc.environmentIntensity = 0.55
    this.key = new THREE.DirectionalLight('#ffe3c0', 3); this.key.position.set(-2.4, 3.6, 2.4); this.key.castShadow = true; this.key.shadow.mapSize.set(2048, 2048); const k = this.key.shadow.camera; k.left = k.bottom = -1.9; k.right = k.top = 1.9; k.near = 1; k.far = 9; this.key.shadow.bias = -0.0005; this.key.shadow.normalBias = 0.006; this.key.shadow.radius = 3; sc.add(this.key)
    const back = new THREE.DirectionalLight('#aac4ff', 0.9); back.position.set(2.5, 2, -3); sc.add(back); sc.add(this.table); this.table.add(this.figure)
    // a table of dark stone with a felt pad to lay the pieces on
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.44, 0.09, 96), new THREE.MeshStandardMaterial({ color: '#59483a', roughness: 0.78 })); top.position.y = -0.047; top.receiveShadow = true; sc.add(top)
    const felt = new THREE.Mesh(new THREE.CircleGeometry(1.29, 96), new THREE.MeshStandardMaterial({ color: '#3b342e', roughness: 1 })); felt.rotation.x = -Math.PI / 2; felt.position.y = 0.0005; felt.receiveShadow = true; sc.add(felt)
    void Promise.all([stone(4, 'c'), stone(4, 'n')]).then(([c, n]) => { if (this.dead) return; c.repeat.set(4, 4); n.repeat.set(4, 4); const m = top.material; m.map = c; m.normalMap = n; m.color.set('#a08c78'); m.needsUpdate = true; s.invalidate() }).catch(() => {})
    s.resized = () => this.frame(); s.tick = (dt) => this.tick(dt); this.listen(s.canvas)
  }
  async open(id: string, level: Level) {
    const round = ++this.round; this.clear(); this.level = level; const [g, c, n] = await Promise.all([model(`/games/mend/${id}.glb`), stone(3, 'c'), stone(1, 'n')]); if (this.dead || round !== this.round) return
    const whole = new THREE.Box3().setFromObject(g), h = whole.max.y - whole.min.y, k = 1 / h, mid = whole.getCenter(new THREE.Vector3()), pts: Float32Array[] = []
    const raw = new THREE.MeshStandardMaterial({ map: c, normalMap: n, roughness: 0.97, color: RAW[id] ?? '#fff' }), ghost = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uA: { value: 1 } }, vertexShader: 'varying vec3 n; varying vec3 e; void main(){ vec4 p = modelViewMatrix*vec4(position,1.); n = normalMatrix*normal; e = -p.xyz; gl_Position = projectionMatrix*p; }', fragmentShader: 'varying vec3 n; varying vec3 e; uniform float uA; void main(){ float f = 1.-abs(dot(normalize(n),normalize(e))); gl_FragColor = vec4(vec3(1.,.76,.48)*(.35+f), uA*(.035+.3*pow(f,2.2))); }' })
    let tint = new THREE.Color('#cbbba6')
    for (const node of [...g.children]) {
      const home = node.position.clone().sub(new THREE.Vector3(mid.x, whole.min.y, mid.z)).multiplyScalar(k), o = new THREE.Group(), meshes: THREE.Mesh[] = [], cap: number[] = [], v = new THREE.Vector3(); node.position.set(0, 0, 0); node.updateMatrixWorld(true); let low = 0, size = 0, gm: THREE.Mesh | null = null
      node.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh) return; const G = m.geometry.clone().applyMatrix4(m.matrixWorld).scale(k, k, k), P = G.attributes.position, broken = (m.material as THREE.Material).name === 'break'
        for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); low = Math.min(low, v.y); size = Math.max(size, v.length()); if (broken) cap.push(v.x + home.x, v.y + home.y, v.z + home.z) }
        const M = broken ? raw : (m.material as THREE.MeshStandardMaterial); if (!broken) { M.roughness = 0.62; tint = M.color; M.side = THREE.FrontSide } const q = new THREE.Mesh(G, M); q.castShadow = q.receiveShadow = true; o.add(q); meshes.push(q); if (!broken) gm = new THREE.Mesh(G, ghost) })
      gm ??= new THREE.Mesh(meshes[0].geometry, ghost); (gm as THREE.Mesh).position.copy(home); this.figure.add(gm); this.figure.add(o); pts.push(new Float32Array(cap))
      this.bits.push({ o, home, seat: new THREE.Vector3(), to: new THREE.Vector3(), q: new THREE.Quaternion(), low, size, set: false, ghost: gm, meshes, volume: (node.userData.volume as number) ?? 0 })
    }
    void tint; this.near = neighbours(pts, 0.012); this.figure.position.set(0, 0, -0.28); this.deal(); this.frame()
  }
  /** Lays the pieces round the table; the lowest one already stands. */
  private deal() {
    const order = this.bits.map((_, i) => i).sort((a, b) => this.bits[a].home.y + this.bits[a].low - this.bits[b].home.y - this.bits[b].low), foot = order[0], rest = order.slice(1).sort((a, b) => ((a * 7919) % 13) - ((b * 7919) % 13)), n = rest.length, tall = this.stage.open.w < this.stage.open.h
    this.done = false; this.held = -1; Object.assign(this.orbit, { a: 0, ta: 0, te: 0.3 })
    for (const b of this.bits) { b.set = false; b.ghost.visible = this.level === 'gentle' }
    const f = this.bits[foot]; f.set = true; f.ghost.visible = false; f.to.copy(f.home); f.o.position.copy(f.home); f.o.quaternion.identity(); f.q.identity()
    rest.forEach((i, j) => { const b = this.bits[i], t = n === 1 ? 0.5 : j / (n - 1), a = lerpA(tall ? -1.25 : -1.72, tall ? 1.25 : 1.72, t), r = (tall ? 0.74 : 0.86) + (j % 2 ? 0.17 : -0.1); b.q.set(...muddle(this.level, Math.random)); b.seat.set(Math.sin(a) * r, 0, Math.cos(a) * r * 0.86 + 0.06).sub(this.figure.position) })
    // room round every piece, and none behind the bench or off the felt
    for (let pass = 0; pass < 60; pass++) for (const i of rest) for (const j of [...rest, foot]) { if (i === j) continue; const a = this.bits[i], b = this.bits[j], q = j === foot ? b.home : b.seat, dx = a.seat.x - q.x, dz = a.seat.z - q.z, d = Math.hypot(dx, dz) || 0.01, need = (a.size + b.size) * 0.82; if (d < need) { a.seat.x += (dx / d) * (need - d) * 0.4; a.seat.z += (dz / d) * (need - d) * 0.4 } const z = a.seat.z - 0.28, l = Math.hypot(a.seat.x, z), max = 1.2 - a.size * 0.4; if (l > max) { a.seat.x *= max / l; a.seat.z = (z * max) / l + 0.28 } }
    for (const i of rest) { const b = this.bits[i]; this.rest(b); b.o.position.copy(b.to); b.o.quaternion.copy(b.q) }
    this.stage.invalidate(); this.onChange()
  }
  again() { this.deal() }
  /** A loose piece lies on the felt, on whatever side is down. */
  private rest(b: Bit) { let low = 0; const v = new THREE.Vector3(); for (const m of b.meshes) { const P = m.geometry.attributes.position; for (let i = 0; i < P.count; i += 3) { low = Math.min(low, v.fromBufferAttribute(P, i).applyQuaternion(b.q).y) } } b.to.set(b.seat.x, -low + 0.002, b.seat.z) }
  get left() { return this.bits.filter((b) => !b.set).length } get total() { return this.bits.length }
  take(i: number) { if (i === this.held) return; this.putDown(); this.held = i; if (i >= 0) { const b = this.bits[i]; b.to.copy(b.o.position); b.to.y = Math.max(b.to.y, 0.32); if (!this.drag) { b.to.x += (b.home.x - b.to.x) * 0.25; b.to.z = b.home.z + 0.02 } } this.stage.invalidate(); this.onChange() }
  next(d = 1) { const free = this.bits.map((_, i) => i).filter((i) => !this.bits[i].set); if (!free.length) return; const at = free.indexOf(this.held); this.take(free[(at + d + free.length) % free.length]) }
  private putDown() { const b = this.bits[this.held]; if (b && !b.set) this.rest(b); this.held = -1 }
  /** An eighth of a turn, as seen by the visitor. */
  turn(axis: 'x' | 'y' | 'z', d: number) { const b = this.bits[this.held]; if (!b) return; const n = mul(about(axis, d * STEP), Q(b.q)); b.q.set(...n).normalize(); noise.set(); this.stage.invalidate() }
  move(x: number, y: number) { const b = this.bits[this.held]; if (!b) return; const r = new THREE.Vector3(1, 0, 0).applyQuaternion(this.stage.camera.quaternion); r.y = 0; b.to.addScaledVector(r.normalize(), x * 0.05); b.to.y = clamp(b.to.y + y * 0.05, 0, 1.25); this.toPlane(b); this.stage.invalidate() }
  /** Slides a piece along the line of sight on to the plane its place lies in, so aiming needs two directions, not three. */
  private toPlane(b: Bit) { const c = this.stage.camera, f = c.getWorldDirection(new THREE.Vector3()), eye = c.position.clone().sub(this.figure.position), d = b.to.clone().sub(eye), k = b.home.clone().sub(eye).dot(f) / Math.max(0.05, d.dot(f)); b.to.copy(eye).addScaledVector(d, k) }
  /** Tries the held piece where it is. */
  set(): Answer | null {
    const b = this.bits[this.held]; if (!b) return null; this.toPlane(b)
    const a = answer(this.level, b.to.distanceTo(b.home) / setting('games', 'mendHard'), away(Q(b.q)), this.near[this.held].some((v, j) => v && this.bits[j].set)); if (a === 'joined') this.join(b); this.onSay(a); return a
  }
  private join(b: Bit) { b.set = true; b.to.copy(b.home); b.q.identity(); b.ghost.visible = false; this.held = -1; this.flash = 1; noise.join(); if (!this.left) { this.done = true; this.spin = 0; this.orbit.te = 0.22; noise.done(); this.orbit.ta = Math.round(this.orbit.ta / 6.2832) * 6.2832 } this.stage.invalidate(); this.onChange() }
  /** Shows where the held piece goes by taking it there. Picks one that can be set if none is held. */
  show() { const ok = (i: number) => !this.bits[i].set && this.near[i].some((v, j) => v && this.bits[j].set); const i = this.held >= 0 && ok(this.held) ? this.held : this.bits.findIndex((_, j) => ok(j)); if (i < 0) return; if (i !== this.held) this.putDown(); this.held = i; this.join(this.bits[i]) }
  light(x: number) { this.key.position.set(Math.sin(x) * 3.4, 3.4, Math.cos(x) * 3.0); this.stage.invalidate() }
  private frame() { const { w, h } = this.stage.open, c = this.stage.camera, t = Math.tan((c.fov * Math.PI) / 360), W = this.stage.w, H = this.stage.h, wide = this.done ? 1.1 : w < h ? 1.95 : 2.35, tall = this.done ? 1.95 : 1.5, d = Math.max(tall / 2 / t / (h / H), wide / 2 / (t * c.aspect) / (w / W)) + 0.55, at = this.done ? new THREE.Vector3(0, 0.2, -0.28) : new THREE.Vector3(0, 0.4, 0); c.position.set(Math.sin(this.orbit.a) * Math.cos(this.orbit.e) * d, Math.sin(this.orbit.e) * d, Math.cos(this.orbit.a) * Math.cos(this.orbit.e) * d).add(at); c.lookAt(at); c.updateMatrixWorld() }
  private pick(e: PointerEvent) { const r = new THREE.Raycaster(); r.setFromCamera(this.stage.ndc(e), this.stage.camera); let best = -1, d = 1e9; this.bits.forEach((b, i) => { if (b.set) return; const s = new THREE.Sphere(b.o.getWorldPosition(new THREE.Vector3()), b.size * 1.05); if (!r.ray.intersectsSphere(s)) return; const h = r.intersectObjects(b.meshes, false)[0]; const q = h ? h.distance : 50 + r.ray.distanceToPoint(s.center) / b.size; if (q < d && (h || q < 50.55)) { d = q; best = i } }); return best }
  private listen(c: HTMLCanvasElement) {
    c.addEventListener('pointerdown', (e) => {
      if (this.drag && e.pointerType === 'touch' && e.pointerId !== this.drag.id) { this.second = { x: e.clientX, y: e.clientY }; return }
      const i = this.done || e.button === 2 ? -1 : this.pick(e); c.setPointerCapture(e.pointerId); const D = (this.drag = { id: e.pointerId, mode: (e.button === 2 && this.held >= 0 ? 'turn' : i >= 0 ? 'move' : 'orbit') as 'move' | 'turn' | 'orbit', x: e.clientX, y: e.clientY, off: new THREE.Vector3() })
      if (D.mode === 'move') { this.take(i); const b = this.bits[i]; b.to.copy(b.o.position); this.toPlane(b); D.off.copy(b.to).sub(this.under(e, b)); c.style.cursor = 'grabbing' } this.stage.invalidate()
    })
    c.addEventListener('pointermove', (e) => {
      const D = this.drag; if (!D) { if (e.pointerType === 'mouse') c.style.cursor = !this.done && this.pick(e) >= 0 ? 'grab' : 'default'; return }
      if (this.second && e.pointerId !== D.id) { const dx = e.clientX - this.second.x; if (Math.abs(dx) > 46) { this.turn('y', Math.sign(dx)); this.second = { x: e.clientX, y: e.clientY } } return }
      if (e.pointerId !== D.id) return; const dx = e.clientX - D.x, dy = e.clientY - D.y
      if (D.mode === 'orbit') { this.orbit.ta -= dx * 0.006; this.orbit.te = clamp(this.orbit.te + dy * 0.004, 0.08, 1.1); D.x = e.clientX; D.y = e.clientY }
      else if (D.mode === 'turn') { if (Math.abs(dx) > 40) { this.turn('y', Math.sign(dx)); D.x = e.clientX } else if (Math.abs(dy) > 40) { this.turn('x', Math.sign(dy)); D.y = e.clientY } }
      else { const b = this.bits[this.held]; if (b) { b.to.copy(this.under(e, b)).add(D.off); b.to.y = Math.max(b.to.y, 0.02 - b.low * 0.5); if (this.good(b)) this.set() } if (this.held < 0) this.drag = null }
      this.stage.invalidate()
    })
    const up = (e: PointerEvent) => { if (this.second && this.drag?.id !== e.pointerId) { this.second = null; return } const D = this.drag; this.drag = null; this.second = null; c.style.cursor = 'default'; if (D?.mode === 'move' && this.held >= 0) { const a = this.set(); if (a === 'far') { const b = this.bits[this.held]; this.rest(b) } } this.stage.invalidate() }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up)
    c.addEventListener('wheel', (e) => { e.preventDefault(); if (this.held >= 0) this.wheel(e.deltaY) }, { passive: false })
  }
  private rolled = 0
  private wheel(d: number) { this.rolled += d; if (Math.abs(this.rolled) > 60) { this.turn('y', Math.sign(this.rolled)); this.rolled = 0 } }
  private good(b: Bit) { return answer(this.level, (b.to.distanceTo(b.home) * 1.7) / setting('games', 'mendHard'), away(Q(b.q)), this.near[this.held].some((v, j) => v && this.bits[j].set)) === 'joined' }
  private under(e: PointerEvent, b: Bit) { const r = new THREE.Raycaster(); r.setFromCamera(this.stage.ndc(e), this.stage.camera); const f = this.stage.camera.getWorldDirection(new THREE.Vector3()), p = new THREE.Plane().setFromNormalAndCoplanarPoint(f, b.home.clone().add(this.figure.position)); return (r.ray.intersectPlane(p, new THREE.Vector3()) ?? b.o.position.clone().add(this.figure.position)).sub(this.figure.position) }
  private tick(dt: number) {
    const calm = still(), k = calm ? 1 : 1 - Math.exp(-dt * 13); let more = false
    this.bits.forEach((b, i) => { const p = b.o.position, d = p.distanceTo(b.to), a = b.o.quaternion.angleTo(b.q); if (d > 0.0004 || a > 0.002) { p.lerp(b.to, i === this.held && this.drag ? Math.max(k, 0.45) : k); b.o.quaternion.slerp(b.q, k); more = true } else { p.copy(b.to); b.o.quaternion.copy(b.q) } })
    const o = this.orbit; if (this.done && !calm && this.spin < 6.283) { const s = dt * 0.75 * Math.min(1, this.spin + 0.25, (6.4 - this.spin) * 1.5); this.spin += s; o.ta += s; if (this.spin >= 6.283) o.ta = Math.round(o.ta / 6.2832) * 6.2832; more = true }
    if (Math.abs(o.ta - o.a) + Math.abs(o.te - o.e) > 0.0006) more = true; o.a += (o.ta - o.a) * k; o.e += (o.te - o.e) * k; this.frame()
    if (this.flash > 0) { this.flash = Math.max(0, this.flash - dt * 1.6); more = true } this.stage.scene.environmentIntensity = 0.55 + (calm ? 0 : this.flash * 0.5)
    return more
  }
  private clear() { for (const b of this.bits) b.meshes.forEach((m) => { m.geometry.dispose(); const M = m.material as THREE.MeshStandardMaterial; M.map?.dispose(); M.normalMap?.dispose(); M.dispose() }); this.figure.clear(); this.bits = []; this.held = -1 }
  save() { return this.stage.save('mended') }
  dispose() { this.dead = true; this.clear(); this.stage.dispose() }
}
const lerpA = (a: number, b: number, t: number) => a + (b - a) * t
