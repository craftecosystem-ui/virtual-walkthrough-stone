/**
 * Finding the way: from where one stands to a spot on the floor, round the moat, the plinths, the pillars and the walls, through the
 * doorways, down the stairs and up the turning ones to another storey. Where the plan knows the floor it gives the height; anywhere else (the terraces of the
 * stepwell, the mountain's skin) the stone itself is felt. Pure state and maths, so tests walk the same ways as a visitor.
 */
import { STEP, TALL, type Ask, type Body } from './body'
import type { Collider, Post } from './collide'
import type { Ground } from './layout'
import { FLIGHTS, MUSEUM, poolAt, STATIONS } from './plan'

export interface Spot { x: number; y: number; z: number }
/** `whole`: it ends where one asked to go. If not, it ends as near as one can get on foot. */
export interface Route { path: Spot[]; whole: boolean }
/** Side of a square of the grid, and of a storey: two floors one above the other are two places. */
const NONE: Post[] = [], G = 0.4, STOREY = 1.2
/** Squares looked at before giving up, and how many may bring one no nearer. */
const MOST = 30000, VAIN = 14000
const CLEAR = 0.34, ROUND: [number, number][] = [[0.28, 0], [-0.28, 0], [0, 0.28], [0, -0.28]]
const EIGHT: [number, number, number][] = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]]
/** Runs something that yields to its end at once. */
const whole = <T>(s: Generator<void, T>): T => { for (;;) { const r = s.next(); if (r.done) return r.value } }
const away = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z) + 1.5 * Math.abs(a.y - b.y)

export class Way {
  /** Floor heights already found, by square and storey; NaN where nobody can stand. Emptied when the sculptures are placed anew. */
  private known = new Map<number, number>()
  private posts: unknown = null
  /** The stands by the four metres square they reach into, so that a step asks two or three of them and not all. */
  private near = new Map<number, Post[]>()
  /** `flights`: stairs too narrow and too steep for the squares, walked from end to end along their middle. */
  constructor(private c: Collider, private plan: Pick<Ground, 'groundY' | 'walkable' | 'ways'> = MUSEUM, private flights: readonly (readonly Spot[])[] = plan === MUSEUM ? FLIGHTS : []) {}
  /** Feels of the floor since the search last stopped for breath. */
  private felt = 0
  private due() { if (this.felt < 4) return false; this.felt = 0; return true }
  /** The flight somebody is on, if any. */
  private on(p: Spot): readonly Spot[] | null {
    for (const f of this.flights) { const a = f[f.length - 2], b = f[f.length - 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz, t = ((p.x - a.x) * dx + (p.z - a.z) * dz) / l2; if (t > 0 && t < 1 && Math.abs((p.x - a.x) * dz - (p.z - a.z) * dx) / Math.sqrt(l2) < 0.6 && Math.abs(a.y + (b.y - a.y) * t - p.y) < 0.6) return f } return null
  }
  private around(x: number, z: number): Post[] {
    if (this.posts !== this.c.posts) { this.posts = this.c.posts; this.known.clear(); this.near.clear(); for (const p of this.c.posts) for (let i = Math.floor((p.x - p.r - 0.7) / 4); i <= Math.floor((p.x + p.r + 0.7) / 4); i++) for (let j = Math.floor((p.z - p.r - 0.7) / 4); j <= Math.floor((p.z + p.r + 0.7) / 4); j++) { const k = i * 1000 + j, l = this.near.get(k); if (l) l.push(p); else this.near.set(k, [p]) } }
    return this.near.get(Math.floor(x / 4) * 1000 + Math.floor(z / 4)) ?? NONE
  }

  /** The floor at a point for somebody whose feet are at about `y`, or NaN if one cannot stand there dry and upright. */
  stand(x: number, z: number, y: number): number {
    this.felt++
    const { plan } = this, g = plan.groundY(x, z, y), o = this.around(x, z); if (Math.abs(g - y) < 0.9 && plan.walkable(x, z, g, o) && ROUND.every(([a, b]) => plan.walkable(x + a, z + b, g, o)) && this.c.free(x, g, z, STEP, TALL, CLEAR)) return g // the stone has the last word: some of it stands where the plan has open floor
    for (const s of STATIONS) if (y < s.y + 3 && y > s.y - 1 && Math.hypot(x - s.x, z - s.z) < s.r + 0.3) return NaN
    const f = this.c.floor(x, y + 0.95, z, 1.9); if (f === -Infinity) return NaN
    const w = poolAt(x, z, y); if (w && f < w.y - 0.02) return NaN
    for (const [a, b] of ROUND) if (this.c.floor(x + a, f + STEP, z + b, 2 * STEP + 0.05) === -Infinity) return NaN
    return this.c.free(x, f, z, STEP, TALL, CLEAR) ? f : NaN
  }
  /** Whether one can walk straight from `a` to `b`. */
  clear(a: Spot, b: Spot): boolean { return whole(this.look(a, b)) }
  /** The same a little at a time. */
  private *look(a: Spot, b: Spot): Generator<void, boolean> {
    const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(1, Math.ceil(d / 0.2)); let y = a.y
    for (let i = 1; i <= n; i++) { const f = this.stand(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, y); if (!(Math.abs(f - y) <= STEP)) return false; y = f; if (this.due()) yield }
    return Math.abs(y - b.y) < 0.8
  }
  /** The nearest place to a point where one can stand, no farther off than `far`: beside the plinth, not in it. */
  beside(p: Spot, far = 1.6): Spot | null { return whole(this.aside(p, far)) }
  private *aside(p: Spot, far = 1.6): Generator<void, Spot | null> {
    for (let r = 0; r <= far; r += 0.2) for (let k = 0, n = r ? Math.ceil(r * 16) : 1; k < n; k++) { const x = p.x + Math.sin((k / n) * 6.2832) * r, z = p.z + Math.cos((k / n) * 6.2832) * r, y = this.stand(x, z, p.y); if (Math.abs(y - p.y) < 0.7) return { x, y, z }; if (this.due()) yield }
    return null
  }
  private cell(i: number, j: number, y: number) {
    const k = ((i + 1024) * 2048 + j + 1024) * 128 + Math.round(y / STOREY) + 40; let f = this.known.get(k)
    if (f === undefined) { f = this.stand(i * G, j * G, y); if (this.known.size > 120000) this.known.clear(); this.known.set(k, f) } return f
  }

  /**
   * Looks for a way a little at a time: run it for as many milliseconds as the frame can spare, until it is done. It stops for breath after
   * every few feels of the floor, about a millisecond: counted in squares of the grid it did so far too seldom among steep steps, where one square is eighty of them.
   */
  *search(from: Spot, asked: Spot): Generator<void, Route | null> {
    // to another storey, or far round: from door to door and stair to stair as the plan has them, finding the way across each floor between
    const legs = this.plan.ways(from, asked), path: Spot[] = []; let a = from
    if (!legs.length || away(from, asked) < 25) { const r = yield* this.either(from, asked); if (!legs.length || r?.whole) return r }
    for (const { path: steps } of legs) {
      if (away(a, steps[0]) > 0.8) { const leg = yield* this.either(a, steps[0]); if (!leg?.whole) return leg ? { path: [...path, ...leg.path], whole: false } : path.length ? { path, whole: false } : null; path.push(...leg.path, ...steps.slice(1)) } else path.push(...steps)
      a = path[path.length - 1]
    }
    if (away(a, asked) < 0.05) return { path, whole: true }
    const last = yield* this.either(a, asked); return last ? { path: [...path, ...last.path], whole: last.whole } : { path, whole: false }
  }
  /** From here to there; and if that finds no way, from there to here: out of a small room with its door on the far side the way is short, into it long. */
  private *either(from: Spot, asked: Spot): Generator<void, Route | null> {
    const r = yield* this.across(from, asked), goal = r && !r.whole ? yield* this.aside(asked) : null; if (!goal) return r
    const back = yield* this.across(goal, from); if (!back?.whole) return r
    const last = back.path[back.path.length - 1]; return Math.hypot(last.x - from.x, last.z - from.z) > 0.7 ? r : { path: [...back.path.slice(0, -1).reverse(), goal], whole: true }
  }
  private *across(from: Spot, asked: Spot): Generator<void, Route | null> {
    this.around(from.x, from.z); const goal = (yield* this.aside(asked)) ?? asked, whole = goal !== asked || !Number.isNaN(this.stand(asked.x, asked.z, asked.y))
    if (whole && (yield* this.look(from, goal))) return { path: [goal], whole }
    yield
    // squares, cheapest guess first
    const X: number[] = [], Z: number[] = [], Y: number[] = [], cost: number[] = [], back: number[] = [], done: boolean[] = [], at = new Map<number, number>(), heap: number[] = [], rank: number[] = []
    const lift = (n: number, r: number) => { let k = heap.length; heap.push(n); rank.push(r); while (k) { const u = (k - 1) >> 1; if (rank[u] <= r) break; heap[k] = heap[u]; rank[k] = rank[u]; k = u } heap[k] = n; rank[k] = r }
    const take = () => { const top = heap[0], n = heap.pop()!, r = rank.pop()!, m = heap.length; if (m) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= m) break; if (c + 1 < m && rank[c + 1] < rank[c]) c++; if (rank[c] >= r) break; heap[k] = heap[c]; rank[k] = rank[c]; k = c } heap[k] = n; rank[k] = r } return top }
    const spot = (n: number): Spot => ({ x: X[n] * G, y: Y[n], z: Z[n] * G })
    const meet = (i: number, j: number, y: number, g: number, from: number) => {
      const k = ((i + 1024) * 2048 + j + 1024) * 128 + Math.round(y / STOREY) + 40; let n = at.get(k)
      if (n === undefined) { n = X.length; at.set(k, n); X.push(i); Z.push(j); Y.push(y); cost.push(Infinity); back.push(-1); done.push(false) }
      if (done[n] || g >= cost[n] - 1e-6) return; cost[n] = g; back[n] = from; const dx = Math.abs(i * G - goal.x), dz = Math.abs(j * G - goal.z); lift(n, g + 1.2 * (Math.max(dx, dz) + 0.4142 * Math.min(dx, dz)))
    }
    const put = (p: Spot, g: number, from: number) => { X.push(p.x / G); Z.push(p.z / G); Y.push(p.y); cost.push(g); back.push(from); done.push(true); return X.length - 1 }, far = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z)
    /** On from a place that is on no square: to the squares round it. */
    const cell = this.cell.bind(this), open = this.look.bind(this), due = this.due.bind(this)
    const off = function* (p: Spot, n: number): Generator<void, void> { const i = Math.round(p.x / G), j = Math.round(p.z / G); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { if (due()) yield; const y = cell(i + a, j + b, p.y), q = { x: (i + a) * G, y, z: (j + b) * G }; if (Math.abs(y - p.y) <= STEP && (yield* open(p, q))) meet(i + a, j + b, y, cost[n] + far(p, q), n) } }
    const target = this.on(goal), here = this.on(from), used = new Set<readonly Spot[]>(); if (here && here !== target) for (const l of [here, [...here].reverse()]) { let n = -1, p = from, g = 0; for (const q of l === here ? l.slice(-1) : l.slice(1)) { g += far(p, q); n = put(q, g, n); p = q } yield* off(p, n) }
    // the squares round one's feet
    const i0 = Math.round(from.x / G), j0 = Math.round(from.z / G); for (const R of [1, 3]) { for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) { if (due()) yield; const y = cell(i0 + i, j0 + j, from.y); if (Math.abs(y - from.y) <= 2 * STEP && (R > 1 || (yield* open(from, { x: (i0 + i) * G, y, z: (j0 + j) * G })))) meet(i0 + i, j0 + j, y, Math.hypot((i0 + i) * G - from.x, (j0 + j) * G - from.z), -1) } if (heap.length) break }
    if (!heap.length) return null
    let best = heap[0], near = Infinity, last = 0, end = -1
    for (let seen = 0; heap.length && seen < MOST && seen - last < VAIN; ) {
      const n = take(); if (done[n]) continue; done[n] = true; seen++; const p = spot(n), d = away(p, goal)
      if (d < near - 0.05) { near = d; best = n; last = seen }
      if (whole && Math.abs(p.x - goal.x) < G * 1.5 && Math.abs(p.z - goal.z) < G * 1.5 && Math.abs(p.y - goal.y) < 0.8 && (yield* open(p, goal))) { end = n; break }
      for (const f of this.flights) for (const up of [false, true]) { const a = f[up ? f.length - 1 : 0]; if (Math.abs(a.x - p.x) > 1 || Math.abs(a.z - p.z) > 1 || Math.abs(a.y - p.y) > STEP || used.has(f)) continue
        const l = up ? [...f].reverse() : f; if (!(yield* open(p, a))) continue; used.add(f); let q = p, m = n, g = cost[n]; for (const s of target === f ? l.slice(0, up ? 1 : 2) : l) { g += far(q, s); m = put(s, g, m); q = s } if (target === f) end = m; else yield* off(q, m) }
      if (end >= 0) break
      const on: number[] = []; for (const [a, b] of EIGHT) { if (due()) yield; const y = cell(X[n] + a, Z[n] + b, p.y), h = Math.abs(y - p.y); on.push(h <= STEP || (h < 2.4 * STEP * Math.max(1, Math.hypot(a, b)) && (yield* open(p, { x: (X[n] + a) * G, y, z: (Z[n] + b) * G }))) /* steep steps, taken one by one */ ? y : NaN) }
      if (seen % 8 === 0) yield
      EIGHT.forEach(([a, b, l], q) => { const y = on[q]; if (Number.isNaN(y) || (q > 3 && (Number.isNaN(on[a > 0 ? 0 : 1]) || Number.isNaN(on[b > 0 ? 2 : 3])))) return; meet(X[n] + a, Z[n] + b, y, cost[n] + l * G * (on.some(Number.isNaN) ? 1.25 : 1), n) }) // a little way off from walls and edges where there is room
    }
    const raw: Spot[] = end >= 0 ? [goal] : []; for (let n = end >= 0 ? end : best; n >= 0; n = back[n]) raw.push(spot(n)); raw.reverse()
    // pull the string tight: only the corners stay
    const path: Spot[] = []; let a = from
    for (let i = 0; i < raw.length; ) { let k = i; for (let j = i + 1; j < Math.min(raw.length, i + 70); j += 1 + ((j - i) >> 3)) { yield; if (!(yield* open(a, raw[j]))) break; k = j } path.push(raw[k]); a = raw[k]; i = k + 1 }
    return { path, whole: end >= 0 }
  }
  /** All at once: for tests, and wherever nobody waits. */
  find(from: Spot, to: Spot): Route | null { return whole(this.search(from, to)) }
}

/** The pace of the legs, walking and running, as the body has it. */
const WALK = 3.1, RUN = 5.9
/** Walks a body along a route: starts and stops gently, slows for corners, and says when it is there or can go no farther. */
export class Stroll {
  private i = 0
  private least = Infinity
  private still = 0
  private rest: number[]
  readonly long: number
  /** `t`: seconds already on the way, when the goal only moves: then there is no new start. */
  constructor(readonly path: Spot[], from: Spot, private t = 0) {
    this.rest = path.map(() => 0); for (let k = path.length - 2; k >= 0; k--) this.rest[k] = this.rest[k + 1] + Math.hypot(path[k + 1].x - path[k].x, path[k + 1].z - path[k].z)
    this.long = this.rest[0] + Math.hypot(path[0].x - from.x, path[0].z - from.z)
  }
  get end() { return this.path[this.path.length - 1] }
  get time() { return this.t }
  /** Metres still to go. */
  left(b: Body) { const p = this.path[this.i]; return Math.hypot(p.x - b.p.x, p.z - b.p.z) + this.rest[this.i] }
  /** On the straight way to the end. */
  get last() { return this.i >= this.path.length - 1 }
  /** Where to look while going round something: the corner ahead, or the one after it when that is close. */
  ahead(b: Body): Spot { const p = this.path[this.i]; return this.last || Math.hypot(p.x - b.p.x, p.z - b.p.z) > 1.6 ? p : this.path[this.i + 1] }
  /** Fills in what to ask of the body. */
  step(b: Body, dt: number, ask: Ask): 'go' | 'there' | 'stuck' {
    this.t += dt; let p = this.path[this.i], dx = p.x - b.p.x, dz = p.z - b.p.z, d = Math.hypot(dx, dz)
    while (!this.last && d < 0.3) { this.i++; p = this.path[this.i]; dx = p.x - b.p.x; dz = p.z - b.p.z; d = Math.hypot(dx, dz) }
    const left = d + this.rest[this.i]; if (left < 0.1) return 'there'
    // no nearer for a while: something is in the way (0.8 s, as in the museum of clay)
    if (left < this.least - 0.05) { this.least = left; this.still = 0 } else if ((this.still += dt) > 0.8) return left < 0.4 ? 'there' : 'stuck'
    const k = Math.min(1, Math.max(0, (this.long - 12) / 16)), top = WALK + 1.5 * k * k * (3 - 2 * k); let v = top * Math.min(1, 0.25 + this.t / 0.45) * Math.min(1, left / (top * 0.47))
    if (!this.last && d < 1.8) { const n = this.path[this.i + 1], ex = n.x - p.x, ez = n.z - p.z, turn = 1 - (ex * dx + ez * dz) / ((Math.hypot(ex, ez) || 1) * (d || 1)); v = Math.min(v, Math.max(1.5, WALK - 1.6 * turn) + d) } // a corner is not taken at a run
    v = Math.max(0.3, v); ask.run = v > WALK; const s = Math.min(1, v / (ask.run ? RUN : WALK)); ask.x = (dx / d) * s; ask.z = (dz / d) * s; ask.pitch = 0
    return 'go'
  }
}
