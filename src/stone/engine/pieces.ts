/**
 * How large the pieces are that a photograph hands to the graphics card, each waited for: a card kept busy too long by one of them gives up, and its graphics are gone; but every wait costs some milliseconds
 * whatever was asked, so thousands of small ones take many times as long as the drawing. The size of each kind of work follows how long its pieces really took, never what a point seems to cost: in a small piece that
 * is nearly all waiting, and a size worked out from it only ever shrinks.
 */
/** Milliseconds no piece should take the card, and what is aimed at, for the next strip may hold more stone than the last. */
export const AIM = 100, GOAL = 70
/** A card whose smallest piece takes ten times as long, twice running, would be taken away from the page sooner or later: the photograph is given up, and says why. */
const HOPELESS = 10 * AIM
export class Pieces {
  private rows: Record<string, number> = {}
  private took: Record<string, number[]> = {}
  private late: Record<string, boolean> = {}
  constructor(private w: number, private h: number) {}
  /** Rows: of the rays, whose pieces are narrow, never under sixteen; of what is as wide as the picture down to four. */
  private fit(what: string, n: number) { return Math.min(this.h, n < 14 && !what.startsWith('rays') ? Math.max(4, Math.round(n / 4) * 4) : Math.max(16, Math.round(n / 16) * 16)) }
  private slow = 0
  private began: Record<string, number> = {}
  /** Not even the smallest pieces are done in time. */
  get hopeless() { return this.slow > 1 }
  private wide(what: string, n: number) { return what.startsWith('rays') ? Math.min(2 * n, this.w) : this.w }
  known(what: string) { return this.rows[what] !== undefined }
  /** How many rows, as few as may be at first; the pieces of the rays are twice as wide as high, those of all else as wide as the picture. */
  size(what: string) { return (this.rows[what] ??= this.fit(what, 1)) }
  /** The pieces of a kind that lie side by side have taken so long each; of many, the longest quarter is taken for some that waited for something else. The first round feels its way; pieces that are far too long, or too long twice in a row, make what is left of a round smaller at once, by the time they took, but not under a quarter, for one may only have waited: what is quick again grows back to what the round began with. */
  add(what: string, round: number, all: number[]) {
    const ms = [...all].sort((a, b) => b - a)[all.length > 2 ? all.length >> 2 : 0]!; (this.took[what] ??= []).push(ms)
    const was = this.late[what], s = this.size(what), to = (rows: number) => { const n = (this.rows[what] = this.fit(what, rows)), more = (n * this.wide(what, n)) / (s * this.wide(what, s)); this.took[what] = this.took[what]!.map((t) => t * more) /* what the stone took is not forgotten over the sky */; this.late[what] = false }
    this.slow = ms > HOPELESS && s <= this.fit(what, 1) ? this.slow + 1 : 0; this.late[what] = ms > 1.5 * AIM; if (ms > 3 * AIM || (was && ms > 1.5 * AIM)) to(s * Math.max(0.25, GOAL / ms)); else if (ms < 0.4 * AIM && (round === 0 || s < (this.began[what] ?? 0))) to(s * 2)
  }
  /** After a round: by its longest pieces, of which, among many, two must lie one above the other, for a single one may only have waited for something else. Never by a middle one: that may lie in the sky, and the stone would then come in one go. */
  settle(round = 1) {
    for (const [what, all] of Object.entries(this.took)) {
      delete this.took[what]; this.late[what] = false; if (!all.length) continue; const s = this.size(what), long = round && all.length > 6 ? all.reduce((m, t, i) => (i ? Math.max(m, Math.min(t, all[i - 1]!)) : m), 0) : Math.max(...all)
      const points = s * this.wide(what, s) * Math.min(16, Math.max(0.01, GOAL / Math.max(long, 1))), side = Math.sqrt(points / 2); this.began[what] = this.rows[what] = this.fit(what, Math.min(s * 2, what.startsWith('rays') && 2 * side < this.w ? side : points / this.w))
    }
  }
}
