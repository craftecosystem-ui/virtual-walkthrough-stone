/**
 * The visitor, first person. The mouse turns the head (pointer lock), the keys walk, run, jump and swim; a drag, a thumb or
 * a click on the floor do the same for those who would rather. The body itself, its weight and what it meets, is world/body.ts.
 */
import { plainId } from '../world/twins'
import * as THREE from 'three'
import { EYE, FALL, groundY, poolAt, SIDE, ZONES, zoneAt, zoneIn, type ZoneId } from '../world/plan'
import { Body, HARD, type Ask } from '../world/body'
import type { Engine } from './engine'
import { tell, type Surface } from './events'
import { get, set } from './state'

const typing = () => { const a = document.activeElement; return !!a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) }
const UP = 1.45, clampPitch = (p: number) => Math.max(-UP, Math.min(UP, p)), ease = (k: number) => k * k * (3 - 2 * k)
/** What is underfoot, for the ear. */
export function surfaceAt(x: number, y: number, z: number): Surface {
  const zone = zoneIn(x, y + EYE, z)
  if (zone === 'rim') return y > 42.5 && zoneAt(x, z) === 'rim' ? 'stone' : 'earth'
  if (zone === 'cleft') return 'grit'
  if (zone === 'marble' || (zone === 'bazaar' && Math.abs(z - SIDE.zc) < 2.4)) return 'marble'
  if (zone === 'stepwell' && (y < -10 || Math.hypot(x, z - FALL.z) < 15)) return 'wet'
  return 'stone'
}

export class Visitor {
  /** Feet. */
  pos = new THREE.Vector3(0, 0, 122)
  yaw = 0
  pitch = 0
  stick = { x: 0, y: 0 }
  /** The thumb's jump button. */
  hop = false
  body: Body | null = null
  /** Eyelids: 1 open, 0 shut, over whatever else dims the picture. */
  lid = 1
  private keys = new Set<string>()
  private goal: { x: number; z: number; wet: boolean } | null = null
  private eye = EYE
  private dip = 0
  private dipV = 0
  private lean = 0
  private wide = 0
  private bob = 0
  private wetFeet = 0
  private down = 0
  private peek = 0
  private drag: { id: number; x: number; y: number; moved: number } | null = null
  private off: (() => void)[] = []
  private lookV = new THREE.Vector2()
  /** Easing from where the camera was (a sculpture just put down) to the visitor's own eyes. */
  private glide: { p: THREE.Vector3; q: THREE.Quaternion; k: number } | null = null
  onStep: ((zone: ZoneId) => void) | null = null
  constructor(private e: Engine) {
    const c = e.canvas, on = <K extends keyof WindowEventMap>(t: EventTarget, k: K | 'pointerlockchange' | 'pointerlockerror', f: (ev: WindowEventMap[K]) => void, o?: AddEventListenerOptions) => { t.addEventListener(k, f as EventListener, o); this.off.push(() => t.removeEventListener(k, f as EventListener)) }
    on(window, 'keydown', (ev) => { if (typing() || ev.ctrlKey || ev.metaKey) return; this.keys.add(ev.code); if (/Arrow|Space/.test(ev.code)) ev.preventDefault(); if (/Key[WASD]|Arrow|Space/.test(ev.code)) this.goal = null })
    on(window, 'keyup', (ev) => this.keys.delete(ev.code)); on(window, 'blur', () => this.keys.clear())
    on(document, 'pointerlockchange', () => { const now = document.pointerLockElement === c; set({ locked: now }); this.drag = null; if (!now) c.style.cursor = 'grab' })
    on(document, 'mousemove', (ev) => { if (!get().locked || get().phase !== 'walk' || Math.abs(ev.movementX) > 500 || Math.abs(ev.movementY) > 500) return; const k = 0.0021 * get().sense; this.yaw += ev.movementX * k; this.pitch = clampPitch(this.pitch - ev.movementY * k) })
    on(c, 'pointerdown', (ev) => { if (get().locked) return; c.setPointerCapture(ev.pointerId); this.drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, moved: 0 } })
    on(c, 'pointermove', (ev) => {
      const s = get(); if (s.locked) return
      const r = c.getBoundingClientRect(), nx = ((ev.clientX - r.left) / r.width) * 2 - 1, ny = 1 - ((ev.clientY - r.top) / r.height) * 2
      if (s.phase === 'inspect' && (!this.drag || ev.pointerType !== 'mouse')) e.lamp(nx * 0.95, ny * 0.95)
      if (!this.drag) { if (s.phase === 'walk') { const q = e.pick(new THREE.Vector2(nx, ny)); set({ near: q ? plainId(q.piece.id) : null }); c.style.cursor = q ? 'pointer' : 'grab' } return }
      if (ev.pointerId !== this.drag.id) return
      const dx = ev.clientX - this.drag.x, dy = ev.clientY - this.drag.y; this.drag.x = ev.clientX; this.drag.y = ev.clientY; this.drag.moved += Math.abs(dx) + Math.abs(dy); const k = 2.1 / r.height
      if (s.phase === 'inspect') e.orbit(-dx * 0.006, dy * 0.004)
      else if (s.phase === 'walk') { this.yaw -= dx * k; this.pitch = clampPitch(this.pitch + dy * k); this.lookV.set(-dx * k, dy * k) }
    })
    on(c, 'click', (ev) => { if (get().locked && get().phase === 'walk' && (ev as MouseEvent).button === 0) { const q = this.gaze(); if (q) e.openPiece(q); else e.onAct() } })
    on(c, 'pointerup', (ev) => {
      const d = this.drag; this.drag = null; if (!d || d.moved > 8 || get().phase !== 'walk') return
      const r = c.getBoundingClientRect(), n = new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, 1 - ((ev.clientY - r.top) / r.height) * 2), q = e.pick(n)
      if (q) return e.openPiece(q.piece.id)
      if (ev.pointerType === 'mouse' && get().mouse) return void this.lock().then((ok) => { if (!ok) this.clicked(n) })
      this.clicked(n)
    })
    on(c, 'pointercancel', () => { this.drag = null })
    on(c, 'wheel', (ev) => { if (get().phase === 'inspect') { ev.preventDefault(); e.zoom(Math.exp(ev.deltaY * 0.001)) } }, { passive: false })
  }
  /** Let the mouse turn the head. The browser may say no; then dragging and clicking still work. */
  async lock(): Promise<boolean> {
    const c = this.e.canvas; if (document.pointerLockElement === c) return true; if (!c.requestPointerLock) return false
    try { await c.requestPointerLock(); await new Promise((r) => setTimeout(r, 0)); return document.pointerLockElement === c } catch { return false }
  }
  unlock() { if (document.pointerLockElement === this.e.canvas) document.exitPointerLock() }
  private gaze() { const q = this.e.pick(new THREE.Vector2(0, 0), 7); return q ? plainId(q.piece.id) : null }
  /** Walk to a point on the floor that was clicked or tapped. */
  private clicked(n: THREE.Vector2) {
    const b = this.body; if (!b) return; const r = new THREE.Raycaster(), f = new THREE.Vector3(); r.setFromCamera(n, this.e.camera); const d = b.c.cast(r.ray.origin, r.ray.direction, 45, f), o = r.ray.at(d, new THREE.Vector3()), w = poolAt(o.x, o.z)
    if (d < Infinity && f.y > 0.6) this.goal = { x: o.x, z: o.z, wet: !!w && o.y < w.y }
  }
  /** Stand somewhere: on the plan's own floor there, or at a height of one's own choosing. */
  place(x: number, z: number, yaw: number, pitch = 0, y = groundY(x, z)) {
    this.yaw = (yaw * Math.PI) / 180; this.pitch = (pitch * Math.PI) / 180; this.goal = null; this.lookV.set(0, 0); this.dip = this.dipV = this.lean = this.down = 0; this.lid = 1; this.glide = null; this.eye = EYE
    if (this.body) { this.body.place(x, y, z); this.pos.copy(this.body.p) } else this.pos.set(x, y, z)
    this.update(0)
  }
  goTo(z: ZoneId) { const q = ZONES.find((k) => k.id === z)!.arrive; this.place(...q) }
  /** Walk there on foot, as if the floor had been clicked. */
  walkTo(x: number, z: number) { this.goal = { x, z, wet: false } }
  /** Come back to one's own eyes from wherever the camera is. */
  from(c: THREE.Camera) { if (!get().still) this.glide = { p: c.position.clone(), q: c.quaternion.clone(), k: 0 } }

  /** Which way the keys, the thumb or a clicked floor ask to go. */
  private want(dt: number, act: boolean): Ask {
    const k = this.keys, ask: Ask = { x: 0, z: 0, run: false, jump: false, down: false, pitch: this.pitch }; if (!act || typing()) return ask
    const has = (...a: string[]) => a.some((q) => k.has(q)), fz = +has('KeyW', 'ArrowUp') - +has('KeyS', 'ArrowDown') - this.stick.y, fx = +has('KeyD') - +has('KeyA') + this.stick.x, len = Math.hypot(fx, fz)
    this.yaw += (+has('ArrowRight') - +has('ArrowLeft')) * dt * 1.7; ask.run = has('ShiftLeft', 'ShiftRight') || Math.hypot(this.stick.x, this.stick.y) > 0.97; ask.jump = has('Space') || this.hop; ask.down = has('KeyC')
    if (len > 0.05) { const a = Math.min(1, len) / len; this.goal = null; ask.x = (Math.cos(this.yaw) * fx + Math.sin(this.yaw) * fz) * a; ask.z = (Math.sin(this.yaw) * fx - Math.cos(this.yaw) * fz) * a; if (fz < 0) ask.pitch = -ask.pitch }
    else if (this.goal) {
      const b = this.body!, g = this.goal, dx = g.x - b.p.x, dz = g.z - b.p.z, d = Math.hypot(dx, dz), ux = dx / (d || 1), uz = dz / (d || 1)
      // a clicked floor is not a wish to fall into the moat on the way there
      const edge = !g.wet && b.onFloor && d > 0.9 && b.c.floor(b.p.x + ux * 0.8, b.p.y + 0.9, b.p.z + uz * 0.8, 2.1) === -Infinity
      if (d < 0.3 || b.jammed > 0.5 || edge) this.goal = null; else { const s = Math.min(1, (d * 1.7 + 0.5) / 3.1); ask.x = ux * s; ask.z = uz * s; ask.run = d > 9; ask.pitch = 0 }
    }
    return ask
  }

  update(dt: number) {
    const s = get(), c = this.e.camera, act = s.phase === 'walk' && this.down <= 0, b = this.body
    if (!this.drag) { this.yaw += this.lookV.x; this.pitch = clampPitch(this.pitch + this.lookV.y); this.lookV.multiplyScalar(Math.exp(-dt * 9)) }
    if (b && dt > 0) {
      const y0 = b.p.y, was = b.onFloor, ask = this.want(dt, act)
      // under the great fall the water leans on one
      const sheet = Math.abs(b.p.x) < FALL.half - 0.4 && b.p.z < FALL.z + FALL.ledge + 2.6 && b.p.z > FALL.z + 1.2 && b.p.y < FALL.ledgeY; b.wind.set(0, 0, sheet ? 5 : 0)
      if (!s.ghost) b.step(dt, ask)
      if (this.goal && b.climb >= 0) this.goal = null
      if (was && b.onFloor) this.eye -= b.p.y - y0 // the legs take up a step; the eyes follow
      if (b.fell) { this.down = 1.5; b.fell = 0 }
      this.pos.copy(b.p); if (s.wet !== b.wet) set({ wet: b.wet })
    }
    // a long fall ends in the dark, and then on one's feet
    if (this.down > 0) { this.down -= dt; this.lid = this.down > 0.75 ? Math.max(0, this.lid - dt * 14) : Math.min(1, 1 - this.down / 0.75); if (this.down <= 0) this.lid = 1 }
    const speed = b ? Math.hypot(b.v.x, b.v.z) : 0, floor = !!b?.onFloor && b.wet !== 'swim' && b.wet !== 'under', calm = s.still
    this.eye += (EYE - this.eye) * (dt ? 1 - Math.exp(-dt * 13) : 1); this.eye = Math.max(EYE - 0.55, Math.min(EYE + 0.55, this.eye))
    this.dipV += (-this.dip * 190 - this.dipV * 21) * dt; this.dip += this.dipV * dt
    if (floor) this.bob += speed * dt; const amp = calm ? 0 : Math.min(1, speed / 4) * (floor ? 1 : 0), ph = (this.bob / 0.78) * Math.PI
    const swim = b && (b.wet === 'swim' || b.wet === 'under'), t = performance.now() / 1000, float = swim && !calm ? Math.sin(t * 1.35) * 0.035 + Math.sin(t * 0.83 + 1) * 0.025 : 0
    const side = b ? (b.v.x * Math.cos(this.yaw) + b.v.z * Math.sin(this.yaw)) / 6 : 0, roll = calm ? 0 : swim ? Math.sin(t * 0.9) * 0.012 : -side * 0.018 + (b && b.climb >= 0 ? Math.sin(b.climb * Math.PI) * 0.045 : 0); this.lean += (roll - this.lean) * (1 - Math.exp(-dt * 7))
    c.position.set(this.pos.x + Math.cos(this.yaw) * Math.cos(ph) * 0.012 * amp, this.pos.y + this.eye + this.dip + float - Math.abs(Math.sin(ph)) * 0.024 * amp, this.pos.z + Math.sin(this.yaw) * Math.cos(ph) * 0.012 * amp)
    c.rotation.set(this.pitch + (calm ? 0 : this.dip * 0.22), -this.yaw, this.lean, 'YXZ')
    if (this.glide) { const g = this.glide; g.k = Math.min(1, g.k + dt / 0.7); const q = ease(g.k); c.position.lerpVectors(g.p, c.position, q); c.quaternion.slerpQuaternions(g.q, c.quaternion, q); if (g.k >= 1) this.glide = null }
    // running opens the view a little, and so does falling
    const open = calm || !b ? 0 : Math.min(1, Math.max(0, (speed - 3.4) / 2.5)) * 5 + Math.min(9, Math.max(0, -b.v.y - 9) * 0.5); this.wide += (open - this.wide) * (1 - Math.exp(-dt * 4)); const fov = this.e.fov + this.wide; if (Math.abs(c.fov - fov) > 0.02) { c.fov = fov; c.updateProjectionMatrix() }
    c.updateMatrixWorld()
    if (act && (this.peek -= dt) <= 0) { this.peek = 0.12; if (s.locked || this.e.touch) set({ near: this.gaze() }) }
  }
  /** The body's news, on its way to the ears, the water and the page. */
  attach(b: Body) {
    this.body = b; b.surface = (x, y, z) => { const s = surfaceAt(x, y, z); return this.wetFeet > 0 && s !== 'earth' && s !== 'grit' ? 'wet' : s }
    b.tell = (m) => {
      if (m.k === 'land') { this.dipV -= Math.min(3.4, m.speed * 0.17); if (m.speed > HARD && m.depth < 0.7) this.lookV.set(0, 0) }
      if (m.k === 'splash' && !m.out) this.dipV -= Math.min(1.6, m.speed * 0.06)
      if (m.k === 'step') { this.wetFeet = m.depth > 0.02 ? 24 : Math.max(0, this.wetFeet - 1); this.onStep?.(get().zone) }
      if (m.k === 'stroke' || m.k === 'under') this.wetFeet = 30
      tell(m)
    }
  }
  /** How wet the soles still are, 0 to 1, for the prints they leave. */
  get drip() { return Math.min(1, this.wetFeet / 24) }
  dispose() { this.unlock(); this.off.forEach((f) => f()) }
}
