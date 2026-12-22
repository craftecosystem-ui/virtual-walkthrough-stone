/** The visitor: drag or lock to look, walk with keys, stick or a click on the floor. Weight and a slight sway; never seasick. */
import * as THREE from 'three'
import { EYE, groundY, walkable, zoneAt, ZONES, type ZoneId } from '../world/plan'
import type { Engine } from './engine'
import { get, set } from './state'

const typing = () => { const a = document.activeElement; return !!a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) }
export class Visitor {
  pos = new THREE.Vector3(0, 0, 122)
  yaw = 0
  pitch = 0
  stick = { x: 0, y: 0 }
  private vel = new THREE.Vector2()
  private keys = new Set<string>()
  private goal: THREE.Vector2 | null = null
  private stuck = 0
  private y = EYE
  private step = 0
  private drag: { id: number; x: number; y: number; moved: number; lamp: boolean } | null = null
  private off: (() => void)[] = []
  private lookV = new THREE.Vector2()
  onStep: ((zone: ZoneId) => void) | null = null
  constructor(private e: Engine) {
    const c = e.canvas, on = <K extends keyof WindowEventMap>(t: EventTarget, k: K, f: (ev: WindowEventMap[K]) => void, o?: AddEventListenerOptions) => { t.addEventListener(k, f as EventListener, o); this.off.push(() => t.removeEventListener(k, f as EventListener)) }
    on(window, 'keydown', (ev) => { if (typing() || ev.ctrlKey || ev.metaKey) return; this.keys.add(ev.code); if (/Arrow|Space/.test(ev.code)) ev.preventDefault(); if (/Key[WASD]|Arrow/.test(ev.code)) this.goal = null })
    on(window, 'keyup', (ev) => this.keys.delete(ev.code)); on(window, 'blur', () => this.keys.clear())
    on(c, 'pointerdown', (ev) => { c.setPointerCapture(ev.pointerId); this.drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, moved: 0, lamp: get().phase === 'inspect' && ev.pointerType === 'mouse' && ev.button === 0 && !ev.shiftKey ? false : false } })
    on(c, 'pointermove', (ev) => {
      const s = get(), r = c.getBoundingClientRect(), nx = ((ev.clientX - r.left) / r.width) * 2 - 1, ny = 1 - ((ev.clientY - r.top) / r.height) * 2
      if (s.phase === 'inspect' && (!this.drag || ev.pointerType !== 'mouse')) e.lamp(nx * 0.95, ny * 0.95)
      if (!this.drag) { if (s.phase === 'walk') { const q = e.pick(new THREE.Vector2(nx, ny)); set({ near: q?.piece.id ?? null }); c.style.cursor = q ? 'pointer' : 'grab' } return }
      if (ev.pointerId !== this.drag.id) return
      const dx = ev.clientX - this.drag.x, dy = ev.clientY - this.drag.y; this.drag.x = ev.clientX; this.drag.y = ev.clientY; this.drag.moved += Math.abs(dx) + Math.abs(dy); const k = 2.1 / r.height
      if (s.phase === 'inspect') e.orbit(-dx * 0.006, dy * 0.004)
      else if (s.phase === 'walk') { this.yaw -= dx * k; this.pitch = Math.max(-1.2, Math.min(1.35, this.pitch + dy * k)); this.lookV.set(-dx * k, dy * k) }
    })
    on(c, 'pointerup', (ev) => {
      const d = this.drag; this.drag = null; if (!d || d.moved > 8 || get().phase !== 'walk') return
      const r = c.getBoundingClientRect(), n = new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, 1 - ((ev.clientY - r.top) / r.height) * 2), q = e.pick(n)
      if (q) return e.openPiece(q.piece.id)
      const ray = new THREE.Raycaster(); ray.setFromCamera(n, e.camera); const o = ray.ray.origin, v = ray.ray.direction
      for (let t = 0.5; t < 40; t += 0.12) { const x = o.x + v.x * t, z = o.z + v.z * t; if (o.y + v.y * t <= groundY(x, z)) { if (walkable(x, z, e.obstacles())) { this.goal = new THREE.Vector2(x, z); this.stuck = 0 } break } }
    })
    on(c, 'pointercancel', () => { this.drag = null })
    on(c, 'wheel', (ev) => { if (get().phase === 'inspect') { ev.preventDefault(); e.zoom(Math.exp(ev.deltaY * 0.001)) } }, { passive: false })
  }
  place(x: number, z: number, yaw: number, pitch = 0) { this.pos.set(x, 0, z); this.yaw = (yaw * Math.PI) / 180; this.pitch = (pitch * Math.PI) / 180; this.vel.set(0, 0); this.goal = null; this.y = groundY(x, z) + EYE; this.update(0) }
  goTo(z: ZoneId) { const q = ZONES.find((k) => k.id === z)!.arrive; this.place(...q) }
  /** Walk there on foot, as if the floor had been clicked. */
  walkTo(x: number, z: number) { this.goal = new THREE.Vector2(x, z); this.stuck = 0 }
  update(dt: number) {
    const s = get(), c = this.e.camera, k = this.keys, act = s.phase === 'walk'
    let fx = 0, fz = 0, brisk = 1
    if (act && !typing()) {
      const has = (...a: string[]) => a.some((q) => k.has(q)); fz = +has('KeyW', 'ArrowUp') - +has('KeyS', 'ArrowDown') - this.stick.y; fx = +has('KeyD') - +has('KeyA') + this.stick.x
      const t = +has('ArrowRight') - +has('ArrowLeft'); this.yaw += t * dt * 1.5; if (has('ShiftLeft', 'ShiftRight')) brisk = 1.9
    }
    if (!this.drag) { this.yaw += this.lookV.x; this.pitch = Math.max(-1.2, Math.min(1.35, this.pitch + this.lookV.y)); this.lookV.multiplyScalar(Math.exp(-dt * 9)) }
    const len = Math.hypot(fx, fz), sp = 3.1 * brisk; let wx = 0, wz = 0
    if (len > 0.05) { const a = Math.min(1, len) / len; wx = (Math.cos(this.yaw) * fx + Math.sin(this.yaw) * fz) * a * sp; wz = (Math.sin(this.yaw) * fx - Math.cos(this.yaw) * fz) * a * sp }
    else if (this.goal && act) { const dx = this.goal.x - this.pos.x, dz = this.goal.y - this.pos.z, d = Math.hypot(dx, dz); if (d < 0.25 || this.stuck > 0.8) this.goal = null; else { const v = Math.min(4.6, d * 1.7 + 0.5); wx = (dx / d) * v; wz = (dz / d) * v } }
    const a = 1 - Math.exp(-dt * 7.5); this.vel.x += (wx - this.vel.x) * a; this.vel.y += (wz - this.vel.y) * a
    const obs = this.e.obstacles(), nx = this.pos.x + this.vel.x * dt, nz = this.pos.z + this.vel.y * dt, x0 = this.pos.x, z0 = this.pos.z
    if (walkable(nx, nz, obs)) { this.pos.x = nx; this.pos.z = nz } else if (walkable(nx, this.pos.z, obs)) { this.pos.x = nx; this.vel.y *= 0.5 } else if (walkable(this.pos.x, nz, obs)) { this.pos.z = nz; this.vel.x *= 0.5 } else this.vel.multiplyScalar(0.2)
    const moved = Math.hypot(this.pos.x - x0, this.pos.z - z0); this.stuck = this.goal && moved < dt * 0.5 ? this.stuck + dt : 0
    const before = Math.floor(this.step / 0.78); this.step += moved; if (Math.floor(this.step / 0.78) !== before && moved > 0) this.onStep?.(zoneAt(this.pos.x, this.pos.z))
    const gy = groundY(this.pos.x, this.pos.z) + EYE; this.y += (gy - this.y) * (dt ? 1 - Math.exp(-dt * 12) : 1); const bob = s.still ? 0 : Math.sin((this.step / 0.78) * Math.PI) * 0.014 * Math.min(1, this.vel.length() / 3)
    c.position.set(this.pos.x, this.y + bob, this.pos.z); c.rotation.set(this.pitch, -this.yaw, 0, 'YXZ'); c.updateMatrixWorld()
    if (act && matchMedia('(pointer: coarse)').matches) { const q = this.e.pick(new THREE.Vector2(0, 0), 6); set({ near: q?.piece.id ?? null }) }
  }
  dispose() { this.off.forEach((f) => f()) }
}
