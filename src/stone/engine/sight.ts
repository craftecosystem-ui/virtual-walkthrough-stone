/** Which rooms, and which patches of their walls, can be seen at all from a place on the floor (public/world/sight.bin, written by scripts/world/sight.mjs). */
export class Sight {
  private at = new Map<number, [y: number, seen: number, row: number][]>()
  private bit = new Map<string, number>()
  private water: Record<string, number>
  private rows: Uint32Array
  private words: number
  /** Where a room's patches begin in the count of all. */
  readonly first: Record<string, number>
  /** The stone it was worked out for. */
  readonly stone: string
  /** `b`: unpacked. */
  constructor(b: ArrayBuffer) {
    const v = new DataView(b), n = v.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as { stone: string; rooms: string[]; cells: number; water: Record<string, number>; first: Record<string, number>; patches: number; rows: number }; this.water = h.water; this.first = h.first; this.stone = h.stone
    h.rooms.forEach((r, k) => this.bit.set(r, 1 << k))
    let o = 4 + n; for (let k = 0; k < h.cells; k++, o += 12) { const q = v.getInt16(o, true) * 4096 + v.getInt16(o + 2, true), l = this.at.get(q), one: [number, number, number] = [v.getInt16(o + 4, true) / 100, v.getUint32(o + 6, true), v.getUint16(o + 10, true)]; if (l) l.push(one); else this.at.set(q, [one]) }
    this.words = Math.ceil(h.patches / 32); this.rows = new Uint32Array(b.slice(o, o + h.rows * this.words * 4)); for (let k = this.words; k < this.rows.length; k++) this.rows[k] ^= this.rows[k - this.words] // each was written as what differs from the one before
  }
  private place(x: number, y: number, z: number) {
    let best = 9, found: [number, number, number] | undefined; for (const c of this.at.get(Math.floor(x) * 4096 + Math.floor(z)) ?? []) { const up = y - c[0]; if (up > 0.9 && up < 2.7 && up < best) { best = up; found = c } } return found
  }
  /** The rooms that show from anywhere within so many metres, on whatever floor. Nothing known there: undefined. */
  around(x: number, z: number, metres: number): Set<string> | undefined {
    const bits = this.bits(x, z, metres); return bits ? new Set([...this.bit].filter(([, b]) => (bits & b) !== 0).map(([r]) => r)) : undefined
  }
  private bits(x: number, z: number, metres: number) {
    let bits = 0; const n = Math.ceil(metres), x0 = Math.floor(x), z0 = Math.floor(z); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (i * i + j * j <= metres * metres) for (const c of this.at.get((x0 + i) * 4096 + z0 + j) ?? []) bits |= c[1]
    return bits
  }
  private row(k: number) { return this.rows.subarray(k * this.words, (k + 1) * this.words) }
  /** Whether a water may mirror a room. */
  mirrors(water: string, room: string) { const m = this.water[water], b = this.bit.get(room); return m === undefined || b === undefined || (m & b) !== 0 }
  private last = { q: NaN, bits: 0 }
  /** Whether a room may show from here; true wherever nothing is known, as from a height nobody stands at. `x, y, z`: the eye. What shows from anywhere within four metres counts, on whatever floor:
      a table made from one place in every square metre misses the hair-thin look between two pillars that opens half a step beside it. */
  may(x: number, y: number, z: number): (room: string) => boolean {
    if (!this.place(x, y, z)) return () => true
    const q = Math.floor(x) * 4096 + Math.floor(z); if (this.last.q !== q) this.last = { q, bits: this.bits(x, z, 4) }
    const all = this.last.bits; return (room) => { const b = this.bit.get(room); return b === undefined || (all & b) !== 0 }
  }
  /** The patches that may show from here, a bit for each; none known: undefined, and all may. */
  patches(x: number, y: number, z: number) { const c = this.place(x, y, z); return c && this.row(c[2]) }
  /** Those a water may mirror. */
  mirrored(water: string) { const k = Object.keys(this.water).indexOf(water); return k < 0 ? undefined : this.row(k) }
}

/** The stone of the rooms by the names of its files, which change with what is in them: the table serves no other, for a new wall or a closed gap changes what is seen. */
export const stoneName = (chunks: Record<string, { file: string }>) => Object.entries(chunks).filter(([k]) => k !== 'land' && k !== 'plinth' && k !== 'terrain').map(([, c]) => c.file).sort().join(' ')

/** As it comes over the line. */
export const sightOf = async (b: ArrayBuffer) => new Sight(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
