const ones = (v: number) => { let n = 0; for (; v; v &= v - 1) n++; return n }

/**
 * Which rooms can be seen from where (public/world/sight.bin): looked up in the finished stone itself, from every square metre of floor and all round, by scripts/look/sees.mjs. No list of doors is
 * asked, so no opening can be forgotten. It says what is fetched first and what may leave the graphics chip.
 */
export class Sight {
  private at = new Map<number, [y: number, seen: number, plain: number, eye: number, wet: number][]>()
  /** Whether it also says what the eye itself sees, without what only water shows it. */
  private eyes = false
  private rooms: string[]
  /** The pools it says of each place whether they show, where it does (scripts/world/above.mjs). */
  private waters: string[] | undefined
  /** Of every place, in which of sixteen directions (the first about north, then sunwise) each room shows that shows there at all: to the eye itself, and by way of water. `rounds` in the order of the file, `turn` where those of a place begin. */
  private rounds: Uint16Array | undefined
  private turn = new Map<object, number>()
  /** The stone it was worked out for. */
  readonly stone: string
  /** `b`: unpacked. */
  constructor(b: ArrayBuffer) {
    const v = new DataView(b), n = v.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as { stone: string; rooms: string[]; cells: number; eye?: boolean; pools?: string[]; round?: boolean }; this.eyes = !!h.eye; this.waters = h.pools; const size = h.eye ? 18 : 14, all: [number, number, number, number, number][] = []; this.stone = h.stone; this.rooms = h.rooms
    for (let k = 0, o = 4 + n; k < h.cells; k++, o += size + (h.pools ? 2 : 0)) { const q = v.getInt16(o, true) * 4096 + v.getInt16(o + 2, true), one: [number, number, number, number, number] = [v.getInt16(o + 4, true) / 100, v.getUint32(o + 6, true), v.getUint32(o + 10, true), h.eye ? v.getUint32(o + 14, true) : 0, h.pools ? v.getUint16(o + size, true) : 0], l = this.at.get(q); if (l) l.push(one); else this.at.set(q, [one]); all.push(one) }
    if (h.round) { const o = 4 + n + h.cells * (size + (h.pools ? 2 : 0)), r = (this.rounds = new Uint16Array((b.byteLength - o) >> 1)); for (let k = 0; k < r.length; k++) r[k] = v.getUint16(o + k * 2, true); let p = 0; for (const c of all) { this.turn.set(c, p); p += ones(c[3]); p += 2 + ones(r[p] | (r[p + 1] << 16)) } }
  }
  /** Whether an eye here is one of a visitor on a floor that was looked from: from a child's, seated, to the top of a jump. */
  knows(x: number, y: number, z: number) { return (this.at.get(Math.floor(x) * 4096 + Math.floor(z)) ?? []).some(([f]) => y - f > 0.35 && y - f < 2.8) }
  /** Every place with those one steps to from it, laid out once: `to` holds them one after another, those of place k from `from[k]` on; `far`: tenths of a metre to each. */
  private net: { x: number[]; z: number[]; y: number[]; sees: number[]; from: Int32Array; to: Int32Array; far: Uint8Array } | undefined
  private laid() {
    if (this.net) return this.net
    const x: number[] = [], z: number[] = [], y: number[] = [], sees: number[] = [], first = new Map<number, number>()
    for (const [q, l] of this.at) { first.set(q, x.length); for (const c of l) { const w = ((q % 4096) + 6144) % 4096 - 2048; x.push((q - w) / 4096); z.push(w); y.push(c[0]); sees.push(c[2]) } }
    const from = new Int32Array(x.length + 1), to: number[] = [], far: number[] = []
    for (let k = 0; k < x.length; k++) { for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const q = (x[k] + i) * 4096 + z[k] + j, a = i || j ? first.get(q) : undefined; if (a !== undefined) for (let n = a; n < a + this.at.get(q)!.length; n++) if (Math.abs(y[n] - y[k]) < 1.2) { to.push(n); far.push(i && j ? 14 : 10) } } from[k + 1] = to.length }
    return (this.net = { x, z, y, sees, from, to: Int32Array.from(to), far: Uint8Array.from(far) })
  }
  /** Tenths of a metre from every place to the nearest that sees each room, a row for a room; whole once `learn` is through. */
  private ways: Uint16Array[] = []
  /**
   * Works out `ways`, a few milliseconds at a time (`rest` waits between them). A way back is as long as the way there, so one search from all places that see a room answers for every place at once;
   * without it, `soon` searches the whole mountain anew every few metres of a walk, and that is felt as a halt.
   */
  async learn(rest: () => Promise<unknown> = () => new Promise((r) => setTimeout(r)), slice = 4) {
    const { x: X, sees, from, to, far } = this.laid(), ways: Uint16Array[] = []; await rest(); let t = performance.now()
    for (let b = 0; b < this.rooms.length; b++) {
      const best = new Uint16Array(X.length).fill(65535), row: number[][] = Array.from({ length: 16 }, () => []); for (let k = 0; k < X.length; k++) if (sees[k] & (1 << b)) { best[k] = 0; row[0].push(k) }
      for (let m = 0, still = 0; still < 16; m++) { const l = row[m & 15]; still = l.length ? 0 : still + 1 // sixteen rows in a ring: no step is longer than fourteen tenths
        for (let i = 0; i < l.length; i++) { if (!(i & 127) && performance.now() - t > slice) { await rest(); t = performance.now() }
          const k = l[i]; if (best[k] !== m) continue
          for (let n = from[k]; n < from[k + 1]; n++) { const g = m + far[n]; if (g < best[to[n]]) { best[to[n]] = g; row[g & 15].push(to[n]) } } }
        l.length = 0 }
      ways.push(best)
    }
    this.ways = ways
  }
  /** How many metres one walks from here until each room shows as more than a crumb: over the floors that were looked from, so round every wall. What cannot be walked to is not in it. */
  soon(x: number, z: number, y?: number): Map<string, number> {
    const { x: X, z: Z, y: Y, sees, from, to, far } = this.laid(), out = new Map<string, number>(); let start = -1, d = Infinity
    for (let k = 0; k < X.length; k++) { const a = Math.abs(X[k] + 0.5 - x), b = Math.abs(Z[k] + 0.5 - z); if (a < 5 && b < 5) { const e = Math.hypot(a, b) + (y === undefined ? 0 : 2 * Math.abs(y - Y[k])); if (e < d) { d = e; start = k } } }
    if (start < 0) return out; if (this.ways.length) { this.ways.forEach((w, b) => { if (w[start] < 65535) out.set(this.rooms[b], w[start] / 10) }); return out }
    const best = new Int32Array(X.length).fill(1e9), row: number[][] = []; best[start] = 0; row[0] = [start]; let miss = 2 ** this.rooms.length - 1
    for (let m = 0; m < row.length && miss; m++) for (const k of row[m] ?? []) {
      if (best[k] !== m) continue; const now = sees[k] & miss; if (now) { this.rooms.forEach((r, b) => { if (now & (1 << b)) out.set(r, m / 10) }); miss &= ~now }
      for (let n = from[k]; n < from[k + 1]; n++) { const g = m + far[n], t = to[n]; if (g < best[t]) { best[t] = g; (row[g] ??= []).push(t) } }
    }
    return out
  }
  /** The rooms that show from anywhere within so many metres, on whatever floor: a place in every square metre misses the hair-thin look that opens half a step beside it. One point is
      enough; `plain`: only those that show as more than a crumb (sees.mjs), to know what is worth fetching sooner; `y`: only from the floor at that height, not from one far over it. Nothing known there: undefined. */
  around(x: number, z: number, metres: number, plain = false, y?: number): Set<string> | undefined {
    let bits = 0; const n = Math.ceil(metres), x0 = Math.floor(x), z0 = Math.floor(z); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (i * i + j * j <= metres * metres) for (const c of this.at.get((x0 + i) * 4096 + z0 + j) ?? []) if (y === undefined || Math.abs(c[0] - y) < 2.5) bits |= c[plain ? 2 : 1]
    return bits ? new Set(this.rooms.filter((_, k) => bits & (1 << k))) : undefined
  }
  /** The rooms of which the eye itself meets no point of stone from anywhere within so many metres, on the floors at this height: they stand wholly behind walls and need not be drawn, except for water, which sees round them (`around`). Nothing known there: none. */
  behind(x: number, y: number, z: number, metres: number): Set<string> {
    if (!this.eyes || !this.knows(x, y, z)) return new Set()
    let bits = 0; const n = Math.ceil(metres), x0 = Math.floor(x), z0 = Math.floor(z); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (i * i + j * j <= metres * metres) for (const c of this.at.get((x0 + i) * 4096 + z0 + j) ?? []) if (y - c[0] > -2 && y - c[0] < 5) bits |= c[3]
    return new Set(bits ? this.rooms.filter((_, k) => !(bits & (1 << k))) : [])
  }
  /**
   * The rooms that need not be drawn while the picture reaches only into these of sixteen directions (a bit each, the first about north, then sunwise): from nowhere within so many metres do they show there, to the eye itself or by way of water, the direction then being that in which the eye looks at the water.
   * What stands near lies in another direction from half a step beside, so the neighbours of every direction count with it. A table without directions answers for all of them at once.
   */
  hidden(x: number, y: number, z: number, metres: number, sectors: number, by: 'eye' | 'water'): Set<string> {
    if (!this.eyes || !this.knows(x, y, z)) return new Set()
    const wide = (sectors | (sectors << 1) | (sectors >> 1) | (sectors >> 15) | (sectors << 15)) & 0xffff, r = this.rounds; if (!wide) return new Set(this.rooms)
    if (!r && by === 'eye') return this.behind(x, y, z, metres)
    let bits = 0; const n = Math.ceil(metres), x0 = Math.floor(x), z0 = Math.floor(z)
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (i * i + j * j <= metres * metres) for (const c of this.at.get((x0 + i) * 4096 + z0 + j) ?? []) if (y - c[0] > -2 && y - c[0] < 5) {
      if (!r) { bits |= c[1]; continue }
      let p = this.turn.get(c)!, m = c[3]; if (by === 'water') { p += ones(m); m = r[p] | (r[p + 1] << 16); p += 2 }
      for (; m; m &= m - 1, p++) if (r[p] & wide) bits |= m & -m
    }
    return new Set(this.rooms.filter((_, k) => !(bits & (1 << k))))
  }
  /** The pools of which any water, or its shore half a metre wide, shows from anywhere within so many metres, on the floors at this height. Nothing known there: undefined. */
  pools(x: number, y: number, z: number, metres: number): Set<string> | undefined {
    if (!this.waters || !this.knows(x, y, z)) return undefined
    let bits = 0; const n = Math.ceil(metres), x0 = Math.floor(x), z0 = Math.floor(z); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (i * i + j * j <= metres * metres) for (const c of this.at.get((x0 + i) * 4096 + z0 + j) ?? []) if (y - c[0] > -2 && y - c[0] < 5) bits |= c[4]
    return new Set(this.waters.filter((_, k) => bits & (1 << k)))
  }
}

/** The stone by the names of its files, which change with what is in them: the table serves no other, for a new wall or a closed gap changes what is seen. */
export const stoneName = ({ stone = {}, chunks = {} }: { stone?: Record<string, string>; chunks?: Record<string, { file: string }> }) =>
  [...new Set([...Object.keys(stone), ...Object.keys(chunks)])].sort().map((k) => [k, stone[k], chunks[k]?.file.match(/\.([0-9a-f]{8})\./)?.[1]].filter(Boolean).join(' ')).join(', ')

/**
 * The table of this very stone, or nothing: none on file, one that is broken or was worked out for other stone. Whoever begins waits for it so many milliseconds and no longer; one that comes later
 * is handed to `late`. Without it the museum goes by the plan's list of neighbours.
 */
export async function sightFor(man: { sight?: boolean; stone?: Record<string, string> }, bring: () => Promise<Response>, ms: number, late: (s: Sight) => void): Promise<Sight | undefined> {
  if (!man.sight) return undefined
  let gone = false; const come = (async () => { const r = await bring(); if (!r.ok) return undefined; const s = await sightOf(await r.arrayBuffer()); if (s.stone === stoneName(man)) { void s.learn(); return s } console.warn('sight.bin was worked out for another stone'); return undefined })().catch(() => undefined)
  void come.then((s) => { if (gone && s) late(s) })
  let bell: ReturnType<typeof setTimeout> | undefined; const s = await Promise.race([come, new Promise<undefined>((k) => { bell = setTimeout(() => { gone = true; k(undefined) }, ms) })]); clearTimeout(bell); return s
}

/** As it comes over the line. */
export const sightOf = async (b: ArrayBuffer) => new Sight(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
