/**
 * How large the pieces are that a photograph hands to the graphics card, each waited for: a card kept busy too long by one of them gives up, and its graphics are gone; but every wait costs some milliseconds
 * whatever was asked, so thousands of small ones take many times as long as the drawing. The size of each kind of work follows how long its pieces really took, never what a point seems to cost: in a small piece that
 * is nearly all waiting, and a size worked out from it only ever shrinks.
 */
/** Milliseconds one piece should take the card. */
export const AIM = 100
export class Pieces {
  private rows: Record<string, number> = {}
  private took: Record<string, number[]> = {}
  private late: Record<string, boolean> = {}
  constructor(private w: number, private h: number) {}
  private fit(n: number) { return Math.min(this.h, Math.max(16, Math.round(n / 16) * 16)) }
  private wide(what: string, n: number) { return what.startsWith('rays') ? Math.min(2 * n, this.w) : this.w }
  known(what: string) { return this.rows[what] !== undefined }
  /** How many rows; the pieces of the rays are twice as wide as high, those of all else as wide as the picture. */
  size(what: string) { return (this.rows[what] ??= 64) }
  /** The pieces of a kind that lie side by side have taken so long each; of many, the longest quarter is taken for some that waited for something else. The first round feels its way; pieces that are far too long, or too long twice in a row, halve what is left of a round. */
  add(what: string, round: number, all: number[]) {
    const ms = [...all].sort((a, b) => b - a)[all.length > 2 ? all.length >> 2 : 0]!; (this.took[what] ??= []).push(ms)
    const was = this.late[what], s = this.size(what), to = (rows: number) => { const n = (this.rows[what] = this.fit(rows)), more = (n * this.wide(what, n)) / (s * this.wide(what, s)); this.took[what] = this.took[what]!.map((t) => t * more) /* what the stone took is not forgotten over the sky */; this.late[what] = false }
    this.late[what] = ms > 2.5 * AIM; if (ms > 5 * AIM || (was && ms > 2.5 * AIM)) to(s / 2); else if (round === 0 && ms < 0.4 * AIM) to(s * 2)
  }
  /** After a round: by its longest pieces, of which, among many, two must lie one above the other, for a single one may only have waited for something else. Never by a middle one: that may lie in the sky, and the stone would then come in one go. */
  settle(round = 1) {
    for (const [what, all] of Object.entries(this.took)) {
      delete this.took[what]; this.late[what] = false; if (!all.length) continue; const s = this.size(what), long = round && all.length > 6 ? all.reduce((m, t, i) => (i ? Math.max(m, Math.min(t, all[i - 1]!)) : m), 0) : Math.max(...all)
      const points = s * this.wide(what, s) * Math.min(16, Math.max(0.01, AIM / Math.max(long, 1))), side = Math.sqrt(points / 2); this.rows[what] = this.fit(Math.min(s * 2, what.startsWith('rays') && 2 * side < this.w ? side : points / this.w))
    }
  }
}
