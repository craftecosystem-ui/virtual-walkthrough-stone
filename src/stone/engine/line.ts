/**
 * What the line brings, counted by the page itself as the bytes arrive. The browser's own list of files will not do: it says 0 of whatever went through the
 * service worker, ends after 250 files, and does not know of those the helpers fetch.
 */
/** A file that was packed for the way is counted as so much of what comes out of it. */
export const PACKED = 0.45
/** The line's speed is what it brought in its best stretch of so many milliseconds: in the others it waited for the page as often as the page for it. */
const STRETCH = 2000, PART = 250
export class Line {
  private bytes = 0
  private part = 0
  private parts: number[] = Array(STRETCH / PART).fill(0)
  private best = 0
  constructor(private now: () => number = () => performance.now()) {}
  /** Bytes that have just arrived; `whole`: a file told of only when all of it was there, which says nothing of the speed. */
  came(bytes: number, { packed = false, whole = false } = {}) {
    const n = bytes * (packed ? PACKED : 1), k = Math.floor(this.now() / PART), l = this.parts.length; this.bytes += n; if (whole) return
    for (let i = Math.max(this.part + 1, k - l + 1); i <= k; i++) this.parts[i % l] = 0
    this.part = k; this.parts[k % l] += n; this.best = Math.max(this.best, this.parts.reduce((a, b) => a + b, 0))
  }
  /** Millions of bytes so far. */
  get had() { return this.bytes / 1e6 }
  /** Millions of bytes a second; 0 while nobody can tell. */
  get speed() { return this.best / 1e3 / STRETCH }
}
export const line = new Line()
