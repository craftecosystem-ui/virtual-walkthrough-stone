/**
 * Which rooms can be seen from where (public/world/sight.bin): looked up in the finished stone itself, from every square metre of floor and all round, by scripts/look/sees.mjs. No list of doors is
 * asked, so no opening can be forgotten. It says what is fetched first and what may leave the graphics chip.
 */
export class Sight {
  private at = new Map<number, [y: number, seen: number, plain: number][]>()
  private rooms: string[]
  /** The stone it was worked out for. */
  readonly stone: string
  /** `b`: unpacked. */
  constructor(b: ArrayBuffer) {
    const v = new DataView(b), n = v.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as { stone: string; rooms: string[]; cells: number }; this.stone = h.stone; this.rooms = h.rooms
    for (let k = 0, o = 4 + n; k < h.cells; k++, o += 14) { const q = v.getInt16(o, true) * 4096 + v.getInt16(o + 2, true), one: [number, number, number] = [v.getInt16(o + 4, true) / 100, v.getUint32(o + 6, true), v.getUint32(o + 10, true)], l = this.at.get(q); if (l) l.push(one); else this.at.set(q, [one]) }
  }
  /** Whether an eye here is one of a visitor on a floor that was looked from: from a child's, seated, to the top of a jump. */
  knows(x: number, y: number, z: number) { return (this.at.get(Math.floor(x) * 4096 + Math.floor(z)) ?? []).some(([f]) => y - f > 0.35 && y - f < 2.8) }
  /** The rooms that show from anywhere within so many metres, on whatever floor: a place in every square metre misses the hair-thin look that opens half a step beside it. One point is
      enough; `plain`: only those that show as more than a crumb (sees.mjs), to know what is worth fetching sooner. Nothing known there: undefined. */
  around(x: number, z: number, metres: number, plain = false): Set<string> | undefined {
    let bits = 0; const n = Math.ceil(metres), x0 = Math.floor(x), z0 = Math.floor(z); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (i * i + j * j <= metres * metres) for (const c of this.at.get((x0 + i) * 4096 + z0 + j) ?? []) bits |= c[plain ? 2 : 1]
    return bits ? new Set(this.rooms.filter((_, k) => bits & (1 << k))) : undefined
  }
}

/** The stone by the names of its files, which change with what is in them: the table serves no other, for a new wall or a closed gap changes what is seen. */
export const stoneName = ({ stone = {} }: { stone?: Record<string, string> }) => Object.entries(stone).map(([k, v]) => k + ' ' + v).sort().join(' ')

/**
 * The table of this very stone, or nothing: none on file, one that is broken or was worked out for other stone. Whoever begins waits for it so many milliseconds and no longer; one that comes later
 * is handed to `late`. Without it the museum goes by the plan's list of neighbours.
 */
export async function sightFor(man: { sight?: boolean; stone?: Record<string, string> }, bring: () => Promise<Response>, ms: number, late: (s: Sight) => void): Promise<Sight | undefined> {
  if (!man.sight) return undefined
  let gone = false; const come = (async () => { const r = await bring(); if (!r.ok) return undefined; const s = await sightOf(await r.arrayBuffer()); if (s.stone === stoneName(man)) return s; console.warn('sight.bin was worked out for another stone'); return undefined })().catch(() => undefined)
  void come.then((s) => { if (gone && s) late(s) })
  let bell: ReturnType<typeof setTimeout> | undefined; const s = await Promise.race([come, new Promise<undefined>((k) => { bell = setTimeout(() => { gone = true; k(undefined) }, ms) })]); clearTimeout(bell); return s
}

/** As it comes over the line. */
export const sightOf = async (b: ArrayBuffer) => new Sight(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
