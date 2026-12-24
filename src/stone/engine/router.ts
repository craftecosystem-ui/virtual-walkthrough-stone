/**
 * Whom the legs ask for the way. A helper thread looks for it; where there is none, or before it is ready, the search is done here, a few
 * milliseconds a frame. Either way the beginning is told as soon as it is certain, so that one sets off at once.
 */
import type { Collider } from '../world/collide'
import { Way, type Route, type Spot } from '../world/way'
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
/** Metres one goes before the floor further on is learned. */
const ON = 12
export class Router {
  /** The search on this thread; the guide's steps ask it too. */
  readonly near: Way
  /** Whether the helper is at work. */
  there = false
  private w: Worker | null = null
  private quests = new Map<number, Quest>()
  private n = 0
  private posts: unknown = null
  private last: Spot | null = null
  /** `first`: where one will stand when the doors open; the floor there is learned as soon as the helper is up. */
  constructor(private c: Collider, first?: Spot, url = '/world/touch.bin') {
    this.near = new Way(c); if (typeof Worker === 'undefined') return
    try {
      const w = (this.w = new Worker(new URL('./router.worker.ts', import.meta.url), { type: 'module' })); w.onerror = (e) => this.stop(e.message || 'it did not start')
      w.onmessage = ({ data: m }: MessageEvent<Said>) => {
        if (m.k === 'up') return this.say({ k: 'open', url: new URL(url, location.href).href }) // on a slow machine this may take a minute: till then the ways are looked for here
        if (m.k === 'ready') { this.there = true; if (first && !this.last) this.at(first); return } if (m.k === 'lost') return this.stop(m.why)
        const q = this.quests.get(m.id); if (!q) return; if (m.k === 'head') { if (m.head.length > q.head.length) q.head = m.head } else { q.way = m.way; this.quests.delete(m.id) }
      }
    } catch (e) { this.stop(String(e)) }
  }
  private say(m: Asked) { this.w?.postMessage(m) }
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
  stop(why = '') { if (why) console.warn('[stone] no helper for the ways, they are looked for here:', why); this.there = false; this.w?.terminate(); this.w = null; this.quests.clear() }
}
