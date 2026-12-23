/** Small sums with points, and the unevenness of rock. */

export const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s]
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const len = (a) => Math.hypot(...a)
export const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
export const hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s) }
export const strata = (y) => { const k = Math.floor(y / 1.7), f = y / 1.7 - k, a = hash(k), b = hash(k + 1); return a + (b - a) * Math.min(1, Math.max(0, (f - 0.72) / 0.28)) }
/** Quarry face: horizontal lifts left by the masons, plus slow waviness. */
export const quarry = (amp) => (u, v) => Math.max(0, amp * (0.75 * strata(v) + 0.35 * (0.5 + 0.5 * Math.sin(u * 0.45 + v * 0.23) * Math.sin(v * 0.31 - u * 0.11))))
/** Broken natural rock: buttresses, ledges and clefts. */
export const crag = (amp) => (u, v) => { const r = (x) => 1 - Math.abs(Math.sin(x)); return amp * Math.min(1, v / 14) * (0.42 * r(u * 0.21 + 0.9 * Math.sin(v * 0.11)) + 0.26 * r(u * 0.53 + v * 0.17 + 2) + 0.2 * strata(v * 0.8 + 1.4 * Math.sin(u * 0.16)) + 0.12 * r(v * 0.62 + u * 0.9)) }
