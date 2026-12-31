import { blob, handing, letting } from './again'
import { home } from './home'
import { ways } from './lanes'
import { line } from './line'
import { Crew, Vain } from './patience'

type Waiting = { /** The helper has heard of it. */ took: () => void; /** Its file is here: the lane is free for the next. */ came: () => void; done: (d: Uint8ClampedArray) => void; /** `why`: it could not be had, so asking here as well is of no use */ fail: (why?: string) => void }

/** The pixels of a picture file at the size asked for, unpacked by two helpers off the main thread, or here where there are none. */
export class Pixels {
  private hands: Worker[] = []
  private waiting = new Map<number, Waiting>()
  private n = 0
  private crew = new Crew()
  private over = false
  private gone = new AbortController()
  constructor() {
    try { for (let k = 0; k < 2; k++) { const w = new Worker(new URL('./helper.worker.ts', import.meta.url), { type: 'module', name: 'pictures' }); w.onmessage = (e: MessageEvent<{ id: number; data?: Uint8ClampedArray; lost?: string; came?: number; away?: boolean; letGo?: string; fed?: boolean; took?: boolean; handOver?: string; whole?: Uint8Array }>) => { if (e.data.handOver) return handing.over(e.data.handOver, e.data.whole!); if (e.data.fed) { home.brings(undefined, false); return this.feed(w) } if (e.data.letGo) return letting.go(e.data.letGo); if (e.data.away) return home.hearsay(); if (e.data.took) return this.waiting.get(e.data.id)?.took(); if (e.data.came !== undefined) { line.came(e.data.came, { whole: true }); this.waiting.get(e.data.id)?.came(); return } const q = this.waiting.get(e.data.id); this.waiting.delete(e.data.id); if (e.data.data) q?.done(e.data.data); else q?.fail(e.data.lost) }; w.onerror = () => this.dismiss(); this.hands.push(w) } } catch { this.dismiss() }
    home.fed = this.feed
  }
  /** Files are coming from the CDN: the helpers that wait for one are told, but for the one it came to. */
  private feed = (but?: Worker) => { if (this.waiting.size) for (const w of this.hands) if (w !== but) w.postMessage({ fed: true }) }
  /** Without helpers the work is done here; whoever was waiting is served the same way. */
  private dismiss() { for (const w of this.hands) w.terminate(); this.hands = []; const q = [...this.waiting.values()]; this.waiting.clear(); for (const k of q) k.fail() }
  /** A helper owes a word on this one: if none comes, the work is done here. Over when what it gives back is called. */
  private owes(id: number, url: string) {
    let said = () => {}; this.crew.brings(new Promise<void>((r) => { said = r }), url).catch((e) => { if (e instanceof Vain && this.waiting.has(id)) { console.warn('[stone]', e.message); this.dismiss() } }); return said
  }
  private same = new Map<string, Promise<Uint8ClampedArray>>()
  /** The heights are wanted for the colours and for the leans, in the same moment: one file, unpacked once. Nobody writes into what comes. */
  read(url: string, w: number, h: number): Promise<Uint8ClampedArray> {
    const k = `${url} ${w} ${h}`, was = this.same.get(k); if (was) return was
    const p = this.fetch(url, w, h).finally(() => this.same.delete(k)); this.same.set(k, p); return p
  }
  private async fetch(url: string, w: number, h: number): Promise<Uint8ClampedArray> {
    // the helpers' files take their turn with the page's own: each of them alone does not know what else is on the line
    if (this.hands.length) {
      if (!ways.enter()) await ways.turn(this.gone.signal); let held = true; const free = () => { if (held) { held = false; ways.leave() } }
      try {
        const id = this.n++, hand = this.hands[id % this.hands.length]
        const d = hand && (await new Promise<Uint8ClampedArray | null>((res, no) => {
          // a word is owed as soon as it is asked, and again once its file is here; the time between belongs to the line, which has its own patience (again.ts)
          let said = this.owes(id, url)
          this.waiting.set(id, { took: () => said(), came: () => { free(); said(); said = this.owes(id, url) }, done: (x) => { said(); res(x) }, fail: (why) => { said(); if (why) no(new Error(why)); else res(null) } })
          hand.postMessage({ id, url: new URL(url, location.href).href, w, h, away: home.away })
        })); if (d) return d
      } finally { free() }
    }
    if (this.over) throw new Error('closed')
    const b = await createImageBitmap(await blob(url, { signal: this.gone.signal }), { colorSpaceConversion: 'none' }), x = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })!
    x.drawImage(b, 0, 0, w, h); b.close(); return x.getImageData(0, 0, w, h).data
  }
  stop() { this.over = true; if (home.fed === this.feed) home.fed = null; this.gone.abort(); this.dismiss() }
}
