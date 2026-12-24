type Waiting = { done: (d: Uint8ClampedArray) => void; fail: () => void }

/** The pixels of a picture file at the size asked for, unpacked by two helpers off the main thread, or here where there are none. */
export class Pixels {
  private hands: Worker[] = []
  private waiting = new Map<number, Waiting>()
  private n = 0
  private over = false
  constructor() {
    try { for (let k = 0; k < 2; k++) { const w = new Worker(new URL('./helper.worker.ts', import.meta.url), { type: 'module', name: 'pictures' }); w.onmessage = (e: MessageEvent<{ id: number; data?: Uint8ClampedArray }>) => { const q = this.waiting.get(e.data.id); this.waiting.delete(e.data.id); if (e.data.data) q?.done(e.data.data); else q?.fail() }; w.onerror = () => this.dismiss(); this.hands.push(w) } } catch { this.dismiss() }
  }
  /** Without helpers the work is done here; whoever was waiting is served the same way. */
  private dismiss() { for (const w of this.hands) w.terminate(); this.hands = []; const q = [...this.waiting.values()]; this.waiting.clear(); for (const k of q) k.fail() }
  async read(url: string, w: number, h: number): Promise<Uint8ClampedArray> {
    if (this.hands.length) { const id = this.n++, d = await new Promise<Uint8ClampedArray | null>((res) => { this.waiting.set(id, { done: res, fail: () => res(null) }); this.hands[id % this.hands.length].postMessage({ id, url: new URL(url, location.href).href, w, h }) }); if (d) return d }
    if (this.over) throw new Error('closed')
    const b = await createImageBitmap(await (await fetch(url)).blob(), { colorSpaceConversion: 'none' }), x = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true })!
    x.drawImage(b, 0, 0, w, h); b.close(); return x.getImageData(0, 0, w, h).data
  }
  stop() { this.over = true; this.dismiss() }
}
