/** Which rooms can be seen at all from a place on the floor (public/world/sight.bin, written by scripts/world/sight.mjs). */
export class Sight {
  private at = new Map<number, [y: number, seen: number][]>()
  private bit = new Map<string, number>()
  private water: Record<string, number>
  constructor(b: ArrayBuffer) {
    const v = new DataView(b), n = v.getUint32(0, true), { rooms, cells, water } = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as { rooms: string[]; cells: number; water?: Record<string, number> }; this.water = water ?? {}
    rooms.forEach((r, k) => this.bit.set(r, 1 << k))
    for (let k = 0, o = 4 + n; k < cells; k++, o += 10) { const q = v.getInt16(o, true) * 4096 + v.getInt16(o + 2, true), l = this.at.get(q), one: [number, number] = [v.getInt16(o + 4, true) / 100, v.getUint32(o + 6, true)]; if (l) l.push(one); else this.at.set(q, [one]) }
  }
  /** Whether a water may mirror a room. */
  mirrors(water: string, room: string) { const m = this.water[water], b = this.bit.get(room); return m === undefined || b === undefined || (m & b) !== 0 }
  /** Whether a room may show from here; true wherever nothing is known, as from a height nobody stands at. `x, y, z`: the eye. */
  may(x: number, y: number, z: number): (room: string) => boolean {
    let best = 9, seen = 0; for (const [floor, s] of this.at.get(Math.floor(x) * 4096 + Math.floor(z)) ?? []) { const up = y - floor; if (up > 0.9 && up < 2.7 && up < best) { best = up; seen = s } }
    return best === 9 ? () => true : (room) => { const b = this.bit.get(room); return b === undefined || (seen & b) !== 0 }
  }
}
