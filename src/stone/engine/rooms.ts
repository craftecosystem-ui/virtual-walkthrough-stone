/**
 * The files of the sculptures, and of rooms lit point by point, brought room by room. Every file is fetched whole and exactly as it is on disk: only the
 * order changes. The rooms round the way in come before the doors open; the others follow by themselves, the nearest
 * to the visitor first, so that a room is on this device before anyone reaches it.
 */
export interface Room { id: string; files: string[] }
type Fetch = (url: string) => Promise<ArrayBuffer>
const TRIES = 3

export class Rooms {
  /** Files still packed, by address. */
  private kept = new Map<string, ArrayBuffer>()
  private going = new Map<string, Promise<ArrayBuffer | null>>()
  /** Files that have been on this device; one let go of comes back out of the browser's own store. */
  private had = new Set<string>()
  private failed = new Map<string, number>()
  private rooms: Room[] = []
  private held = 0
  private pumping = 0
  private over = false
  /** `limit` is how many bytes stay packed in memory; `rank` says how far a room is from the visitor, 0 for the one they are in. */
  constructor(private limit: number, private rank: (id: string) => number, private get: Fetch) {}

  set(rooms: Room[]) { this.rooms = rooms }
  stop() { this.over = true; this.kept.clear(); this.held = 0 }
  /** Nothing more to wait for: here, or given up on for now (it is asked for again when the work is met). */
  private settled(u: string) { return this.had.has(u) || (this.failed.get(u) ?? 0) >= TRIES }
  has(id: string) { return this.rooms.every((r) => r.id !== id || r.files.every((u) => this.settled(u))) }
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

  /** One file, from memory or on its way or from the net. The caller is told when it cannot be had. */
  async take(u: string): Promise<ArrayBuffer> { const b = this.kept.get(u) ?? (await this.fetch(u)); if (!b) throw new Error('not to be had: ' + u); return b }

  private fetch(u: string): Promise<ArrayBuffer | null> {
    const on = this.going.get(u); if (on) return on
    const p = this.get(u).then((b) => { this.had.add(u); this.failed.delete(u); this.news++; if (!this.over && !this.kept.has(u)) { this.kept.set(u, b); this.held += b.byteLength; this.trim(u) } return b }, () => { this.failed.set(u, (this.failed.get(u) ?? 0) + 1); this.news++; return null }).finally(() => this.going.delete(u))
    this.going.set(u, p); return p
  }
  /** Over the limit, the packed files of the farthest rooms go first; never those of the visitor's own room, nor the one just come. */
  private trim(just: string) {
    if (this.held <= this.limit) return
    const far = new Map<string, number>(); for (const r of this.rooms) { const k = this.rank(r.id); for (const u of r.files) if (!(far.get(u)! <= k)) far.set(u, k) }
    for (const u of [...this.kept.keys()].sort((a, b) => (far.get(b) ?? 1e9) - (far.get(a) ?? 1e9))) { if (this.held <= this.limit) return; if (u === just || far.get(u)! <= 0) continue; this.held -= this.kept.get(u)!.byteLength; this.kept.delete(u) }
  }

  /** Bring these files now, eight at a time; those that fail are tried again. */
  async bring(files: string[], onProgress: (k: number) => void = () => {}, weight: (u: string) => number = () => 1) {
    const list = [...new Set(files)], sum = list.reduce((n, u) => n + weight(u), 0) || 1; let i = 0, done = 0
    const lane = async () => { while (i < list.length && !this.over) { const u = list[i++]; while (!this.settled(u) && !this.over) if (!(await this.fetch(u))) await new Promise((r) => setTimeout(r, 400)); onProgress((done += weight(u)) / sum) } }
    await Promise.all(Array.from({ length: 8 }, lane)); onProgress(1)
  }
  /** The next file nobody has asked for: of the nearest room that is not yet whole. */
  next(): string | null {
    let best: string | null = null, at = Infinity
    for (const r of this.rooms) { const u = this.rest(r).find((f) => !this.going.has(f)); if (!u) continue; const k = this.rank(r.id); if (k < at) { best = u; at = k } }
    return best
  }
  /** Bring the rest in the background. Asked again before every file, so it turns with the visitor. */
  follow(lanes = 3) {
    const lane = async () => { this.pumping++; try { for (let u = this.next(); u && !this.over; u = this.next()) if (!(await this.fetch(u))) await new Promise((r) => setTimeout(r, 1500)) } finally { this.pumping-- } }
    for (let n = this.pumping; n < lanes; n++) void lane()
  }
}
