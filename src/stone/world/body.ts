/**
 * The visitor's body: weight, legs, a jump, arms that can pull it up over a ledge, and water it can wade, swim and dive in.
 * Pure state and maths over the collider, the same in the browser and in the robot's test runs. Metres and seconds.
 */
import * as THREE from 'three'
import { COUNTRY, EYE, mountainY, poolAt, POOLS, RIM, type Pool } from './plan'
import { type Collider, FLOOR, type Touch } from './collide'
import type { Moment, Surface, Wet } from '../engine/events'

const V = THREE.Vector3
export const TALL = 1.78, WIDE = 0.27, STEP = 0.46
/** How fast one slides off a sculpture one has come down on, metres a second. */
const OFF = 3
const G = 11.5, JUMP = 5.0, FLOAT = EYE - 0.13, STRIDE = 0.78
/** How fast one may fall before the ground is met by a blackout and not by the knees: about fourteen metres down. */
export const HARD = 17.5

/** What the visitor asks for. `x`, `z`: the way to go over the ground, length up to 1. `pitch`: where they look, for diving. */
export interface Ask { x: number; z: number; run: boolean; jump: boolean; down: boolean; pitch: number }
export const REST: Ask = { x: 0, z: 0, run: false, jump: false, down: false, pitch: 0 }

export class Body {
  /** Feet. */
  p = new V()
  v = new V()
  onFloor = false
  wet: Wet = 'dry'
  pool: Pool | null = null
  /** Metres of water above the feet. */
  depth = 0
  /** 0 to 1 through a pull-up over a ledge, or -1. */
  climb = -1
  /** Set when the fall was too long for legs; the page darkens, then calls recover() if the place is no good. */
  fell = 0
  walked = 0
  /** How often the world failed to hold the visitor and they had to be put back, and where. The robot wants this to be nought. */
  lost = 0
  lostAt = new V()
  /** Shoved sideways: standing in the great fall, for one. */
  wind = new V()
  tell: (m: Moment) => void = () => {}
  surface: (x: number, y: number, z: number) => Surface = () => 'stone'
  private from = new V()
  private to = new V()
  private air = 0
  private hung = 0
  private lastY = 0
  private spot = new V()
  private spent = 0
  private ask = 0
  private held = false
  private foot: 0 | 1 = 0
  private stroke = 0
  private safe = new V()
  private calm = 0
  private jam = 0
  private shut = 0
  private t: Touch[] = []
  private n = new V()
  private o = new V()
  private d = new V()
  constructor(public c: Collider) {}

  /** Stand somewhere. The floor is looked for from a little above `y`. */
  place(x: number, y: number, z: number) {
    const f = this.c.floor(x, y + 1.2, z, 6); this.p.set(x, f > -Infinity ? f : y, z); this.v.set(0, 0, 0); this.climb = -1; this.fell = 0; this.air = 0; this.calm = 0; this.jam = 0; this.shut = 0; this.onFloor = f > -Infinity; this.wind.set(0, 0, 0); this.safe.copy(this.p); this.water()
  }
  /** Back to the last place that was firm and dry. */
  recover() { this.lost++; this.lostAt.copy(this.p); this.place(this.safe.x, this.safe.y, this.safe.z) }
  get safePlace(): Readonly<THREE.Vector3> { return this.safe }

  step(dt: number, a: Ask) {
    dt = Math.min(dt, 0.1); const n = Math.min(12, Math.max(1, Math.ceil(Math.max(dt / 0.0125, (this.v.length() * dt) / 0.16)))), h = dt / n
    if (a.jump && !this.held) this.ask = 0.14
    this.held = a.jump
    for (let k = 0; k < n; k++) this.sub(h, a)
    this.guard(dt)
  }

  private water() {
    const w = poolAt(this.p.x, this.p.z, this.p.y), was = this.wet; this.pool = w; this.depth = w ? Math.max(0, w.y - this.p.y) : 0
    // the bridge and the ground beside a pool are over its outline too: only a body below the surface is in it
    const eye = this.p.y + EYE; this.wet = !w || this.depth <= 0.02 ? 'dry' : eye < w.y - 0.02 ? 'under' : this.depth > 1.28 ? 'swim' : 'wade'
    if (was !== this.wet) { if (w && (was === 'dry' || (this.v.y < -4 && was !== 'under' && this.wet !== 'wade'))) this.tell({ k: 'splash', speed: Math.max(0, -this.v.y), x: this.p.x, y: w.y, z: this.p.z, out: false }); else if (this.wet === 'dry') this.tell({ k: 'splash', speed: 0, x: this.p.x, y: this.p.y, z: this.p.z, out: true }); if ((was === 'under') !== (this.wet === 'under')) this.tell({ k: 'under', on: this.wet === 'under' }) }
  }

  private sub(h: number, a: Ask) {
    const { p, v, c, t } = this, len = Math.min(1, Math.hypot(a.x, a.z))
    this.ask -= h
    if (this.climb >= 0) { // pulling up: up first, then over
      const tall = this.to.y - this.from.y, T = 0.34 + 0.24 * Math.max(0.2, tall); this.climb += h / T; const k = Math.min(1, this.climb), up = Math.min(1, k / 0.72), over = Math.max(0, (k - 0.55) / 0.45), e = (q: number) => q * q * (3 - 2 * q)
      p.set(this.from.x + (this.to.x - this.from.x) * e(over), this.from.y + tall * e(up), this.from.z + (this.to.z - this.from.z) * e(over)); this.water()
      if (k >= 1) { this.climb = -1; v.set(0, 0, 0); this.onFloor = true; this.air = 0 } return
    }
    const swim = this.wet === 'swim' || this.wet === 'under', was = this.onFloor
    if (swim) this.swim(h, a, len)
    else {
      const drag = this.wet === 'wade' ? 1 - 0.55 * Math.min(1, this.depth / 1.2) : 1, sp = (a.run ? 5.9 : 3.1) * drag, k = was ? 1 - Math.exp(-h * (len > 0.05 ? 9 : 12)) : 1 - Math.exp(-h * 1.7)
      if (was || len > 0.05) { v.x += (a.x * sp - v.x) * k; v.z += (a.z * sp - v.z) * k }
      v.y -= G * h; v.y = Math.max(-38, v.y)
      if (this.ask > 0 && (was || this.air < 0.12) && v.y < 2) { this.ask = 0; v.y = JUMP * (this.wet === 'wade' ? 0.8 : 1); this.onFloor = false; this.air = 1; this.tell({ k: 'jump', surface: this.surface(p.x, p.y, p.z), depth: this.depth }) }
    }
    v.addScaledVector(this.wind, h)
    const x0 = p.x, z0 = p.z, y0 = p.y; p.addScaledVector(v, h)
    // walls, ceilings, sculptures: the body above knee height is a capsule, and the legs below find the floor
    t.length = 0; const lo = swim ? 0.1 : STEP, own = Math.hypot(p.x - x0, p.y - y0, p.z - z0), y1 = p.y
    let deep = c.push(p, lo, TALL, WIDE, t, 4, own + OFF * h)
    if (t.length) {
      // no push takes the body's middle through stone, or further than its own width: then it only falls, and if that is no way either it stays where it was
      const through = () => c.parted(x0, y0, z0, p, lo, TALL, WIDE) || p.distanceTo(this.d.set(x0, y0, z0)) > own * 2 + WIDE + OFF * h
      if (through()) {
        v.x = v.z = 0; t.length = 0; p.set(x0, y1, z0); deep = c.push(p, lo, TALL, WIDE, t, 4, OFF * h)
        if (through()) { t.length = 0; deep = 0; p.set(x0, y0, z0); v.set(0, 0, 0); this.shut += h } else this.shut = 0
      } else this.shut = 0
    } else this.shut = 0
    // come down on a sculpture: one does not sink into it, but slides off its top
    let borne = this.shut > 0; if (deep > 0.02 && !swim && v.y < 0 && !c.posts.some((q) => q.y1 - p.y > 0.5 && p.y + TALL >= q.y0 && q.r + WIDE - Math.hypot(p.x - q.x, p.z - q.z) > 0.02)) { v.y = 0; p.y = Math.max(p.y, y0); borne = true }
    let wall: THREE.Vector3 | null = null, hill = false
    for (const q of t) { if (q.n.y > 0.05) borne = true; const s = v.dot(q.n); if (s < 0) { v.addScaledVector(q.n, -s) } if (q.n.y > FLOOR) hill = true; if (Math.abs(q.n.y) < 0.5 && q.n.x * a.x + q.n.z * a.z < -0.25) wall = q.n }
    // the floor: under the middle and four places round it, so an edge holds until the last toe leaves it
    // running uphill one rises all the time: whoever has a slope that can be stood on at the knees has the feet on it, and is not in the air
    const falling = -v.y, reach = was && v.y <= 0.01 + 0 ? STEP : 0.03; let f = -Infinity
    if (v.y <= 0.02 || was || hill) { const top = STEP + 0.4; for (let k = 0; k < 5; k++) { const q = k ? 0.15 : 0, y = c.floor(p.x + (k === 1 ? q : k === 2 ? -q : 0), p.y + top, p.z + (k === 3 ? q : k === 4 ? -q : 0), top + Math.max(reach, (y0 - p.y) + 0.03)); if (y > f && y <= p.y + STEP + 0.02) f = y } }
    if (f > -Infinity && (v.y <= 0.02 || hill) && !(swim && f < p.y - 0.02)) {
      if (!was) { const deep = this.pool ? this.pool.y - f : 0; if (falling > 2.2) this.tell({ k: 'land', surface: this.surface(p.x, f, p.z), speed: falling, depth: Math.max(0, deep) }); if (falling > HARD && deep < 0.7) this.fell = falling; if (falling > 5) { v.x *= 0.45; v.z *= 0.45 } }
      p.y = swim ? Math.max(p.y, f) : f; if (!swim || f >= p.y - 0.01) v.y = hill && !swim ? 0 : Math.max(0, v.y); this.onFloor = true; this.air = 0
    } else { this.onFloor = false; this.air = swim ? 0 : this.air + h } // afloat is not falling
    // wedged between slopes too steep to stand on: whoever is not falling has something under them, and can push off from it
    // (and whoever only trembles between two boulders has not left a hand's breadth for longer than any jump hangs in the air)
    if (swim || this.onFloor || p.distanceToSquared(this.spot) > 0.0144) { this.spot.copy(p); this.spent = 0 } else this.spent += h
    this.hung = borne /* or every slow beginning of a fall would count */ && !swim && !this.onFloor && Math.abs(p.y - this.lastY) < 0.4 * h ? this.hung + h : 0; this.lastY = p.y; if (this.hung > 0.3 || this.spent > 0.6) { this.onFloor = true; this.air = 0; v.y = Math.max(0, v.y) }
    this.water()
    // hands: a ledge in front, not far above the head, with room to stand on it
    if (wall && len > 0.2 && (swim || !this.onFloor || this.ask > 0)) this.reach(a.x / len, a.z / len, swim)
    const moved = Math.hypot(p.x - x0, p.z - z0); if (this.onFloor && !swim) { const b = Math.floor(this.walked / STRIDE); this.walked += moved; if (Math.floor(this.walked / STRIDE) !== b) { this.foot = this.foot ? 0 : 1; this.tell({ k: 'step', surface: this.surface(p.x, p.y, p.z), speed: moved / h, depth: this.depth, foot: this.foot }) } }
    // asked to go and going nowhere
    this.jam = len > 0.5 && moved < h * 0.15 ? this.jam + h : Math.max(0, this.jam - h * 3)
  }
  /** Seconds spent pushing at something that does not give. */
  get jammed() { return this.jam }

  private swim(h: number, a: Ask, len: number) {
    const { p, v } = this, w = this.pool!, under = this.wet === 'under', sp = a.run ? 2.7 : 1.75, dive = under || a.pitch < -0.45, cp = dive ? Math.cos(a.pitch) : 1, k = 1 - Math.exp(-h * 2.6)
    v.x += (a.x * sp * cp - v.x) * k; v.z += (a.z * sp * cp - v.z) * k
    // still, a body rises to its chin; fast into the water, it goes down and comes back
    const rest = w.y - FLOAT; let vy = Math.max(-1.6, Math.min(1.7, (rest - p.y) * 1.7)); const ahead = len > 0.1 ? Math.sin(a.pitch) * sp * len : 0
    if (dive && ahead) vy = ahead; if (a.down) vy = -sp; if (a.jump) vy = under || p.y < rest - 0.05 ? sp : 0
    const plunge = Math.max(0, -v.y - 3) * 0.9; v.y += (vy - v.y) * (1 - Math.exp(-h * (plunge > 0 ? 2.4 : 3.4)))
    if (v.y > 0 && p.y + v.y * h > rest) { p.y = Math.min(p.y, Math.max(rest, p.y)); v.y = Math.min(v.y, Math.max(0, (rest - p.y) * 4)) }
    this.stroke += h * (0.35 + v.length()); if (this.stroke > 1.55 && len > 0.1) { this.stroke = 0; this.tell({ k: 'stroke', under, speed: v.length() }) }
  }

  private reach(dx: number, dz: number, swim: boolean) {
    const { p, c } = this, top = swim ? 2.35 : 2.45, x = p.x + dx * (WIDE + 0.32), z = p.z + dz * (WIDE + 0.32)
    this.d.set(0, -1, 0); this.o.set(x, p.y + top, z); const q = c.cast(this.o, this.d, top - STEP * 0.6, this.n); if (q === Infinity || this.n.y < 0.72) return
    const y = p.y + top - q; if (y - p.y < (swim ? 0.05 : STEP * 0.6)) return
    if (!c.free(x, y, z, 0.12, TALL, WIDE * 0.95)) return
    // nothing overhead on the way up
    this.d.set(0, 1, 0); this.o.set(p.x, p.y + 1.2, p.z); if (c.cast(this.o, this.d, y - p.y + TALL - 1.2) !== Infinity) return
    // nor a wall between here and there: a thin one has a floor behind it too, and it is not ours
    for (const up of [0.25, 1.0, TALL - 0.2]) { this.d.set(dx, 0, dz); this.o.set(p.x, y + up, p.z); if (c.cast(this.o, this.d, WIDE + 0.32) !== Infinity) return }
    this.from.copy(p); this.to.set(x, y, z); this.climb = 0; this.ask = 0; this.onFloor = false; this.tell({ k: 'climb', height: y - p.y })
  }

  /** The edge of the country, the inside of a rock, the bottom of nothing: none of them keeps anybody. */
  private guard(dt: number) {
    const { p, v } = this
    for (const [k, lo, hi] of [['x', -COUNTRY.x, COUNTRY.x], ['z', COUNTRY.z0, COUNTRY.z1]] as const) { if (p[k] < lo) { p[k] = lo; v[k] = Math.max(0, v[k]) } if (p[k] > hi) { p[k] = hi; v[k] = Math.min(0, v[k]) } }
    if (!Number.isFinite(p.x + p.y + p.z) || p.y < -24 || p.y > 120) return this.recover()
    // held by stone on every side, or falling where the stone has no floor: back to the last firm place, and not after the whole fall
    if (this.shut > 0.6 || this.buried()) return this.recover()
    // slid off the mountain's skin into the solid: nothing below, nothing around
    if (this.onFloor && this.wet === 'dry' && Math.abs(v.y) < 0.1) { this.calm += dt; if (this.calm > 0.4 && this.c.free(p.x, p.y, p.z, STEP, TALL, WIDE)) { this.safe.copy(p); this.calm = 0 } } else this.calm = 0
    if (this.air > 9) this.recover()
  }
  /** Falling inside the stone: walls all round, and nothing at all under the feet. Over a pool one is only on the way into the water. */
  private buried(): boolean {
    const { p, v, c, o, d } = this; if (this.onFloor || this.climb >= 0 || this.wet !== 'dry' || v.y > -2) return false
    d.set(0, -1, 0); for (let k = 0; k < 5; k++) { const q = k ? 0.15 : 0; o.set(p.x + (k === 1 ? q : k === 2 ? -q : 0), p.y + 1, p.z + (k === 3 ? q : k === 4 ? -q : 0)); if (c.cast(o, d, Math.max(4, p.y + 40)) !== Infinity) return false }
    if (POOLS.some((w) => w.y < p.y + 1 && w.inside(p.x, p.z))) return false
    o.set(p.x, p.y + EYE, p.z); for (let k = 0; k < 8; k++) { d.set(Math.sin(k * 0.7854), 0, Math.cos(k * 0.7854)); if (c.cast(o, d, 40) === Infinity) return false }
    return true
  }
}
/** Whether a point is on the outside of the mountain. */
export const outside = (x: number, y: number, z: number) => y > Math.min(RIM.y, mountainY(x, z)) - 1.5
