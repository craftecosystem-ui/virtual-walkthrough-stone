/** Grows the photograph's tree away from the page, which stays alive meanwhile. In: { pos, idx, rad }. Out: { tree }, or { lost } with the reason. Everything is handed over, nothing copied. */
import { grow, SHEETS } from './tree'

const me = self as unknown as { onmessage: ((e: MessageEvent<{ pos: Float32Array; idx: Uint32Array; rad: Float32Array }>) => void) | null; postMessage(m: unknown, over?: Transferable[]): void }
me.onmessage = ({ data }) => {
  try { const tree = grow(data.pos, data.idx, data.rad); me.postMessage({ tree }, [...new Set(SHEETS.map((k) => tree[k].data.buffer as ArrayBuffer))]) } catch (e) { me.postMessage({ lost: String(e) }) }
}
