/**
 * The charts of where rain comes to each room's stone (charted.ts), drawn once for all visitors by scripts/look/charts.mjs, for stone does not move: /world/rained-<points of the rain's map>.bin.
 * A point is dry, wet, or of two minds, and then the stone's program asks for itself. True for the stone they were drawn of and for no other: with another one they are drawn on the visitor's own chip, once it rains.
 */
export interface Drawn { w: number; h: number; /** 0 dry, 255 wet, 128 ask */ points: Uint8Array<ArrayBuffer> }
const through = async (b: Uint8Array<ArrayBuffer>, by: CompressionStream | DecompressionStream) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(by)).arrayBuffer())
/** Two bits a point, packed; the names and sizes before them. */
export async function pack(stone: string, rooms: Record<string, Drawn>): Promise<Uint8Array<ArrayBuffer>> {
  const at: Record<string, number[]> = {}, all: Uint8Array[] = []; let from = 0
  for (const [id, { w, h, points }] of Object.entries(rooms)) { const two = new Uint8Array(Math.ceil((w * h) / 4)); points.forEach((v, i) => { two[i >> 2] |= (v === 0 ? 0 : v === 255 ? 1 : 2) << ((i & 3) * 2) }); const z = await through(two, new CompressionStream('gzip')); at[id] = [w, h, from, z.length]; from += z.length; all.push(z) }
  const head = new TextEncoder().encode(JSON.stringify({ stone, rooms: at })), out = new Uint8Array(4 + head.length + from); new DataView(out.buffer).setUint32(0, head.length, true); out.set(head, 4); let o = 4 + head.length; for (const z of all) { out.set(z, o); o += z.length } return out
}
/** Gives a room's chart, or nothing if there is none of this stone. */
export type Rained = (id: string) => Promise<Drawn | null>
export function rainedOf(file: ArrayBuffer, stone: string): Rained {
  const n = new DataView(file).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, n))) as { stone: string; rooms: Record<string, number[]> }; if (head.stone !== stone) return async () => null
  return async (id) => { const r = head.rooms[id]; if (!r) return null; const [w, h, from, long] = r, two = await through(new Uint8Array(file, 4 + n + from, long), new DecompressionStream('gzip')); if (two.length !== Math.ceil((w * h) / 4)) throw new Error(`the rain's chart of ${id} is not whole`)
    const points = new Uint8Array(w * h), say = [0, 255, 128, 128]; for (let i = 0; i < points.length; i++) points[i] = say[(two[i >> 2] >> ((i & 3) * 2)) & 3]; return { w, h, points } }
}
