/**
 * Leading somebody along a way. The visitor's legs are asked to walk to a point a few steps ahead of them, always one they can walk to in a
 * straight line; as they go the point runs on along the way, so that corners are rounded and nobody stops at each.
 */
import type { Ground } from '../world/layout'
import type { Route, Spot, Way } from '../world/way'

const AHEAD = 3.2
const flat = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z)
/** Within so many metres of a place, and with no floor between: right under a stop upstairs one has not arrived. */
export const by = (at: Spot, to: Spot, far: number, plan: Pick<Ground, 'parted'>) => flat(at, to) < far && !plan.parted(at, to)
export const lengthOf = (from: Spot, path: readonly Spot[]) => path.reduce((n, p, i) => n + flat(p, i ? path[i - 1] : from), 0)

export class Lead {
  private i = 0
  /** Round the corner a shoulder would catch: go to the corner itself first. */
  private home = false
  readonly end: Spot
  constructor(private way: Way, readonly path: Spot[]) { this.end = path[path.length - 1] }
  /** Where to walk now, from where one is. */
  next(at: Spot): Spot {
    const P = this.path
    // past a corner once it is reached, or once the one after it lies open: never before, or a shoulder catches on the stone
    while (this.i < P.length - 1 && (flat(at, P[this.i]) < 0.12 || (flat(at, P[this.i]) < AHEAD && this.way.clear(at, P[this.i + 1])))) { this.i++; this.home = false }
    const p = P[this.i], d = flat(at, p); if (this.i === P.length - 1 || d >= AHEAD || this.home) return p
    // the point runs a little round the corner as soon as that much of the next stretch lies open
    const n = P[this.i + 1], far = flat(p, n); for (const k of [AHEAD - d, (AHEAD - d) / 2, 0.6]) { const f = Math.min(1, k / far), q = { x: p.x + (n.x - p.x) * f, y: p.y + (n.y - p.y) * f, z: p.z + (n.z - p.z) * f }; if (flat(at, q) > 0.45 && this.way.clear(at, q)) return q }
    this.home = d < 1.2; return p
  }
  left(at: Spot) { return flat(at, this.path[this.i]) + lengthOf(this.path[this.i], this.path.slice(this.i + 1)) }
}
/** Looks for the way as long as `ms` allows, and gives it back when it is found: undefined while it is still looking. */
export function think(search: Generator<void, Route | null>, ms: number): Route | null | undefined {
  const t0 = performance.now(); for (;;) { const r = search.next(); if (r.done) return r.value; if (performance.now() - t0 > ms) return undefined }
}
