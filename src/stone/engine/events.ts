import type { ZoneId } from '../world/plan'
/** What the visitor's body does, told once to whoever listens: the soundscape, the splashes, the hints. */
export type Surface = 'stone' | 'grit' | 'marble' | 'wet' | 'earth'
/** How wet the visitor is: dry, wading, swimming at the surface, or with the eyes under it. */
export type Wet = 'dry' | 'wade' | 'swim' | 'under'
export type Moment =
  /** `foot` is 0 or 1; `depth` is metres of water over the floor (0 when dry). */
  | { k: 'step'; surface: Surface; speed: number; depth: number; foot: 0 | 1 }
  | { k: 'jump'; surface: Surface; depth: number }
  /** Speed at which the ground was met, metres a second. A hop is about 4, a storey about 9, the court's height about 27. */
  | { k: 'land'; surface: Surface; speed: number; depth: number }
  /** Through the water's surface: `speed` downwards when going in, 0 when coming out. */
  | { k: 'splash'; speed: number; x: number; y: number; z: number; out: boolean }
  | { k: 'stroke'; under: boolean; speed: number }
  | { k: 'climb'; height: number }
  | { k: 'under'; on: boolean }
  /** The pigeons of the court going up, and from where. */
  /** One of the masons' marks found. */
  | { k: 'mark'; id: string }
  | { k: 'flock'; x: number; y: number; z: number }
  /** Asked to go where no way leads on foot; `nearer`: one goes as near as one can, else one is there already. */
  | { k: 'noway'; nearer: boolean }
  /** At the door of a room that is closed at present. */
  | { k: 'shut'; zone: ZoneId }
  /** Lightning, at the moment it is seen: metres away, how strong from 0 to 1, and to which side (radians, 0 north, clockwise). Thunder and its caption follow at the pace of sound. */
  | { k: 'flash'; away: number; power: number; yaw: number }
  /** A way takes long to find. */
  | { k: 'looking' }
const subs = new Set<(m: Moment) => void>()
export const onMoment = (f: (m: Moment) => void) => { subs.add(f); return () => { subs.delete(f) } }
export const tell = (m: Moment) => { for (const f of subs) f(m) }
