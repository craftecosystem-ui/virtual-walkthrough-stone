/** Grows the photograph's tree away from the page, which stays alive meanwhile. In: { pos, idx, rad, way }. Out: { k }, how far it has come, now and then; at last { tree }, or { lost } with the reason. Everything is handed over, nothing copied. */
import { grow, SHEETS, type Way } from './tree'

const me = self as unknown as { onmessage: ((e: MessageEvent<{ pos: Float32Array; idx: Uint32Array; rad: Float32Array; way: Way }>) => void) | null; postMessage(m: unknown, over?: Transferable[]): void }
me.onmessage = ({ data }) => {
  let last = 0; const said = (k: number) => { if (k - last > 0.02) { last = k; me.postMessage({ k }) } }
  try { const tree = grow(data.pos, data.idx, data.rad, data.way, said); me.postMessage({ tree }, [...new Set(SHEETS.map((k) => tree[k].data.buffer as ArrayBuffer))]) } catch (e) { me.postMessage({ lost: String(e) }) }
}
