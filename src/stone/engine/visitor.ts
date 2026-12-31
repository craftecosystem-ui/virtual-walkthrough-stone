/**
 * The visitor, first person. The pointer is always the visitor's own: a drag looks round, a click on the floor walks there by itself, a
 * click on a work walks up to it and opens it. The keys walk, run, jump and swim; a thumb stick or a gamepad does the same. The body
 * itself, its weight and what it meets, is world/body.ts; finding the way is world/way.ts.
 */
import * as THREE from 'three'
import { EYE, FALL, groundY, ofWing, parted, STATION_BY_ID, zoneAt, zoneIn, ZONES, type ZoneId } from '../world/plan'
import { Stroll, type Spot } from '../world/way'
import { hush } from '../world/hush'
import { Router, type Helper, type Quest } from './router'
import { Body, HARD, type Ask } from '../world/body'
import { type Collider, inPart } from '../world/collide'
import type { Engine } from './engine'
import { tell, type Surface } from './events'
import { buzz } from './buzz'
import { openPad } from './pad'
import { SIGN, signFor } from './pointers'
import { arrival, beforeStation, beforeWork, type Pose } from '../world/before'
import { aimAt, FloorMarks, type Aim } from './walkto'
import { get, set, subscribe } from './state'
import { setting } from '../sutradhar/lines'
import { anyClosed, arriveAt, closed } from '../sutradhar/shown'

const typing = () => { const a = document.activeElement; return !!a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) }
const UP = 1.45, clampPitch = (p: number) => Math.max(-UP, Math.min(UP, p)), ease = (k: number) => k * k * (3 - 2 * k), around = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
/** From the museum of clay: how far the view turns for a pixel of dragging (half as much again for a finger), how soon it follows, how fast the arrow keys turn it, and the least width a narrow screen shows, in degrees. */
const LOOK = 0.0032, FINGER = 1.5, FOLLOW = 14, WIDTH = 62
/** A press that moves less than this many pixels is a click; a fingertip is less exact than a mouse. */
const STEADY = 6, FINGERTIP = 12
/** How near one stands to a work, from its side, for a click to open it without a walk. */
const REACH = 2.6
/** Milliseconds of a frame that finding the way may take where no helper does it: while one walks or looks round, and while one stands and waits. */
const THINK = 4, WAIT = 6
/** Milliseconds after a click when one sets off straight towards the place, as far as the floor is open, though the way is not known yet: with the helper up and without; and when it is said that the way is still being looked for. */
const SOON = 110, NOW = 90, LONG = 2500
const upright = (aspect: number, own: number) => Math.min(aspect < 0.7 ? 96 : 80, Math.max(own, (2 * Math.atan(Math.tan((WIDTH * Math.PI) / 360) / aspect) * 180) / Math.PI))
/** On the way somewhere by oneself. */
interface Trip { to: Spot; /** as clicked */ hit: THREE.Vector3 | null; n: THREE.Vector3 | null; search: Quest | null; walk: Stroll | null; /** off every plan: straight on, and stop at an edge */ blind: boolean; face: { yaw: number; pitch: number } | null; then: (() => void) | null; /** instead of it, where the way is not free */ else?: () => void; id: string; tries: number; quiet: boolean; /** told already that it leads no farther than the edge */ told: boolean
  /** when the way was asked for; whether one went straight on meanwhile, or tried to; where the way was then joined; and whether it was said that it takes long */ since: number; loose: boolean; fit: { pre: Spot[]; k: number } | null; long: boolean }
const fresh = () => ({ since: performance.now(), loose: false, fit: null, long: false })
/** What is underfoot, for the ear. */
export function surfaceAt(x: number, y: number, z: number): Surface {
  const zone = zoneIn(x, y + EYE, z)
  if (zone === 'rim') return y > 42.5 && zoneAt(x, z, y) === 'rim' ? 'stone' : 'earth'
  if (zone === 'cleft' || zone === 'quarry') return 'grit'
  if (zone === 'marble' || (zone === 'bazaar' && Math.abs(ofWing('bazaar', x, z)[1]) < 2.4)) return 'marble'
  if (zone === 'stepwell' && (y < -10 || Math.hypot(x, z - FALL.z) < 15)) return 'wet'
  return 'stone'
}

export class Visitor {
  /** Feet. */
  pos = new THREE.Vector3(ZONES[0].arrive[0], 0, ZONES[0].arrive[1])
  yaw = 0
  pitch = 0
  stick = { x: 0, y: 0 }
  /** The thumb's jump button. */
  hop = false
  body: Body | null = null
  /** Eyelids: 1 open, 0 shut, over whatever else dims the picture. */
  lid = 1
  private keys = new Set<string>()
  private trip: Trip | null = null
  /** Finds the ways; the guided tour asks it too. */
  router: Router | null = null
  marks: FloorMarks | null = null
  /** Where the head is turning to; the view follows a moment later. */
  private to = { yaw: 0, pitch: 0 }
  private was = { yaw: 0, pitch: 0 }
  /** The mouse over the picture, -1 to 1, or null when it is elsewhere or being dragged; and what it is over. */
  private mouse: THREE.Vector2 | null = null
  aim: Aim | null = null
  /** The work under the mouse. */
  get over() { return this.aim?.k === 'work' ? this.aim.id : null }
  /** How high the eyes are. In water the body floats as it was made, so whoever is small there looks out over it all the same. */
  private get tall() { const own = setting('walking', 'eyes'), b = this.body; return !b || b.wet === 'dry' || own === EYE ? own : b.wet === 'wade' ? Math.max(own, Math.min(EYE, b.depth + 0.4)) : EYE }
  /** Leaning in, by the wheel or two fingers: 1 as one stands, up to 2.5 times nearer. */
  private lean2 = 1
  private near = 1
  /** Set by the page: open the demonstration, game or desk one has walked up to. */
  onStation: (id: string) => void = () => {}
  private eye = setting('walking', 'eyes')
  private afloat = false
  private dip = 0
  private dipV = 0
  private lean = 0
  private wide = 0
  private bob = 0
  private wetFeet = 0
  private down = 0
  private drag: { id: number; x: number; y: number; x0: number; y0: number; far: boolean; look: number } | null = null
  private fingers = new Map<number, { x: number; y: number }>()
  private pinch = 0
  private off: (() => void)[] = []
  /** Easing from where the camera was (a sculpture just put down) to the visitor's own eyes. */
  private glide: { p: THREE.Vector3; q: THREE.Quaternion; k: number } | null = null
  onStep: ((zone: ZoneId) => void) | null = null
  constructor(private e: Engine) {
    const c = e.canvas, on = <K extends keyof WindowEventMap>(t: EventTarget, k: K, f: (ev: WindowEventMap[K]) => void, o?: AddEventListenerOptions) => { t.addEventListener(k, f as EventListener, o); this.off.push(() => t.removeEventListener(k, f as EventListener)) }
    on(window, 'keydown', (ev) => { if (ev.code === 'Escape') this.halt(); if (typing() || ev.ctrlKey || ev.metaKey) return; this.keys.add(ev.code); if (/Arrow|Space|Page/.test(ev.code)) ev.preventDefault(); if (/Key[WASD]|Arrow|Space/.test(ev.code)) this.halt() })
    on(window, 'keyup', (ev) => this.keys.delete(ev.code)); on(window, 'blur', () => { this.keys.clear(); this.fingers.clear(); this.drag = null; this.pinch = 0 })
    const at = (ev: { clientX: number; clientY: number }) => { const r = c.getBoundingClientRect(); return new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, 1 - ((ev.clientY - r.top) / r.height) * 2) }
    const span = () => { const [a, b] = [...this.fingers.values()]; return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) }
    const grip = (ev: PointerEvent, far = false) => { this.drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, far, look: LOOK * (ev.pointerType === 'touch' ? FINGER : 1) } }
    on(c, 'pointerdown', (ev) => {
      if (get().held) return
      try { c.setPointerCapture(ev.pointerId) } catch { /* it has gone already */ }
      if (ev.pointerType === 'touch') this.fingers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY })
      if (this.fingers.size === 2) { this.pinch = span(); this.drag = null } else if (!this.drag && this.fingers.size < 2) grip(ev)
    })
    on(c, 'pointermove', (ev) => {
      const s = get()
      // held: the view turns with every movement, and what one looks at is what lies in the middle of it
      if (s.held && ev.pointerType === 'mouse') { if (s.phase === 'walk') { this.hand(ev.movementX * LOOK, -ev.movementY * LOOK); if (Math.hypot(ev.movementX, ev.movementY) > 3) this.halt(); this.mouse = new THREE.Vector2(0, 0) } return }
      const n = at(ev), f = this.fingers.get(ev.pointerId); if (f) { f.x = ev.clientX; f.y = ev.clientY }
      if (this.pinch && this.fingers.size === 2) { const d = span(), k = this.pinch / d; this.pinch = d; if (s.phase === 'inspect') e.zoom(k); else if (s.phase === 'walk') this.closer(k); return }
      if (s.phase === 'inspect' && (!this.drag || ev.pointerType !== 'mouse')) e.lamp(n.x * 0.95, n.y * 0.95)
      if (!this.drag) { if (ev.pointerType === 'mouse') this.mouse = n; return }
      const g = this.drag; if (ev.pointerId !== g.id) return
      const dx = ev.clientX - g.x, dy = ev.clientY - g.y; g.x = ev.clientX; g.y = ev.clientY
      if (!g.far && Math.hypot(g.x - g.x0, g.y - g.y0) > (ev.pointerType === 'mouse' ? STEADY : FINGERTIP)) { g.far = true; if (s.phase === 'walk') { this.halt(); this.point(null); c.style.cursor = SIGN.turn } }
      if (s.phase === 'inspect') e.orbit(-dx * 0.006, dy * 0.004)
      else if (s.phase === 'walk') this.hand(-dx * g.look, dy * g.look)
    })
    on(c, 'pointerup', (ev) => {
      if (get().held && ev.pointerType === 'mouse') { if (ev.button === 0 && get().phase === 'walk') this.click(new THREE.Vector2(0, 0)); return }
      this.fingers.delete(ev.pointerId); if (this.pinch) { this.pinch = 0; const left = [...this.fingers][0]; if (left) this.drag = { id: left[0], x: left[1].x, y: left[1].y, x0: left[1].x, y0: left[1].y, far: true, look: LOOK * FINGER }; return }
      const g = this.drag; if (!g || g.id !== ev.pointerId) return; this.drag = null; if (ev.pointerType === 'mouse') { this.mouse = at(ev); c.style.cursor = SIGN.rest; if (get().phase === 'walk') this.point(aimAt(e, this.mouse)) }
      if (!g.far && ev.button === 0 && get().phase === 'walk') this.click(at(ev))
    })
    on(document, 'pointerlockchange' as keyof WindowEventMap, () => { set({ held: document.pointerLockElement === c }); if (document.pointerLockElement !== c) this.mouse = null })
    on(c, 'pointercancel', (ev) => { this.fingers.delete(ev.pointerId); this.pinch = 0; if (this.drag?.id === ev.pointerId) this.drag = null })
    on(c, 'pointerleave', () => { this.mouse = null })
    // the wheel, or two fingers on a trackpad, bring a work in the hand nearer; on foot one leans in, and stepping off ends it
    on(c, 'wheel', (ev) => { const p = get().phase; if (p !== 'inspect' && p !== 'walk') return; ev.preventDefault(); const k = Math.exp(Math.max(-120, Math.min(120, ev.deltaMode ? ev.deltaY * 30 : ev.deltaY)) * (ev.ctrlKey ? 0.01 : 0.001)); if (p === 'inspect') e.zoom(k); else this.closer(k) }, { passive: false })
    this.off.push(openPad(e), subscribe(() => { const p = get().phase; if (p === this.phase) return; this.phase = p; if (p !== 'walk') { this.hold(false); this.halt(); this.point(null); this.marks?.clear(); this.lean2 = this.near = 1 } if (p === 'inspect') this.level() }))
  }
  private phase = get().phase
  /** A work in the hand is seen through the engine's own lens; a tall screen's wider one for walking closes gently to it. */
  private level() { const c = this.e.camera, a = c.fov, t0 = performance.now(), run = () => { if (get().phase !== 'inspect') return; const k = Math.min(1, (performance.now() - t0) / 450); c.fov = a + (this.e.fov - a) * ease(k); c.updateProjectionMatrix(); if (k < 1) requestAnimationFrame(run) }; if (Math.abs(a - this.e.fov) > 0.1) run() }
  /** Let the mouse turn the view without a button pressed, until Esc or the button on the toolbar. */
  hold(on: boolean) { const c = this.e.canvas; if (on) { this.drag = null; try { void Promise.resolve(c.requestPointerLock()).catch(() => {}) } catch { /* refused: nothing changes */ } } else if (document.pointerLockElement === c) document.exitPointerLock() }
  /** Turn the head by so much. */
  look(dyaw: number, dpitch: number) { this.to.yaw += dyaw / this.near; this.to.pitch = clampPitch(this.to.pitch + dpitch / this.near) }
  /** By hand: as quickly as the curators and the visitor want it. */
  private hand(dyaw: number, dpitch: number) { const k = get().sense * setting('walking', 'look'); this.look(dyaw * k, dpitch * k) }
  private closer(k: number) { this.lean2 = Math.max(1, Math.min(2.5, this.lean2 / k)) }
  private point(a: Aim | null) {
    const was = this.over; this.aim = a; if (this.over && this.over !== was) set({ near: this.over }) // its name shows at once; the page looks for what is near by itself
    const swims = !!this.body && this.body.wet !== 'dry', floor = a?.k === 'floor' && (!a.wet || swims) && setting('walking', 'click') ? a : null
    this.marks?.hover(floor && floor.p, floor?.n); if (this.mouse && !this.drag) this.e.canvas.style.cursor = signFor(a, !!floor)
  }

  /* ---- going somewhere by oneself */

  /** A click or a tap, wherever it lands. */
  private click(n: THREE.Vector2) {
    const a = aimAt(this.e, n); if (!a) return
    if (a.k === 'work') { if (a.far) this.e.openPiece(a.id); else this.approach(a.id) } else if (a.k === 'station') this.approachStation(a.id)
    else if (setting('walking', 'click')) {
      // nobody walks on water: that is said at once, and one goes as near as one can
      const told = a.wet && this.body?.wet === 'dry'; buzz(told ? 'no' : 'floor'); if (told) this.marks?.no(a.p, a.n); this.set({ to: { x: a.p.x, y: a.p.y, z: a.p.z }, hit: a.p, n: a.n, told })
    }
  }
  private set(t: Pick<Trip, 'to'> & Partial<Trip>) {
    const b = this.body; if (!b) return; const u: Trip = { hit: null, n: null, search: null, walk: null, blind: false, face: null, then: null, id: '', tries: 0, quiet: false, told: false, ...fresh(), ...t }
    this.forget(this.trip); this.trip = u; if (!u.quiet) this.marks?.go(u.to, u.n ?? undefined); if (b.wet === 'dry') this.think(u)
  }
  private think(t: Trip) { const p = this.body!.p, { since, loose, fit } = fresh(); t.walk = null; Object.assign(t, { since, loose, fit }); this.forget(t); t.search = this.router!.ask({ x: p.x, y: p.y, z: p.z }, t.to); hush(true) }
  private forget(t: Trip | null) { if (t?.search) this.router?.drop(t.search); if (t) t.search = null }
  /** Stay where one is after all. */
  halt() { if (this.trip) { this.forget(this.trip); this.trip = null; this.marks?.end() } }
  /** Whether one is on the way somewhere, and where to. */
  get going(): Spot | null { return this.trip?.to ?? null }
  /** The way ends before its goal: what was pressed opens from where one stands. */
  private givesUp(t: Trip) { this.halt(); t.else?.() }
  /** Walk up to a work, turn to it and open it. Near enough already, or asked a second time on the way, it opens at once. */
  approach(id: string) {
    const e = this.e, q = e.stood(id); if (!q) return; const open = () => { buzz('work'); e.openPiece(id) }
    const foot = { x: q.slot.x, y: groundY(q.slot.x, q.slot.z, q.slot.y), z: q.slot.z }, near = (r: number) => Math.hypot(foot.x - this.pos.x, foot.z - this.pos.z) - q.radius < r && !parted(this.pos, foot)
    if (this.trip?.id === id || (near(REACH) && Math.abs(foot.y - this.pos.y) < 2)) return open()
    this.stand(beforeWork(e.obstacles(), q.slot, q.piece.height), id, open, open)
  }
  approachStation(id: string) {
    const s = STATION_BY_ID[id]; if (!s) return; const open = () => { buzz('work'); this.onStation(id) }, near = (r: number) => Math.hypot(s.x - this.pos.x, s.z - this.pos.z) - s.r < r && !parted(this.pos, s)
    if (this.trip?.id === id || near(REACH)) return open()
    this.stand(beforeStation(this.e.obstacles(), id), id, () => { if (near(5)) open() }, open)
  }
  private stand(at: Pose | null, id: string, then: () => void, now: () => void) {
    if (!at) return now(); const [x, z, yaw, pitch, y] = at
    if (get().still) { this.place(...at); return now() } // no gliding: one is simply there, as in the museum of clay
    this.set({ to: { x, y, z }, face: { yaw: (yaw * Math.PI) / 180, pitch: (pitch * Math.PI) / 180 }, then, id, else: now })
  }
  /** Walk along with somebody: called again and again as they move, so the pace is kept and no mark is made. */
  walkTo(to: Spot) { const p = this.body?.p; if (!p) return; const on = this.trip?.quiet ? this.trip.walk?.time ?? 0 : 0; this.trip = { to, hit: null, n: null, search: null, walk: new Stroll([to], p, on), blind: false, face: null, then: null, id: '', tries: 1, quiet: true, told: false, ...fresh() } }
  /** One frame of a trip: think, walk, turn. */
  private travel(t: Trip, dt: number, ask: Ask) {
    const b = this.body!, p = b.p
    if (b.wet !== 'dry') { // in the water there is nothing to walk round: make for it, and the hands find the edge
      const dx = t.to.x - p.x, dz = t.to.z - p.z, d = Math.hypot(dx, dz); this.forget(t); t.walk = null; if (d < 0.5 || b.jammed > 1.5) return this.halt()
      const s = Math.min(1, d / 0.8 + 0.2); ask.x = (dx / d) * s; ask.z = (dz / d) * s; ask.pitch = 0; return
    }
    if (!t.search && !t.walk) { if (b.onFloor) this.think(t); return }
    if (t.search) {
      const s = t.search, looks = !!this.drag || Math.abs(around(this.to.yaw - this.yaw)) > 0.01; s.look(t.walk || looks ? THINK : WAIT); const way = s.way
      // the beginning of the way is certain long before its end: one sets off along it, and the rest is added as it is found
      const known = t.fit ? t.fit.k + t.walk!.path.length - t.fit.pre.length : t.loose ? 0 : t.walk?.path.length ?? 0
      const take = (path: Spot[]) => {
        let time = 0; if (t.loose && !t.fit) { t.fit = this.router!.near.join(p, s.from, path); time = t.walk?.time ?? 0; t.walk = null } const l = t.fit ? [...t.fit.pre, ...path.slice(t.fit.k)] : path
        if (t.walk) t.walk.extend(l); else t.walk = new Stroll(l, p, time)
      }
      if (way === undefined) {
        const waited = performance.now() - t.since
        if (s.head.length > known) { take(s.head); hush(false) }
        else if (!t.walk && !t.loose && !t.quiet && waited > (this.router!.there ? SOON : NOW)) { t.loose = true; const on = this.router!.near.straight(p, t.to); if (on) t.walk = new Stroll([on], p) }
        if (!known && !t.long && !t.quiet && !t.told && waited > LONG) { t.long = true; tell({ k: 'looking' }) }
        if (!t.walk) return
      }
      else if (t.search = null, hush(false), !way) { if (!t.quiet && !t.told) { buzz('no'); tell({ k: 'noway', nearer: true }) } t.walk = new Stroll([t.to], p); t.blind = true }
      else {
        const end = way.path[way.path.length - 1], off = (q: Spot) => Math.hypot(q.x - t.to.x, q.z - t.to.z) + Math.abs(q.y - t.to.y)
        if (!way.whole && !t.tries && !t.quiet) { const nearer = off(p) - off(end) >= 0.6; if (!t.told) { if (t.hit && t.n) this.marks?.no(t.hit, t.n); buzz('no'); if (nearer || !t.else) tell({ k: 'noway', nearer }) } if (!nearer) return this.givesUp(t) }
        if (!t.quiet && (!way.whole || Math.hypot(end.x - t.to.x, end.z - t.to.z) > 0.05)) this.marks?.shift(end); take(way.path)
      }
    }
    const w = t.walk!; if (t.blind && b.onFloor && w.left(b) > 0.9) { const q = w.end, d = Math.hypot(q.x - p.x, q.z - p.z); if (b.c.floor(p.x + ((q.x - p.x) / d) * 0.8, p.y + 0.9, p.z + ((q.z - p.z) / d) * 0.8, 2.1) === -Infinity) return this.givesUp(t) }
    const is = w.step(b, dt, ask)
    if (is === 'stuck' && t.loose && !t.fit && t.search) { t.walk = null; return }
    if (is === 'stuck') { if (t.tries++ || t.blind) this.givesUp(t); else this.think(t); return }
    if (is === 'there' && t.search) return // as far as is known yet
    // straight across a floor the head stays where it is; round a corner it turns to see where one goes; before a work it turns to the work
    const turn = (yaw: number, k: number) => { this.to.yaw += around(yaw - this.to.yaw) * (1 - Math.exp(-dt * k)) }
    if (t.face && w.last && !t.search) { turn(t.face.yaw, 4); this.to.pitch += (t.face.pitch - this.to.pitch) * (1 - Math.exp(-dt * 4)) }
    else if (!get().still && (w.path.length > 1 || t.face) && w.left(b) > 1.2) { const q = w.ahead(b), yaw = Math.atan2(q.x - p.x, -(q.z - p.z)); if (Math.abs(around(yaw - this.to.yaw)) > 0.12) turn(yaw, 2.6) }
    if (is === 'there' && (!t.face || Math.abs(around(t.face.yaw - this.yaw)) < 0.03)) { const then = t.then; this.halt(); then?.() }
  }
  /** Stand somewhere, with one's feet at `y`; where the stone has no floor (a place kept from before a room was rebuilt), where one arrives in that room. */
  place(x: number, z: number, yaw: number, pitch: number, y: number) {
    this.body?.place(x, y, z); if (this.body?.nowhere) { [x, z, yaw, pitch, y] = arriveAt(zoneAt(x, z, y), this.e.obstacles()); this.body.place(x, y, z) }
    this.yaw = (yaw * Math.PI) / 180; this.pitch = (pitch * Math.PI) / 180; this.halt(); this.lean2 = this.near = 1; this.dip = this.dipV = this.lean = this.down = 0; this.lid = 1; this.glide = null; this.eye = setting('walking', 'eyes')
    if (this.body) this.pos.copy(this.body.p); else this.pos.set(x, y, z)
    this.inside = null
    this.update(0)
  }
  goTo(z: ZoneId) { this.place(...arriveAt(z, this.e.obstacles())) }
  /** Come back to one's own eyes from wherever the camera is. */
  from(c: THREE.Camera) { if (!get().still) this.glide = { p: c.position.clone(), q: c.quaternion.clone(), k: 0 } }

  /** A room that is closed at present is not entered: one stays where one was, and is told why. */
  private bar(b: Body, y0: number) {
    const z = zoneAt(b.p.x, b.p.z, b.p.y); if (!this.inside || z === this.inside || !closed(z)) { this.inside = z; this.open.copy(b.p); return }
    if (Math.abs(b.p.y - y0) < 0.6 && this.open.distanceTo(b.p) < 1) { b.p.copy(this.open); b.v.x = b.v.z = 0 } else b.recover()
    this.halt(); const now = performance.now(); if (now - this.told > 4000) { this.told = now; tell({ k: 'shut', zone: z }) }
  }
  private inside: ZoneId | null = null
  private open = new THREE.Vector3()
  private told = 0

  /** Which way the keys, the thumb or a clicked floor ask to go. */
  private want(dt: number, act: boolean): Ask {
    const k = this.keys, ask: Ask = { x: 0, z: 0, run: false, jump: false, down: false, pitch: this.pitch }; if (!act || typing()) return ask
    const has = (...a: string[]) => a.some((q) => k.has(q)), fz = +has('KeyW', 'ArrowUp') - +has('KeyS', 'ArrowDown') - this.stick.y, fx = +has('KeyD') - +has('KeyA') + this.stick.x, len = Math.hypot(fx, fz)
    const turn = +has('ArrowRight') - +has('ArrowLeft'); if (turn) { this.halt(); this.look(turn * dt * setting('walking', 'turnKeys'), 0) }
    const nod = +has('PageUp') - +has('PageDown'); if (nod) this.look(0, nod * dt * setting('walking', 'turnKeys') * 0.6) // much hangs high; one may walk on meanwhile
    ask.run = has('ShiftLeft', 'ShiftRight') || Math.hypot(this.stick.x, this.stick.y) > 0.97; ask.jump = (has('Space') || this.hop) && (this.body?.wet === 'swim' || this.body?.wet === 'under' || setting('walking', 'jump')); ask.down = has('KeyC')
    if (len > 0.05) { const a = Math.min(1, len) / len; this.halt(); this.lean2 = 1; ask.x = (Math.cos(this.yaw) * fx + Math.sin(this.yaw) * fz) * a; ask.z = (Math.sin(this.yaw) * fx - Math.cos(this.yaw) * fz) * a; if (fz < 0) ask.pitch = -ask.pitch }
    else if (ask.jump) this.halt()
    else if (this.trip) { this.lean2 = 1; this.travel(this.trip, dt, ask) }
    if (this.body?.onFloor && this.body.wet === 'dry') this.router?.at(this.body.p, !this.trip)
    return ask
  }

  private stood = { at: new THREE.Vector3(), eye: 0, yaw: 0, pitch: 0, from: new THREE.Vector3(), turn: new THREE.Quaternion() }
  /** Here all that is seen is whole: a place to be stopped at. */
  keep() { const s = this.stood, c = this.e.camera; s.at.copy(this.pos); s.eye = this.eye; s.yaw = this.yaw; s.pitch = this.pitch; s.from.copy(c.position); s.turn.copy(c.quaternion) }
  /** Stopped at that place, before a room that is not here yet; with `turned` the head stays there too. Where one is walking to is kept: the way goes on when the room has come. */
  stop(turned: boolean) {
    const s = this.stood, c = this.e.camera; this.pos.copy(s.at); this.body?.stop(s.at); this.trip?.walk?.held(); this.eye = s.eye; c.position.copy(s.from)
    if (turned) { this.yaw = this.to.yaw = this.was.yaw = s.yaw; this.pitch = this.to.pitch = this.was.pitch = s.pitch; c.quaternion.copy(s.turn) } c.updateMatrixWorld()
  }

  update(dt: number) {
    const s = get(), c = this.e.camera, act = s.phase === 'walk' && this.down <= 0, b = this.body
    if (this.yaw !== this.was.yaw || this.pitch !== this.was.pitch) { this.to.yaw = this.yaw; this.to.pitch = this.pitch } // somebody else has turned the head
    if (b && dt > 0) {
      const y0 = b.p.y, was = b.onFloor, lost = b.lost + b.freed, ask = this.want(dt, act)
      // under the great fall the water leans on one
      const sheet = Math.abs(b.p.x) < FALL.half - 0.4 && b.p.z < FALL.z + FALL.ledge + 2.6 && b.p.z > FALL.z + 1.2 && b.p.y < FALL.ledgeY; b.wind.set(0, 0, sheet ? 5 : 0)
      const x0 = b.p.x, z0 = b.p.z
      if (!s.ghost && !(this.part && !inPart(x0, z0))) { b.step(dt, ask); if (this.part && !inPart(b.p.x, b.p.z)) { b.p.x = x0; b.p.z = z0; b.v.x = b.v.z = 0 } /* the stone beyond is still on its way */ if (anyClosed()) this.bar(b, y0) }
      if (b.wet !== 'swim' && b.wet !== 'under') this.afloat = false; else if (!this.afloat && !s.ghost && !setting('walking', 'swim')) { b.recover(); this.afloat = true /* the bank itself lies under water: then one swims after all */ }
      if (was && b.onFloor) this.eye -= b.p.y - y0 // the legs take up a step; the eyes follow
      if (b.fell) { this.down = 1.5; b.fell = 0 }
      if (b.lost + b.freed > lost) { this.down = 0.75; this.lid = 0; this.glide = null; this.eye = this.tall } // put back on firm ground: the eyes open there, and the way back is not seen
      this.pos.copy(b.p); if (s.wet !== b.wet) set({ wet: b.wet })
    }
    { const k = 1 - Math.exp((-dt * FOLLOW) / setting('walking', 'soft')); this.yaw += (this.to.yaw - this.yaw) * k; this.pitch += (this.to.pitch - this.pitch) * k; this.was.yaw = this.yaw; this.was.pitch = this.pitch }
    // a long fall ends in the dark, and then on one's feet
    if (this.down > 0) { this.down -= dt; this.lid = this.down > 0.75 ? Math.max(0, this.lid - dt * 14) : Math.min(1, 1 - this.down / 0.75); if (this.down <= 0) this.lid = 1 }
    const speed = b ? Math.hypot(b.v.x, b.v.z) : 0, floor = !!b?.onFloor && b.wet !== 'swim' && b.wet !== 'under', calm = s.still
    { const tall = this.tall; this.eye += (tall - this.eye) * (dt ? 1 - Math.exp(-dt * 13) : 1); this.eye = Math.max(tall - 0.55, Math.min(tall + 0.55, this.eye)) }
    this.dipV += (-this.dip * 190 - this.dipV * 21) * dt; this.dip += this.dipV * dt
    if (floor) this.bob += speed * dt; const amp = calm ? 0 : Math.min(1, speed / 4) * (floor ? 1 : 0), ph = (this.bob / 0.78) * Math.PI
    const swim = b && (b.wet === 'swim' || b.wet === 'under'), t = performance.now() / 1000, float = swim && !calm ? Math.sin(t * 1.35) * 0.035 + Math.sin(t * 0.83 + 1) * 0.025 : 0
    const side = b ? (b.v.x * Math.cos(this.yaw) + b.v.z * Math.sin(this.yaw)) / 6 : 0, roll = calm ? 0 : swim ? Math.sin(t * 0.9) * 0.012 : -side * 0.018 + (b && b.climb >= 0 ? Math.sin(b.climb * Math.PI) * 0.045 : 0); this.lean += (roll - this.lean) * (1 - Math.exp(-dt * 7))
    c.position.set(this.pos.x + Math.cos(this.yaw) * Math.cos(ph) * 0.012 * amp, this.pos.y + this.eye + this.dip + float - Math.abs(Math.sin(ph)) * 0.024 * amp, this.pos.z + Math.sin(this.yaw) * Math.cos(ph) * 0.012 * amp)
    c.rotation.set(this.pitch + (calm ? 0 : this.dip * 0.22), -this.yaw, this.lean, 'YXZ')
    if (this.glide) { const g = this.glide; g.k = Math.min(1, g.k + dt / 0.7); const q = ease(g.k); c.position.lerpVectors(g.p, c.position, q); c.quaternion.slerpQuaternions(g.q, c.quaternion, q); if (g.k >= 1) this.glide = null }
    // running opens the view a little, and so does falling
    const open = calm || !b ? 0 : Math.min(1, Math.max(0, (speed - 3.4) / 2.5)) * 5 + Math.min(9, Math.max(0, -b.v.y - 9) * 0.5); this.wide += (open - this.wide) * (1 - Math.exp(-dt * 4)); 
    this.near += (this.lean2 - this.near) * (calm ? 1 : 1 - Math.exp(-dt * 8)); const own = upright(c.aspect, this.e.usual ? this.e.fov + setting('walking', 'wide') - 60 : this.e.fov) + this.wide, fov = this.near > 1.001 ? (Math.atan(Math.tan((own * Math.PI) / 360) / this.near) * 360) / Math.PI : own; if (Math.abs(c.fov - fov) > 0.02) { c.fov = dt && !calm ? c.fov + (fov - c.fov) * (1 - Math.exp(-dt * 14)) : fov; c.updateProjectionMatrix() }
    c.updateMatrixWorld()
    if (act && this.mouse && !this.drag) this.point(aimAt(this.e, this.mouse)); else if (this.aim) this.point(null)
    this.marks?.update(dt)
  }
  /** While the doors are still shut, and during the film: the helper learns the floor where one will stand, so that the first click finds it ready. */
  expect(ms = 3) { this.router?.at(this.door, true, ms) }
  private get door() { const [x, z, , , y] = arrival('cleft'); return { x, y, z } }
  /** Only the stone round the way in can be met so far. */
  part = false
  /** All of it is here. */
  complete(all: Collider) { const b = this.body; if (!b) return; const out = !inPart(b.p.x, b.p.z); b.c.bvh = all.bvh; this.part = false; this.router?.renew(); if (out) b.place(b.p.x, b.p.y, b.p.z) }
  /** The body's news, on its way to the ears, the water and the page. */
  attach(b: Body, helper: Helper | null = null) {
    this.body = b; this.router?.stop(); this.router = new Router(b.c, this.door, helper); { const mine = this.router, early = () => { if (this.router !== mine || mine.there || get().phase !== 'loading') return; this.expect(8); setTimeout(early, 24) }; early() } /* the works are still coming down the line: a quarter of the wait, in pieces nobody notices */ this.marks ??= new FloorMarks(this.e); b.surface = (x, y, z) => { const s = surfaceAt(x, y, z); return this.wetFeet > 0 && s !== 'earth' && s !== 'grit' ? 'wet' : s }
    b.tell = (m) => {
      if (m.k === 'land') { this.dipV -= Math.min(3.4, m.speed * 0.17); if (m.speed > 6) buzz('land', Math.min(3, m.speed / 8)); if (m.speed > HARD && m.depth < 0.7) { this.to.yaw = this.yaw; this.to.pitch = this.pitch } }
      if (m.k === 'splash' && !m.out) { this.dipV -= Math.min(1.6, m.speed * 0.06); buzz('splash', 1 + Math.min(1.5, m.speed / 10)) }
      if (m.k === 'climb') buzz('climb'); if (m.k === 'mark') buzz('mark')
      if (m.k === 'step') { this.wetFeet = m.depth > 0.02 ? 24 : Math.max(0, this.wetFeet - 1); this.onStep?.(get().zone) }
      if (m.k === 'stroke' || m.k === 'under') this.wetFeet = 30
      tell(m)
    }
  }
  /** How wet the soles still are, 0 to 1, for the prints they leave. */
  get drip() { return Math.min(1, this.wetFeet / 24) }
  dispose() { this.router?.stop(); this.off.forEach((f) => f()) }
}
