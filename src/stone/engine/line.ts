/**
 * What the line brings, counted by the page itself as the bytes arrive. The browser's own list of files will not do: it says 0 of whatever went through the
 * service worker, ends after 250 files, and does not know of those the helpers fetch.
 */
/** A file that was packed for the way is counted as so much of what comes out of it. */
export const PACKED = 0.45
export class Line {
  private bytes = 0
  private open = 0
  private from = 0
  private spent = 0
  constructor(private now: () => number = () => performance.now()) {}
  /** A download begins; what is given back is called once, when it is over. */
  begin() { if (!this.open++) this.from = this.now(); let on = true; return () => { if (on) { on = false; if (!--this.open) this.spent += this.now() - this.from } } }
  came(bytes: number, packed = false) { this.bytes += bytes * (packed ? PACKED : 1) }
  /** Millions of bytes so far. */
  get had() { return this.bytes / 1e6 }
  /** Millions of bytes a second, over the time in which anything was on its way; 0 while nobody can tell. */
  get speed() { const s = (this.spent + (this.open ? this.now() - this.from : 0)) / 1000; return s < 0.05 ? 0 : this.had / s }
}
export const line = new Line()
