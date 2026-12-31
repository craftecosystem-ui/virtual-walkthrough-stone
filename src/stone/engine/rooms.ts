/**
 * The files of the sculptures, and of rooms lit point by point, brought room by room. Every file is fetched whole and exactly as it is on disk: only the
 * order changes. The rooms round the way in come before the doors open; the others follow by themselves, the nearest
 * to the visitor first, so that a room is on this device before anyone reaches it.
 */
export interface Room { id: string; files: string[] }
/** Brings one file, asking again by itself where it is lost on the way (again.ts), and ends at once when the signal goes off. */
type Fetch = (url: string, signal: AbortSignal) => Promise<ArrayBuffer>
/** A file on its way, and how many still want it: with the last of them it ends. */
interface Coming { file: Promise<ArrayBuffer | null>; stop: AbortController; wanted: number }
/** How long to wait before a file that could not be had is asked for once more, in the background: longer each time, up to a minute. */
const LATER = 10000, LATEST = 60000
export const NEVER = 1e9
/** How many bytes of files stay packed in memory on a device one holds in the hand, which shares its memory between the page and the pictures on the chip: once its browser's own store is known to give the rest back at once. */
export const FEW = 80e6
/** Milliseconds: a file that comes back sooner was in the store, or on a line so quick that it makes no difference; one that takes longer than the second shows that the store is not to be trusted. */
const QUICK = 250, SLOW = 1000, TRIES = 3
/** Milliseconds a file is really waited for: counted in steps that only pass while the page itself goes on. A page held up for a second by its own work has not waited for the store. */
function waiting(step = 100) { let n = 0; const bell = setInterval(() => { n += step }, step); return { get ms() { return n }, over() { clearInterval(bell) } } }
/** The light copy of a work, by which a room is furnished at once, also without a connection: all of them together are 33 MB. */
const light = (u: string) => u.endsWith('.far.glb')

export class Rooms {
  /** Files still packed, by address. */
  private kept = new Map<string, ArrayBuffer>()
  private going = new Map<string, Coming>()
  /** Files that have been on this device; one let go of comes back out of the browser's own store. */
  private had = new Set<string>()
  /** Given up for now; whether it may be there another time. */
  private failed = new Map<string, boolean>()
  private rooms: Room[] = []
  private held = 0
  private pumping = 0
  private over = false
  /** `limit` is how many bytes stay packed in memory; `rank` says how far a room is from the visitor, 0 for the one they are in. */
  constructor(private limit: number, private rank: (id: string) => number, private get: Fetch, private later = LATER, /** What has begun to come and could not go on later where it stopped: it is brought to its end, whoever turns away. */ private ends: (u: string) => boolean = () => false) {}

  private few = Infinity
  /** Whether the browser's own store gives back at once what is let go of. Not so in every private window, nor where the store is full. */
  private store = false
  private tries = TRIES
  private through = new Set<string>()
  /** Whether files that have been unpacked may go. */
  get lends() { return this.few < Infinity && this.store }
  private get most() { return this.store ? Math.min(this.limit, this.few) : this.limit }
  /** From now on no more than so many bytes stay packed; but only once a file has been asked for again and came back at once, and never the light copies. */
  sparing(few = FEW) { this.few = few }
  /** A work's file has been unpacked. It is asked for again when one comes back to its room. */
  used(u: string) {
    if (this.few === Infinity || light(u)) return
    if (this.store) return this.spent([u])
    this.through.add(u); if (this.tries <= 0 || this.proving) return
    this.tries--; this.proving = true; const t = performance.now(), on = new AbortController()
    void this.get(u, on.signal).then(() => { if (this.over || performance.now() - t > QUICK) return; this.store = true; this.spent([...this.through]); this.through.clear(); this.trim('') }, () => {}).finally(() => { this.proving = false })
  }
  private proving = false
  /** What had been let go of took long to come back, or did not: from now on all is kept again that the limit has room for. */
  private doubt() { this.store = false; this.tries = 0 }

  set(rooms: Room[]) { this.rooms = rooms }
  stop() { this.over = true; this.kept.clear(); this.held = 0; clearTimeout(this.bell); for (const c of [...this.going.values()]) c.stop.abort() }
  /** Nothing more to wait for: here, or given up on for now (it is asked for again when the work is met, and now and then in the background). */
  private settled(u: string) { return this.had.has(u) || this.failed.has(u) }
  has(id: string) { return this.rooms.every((r) => r.id !== id || r.files.every((u) => this.settled(u))) }
  /** Not to be had, now or later. */
  hopeless(u: string) { return this.failed.get(u) === false }
  /** Those of these that are on their way stay on it, whoever else turns away. */
  hold(files: string[]) { for (const u of files) if (this.going.has(u)) void this.fetch(u) }
  /** These files, wherever they belong, are on this device. */
  here(files: string[]) { return files.every((u) => this.had.has(u)) }
  /** What each step has still to come, worked out anew only when a file has come or been given up: what is settled stays so. */
  private due = new WeakMap<Room, { news: number; files: string[] }>()
  private news = 0
  private rest(r: Room) { let d = this.due.get(r); if (d?.news !== this.news) this.due.set(r, (d = { news: this.news, files: (d?.files ?? r.files).filter((u) => !this.settled(u)) })); return d.files }
  /** What a room's step has still to come. */
  owing(id: string) { return this.rooms.flatMap((r) => (r.id === id ? this.rest(r) : [])) }
  /** What is still to come. */
  get coming() { return [...new Set(this.rooms.flatMap((r) => r.files))].filter((u) => !this.had.has(u)) }
  get left() { return this.coming.length }

  /** These have been put to use and are not asked for again: their packed copies may go. */
  spent(files: string[]) { for (const u of files) { const b = this.kept.get(u); if (b) { this.held -= b.byteLength; this.kept.delete(u) } } }

  /** One file, from memory or on its way or from the net. The caller is told when it cannot be had, or when its signal went off. */
  async take(u: string, signal?: AbortSignal): Promise<ArrayBuffer> { const b = this.kept.get(u) ?? (await this.fetch(u, signal)); if (!b) throw signal?.aborted ? signal.reason : new Error('not to be had: ' + u); return b }

  /** Whoever gives a signal may turn away; the download ends only when nobody wants the file any more, and that is no failure. */
  private fetch(u: string, signal?: AbortSignal): Promise<ArrayBuffer | null> {
    if (signal?.aborted || this.over) return Promise.resolve(null)
    const c = this.going.get(u) ?? this.begin(u); c.wanted++; if (!signal) return c.file
    return new Promise((ok) => {
      const off = () => { if (!--c.wanted && !this.ends(u)) { if (this.going.get(u) === c) this.going.delete(u); c.stop.abort() } ok(null) }
      signal.addEventListener('abort', off, { once: true }); void c.file.then((b) => { signal.removeEventListener('abort', off); ok(b) })
    })
  }
  private begin(u: string): Coming {
    const stop = new AbortController(), back = this.had.has(u), wait = back ? waiting() : null, c: Coming = { stop, wanted: 0, file: this.get(u, stop.signal).then((b) => { if (wait && wait.ms >= SLOW) this.doubt(); this.had.add(u); this.failed.delete(u); this.news++; if (!this.over && !this.kept.has(u)) { this.kept.set(u, b); this.held += b.byteLength; this.trim(u) } return b }, (e: { passing?: boolean }) => { if (!stop.signal.aborted) { if (back) this.doubt(); this.failed.set(u, e?.passing !== false); this.news++; this.mend() } return null }).finally(() => { wait?.over(); if (this.going.get(u) === c) this.going.delete(u) }) }
    this.going.set(u, c); return c
  }
  private bell: ReturnType<typeof setTimeout> | undefined
  /** Asks quietly for what could not be had, one file at a time and the nearest room's first, for as long as the museum is open: a line that comes back finds every room again. */
  private mend(wait = this.later) {
    if (this.over || this.bell !== undefined) return
    this.bell = setTimeout(() => void (async () => {
      let next = Math.min(LATEST, wait * 2)
      for (;;) { const u = this.lacks(); if (!u || this.over) break; if (!(await this.fetch(u))) break; next = this.later }
      this.bell = undefined; if (this.lacks()) this.mend(next)
    })(), wait)
  }
  /** The nearest file given up for now that may be there another time. */
  private lacks(): string | null { const w = this.wish.find((u) => this.failed.get(u)); if (w) return w; let best: string | null = null, at = Infinity; for (const r of this.rooms) for (const u of r.files) if (this.failed.get(u)) { const k = this.rank(r.id); if (k < at) { best = u; at = k } } return best }
  /** Over the limit, the packed files of the farthest rooms go first; never those of the visitor's own room, nor the one just come. */
  private trim(just: string) {
    if (this.held <= this.most) return
    const far = new Map<string, number>(); for (const r of this.rooms) { const k = this.rank(r.id); for (const u of r.files) if (!(far.get(u)! <= k)) far.set(u, k) }
    for (const u of [...this.kept.keys()].sort((a, b) => (this.store ? +light(a) - +light(b) : 0) || (far.get(b) ?? 1e9) - (far.get(a) ?? 1e9))) { if (this.held <= this.most) return; if (u === just || (this.store && light(u)) || far.get(u)! <= 0) continue; this.held -= this.kept.get(u)!.byteLength; this.kept.delete(u) }
  }

  /** Bring these files now, eight at a time. */
  async bring(files: string[], onProgress: (k: number) => void = () => {}, weight: (u: string) => number = () => 1, signal?: AbortSignal, /** nothing more is begun; what is under way comes in */ until: () => boolean = () => false) {
    const list = [...new Set(files)], sum = list.reduce((n, u) => n + weight(u), 0) || 1; let i = 0, done = 0
    const lane = async () => { while (i < list.length && !this.over && !signal?.aborted && !until()) { const u = list[i++]; if (!this.settled(u)) await this.fetch(u, signal); if (signal?.aborted) return; onProgress((done += weight(u)) / sum) } }
    await Promise.all(Array.from({ length: 8 }, lane)); if (!signal?.aborted) onProgress(1)
  }
  private wish: string[] = []
  private alone = false
  /** These come before all others, in this order; an empty list: nothing is wished for. `alone`: until the last of them is here nothing else is begun. */
  prefer(files: string[], alone = false) { this.wish = files; this.alone = alone }
  private get shut() { return this.alone && this.wish.some((u) => !this.settled(u)) }
  /** The next file nobody has asked for: one that is wished for, then of the nearest room that is not yet whole. A rank of `NEVER` is not fetched ahead at all. */
  next(): string | null {
    let best: string | null = null, at = Infinity
    const w = this.wish.find((u) => !this.settled(u) && !this.going.has(u)); if (w) return w; if (this.shut) return null
    for (const r of this.rooms) { const u = this.rest(r).find((f) => !this.going.has(f)); if (!u) continue; const k = this.rank(r.id); if (k < at && k < NEVER) { best = u; at = k } }
    return best
  }
  /** Bring the rest in the background. Asked again before every file, so it turns with the visitor. While something is wished for alone, more lanes serve it; afterwards three go on. */
  follow(lanes = 3, signal?: AbortSignal) {
    const lane = async () => {
      this.pumping++
      try {
        while (!this.over && !signal?.aborted) {
          const u = this.next(); if (u) { if (this.pumping > 3 && !this.shut) return; await this.fetch(u, signal); continue }
          const last = this.shut && this.wish.map((f) => this.going.get(f)).find(Boolean); if (!last) return
          await new Promise<void>((ok) => { const go = () => { signal?.removeEventListener('abort', go); ok() }; signal?.addEventListener('abort', go, { once: true }); void last.file.then(go, go) }) // this is asked many times a minute: nothing may stay behind on the signal
        }
      } finally { this.pumping-- }
    }
    for (let n = this.pumping; n < lanes; n++) void lane()
  }
}
