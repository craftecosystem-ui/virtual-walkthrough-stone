/**
 * The Passage: one unbroken camera move through the whole mountain, from the air to the water. The same path gives the
 * arrival (its first leg) and the guided film; the hour turns with it: day outside, evening in the nave, night at the pool.
 */
import * as THREE from 'three'
import { captionAt, FILM_STOPS, filmAt, linesOf } from '../content/film'
import type { FilmStop } from '../content/types'
import { arrival } from '../world/before'
import { NEAR } from '../world/layout'
import { groundY, walkable } from '../world/plan'
import { setting } from '../sutradhar/settings'
import type { Engine } from './engine'
import { get, set, type Hour } from './state'

/** The stops, replaced in place when the studio publishes a different film. */
export const KEYS: FilmStop[] = FILM_STOPS.map((k) => ({ ...k }))
export class Film {
  playing = false
  t = 0
  end = 0
  private then: (() => void) | null = null
  private hour: Hour | null = null
  /** The tour brings its own hours; the drift behind the door and the arrival keep the visitor's. */
  hours = false
  constructor(private e: Engine) {}
  get aerial() { return (this.playing || !!this.e.flight) && this.e.camera.position.y > 14 }
  play(from = 0, to = KEYS[KEYS.length - 1].t, then: (() => void) | null = null) { this.t = from; this.end = to; this.playing = true; this.then = then; this.hour = null; set({ phase: 'film', open: null }); this.update(0) }
  stop() { if (!this.playing) return; this.playing = false; set({ caption: '', phase: 'walk' }) }
  /** Leave the film and stand on the nearest floor. */
  leave() {
    const c = this.e.camera, d = new THREE.Vector3(); c.getWorldDirection(d); let { x, z } = c.position, y = groundY(x, z, c.position.y - setting('walking', 'eyes'))
    if (c.position.y > 14 || !walkable(x, z, y)) [x, z, , , y] = arrival(c.position.z > 60 ? 'cleft' : 'court')
    this.stop(); this.e.visitor.place(x, z, (Math.atan2(d.x, -d.z) * 180) / Math.PI, Math.max(-25, Math.min(25, (Math.asin(d.y) * 180) / Math.PI)), y)
  }
  at(t: number, p: THREE.Vector3, l: THREE.Vector3) {
    const v = filmAt(KEYS, t); p.fromArray(v.p); l.fromArray(v.l); return v.i
  }
  update(dt: number) {
    this.e.visitor.expect(); this.t = Math.min(this.end, this.t + dt); const c = this.e.camera, l = new THREE.Vector3(), i = this.at(this.t, c.position, l)
    if (c.position.y < 14) c.position.y = Math.max(c.position.y, groundY(c.position.x, c.position.z, c.position.y - NEAR) + 0.9)
    c.up.set(0, 1, 0); c.lookAt(l); c.updateMatrixWorld()
    let hr: Hour = 'day'; for (let k = 0; k <= i; k++) if (KEYS[k].hour) hr = KEYS[k].hour!
    if (this.hours && hr !== this.hour) { this.hour = hr; if (get().hour !== hr) this.e.setHour(hr) }
    set({ caption: captionAt(linesOf(KEYS), this.t), filmT: this.t / KEYS[KEYS.length - 1].t })
    if (this.t >= this.end) { const f = this.then; this.leave(); f?.() }
  }
}
