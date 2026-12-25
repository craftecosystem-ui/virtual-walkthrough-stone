/**
 * Which patches of the walls show from where (public/world/shows.bin): asked of the finished stone itself by rays, from every square metre of floor and all round, by scripts/world/shows.mjs. Of the
 * stone that lies in the picture's frame most stands behind walls, and a whole room can never be left out, for a crumb of nearly every room shows somewhere; a patch can.
 */
interface Cut { chunks: Record<string, { cells?: number[][]; patches?: (number[] | null)[][] }> }
/** How the stone was cut into blocks and patches: cut otherwise, the same stone's patches bear other numbers, and the table is of no use. */
export function cutOf(man: Cut) {
  let h = 2166136261; const add = (n: number) => { for (let k = 0; k < 4; k++) h = Math.imul(h ^ ((n >>> (k * 8)) & 255), 16777619) }
  for (const [k, c] of Object.entries(man.chunks)) if (c.patches) { for (let i = 0; i < k.length; i++) add(k.charCodeAt(i)); c.patches.forEach((sets, b) => { add(c.cells![b][0]); add(c.cells![b][1]); add(sets[0]!.length); for (const n of sets[0]!) add(n) }) }
  return (h >>> 0).toString(16)
}
/** What shows from a place: a byte for each patch, 1 where any point of it does; and the rooms (chunks) of these patches, all of which have to stand before anything behind them may be left out. */
export interface Shown { on: Uint8Array; rooms: string[] }
const ROUND = 0.6
export class Shows {
  readonly stone: string; readonly cut: string
  /** Where each room's patches begin in the row of all of them. */
  readonly from = new Map<string, number>()
  private at = new Map<number, [number, number][]>(); private total = 0
  /** Place by place, a bit for each patch. */
  private bits = new Uint8Array(0); private wide = 0
  /** The last few places, for whoever walks along the line between two squares. */
  private kept = new Map<string, Shown>()
  /** `rest`: called between slices of the work, so that no picture waits for it. */
  static async of(b: ArrayBuffer, rest: () => Promise<unknown> = async () => {}) {
    const v = new DataView(b), n = v.getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as { stone: string; cut: string; walls: [string, number][]; cells: number }, t = new Shows(head.stone, head.cut)
    for (const [k, m] of head.walls) { t.from.set(k, t.total); t.total += m }
    for (let k = 0; k < head.cells; k++) { const o = 4 + n + k * 6, q = v.getInt16(o, true) * 4096 + v.getInt16(o + 2, true), l = t.at.get(q), c: [number, number] = [v.getInt16(o + 4, true) / 100, k]; if (l) l.push(c); else t.at.set(q, [c]) }
    // the file lies patch by patch, for so it packs best; it is asked place by place
    const old = new Uint8Array(b, 4 + n + head.cells * 6), row = Math.ceil(head.cells / 8), wide = (t.wide = Math.ceil(t.total / 8)); if (old.length !== row * t.total) throw new Error('shows.bin is not whole')
    const bits = (t.bits = new Uint8Array(wide * head.cells)); let done = 0
    for (let p = 0; p < t.total; p++) { const o = p * row, w = p >> 3, bit = 1 << (p & 7); for (let i = 0; i < row; i++) { const x = old[o + i]; if (x) for (let k = 0; k < 8; k++) if (x & (1 << k)) { bits[(i * 8 + k) * wide + w] |= bit; done++ } } if (done > 6e4) { done = 0; await rest() } }
    return t
  }
  private constructor(stone: string, cut: string) { this.stone = stone; this.cut = cut }
  /** What shows from the square metre this eye is in or from one that lies within ROUND metres of it: farther than anybody comes from one picture to the next, and the list is asked for in every picture. Nothing if the table does not know the place: then all is drawn. */
  around(x: number, y: number, z: number, round = ROUND): Shown | undefined {
    const x0 = Math.floor(x), z0 = Math.floor(z), own = (this.at.get(x0 * 4096 + z0) ?? []).filter(([f]) => y - f > 0.35 && y - f < 2.8); if (!own.length) return undefined
    const near: [number, number][] = [], m = Math.ceil(round); for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) if (Math.hypot(Math.max(x0 + i - x, x - x0 - i - 1, 0), Math.max(z0 + j - z, z - z0 - j - 1, 0)) < round) near.push([i, j])
    const key = own.map(([, k]) => k).join() + near.join(';'), had = this.kept.get(key); if (had) return had
    const all = new Uint8Array(this.wide); for (const [i, j] of near) for (const [f, k] of this.at.get((x0 + i) * 4096 + z0 + j) ?? []) if (own.some(([g]) => Math.abs(f - g) < 2.5)) { const o = k * this.wide; for (let w = 0; w < this.wide; w++) all[w] |= this.bits[o + w] }
    const on = new Uint8Array(this.total); for (let p = 0; p < this.total; p++) on[p] = (all[p >> 3] >> (p & 7)) & 1
    const starts = [...this.from], rooms = starts.filter(([, a], i) => { const e = starts[i + 1]?.[1] ?? this.total; for (let p = a; p < e; p++) if (on[p]) return true; return false }).map(([k]) => k), got = { on, rooms }
    if (this.kept.size > 15) this.kept.delete(this.kept.keys().next().value!); this.kept.set(key, got); return got
  }
}
/** As it comes over the line. */
export const showsOf = async (b: ArrayBuffer, rest?: () => Promise<unknown>) => Shows.of(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), rest)
