/**
 * Whom the legs ask for the way. A helper thread looks for it; where there is none, or before it is ready, the search is done here, a few
 * milliseconds a frame. Either way the beginning is told as soon as it is certain, so that one sets off at once.
 */
import type { Collider, Unpacked } from '../world/collide'
import { Way, type Route, type Spot } from '../world/way'
import { Crew } from './patience'
import type { Asked, Said } from './router.worker'

export class Quest {
  /** The beginning of the way, as far as it is certain: the way begins with just these places. */
  head: Spot[] = []
  /** The whole of it, null if there is none, and undefined while it is being looked for. */
  way: Route | null | undefined = undefined
  private s: Generator<Spot[] | void, Route | null> | null = null
  constructor(readonly from: Spot, readonly to: Spot, private r: Router, private far: boolean) {}
  /** Called once a frame, with the milliseconds it may take here. Until the first stretch is certain both look for it, and one sets off on whichever comes first: a helper that has only just started is the slower one. */
  look(ms: number): void {
    const far = this.far && this.r.there; if (this.way !== undefined || (far && this.head.length)) return
    this.s ??= this.r.near.search(this.from, this.to)
    for (const t0 = performance.now(); ; ) { const r = this.s.next(); if (r.done) { this.way = r.value; return } if (r.value) { if (r.value.length > this.head.length) this.head = r.value; if (far) return } if (performance.now() - t0 > ms) return }
  }
}
/** Seconds after which a helper that is not up is spoken of in the console. */
const LONG = 5
/** Milliseconds before a helper whose file was lost is started for the second and the third time. */
const AGAIN = [400, 1200]
/**
 * The helper thread. It is started before anything else is fetched and is handed the stone by the page, which has it already: its own file and a
 * second copy of the stone would otherwise wait in one line behind hundreds of sculptures.
 */
export class Helper {
  /** Up, and with the stone in hand. */
  ready = false
  /** What became of it, in milliseconds since it was started. */
  readonly times: { file?: number; stone?: number; ready?: number } = {}
  hear: ((m: Said) => void) | null = null
  gone: ((why: string) => void) | null = null
  /** Why there is none. */
  why = ''
  private w: Worker | null = null
  private stone: ArrayBuffer | null = null
  private t0 = performance.now()
  private late: ReturnType<typeof setTimeout> | undefined
  private soon: ReturnType<typeof setTimeout> | undefined
  private tries = 0
  private over = false
  constructor() { this.start() }
  private start() {
    if (typeof Worker === 'undefined') { this.why = 'this browser has none'; return }
    this.tries++
    try {
      const w = (this.w = new Worker(new URL('./helper.worker.ts', import.meta.url), { type: 'module', name: 'ways' })); w.onerror = (e) => this.lost(e.message || 'its file did not come')
      w.onmessage = ({ data: m }: MessageEvent<Said>) => {
        if (m.k === 'up') { this.times.file = this.now(); return this.give() } if (m.k === 'lost') return this.lost(m.why); if (m.k === 'stone') { this.given?.(m.stone); this.given = null; return }
        if (m.k === 'ready') { this.ready = true; this.stone = null; this.times.ready = this.now(); clearTimeout(this.late) } this.hear?.(m)
      }
    } catch (e) { this.lost(String(e)) }
  }
  private now() { return Math.round(performance.now() - this.t0) }
  /** The stone it walks on; a copy, as the page keeps its own. */
  open(stone: ArrayBuffer) {
    if (this.over || (!this.w && !this.soon)) return; this.stone = stone.slice(0); this.times.stone = this.now(); this.give()
    this.late = setTimeout(() => { if (this.w && !this.ready) console.warn(`[stone] the helper for the ways is not up after ${LONG} s, till then they are looked for here:`, this.times.file === undefined ? 'its file has not come' : 'it is still reading the stone') }, LONG * 1000)
  }
  private give() { if (!this.stone || this.times.file === undefined || !this.w) return; const b = this.stone.slice(0); this.w.postMessage({ k: 'open', stone: b } satisfies Asked, [b]) }
  /** Unpacks other stone here and goes on with it; the page gets it as well. None: there is no helper to do it. */
  async renew(stone: ArrayBuffer): Promise<Unpacked | null> {
    if (!this.ready || !this.w) return null
    const w = this.w
    return new Crew().brings(new Promise<Unpacked | null>((ok) => { this.given = ok; const b = stone.slice(0); w.postMessage({ k: 'open', stone: b, back: true } satisfies Asked, [b]) }), 'the rest of the walls').catch((e: Error) => { console.warn('[stone]', e.message); this.given = null; return null }) // then the page unpacks it itself
  }
  private given: ((u: Unpacked | null) => void) | null = null
  say(m: Asked) { this.w?.postMessage(m) }
  /** One that did not come up is started again, twice at most: on a bad line its file may have been lost on the way. */
  private lost(why: string) {
    this.given?.(null); this.given = null
    if (this.over) return; this.w?.terminate(); this.w = null; this.why = why
    if (!this.ready && this.tries <= AGAIN.length) { delete this.times.file; this.soon = setTimeout(() => { this.soon = undefined; this.start() }, AGAIN[this.tries - 1]); return }
    console.warn('[stone] no helper for the ways, they are looked for here:', why); this.stop(); this.gone?.(why)
  }
  stop() { this.given?.(null); this.given = null; this.over = true; clearTimeout(this.late); clearTimeout(this.soon); this.ready = false; this.w?.terminate(); this.w = null; this.stone = null }
}
/** Metres one goes before the floor further on is learned. */
const ON = 12
export class Router {
  /** The search on this thread; the guide's steps ask it too. */
  near: Way
  /** Whether the helper is at work. */
  there = false
  private quests = new Map<number, Quest>()
  private n = 0
  private posts: unknown = null
  private last: Spot | null = null
  /** `first`: where one will stand when the doors open; the floor there is learned as soon as the helper is up. */
  constructor(private c: Collider, first?: Spot, readonly helper: Helper | null = null) {
    this.near = new Way(c); if (!helper) return; const up = () => { this.there = true; if (first && !this.last) this.at(first) }
    helper.gone = () => this.stop()
    helper.hear = (m) => {
      if (m.k === 'ready') return up(); if (m.k !== 'head' && m.k !== 'way') return
      const q = this.quests.get(m.id); if (!q) return; if (m.k === 'head') { if (m.head.length > q.head.length) q.head = m.head } else { q.way = m.way; this.quests.delete(m.id) }
    }
    if (helper.ready) up()
  }
  /** The stone is another: what was learned of the floor is learned anew. */
  renew() { this.near = new Way(this.c); this.round = this.lesson = this.last = null }
  private say(m: Asked) { this.helper?.say(m) }
  /** The sculptures as they stand now. */
  private tell() { if (this.posts !== this.c.posts) { this.posts = this.c.posts; this.last = null; this.say({ k: 'posts', posts: this.c.posts.map(({ x, z, r, y0, y1 }) => ({ x, z, r, y0, y1 })) }) } }
  ask(from: Spot, to: Spot): Quest {
    const q = new Quest({ ...from }, { ...to }, this, this.there); if (this.there) { this.tell(); this.quests.set(++this.n, q); this.say({ k: 'ask', id: this.n, from: q.from, to: q.to }) } return q
  }
  drop(q: Quest) { for (const [id, k] of this.quests) if (k === q) { this.quests.delete(id); this.say({ k: 'drop', id }) } }
  /** The floor round `p` is learned here, `ms` a frame, as long as the helper is not up: whoever clicks as soon as the doors are open sets off along ground that is known. */
  private self(p: Spot, ms: number) {
    const far = !this.round || Math.hypot(p.x - this.round.x, p.z - this.round.z) + 3 * Math.abs(p.y - this.round.y) >= ON; if (far) { this.round = { ...p }; this.lesson = this.near.learn(this.round) }
    for (const t0 = performance.now(); this.lesson && performance.now() - t0 < ms; ) if (this.lesson.next().done) this.lesson = null
  }
  private lesson: Generator<void, void> | null = null
  private round: Spot | null = null
  /** Where the visitor is, now and then: the helper learns the floor from there on. `idle`: nobody is on the way anywhere. */
  at(p: Spot, idle = true, ms = 3) { if (!this.there) { if (idle) this.self(p, ms); return } this.lesson = null; this.tell(); if (this.last && Math.hypot(p.x - this.last.x, p.z - this.last.z) + 3 * Math.abs(p.y - this.last.y) < ON) return; this.last = { ...p }; this.say({ k: 'learn', at: this.last }) }
  /** Whoever was waiting for the helper is served here. */
  stop() { this.there = false; this.helper?.stop(); this.quests.clear() }
}
