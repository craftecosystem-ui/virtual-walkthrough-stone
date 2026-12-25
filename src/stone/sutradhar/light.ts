/**
 * The curators' settings for the light of a room and of a work, over what the engine has just worked out for this picture.
 * The engine asks `touched()` first: with nothing set none of this is made or run, and every room shares the one common light.
 */
import * as THREE from 'three'
import type { Hour, Tier } from '../engine/state'
import { greyed, TWEAKED, tweak } from './tweak'
import { setting, settingsTurn, touched } from './lines'

type U = Record<string, THREE.IUniform>
type RGB = [number, number, number]
const lum = (c: readonly number[]) => 0.3 * c[0] + 0.55 * c[1] + 0.15 * c[2]
/** A colour as bright as white, from cool (-1) to golden (1). */
export const warmer = (k: number): RGB => { const c = [1 + 0.18 * k, 1, 1 - 0.3 * k], l = lum(c); return c.map((x) => x / l) as RGB }

/** What the common light consists of; a room with a light of its own holds these itself. */
const COMMON = ['uSunCol', 'uGoldCol', 'uSky', 'uLampCol'] as const
export const ownLight = (u: U): U => (touched() ? Object.fromEntries(COMMON.map((n) => [n, { value: (u[n].value as THREE.Vector3).clone() }])) : {})

/** Whether a room's light is set at any hour. */
export const ownRoom = (room: string) => (['day', 'gold', 'night'] as const).some((hour) => setting('rooms', 'light', { room, hour }) !== 1 || setting('rooms', 'decorLamps', { room, hour }) !== 1)
export interface Lamps { k: number; tint: RGB | null }
export class Lights {
  private goal = new Map<string, number>()
  private now = new Map<string, number>()
  private turn = -1
  private hour: Hour = 'day'
  /** A value on its way to what is set: an hour that begins does not switch the lamps, it turns them. */
  private soft(key: string, of: () => number, dt: number) {
    let to = this.goal.get(key); if (to === undefined) this.goal.set(key, (to = of()))
    const is = this.now.get(key) ?? to, next = !dt || Math.abs(to - is) < 1e-3 ? to : is + (to - is) * (1 - Math.exp(-2 * dt)); this.now.set(key, next); return next
  }
  begin(hour: Hour) { if (this.turn !== settingsTurn() || this.hour !== hour) { this.turn = settingsTurn(); this.hour = hour; this.goal.clear() } }
  /** Before the rooms' own trimming: everybody has the common light again. */
  share(from: U, rooms: Iterable<[string, U]>, works: Iterable<{ uniforms: U }>) {
    const give = (u: U) => { for (const n of COMMON) if (u[n] !== from[n]) (u[n].value as THREE.Vector3).copy(from[n].value as THREE.Vector3) }
    for (const [, u] of rooms) give(u); for (const q of works) give(q.uniforms)
  }
  private bright(room: string, dt: number) { return this.soft(`light ${room}`, () => setting('rooms', 'light', { room }), dt) }
  /** After it: stronger or weaker in the rooms where that is set. */
  apply(from: U, roomOf: (id: string) => string | null, rooms: Iterable<[string, U]>, works: Iterable<{ uniforms: U; slot: { zone: string } }>, pools: Iterable<{ u: U; home: string }>, torch: boolean, dt: number) {
    const scale = (u: U, k: number, lamp: number) => { if (k !== 1) for (const n of COMMON) if (u[n] !== from[n]) (u[n].value as THREE.Vector3).multiplyScalar(k); if (lamp !== 1 && u.uLampCol !== from.uLampCol) (u.uLampCol.value as THREE.Vector3).multiplyScalar(lamp) }
    const oil = (room: string) => this.soft(`oil ${room}`, () => setting('rooms', 'decorLamps', { room }), dt)
    for (const [id, u] of rooms) {
      const room = roomOf(id); if (!room) continue
      const k = this.bright(room, dt), o = oil(room); scale(u, k, o)
      // the flames of a dark room that throw a light of their own; the visitor's lamp is the visitor's
      if (k * o !== 1) { if (!torch && u.uTorch !== from.uTorch) (u.uTorch.value as THREE.Vector4).w *= k * o; if (u.uGlow) (u.uGlow.value as THREE.Vector4).w *= k * o
        // a row of lamps along the way in, and what it gives to the works that stand there
        const row = u.uRow?.value as THREE.Vector4[] | undefined; if (row?.some((v) => v.w)) { for (const v of row) v.w *= k * o; if (from.uWay) (from.uWay.value as number) *= k * o }
      }
    }
    for (const q of works) scale(q.uniforms, this.bright(q.slot.zone, dt), oil(q.slot.zone))
    for (const w of pools) { for (const n of COMMON) if (w.u[n] !== from[n]) (w.u[n].value as THREE.Vector3).copy(from[n].value as THREE.Vector3); scale(w.u, this.bright(w.home, dt), oil(w.home)) }
  }
  /** The lamp on one work. */
  lamp(room: string, work: string, dt: number): Lamps {
    const at = { room, work: { type: 'sculptures', id: work } }, k = this.soft(`lamp ${work}`, () => (setting('works', 'lamp', at) ? setting('rooms', 'lamps', at) : 0), dt) * this.bright(room, dt), w = this.soft(`warm ${work}`, () => setting('rooms', 'lampsWarmth', at), dt)
    return { k, tint: w ? warmer(w) : null }
  }
  /** Whether pigeons, birds and fish are out there. */
  life(room: string) { return this.soft(`life ${room}`, () => (setting('rooms', 'life', { room }) ? 1 : 0), 0) > 0 }
  /** The picture as a whole, for whoever stands in this room: its exposure and its warmth. */
  picture(room: string, white: readonly number[]): readonly number[] {
    const k = setting('rooms', 'exposure', { room }), c = setting('rooms', 'colour', { room }); if (k === 1 && !c) return white
    const t = warmer(c); return white.map((x, i) => x * k * t[i])
  }
  haze(room: string, dt: number) { return this.soft('haze', () => setting('rooms', 'haze', { room }), dt) }
}

interface Light { w: number[]; sun: number[]; gold: number[]; sky: number[]; fog: number[] }
/** The light of an hour with what is set for sun, evening and night. The same object when nothing is. */
export function tuned<L extends Light>(l: L, hour: Hour): L {
  if (!touched()) return l
  const sun = setting('sky', 'sun', { hour }), red = setting('sky', 'sunset'), night = 1 + (setting('sky', 'night') - 1) * l.w[2]
  const fog = clouded() ? [...l.fog, setting('sky', 'clouds', { hour })] : l.fog
  if (sun === 1 && red === 1 && night === 1 && fog === l.fog) return l
  const g = lum(l.gold); return { ...l, fog, sun: l.sun.map((v) => v * sun * night), gold: l.gold.map((v) => Math.max(0, g + (v - g) * red) * sun), sky: l.sky.map((v) => v * night) }
}
/** Whether cloud without rain is set at any hour. Then the programs that see the sky ask for it beside the rain (`uCloud`, the greater of the two). */
export const clouded = () => touched() && (['day', 'gold', 'night'] as const).some((hour) => setting('sky', 'clouds', { hour }) > 0)
export const cloudUniform = (): U => (clouded() ? { uCloud: { value: 0 } } : {})
export const overcast = (fs: string) => (clouded() ? greyed(fs) : fs)
/** One level of quality with what is set for it. */
export function ofGrade<T extends { dpr: number; mirror: number }>(t: T, quality: Tier): T {
  if (!touched()) return t
  return { ...t, dpr: t.dpr * setting('quality', 'sharp', { quality }), mirror: setting('quality', 'mirrors', { quality }) ? t.mirror : 0 }
}
/** The last pass with another contrast, round a middle grey; the text as it is when none is set. */
export function graded(fs: string, quality: Tier): string {
  const k = setting('quality', 'grade', { quality }); return k === 1 ? fs : tweak(fs, TWEAKED.grade, k)
}
/** The water's program with lower waves; the text as it is when nothing is set. */
export function waved(fs: string): string { const k = setting('rooms', 'water'); return k === 1 ? fs : tweak(fs, TWEAKED.waves, k) }
/** Whether a work that needs a light of its own at night is to have it. */
export const lampOn = (room: string, id: string) => !touched() || setting('works', 'lamp', { room, work: { type: 'sculptures', id }, hour: 'night' })
