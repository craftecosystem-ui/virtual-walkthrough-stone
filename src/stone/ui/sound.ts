/** Where the page meets the soundscape (src/stone/sound). Nothing is downloaded or played until the visitor has clicked. */
import type { Engine } from '../engine/engine'
import { KEYS } from '../engine/film'
import { get } from '../engine/state'
import { onStamp } from './passport'
import { onMoment } from '../engine/events'
import type { Cue, Work } from '../sound'
import { tr } from '../i18n'
import { STATIONS } from '../world/plan'
import { onTalk, Speaker } from './voice'

export interface Sound { start(): void; quiet(on: boolean): void; volume(v: number): void; cue(c: Cue): void; /** a demonstration's tool, heard from its own platform */ work(c: string): void; speak(on: boolean): void; dispose(): void }
const tools = new Set<() => void>()
/** A demonstration's tool is at work: told whether or not the sound is on. */
export const onWork = (f: () => void) => { tools.add(f); return () => { tools.delete(f) } }
export const atWork = () => { for (const f of tools) f() }
let holding: () => boolean = () => false
let asked = 0, may = false
/** May the first drop of a shower fall, as far as the sound goes? Only a sound that is on and still fetching its rain and thunder holds it up, for eight seconds at the most; and what has begun to fall is not held up again. */
export const rainHeard = () => { if (!get().rain) { asked = 0; may = false; return true } const now = performance.now(); asked ||= now; return (may ||= !holding() || now - asked > 8000) }
/** Connects a soundscape to the camera; the listener is the camera, so the film sounds as right as a walk. */
export async function openSound(e: Engine): Promise<Sound> {
  const { Soundscape, Narrator, WORK } = await import('../sound')
  const s = new Soundscape({ quality: e.tier === 'low' ? 'low' : 'high' }), n = new Narrator((on) => s.duck(on), KEYS), other = new Speaker(KEYS, (on) => s.duck(on))
  const deafM = onMoment((m) => (m.k === 'mark' ? s.cue('seal') : s.moment(m))), deafS = onStamp(() => s.cue('seal')), deafT = onTalk((on) => s.duck(on)), deaf = () => { deafM(); deafS(); deafT() }
  let raf = 0, last = performance.now(), x = 0, z = 0, dead = false; holding = () => !s.gathered
  const tick = (t: number) => {
    if (dead) return
    raf = requestAnimationFrame(tick)
    const dt = Math.min(0.1, (t - last) / 1000), c = e.camera, m = c.matrixWorld.elements, walking = get().phase === 'walk'; last = t
    const speed = walking && dt > 0 ? Math.min(7, Math.hypot(c.position.x - x, c.position.z - z) / dt) : 0; x = c.position.x; z = c.position.z
    s.update({ x, y: c.position.y, z, yaw: Math.atan2(-m[8], m[10]), zone: get().zone, hour: get().hour, speed, dt, rain: e.u.uRain.value as number, storm: (e.u.uStorm.value as { x: number }).x, gust: (e.u.uStorm.value as { y: number }).y, told: !!get().open || get().phase === 'film' })
    if (get().rain) s.gather() // chosen, not yet falling
    const w = tr(), film = get().phase === 'film', mine = film && aloud && w.lang !== 'en'
    if (n.enabled !== (aloud && w.lang === 'en')) n.setEnabled(aloud && w.lang === 'en')
    if (film) n.update(e.film.t); else if (speechOn && n.enabled) n.stop()
    if (mine) other.update(e.film.t, w); else other.stop()
    speechOn = film
  }
  let speechOn = false, aloud = false
  raf = requestAnimationFrame(tick)
  const work = (c: string) => { let s0 = STATIONS[0], d = 1e9; for (const q of STATIONS) if (q.kind === 'making') { const k = Math.hypot(q.x - e.camera.position.x, q.y + 1.2 - e.camera.position.y, q.z - e.camera.position.z); if (k < d) { d = k; s0 = q } } if ((WORK as readonly string[]).includes(c)) s.work(c as Work, [s0.x, s0.y + 1.2, s0.z]) }
  return { work, start: () => void s.start().catch(() => {}), quiet: (on) => s.mute(on), volume: (v) => s.setVolume(v), cue: (c) => s.cue(c), speak: (on) => { aloud = on; n.setEnabled(on && tr().lang === 'en') }, dispose: () => { dead = true; holding = () => false; deaf(); cancelAnimationFrame(raf); n.stop(); other.stop(); s.dispose() } }
}
