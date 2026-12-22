/** The Inlay Table without the drawing: shapes cut from a base point to a tip, repeated round the table, and the patterns to start from. */
export type P = readonly [number, number]
export const SHAPES = ['petal', 'ogee', 'leaf', 'drop', 'round', 'lozenge', 'wedge', 'stem'] as const
export type Shape = (typeof SHAPES)[number]
export const STONES = ['carnelian', 'lapis', 'jade', 'jet', 'pearl', 'malachite', 'honey', 'turquoise', 'white', 'agate'] as const
export type Stone = (typeof STONES)[number]
export const GROUNDS = ['white', 'jet', 'red'] as const
export type Ground = (typeof GROUNDS)[number]
export const BORDERS = ['none', 'line', 'teeth', 'beads'] as const
export type Border = (typeof BORDERS)[number]
export type Turn = 'eight' | 'mirror'
/** One stone cut from `a` to `b`: w is how wide it is for its length, c how it curves. */
export interface Bit { k: Shape; a: P; b: P; s: Stone; w: number; c: number }
export interface Design { turn: Turn; ground: Ground; border: Border; edge: [Stone, Stone]; bits: Bit[] }
export const REACH = 1.0, MOST = 60
export const empty = (turn: Turn = 'eight', ground: Ground = 'white'): Design => ({ turn, ground, border: 'line', edge: ['jet', 'carnelian'], bits: [] })

const N = 22
/** The outline for a length of one along x, y to the left. */
function unit(k: Shape, w: number): P[] {
  const half = (f: (t: number) => number): P[] => { const up: P[] = [], dn: P[] = []; for (let i = 0; i <= N; i++) { const t = i / N, y = f(t) * w * 0.5; up.push([t, y]); if (i && i < N) dn.push([t, -y]) } return [...up, ...dn.reverse()] }
  switch (k) {
    case 'petal': return half((t) => Math.sin(Math.PI * Math.pow(t, 1.35)) ** 0.75 * 1)
    case 'ogee': return half((t) => (t < 0.62 ? Math.sin((Math.PI / 2) * (t / 0.62)) ** 0.8 : (1 + Math.cos(Math.PI * ((t - 0.62) / 0.38))) / 2 * (1 - 0.25 * Math.sin(Math.PI * ((t - 0.62) / 0.38)))))
    case 'leaf': return half((t) => Math.sin(Math.PI * Math.pow(t, 0.85)))
    case 'drop': return half((t) => Math.sqrt(Math.max(0, 1 - ((t - 0.7) / (t > 0.7 ? 0.3 : 0.7)) ** 2)) * (t > 0.7 ? 1 : Math.pow(t / 0.7, 0.7)))
    case 'round': return Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2; return [0.5 + Math.cos(a) * 0.5, Math.sin(a) * 0.5] as P }).reverse()
    case 'lozenge': return [[0, 0], [0.5, w / 2], [1, 0], [0.5, -w / 2]]
    case 'wedge': return [[0, w / 2], [1, 0], [0, -w / 2]]
    case 'stem': return half((t) => 0.35 + 0.65 * (1 - t)).slice()
  }
}
/** The outline of a stone where it lies, counter to the clock or with it. */
export function outline(q: Bit): P[] {
  const dx = q.b[0] - q.a[0], dy = q.b[1] - q.a[1]
  return unit(q.k, q.k === 'stem' ? Math.min(0.2, 0.028 / Math.max(0.05, Math.hypot(dx, dy))) : q.w).map(([x, y]) => { const v = y + q.c * 4 * x * (1 - x) * 0.25; return [q.a[0] + dx * x - dy * v, q.a[1] + dy * x + dx * v] as P })
}
const turned = (q: Bit, a: number): Bit => { const c = Math.cos(a), s = Math.sin(a), f = (p: P): P => [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; return { ...q, a: f(q.a), b: f(q.b) } }
const mirrored = (q: Bit): Bit => ({ ...q, a: [-q.a[0], q.a[1]], b: [-q.b[0], q.b[1]], c: -q.c })
const near = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.012
const same = (a: Bit, b: Bit) => (a.k === 'round' ? near([(a.a[0] + a.b[0]) / 2, (a.a[1] + a.b[1]) / 2], [(b.a[0] + b.b[0]) / 2, (b.a[1] + b.b[1]) / 2]) : near(a.a, b.a) && near(a.b, b.b) && Math.abs(a.c - b.c) < 0.02)
/** A stone and all its fellows round the table. Those that would fall on each other are laid once. */
export function copies(q: Bit, turn: Turn): Bit[] {
  const out: Bit[] = [], add = (c: Bit) => { if (!out.some((o) => same(o, c))) out.push(c) }
  for (let i = 0; i < (turn === 'eight' ? 8 : 1); i++) { add(turned(q, (i * Math.PI) / 4)); add(turned(mirrored(q), (i * Math.PI) / 4)) }
  return out
}
/** Draws a point on to a line of symmetry when it is close, and keeps it on the table. */
export function snap(p: P, turn: Turn, tol = 0.03): P {
  let [x, y] = p; const r = Math.hypot(x, y); if (r < tol * 1.2) return [0, turn === 'eight' ? 0 : y]
  if (turn === 'eight') { const s = Math.PI / 8, a = Math.atan2(y, x), k = Math.round(a / s) * s; if (Math.abs(a - k) * r < tol) { x = Math.cos(k) * r; y = Math.sin(k) * r } } else if (Math.abs(x) < tol) x = 0
  if (r > REACH) { x *= REACH / r; y *= REACH / r } return [x, y]
}
export function inside(p: P, o: P[]): boolean { let c = false; for (let i = 0, j = o.length - 1; i < o.length; j = i++) { const [a, b] = o[i], [d, e] = o[j]; if (b > p[1] !== e > p[1] && p[0] < ((d - a) * (p[1] - b)) / (e - b) + a) c = !c } return c }
/** The topmost stone under a point. */
export function under(d: Design, p: P): number { for (let i = d.bits.length - 1; i >= 0; i--) if (copies(d.bits[i], d.turn).some((c) => inside(p, outline(c)))) return i; return -1 }
/** The border, as stones of its own. */
export function border(d: Design): Bit[] {
  const out: Bit[] = [], [A, B] = d.edge, on = (r: number, a: number): P => [Math.sin(a) * r, Math.cos(a) * r]
  if (d.border === 'teeth') for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; out.push({ k: 'wedge', a: on(1.055, a), b: on(1.165, a), s: i % 2 ? A : B, w: 0.94, c: 0 }) }
  if (d.border === 'beads') for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, h = i % 2 ? 0.032 : 0.095; out.push(i % 2 ? { k: 'round', a: on(1.11 - h, a), b: on(1.11 + h, a), s: B, w: 1, c: 0 } : { k: 'lozenge', a: on(1.11, a - h), b: on(1.11, a + h), s: A, w: 0.48, c: 0 }) }
  return out
}
const at = (r: number, deg: number): P => [Math.sin((deg * Math.PI) / 180) * r, Math.cos((deg * Math.PI) / 180) * r]
const b = (k: Shape, a: P, e: P, s: Stone, w = 0.5, c = 0): Bit => ({ k, a, b: e, s, w, c })
/** Drawn here, after the manner of three traditions. None copies a real table. */
export const STARTS: { v: string; name: string; note: string; d: Design }[] = [
  { v: 'mughal', name: 'Mughal flower', note: 'In the manner of the inlay of Mughal India: flowers on white marble.', d: { turn: 'eight', ground: 'white', border: 'beads', edge: ['lapis', 'carnelian'], bits: [
    b('stem', at(0.3, 22.5), at(0.92, 22.5), 'malachite', 0.1), b('leaf', at(0.42, 22.5), at(0.62, 41), 'jade', 0.42, 0.5), b('leaf', at(0.62, 22.5), at(0.79, 36), 'malachite', 0.4, 0.5), b('ogee', at(0.8, 22.5), at(0.99, 22.5), 'lapis', 0.72), b('drop', at(0.83, 22.5), at(0.94, 22.5), 'turquoise', 0.5),
    b('petal', at(0.1, 0), at(0.56, 0), 'carnelian', 0.6), b('petal', at(0.16, 0), at(0.42, 0), 'agate', 0.42), b('leaf', at(0.13, 22.5), at(0.38, 22.5), 'jade', 0.42), b('drop', at(0.63, 0), at(0.8, 0), 'carnelian', 0.52), b('round', at(0.84, 0), at(0.89, 0), 'honey'), b('round', at(-0.13, 0), at(0.13, 0), 'honey'), b('round', at(-0.06, 0), at(0.06, 0), 'lapis')] } },
  { v: 'florence', name: 'Florentine spray', note: 'In the manner of the Florentine workshops: a spray of flowers on black.', d: { turn: 'mirror', ground: 'jet', border: 'line', edge: ['honey', 'agate'], bits: [
    b('stem', [0, -0.86], [0, 0.32], 'malachite', 0.1), b('stem', [0, -0.62], [0.5, 0.06], 'malachite', 0.1, -0.7), b('stem', [0, -0.42], [0.32, 0.5], 'malachite', 0.1, -0.6), b('stem', [0, -0.7], [0.64, -0.46], 'malachite', 0.1, -0.6),
    b('leaf', [0.03, -0.72], [0.4, -0.86], 'jade', 0.36, 0.5), b('leaf', [0.2, -0.46], [0.56, -0.24], 'malachite', 0.34, -0.5), b('leaf', [0.08, -0.26], [0.3, -0.02], 'jade', 0.4, 0.6), b('leaf', [0.24, 0.12], [0.5, 0.3], 'jade', 0.36, -0.6),
    ...[0, 72, 144, 216, 288].map((g) => { const c: P = [0.56, 0.12], r = ((g + 40) * Math.PI) / 180; return b('petal', c, [c[0] + Math.sin(r) * 0.2, c[1] + Math.cos(r) * 0.2], g % 144 ? 'pearl' : 'white', 0.78) }), b('round', [0.525, 0.12], [0.595, 0.12], 'honey'),
    b('ogee', [0.31, 0.46], [0.4, 0.8], 'lapis', 0.62), b('petal', [0.31, 0.47], [0.52, 0.64], 'turquoise', 0.4, -0.4), b('petal', [0.31, 0.47], [0.2, 0.7], 'turquoise', 0.4, 0.4),
    ...[-62, 62, -31, 31, 0].map((g) => { const c: P = [0, 0.3], r = (g * Math.PI) / 180; return b('petal', c, [c[0] + Math.sin(r) * 0.4, c[1] + Math.cos(r) * (g ? 0.42 : 0.5)], Math.abs(g) === 31 ? 'agate' : 'carnelian', 0.56) }), b('drop', [0, 0.24], [0, 0.46], 'honey', 0.5),
    b('round', [0.62, -0.5], [0.73, -0.42], 'carnelian'), b('round', [0.68, -0.37], [0.77, -0.31], 'carnelian'), b('round', [0.52, -0.44], [0.6, -0.38], 'carnelian')] } },
  { v: 'rome', name: 'Roman floor', note: 'In the manner of Roman floors of cut marble: plain shapes, strong colours.', d: { turn: 'eight', ground: 'red', border: 'teeth', edge: ['white', 'malachite'], bits: [
    b('lozenge', at(0.5, 22.5), at(0.99, 22.5), 'honey', 0.62), b('lozenge', at(0.6, 22.5), at(0.89, 22.5), 'malachite', 0.62), b('wedge', at(0.97, 0), at(0.55, 0), 'white', 0.92), b('wedge', at(0.93, 0), at(0.68, 0), 'jet', 0.86),
    b('lozenge', at(0, 0), at(0.7, 0), 'white', 0.4), b('lozenge', at(0.1, 0), at(0.58, 0), 'malachite', 0.36), b('round', at(-0.2, 0), at(0.2, 0), 'white'), b('round', at(-0.165, 0), at(0.165, 0), 'honey'), b('wedge', at(0.02, 0), at(0.16, 0), 'jet', 0.5)] } },
]
/** What was kept from last time, if it still makes sense. */
export function read(v: unknown): Design | null {
  const d = v as Design, p = (q: unknown) => Array.isArray(q) && q.length === 2 && q.every((n) => Number.isFinite(n) && Math.abs(n) < 1.3)
  if (!d || (d.turn !== 'eight' && d.turn !== 'mirror') || !GROUNDS.includes(d.ground) || !BORDERS.includes(d.border) || !Array.isArray(d.edge) || d.edge.length !== 2 || !d.edge.every((s) => STONES.includes(s)) || !Array.isArray(d.bits) || d.bits.length > MOST) return null
  return d.bits.every((q) => q && SHAPES.includes(q.k) && STONES.includes(q.s) && p(q.a) && p(q.b) && Number.isFinite(q.w) && Number.isFinite(q.c)) ? d : null
}
