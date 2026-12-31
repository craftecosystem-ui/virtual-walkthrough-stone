/**
 * How many large files come over the line at a time. Forty-five asked for in one moment share a slow line so thinly that some stand still for many seconds, are taken for lost and asked for a second time, and Chrome ends
 * a service worker, with all it is passing on, after five minutes with one file (a line of 3 million bits a second, 31 December 2026). A few at a time each move; a quick line is given more, as soon as it has shown that it is one.
 */
import { line } from './line'

/** By what the line brought in its best stretch, in millions of bytes a second. */
export const lanes = (speed: number) => (speed >= 2.5 ? 24 : speed >= 1 ? 12 : 6)

export class Lanes {
  private out = 0
  private queue: { go: () => void }[] = []
  constructor(private most: () => number = () => lanes(line.speed)) {}
  /** A lane at once, if one is free and nobody waits before. */
  enter() { if (this.queue.length || this.out >= this.most()) return false; this.out++; return true }
  /** The next lane that is given back, or that a line now known to be quicker has room for. Whoever leaves meanwhile gives up the place. */
  turn(signal?: AbortSignal) {
    return new Promise<void>((ok, no) => {
      const off = () => { this.queue = this.queue.filter((q) => q !== me); no(signal!.reason instanceof Error ? signal!.reason : new DOMException('stopped', 'AbortError')) }
      const me = { go: () => { signal?.removeEventListener('abort', off); ok() } }
      if (signal?.aborted) return off()
      signal?.addEventListener('abort', off, { once: true }); this.queue.push(me); this.stir()
    })
  }
  leave() { this.out--; this.stir() }
  /** Whoever may go now, goes. */
  stir() { while (this.queue.length && this.out < this.most()) { this.out++; this.queue.shift()!.go() } }
}
export const ways = new Lanes()
