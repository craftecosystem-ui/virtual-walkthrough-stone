/** The arithmetic of the demonstrations, without three.js or React, so that tests can read it too. */
export const clamp = (x: number, a = 0, b = 1) => (x < a ? a : x > b ? b : x)
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k
/** 0 before a, 1 after b, eased. */
export const ramp = (x: number, a: number, b: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k) }
export const span = (x: number, a: number, b: number) => clamp((x - a) / (b - a))
/** The same between a pair of times, without making anything. */
export const part = (x: number, w: readonly [number, number]) => span(x, w[0], w[1]), ease = (x: number, w: readonly [number, number]) => ramp(x, w[0], w[1])
/** A tool's presence: comes in just before a, leaves just after b, taking `m` each way. */
export const present = (t: number, a: number, b: number, m: number) => ramp(t, a - m, a) * (1 - ramp(t, b, b + m))
export const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s) }
/** A hammer's swing: k runs 0 to 1 between blows and lands at 1. Up slowly, down fast. */
export const swing = (k: number) => (k < 0.12 ? 0.1 * Math.sin((k / 0.12) * Math.PI) : k < 0.7 ? ramp(k, 0.12, 0.7) : 1 - ((k - 0.7) / 0.3) ** 2)


/* ---- the museum shader's seams, where work marks are painted in: see stone() in core.ts */
/** Where bare metal enters the same shader. Without these, gold would show as flat paint. */
export const METAL = ['if(uCubeOn>.5)sp+=', 'haze(col+sp,'] as const
export const SEAM = ['void main(){', 'float ao=vC.r,', 'vec3 p=vW*2.6;'] as const

/* ---- the pierced screen */
export const A = 0.36, TIP = A / Math.sqrt(3), ROW = (A * Math.sqrt(3)) / 2, BAR = 0.027, HX = 1.5 * A, HY = 5 * ROW, EDGE = 0.105, D = 0.042, DRILL_R = 0.017
export type P2 = [number, number]
export interface Cell { c: P2; tile: P2[]; open: P2[]; star: boolean }
const clip = (p: P2[], f: (q: P2) => number) => { const o: P2[] = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length], x = f(a), y = f(b); if (x >= -1e-9) o.push(a); if ((x > 1e-9 && y < -1e-9) || (x < -1e-9 && y > 1e-9)) { const k = x / (x - y); o.push([lerp(a[0], b[0], k), lerp(a[1], b[1], k)]) } }); return o.filter((a, i) => { const b = o[(i + 1) % o.length]; return Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-6 }) }
/** Every edge moved in by d; the corners are where the moved edges meet. */
export const inset = (p: P2[], d: number) => p.map((v, i): P2 => { const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length], e = [v[0] - a[0], v[1] - a[1]], f = [b[0] - v[0], b[1] - v[1]], le = Math.hypot(e[0], e[1]), lf = Math.hypot(f[0], f[1]), n = [-e[1] / le, e[0] / le], m = [-f[1] / lf, f[0] / lf], k = 1 + n[0] * m[0] + n[1] * m[1]; return [v[0] + ((n[0] + m[0]) * d) / k, v[1] + ((n[1] + m[1]) * d) / k] })
/** Where to drill: the point from which every edge can be reached straight, as far from all of them as can be. */
const heart = (p: P2[]): P2 => { const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); let best = -9, c: P2 = [0, 0]; for (let i = 1; i < 32; i++) for (let j = 1; j < 32; j++) { const x = lerp(x0, x1, i / 32), y = lerp(y0, y1, j / 32); let d = 9; p.forEach((a, k) => { const b = p[(k + 1) % p.length]; d = Math.min(d, ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1])) }); if (d > best + 1e-9) { best = d; c = [x, y] } } return c }
/** All openings, in the slab's own plane: x from -HX to HX, y from 0 to HY. */
export function cells(): Cell[] {
  const out: Cell[] = [], add = (p: P2[], star: boolean) => { for (const f of [(q: P2) => HX - q[0], (q: P2) => q[0] + HX, (q: P2) => q[1], (q: P2) => HY - q[1]]) p = clip(p, f); if (p.length < 3) return; let ar = 0; p.forEach((a, i) => { const b = p[(i + 1) % p.length]; ar += a[0] * b[1] - a[1] * b[0] }); if (ar < 0.002) return; const open = inset(p, BAR / 2), c = heart(open); out.push({ c, tile: p, open, star }) }
  const at = (i: number, j: number): P2 => [(i + (j % 2 ? 0.5 : 0)) * A, j * ROW], polar = (c: P2, r: number, a: number): P2 => [c[0] + r * Math.cos((a * Math.PI) / 180), c[1] + r * Math.sin((a * Math.PI) / 180)]
  for (let j = 0; j <= 5; j++) for (let i = -2; i <= 2; i++) { const c = at(i, j); if (Math.abs(c[0]) < HX + 0.01) add([...Array(12)].map((_, k) => (k % 2 ? polar(c, TIP, k * 30) : polar(c, A / 3, k * 30))), true)
    for (const g of [0, 60, 120]) { const m = polar(c, A / 2, g); if (Math.abs(m[0]) > HX + A / 4 || m[1] > HY + 0.01) continue; add([polar(m, A / 6, g), polar(m, TIP / 2, g + 90), polar(m, A / 6, g + 180), polar(m, TIP / 2, g + 270)], false) } }
  return out
}

/* ---- the turned vessel */
/** The finished outside, foot to lip: radius at height. */
const OUT: [number, number][] = [[0, 0.112], [0.012, 0.115], [0.024, 0.108], [0.04, 0.083], [0.055, 0.084], [0.08, 0.13], [0.12, 0.19], [0.17, 0.23], [0.22, 0.246], [0.27, 0.243], [0.32, 0.215], [0.36, 0.165], [0.39, 0.122], [0.415, 0.106], [0.435, 0.112], [0.455, 0.138], [0.47, 0.152], [0.48, 0.154]]
export const H = 0.48, R1 = 0.256, BANDS = [0.335, 0.3, 0.285, 0.135, 0.12], WALL = 0.013
const curve = (P: [number, number][], y: number) => { let i = 0; while (i < P.length - 2 && y > P[i + 1][0]) i++; const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], h = c[0] - b[0], t = clamp((y - b[0]) / h), m0 = ((c[1] - a[1]) / (c[0] - a[0] || 1)) * h, m1 = ((d[1] - b[1]) / (d[0] - b[0] || 1)) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b[1] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * c[1] + (t3 - t2) * m1 }
export const outer = (y: number) => curve(OUT, y)
/** The finished inside: an even wall, a round floor. */
export const inner = (y: number) => { const f = 0.062; return Math.min(outer(y) - WALL, y <= f ? 0 : Math.sqrt(1 - Math.max(0, 1 - (y - f) / 0.06) ** 2) * (outer(Math.max(y, 0.1)) - WALL)) }
