/**
 * Thunder and rain as they were recorded outdoors (recordings.json: whose, where from, under which licence; cut by scripts/sound/recordings.py). Nothing of it is fetched until somebody chooses rain
 * or a storm. Until it has come the museum's own rain is heard. The rain and one clap from each distance come first; the other claps follow while it rains. A clap stays packed as it came and is unpacked when its
 * flash has been seen, while its sound is still on the way.
 */
import { bytes } from '../engine/again'
import { inTurn, seamless } from './recorded'
import LIST from './recordings.json'

export type Reach = 'near' | 'middle' | 'far'
export type Clap = `${Reach}-${number}`
export type Rain = 'rain-stone' | 'rain-eaves' | 'rain-within'
interface Recording { title: string; by: string; url: string; licence: string; /** its loudest second, in LUFS */ loud: number; v: string }
export const RECORDINGS = LIST as unknown as Record<Clap | Rain, Recording>
export const CLAPS = Object.keys(LIST).filter((n) => !n.startsWith('rain')) as Clap[]
const RAINS: Rain[] = ['rain-stone', 'rain-within', 'rain-eaves']
/** Which kind of clap belongs to a flash so many metres off. */
export const reach = (away: number): Reach => (away < 900 ? 'near' : away < 2000 ? 'middle' : 'far')

/** The claps of each distance in shuffled order: all of them once, then all of them again otherwise, and never the same twice running. */
export class Deck {
  private left: Record<Reach, Clap[]> = { near: [], middle: [], far: [] }
  private before: Partial<Record<Reach, Clap>> = {}
  constructor(private chance: () => number = Math.random) {}
  /** `here`: has it been fetched? Null if none of this distance has. */
  next(r: Reach, here: (c: Clap) => boolean = () => true): Clap | null {
    const fit = (c: Clap) => here(c) && c !== this.before[r]; let k = this.left[r].findIndex(fit)
    if (k < 0) { const all = CLAPS.filter((c) => c.startsWith(r)); for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(this.chance() * (i + 1)); [all[i], all[j]] = [all[j], all[i]] } this.left[r] = all; k = all.findIndex(fit) }
    if (k < 0) k = this.left[r].findIndex(here) // while only one has come it must do for two
    if (k < 0) return null
    const [c] = this.left[r].splice(k, 1); this.before[r] = c; return c
  }
}

export class Weather {
  private packed = new Map<Clap, ArrayBuffer>()
  private deck = new Deck()
  readonly rain: Partial<Record<Rain, AudioBuffer>> = {}
  /** The rain is here, or cannot be had. */
  readonly ready: Promise<void>
  constructor(private c: BaseAudioContext, private base = '/sound/storm/') {
    const get = (n: Clap | Rain) => bytes(`${this.base}${n}.mp3?v=${RECORDINGS[n].v}`, { get: (u, o) => fetch(u, { ...o, priority: 'low' }) }), first = (['near', 'middle', 'far'] as const).map((r) => { const l = CLAPS.filter((n) => n.startsWith(r)); return l[Math.floor(Math.random() * l.length)] })
    // two at a time and no more: a browser may fetch only six things at once from one place, and the rooms come first
    this.ready = (async () => { for (const n of RAINS) try { const b = await c.decodeAudioData(await get(n)); this.rain[n] = await inTurn(() => seamless(c, b, 0.09)) } catch { /* it rains without this one */ } })()
    void (async () => { for (const n of [...first, ...CLAPS]) if (!this.packed.has(n)) try { this.packed.set(n, await get(n)) } catch { /* the others do */ } })()
  }
  /** The clap for a flash so far off. */
  async clap(away: number): Promise<{ sound: AudioBuffer; loud: number } | null> {
    const n = this.deck.next(reach(away), (c) => this.packed.has(c)); if (!n) return null
    try { return { sound: await this.c.decodeAudioData(this.packed.get(n)!.slice(0)), loud: RECORDINGS[n].loud } } catch { return null }
  }
}
