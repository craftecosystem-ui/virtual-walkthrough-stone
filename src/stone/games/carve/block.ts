/** The block being carved: how much stone is gone at every point, and what each tool does to it. Plain numbers, no drawing. */
export type Tool = 'point' | 'claw' | 'flat' | 'abrasive'
export const TOOLS: Tool[] = ['point', 'claw', 'flat', 'abrasive']
/** Cells across and down, the block's size, and the deepest cut. Lengths are in block widths. */
export const W = 512, H = 640, TALL = H / W, DEEP = 0.23, CELL = 1 / W
/** With the steady hand on, each tool stops this far above the master's surface, as a carver works down through the tools. */
export const LEAVE: Record<Tool, number> = { point: 0.019, claw: 0.0075, flat: 0.0022, abrasive: 0 }
/** A point of the surface counts as finished within this distance (3 mm on a block 75 cm wide). */
export const NEAR = 0.004

export interface Rect { x0: number; y0: number; x1: number; y1: number }
interface Step { r: Rect; d: Float32Array; f: Uint8Array }
const hash = (n: number) => { let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }

export class Block {
  /** Stone removed, 0 at the face of the block. Row 0 is the foot. */
  d = new Float32Array(W * H)
  /** Finish of the surface: polish, bruising, and whether the old skin is still there. */
  f = new Uint8Array(W * H * 4)
  /** The master's surface in the same measure, when there is one. */
  guide: Float32Array | null = null
  steady = true
  private back = { d: new Float32Array(W * H), f: new Uint8Array(W * H * 4) }
  private touched: Rect | null = null
  private past: Step[] = []
  private n = 1
  constructor() { this.fresh() }
  fresh() {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; this.d[i] = 0.004 + 0.0022 * Math.sin(x * 0.021 + Math.sin(y * 0.017) * 1.6) + 0.0016 * Math.sin(y * 0.034 + x * 0.011) + 0.0009 * hash((x >> 1) + (y >> 1) * 977); this.f[i * 4] = 0; this.f[i * 4 + 1] = 0; this.f[i * 4 + 2] = 255; this.f[i * 4 + 3] = 255 }
    this.back.d.set(this.d); this.back.f.set(this.f); this.past = []; this.touched = null
  }
  get steps() { return this.past.length }
  /** Closes a stroke, so that undo takes it back whole. */
  end() {
    const r = this.touched; this.touched = null; if (!r) return
    const w = r.x1 - r.x0, h = r.y1 - r.y0, d = new Float32Array(w * h), f = new Uint8Array(w * h * 4)
    for (let y = 0; y < h; y++) { const a = (r.y0 + y) * W + r.x0; d.set(this.back.d.subarray(a, a + w), y * w); f.set(this.back.f.subarray(a * 4, (a + w) * 4), y * w * 4); this.back.d.set(this.d.subarray(a, a + w), a); this.back.f.set(this.f.subarray(a * 4, (a + w) * 4), a * 4) }
    this.past.push({ r, d, f }); if (this.past.length > 40) this.past.shift()
  }
  undo(): Rect | null {
    this.end(); const s = this.past.pop(); if (!s) return null
    const { r } = s, w = r.x1 - r.x0
    for (let y = r.y0; y < r.y1; y++) { const a = y * W + r.x0, k = (y - r.y0) * w; for (const t of [this, this.back]) { t.d.set(s.d.subarray(k, k + w), a); t.f.set(s.f.subarray(k * 4, (k + w) * 4), a * 4) } }
    return r
  }
  at(x: number, y: number) { const i = Math.max(0, Math.min(W - 1, Math.round(x))), j = Math.max(0, Math.min(H - 1, Math.round(y))); return this.d[j * W + i] }
  /** One blow or one rub at (cx, cy), in cells, moving along (dx, dy). Returns what changed and how much stone came away. */
  strike(tool: Tool, cx: number, cy: number, r: number, dx: number, dy: number, force = 1): { r: Rect; gone: number } | null {
    const x0 = Math.max(0, Math.floor(cx - r - 1)), x1 = Math.min(W, Math.ceil(cx + r + 2)), y0 = Math.max(0, Math.floor(cy - r - 1)), y1 = Math.min(H, Math.ceil(cy + r + 2)); if (x0 >= x1 || y0 >= y1) return null
    const { d, f, guide } = this, seed = this.n++, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l, turn = hash(seed) * 6.28
    let sum = 0, k = 0, gone = 0, top = 1
    for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) { const q = Math.hypot(x - cx, y - cy) / r; if (q < 1) { const v = d[y * W + x]; sum += v; k++; if (v < top) top = v } }
    if (!k) return null
    const mean = sum / k, bite = r * CELL * force, g = this.steady ? guide : null, leave = LEAVE[tool]
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const ax = x - cx, ay = y - cy, i = y * W + x, q = Math.hypot(ax, ay) / r; if (q >= 1) continue
      const u = (ax * -uy + ay * ux) / r, v = (ax * ux + ay * uy) / r, was = d[i]; let to = was, floor = DEEP, bruise = 0
      if (tool === 'point') { // a furrow with a broken edge: deep in the middle, ragged at the rim
        const an = Math.atan2(ay, ax) + turn, edge = 0.72 + 0.16 * Math.sin(an * 3) + 0.12 * Math.sin(an * 7 + turn * 3), e = Math.abs(u) * 1.35 + Math.abs(v) * 0.5
        if (e < edge) { const s = 1 - e / edge; to = mean + bite * 0.34 * s ** 0.8 + 0.0016 * (hash(i + seed * 7) - 0.5); bruise = 200 * s }
        if (g) floor = g[i] - leave * (0.35 + 0.65 * Math.abs(Math.sin((x * -uy + y * ux) * 0.33))) - 0.001 * hash(i)
      } else if (tool === 'claw') { // five teeth side by side
        const s = 1 - q * q, teeth = Math.abs(((u * 2.5 + 10.5) % 1) - 0.5) * 2; to = Math.max(was, top * 0.35 + mean * 0.65 + bite * 0.115 * s - 0.0042 * teeth); if (q > 0.93) to = was; bruise = 90 * (1 - teeth)
        if (g) floor = g[i] - leave * (0.25 + 0.75 * Math.abs(((((x * -uy + y * ux) / 7) % 1) + 1) % 1 - 0.5) * 2)
      } else if (tool === 'flat') { // takes the ridges down to one level
        const across = Math.abs(u); if (across < 0.86) to = Math.max(was, top * 0.3 + mean * 0.7 + bite * 0.045 * (1 - v * v) - 0.0011 * across * across); bruise = 24
        if (g) floor = g[i] - leave * (0.3 + 0.7 * Math.abs(Math.sin(x * 0.11 + y * 0.05)))
      } else { // only wears down what stands up
        const s = (1 - q * q) * force, a = Math.max(1, Math.round(r * 0.16)), L = d[y * W + Math.max(0, x - a)], R = d[y * W + Math.min(W - 1, x + a)], B = d[Math.max(0, y - a) * W + x], T = d[Math.min(H - 1, y + a) * W + x], near = (L + R + B + T) / 4
        to = was + Math.max(0, near + 0.0004 - was) * 0.55 * s; if (g) { floor = g[i]; if (was < floor) to = Math.max(to, was + Math.min(floor - was, 0.0012) * s) }
        f[i * 4] = Math.min(255, f[i * 4] + 26 * s * (was > 0.014 || f[i * 4 + 2] < 60 ? 1 : 0.4)); f[i * 4 + 1] = f[i * 4 + 1] * (1 - 0.4 * s)
      }
      to = Math.min(to, Math.max(floor, was), DEEP); if (to <= was) continue
      d[i] = to; gone += to - was
      if (tool !== 'abrasive') { f[i * 4] = f[i * 4] * 0.35; f[i * 4 + 1] = Math.max(bruise, f[i * 4 + 1] * 0.6) }
      if (to - this.back.d[i] > 0.0012) f[i * 4 + 2] = 0; else if (tool === 'abrasive') f[i * 4 + 2] = f[i * 4 + 2] * 0.93
    }
    const t = this.touched; this.touched = t ? { x0: Math.min(t.x0, x0), y0: Math.min(t.y0, y0), x1: Math.max(t.x1, x1), y1: Math.max(t.y1, y1) } : { x0, y0, x1, y1 }
    return { r: { x0, y0, x1, y1 }, gone }
  }
  /** Share of the block that has reached the master's surface, and the share cut too deep. */
  likeness() { const { d, guide: g } = this; if (!g) return { there: 0, over: 0 }; let a = 0, o = 0, n = 0; for (let i = 0; i < d.length; i += 3) { const e = d[i] - g[i]; if (Math.abs(e) <= NEAR) a++; else if (e > 0) o++; n++ } return { there: a / n, over: o / n } }
  /** Where the most stone is still to go, looking at a few places: for the apprentice. */
  most(leave: number): [number, number] | null { const g = this.guide; if (!g) return null; let b = leave * 1.25, at: [number, number] | null = null; for (let k = 0; k < 60; k++) { const x = (Math.random() * W) | 0, y = (Math.random() * H) | 0, e = g[y * W + x] - this.d[y * W + x]; if (e > b) { b = e; at = [x, y] } } return at }
}
/** The master's depths (public/games/relief) as a relief that fits the block: foremost point just under the face, the ground at the back, and a frame of the old face left standing round it. */
export function toGuide(px: Uint8ClampedArray, w: number, h: number): Float32Array {
  const src = new Float32Array(w * h), g = new Float32Array(W * H)
  for (let i = 0; i < w * h; i++) { const v = (px[i * 4] * 16 + (px[i * 4 + 1] >> 4)) / 4095; src[i] = v > 0.995 || v < 0.0005 ? 0.2 : 0.014 + 0.17 * v }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = ((x + 0.5) / W) * w - 0.5, v = (1 - (y + 0.5) / H) * h - 0.5, i = Math.max(0, Math.min(w - 2, Math.floor(u))), j = Math.max(0, Math.min(h - 2, Math.floor(v))), a = Math.min(1, Math.max(0, u - i)), b = Math.min(1, Math.max(0, v - j)), k = j * w + i; g[y * W + x] = (src[k] * (1 - a) + src[k + 1] * a) * (1 - b) + (src[k + w] * (1 - a) + src[k + w + 1] * a) * b
    const edge = Math.min(x, W - 1 - x, y, H - 1 - y) / W; if (edge < 0.034) g[y * W + x] = Math.min(g[y * W + x], 0.012 + 0.19 * Math.max(0, (edge - 0.022) / 0.012) ** 2) }
  return g
}
