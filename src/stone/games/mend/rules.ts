/** Mend without the drawing: when a piece may join, and how pieces are turned at the start. */
export type Level = 'gentle' | 'steady' | 'patient'
export type Quat = [number, number, number, number]
export const STEP = Math.PI / 4
/** How near a piece must be to its place, in heights of the figure, and how well turned (radians), before it clicks in. */
export const CLOSE: Record<Level, number> = { gentle: 0.13, steady: 0.1, patient: 0.075 }
export const ANGLE = 0.42
export const mul = (a: Quat, b: Quat): Quat => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]]
export const about = (axis: 'x' | 'y' | 'z', r: number): Quat => { const s = Math.sin(r / 2), c = Math.cos(r / 2); return [axis === 'x' ? s : 0, axis === 'y' ? s : 0, axis === 'z' ? s : 0, c] }
/** How far a turn is from none, 0 to pi. */
export const away = (q: Quat) => 2 * Math.acos(Math.min(1, Math.abs(q[3])))
/** Turned about the upright on Steady, any way up on Patient; always in eighths of a turn, so the buttons can undo it exactly. */
export function muddle(level: Level, rnd: () => number): Quat {
  if (level === 'gentle') return [0, 0, 0, 1]
  const y = about('y', STEP * (1 + Math.floor(rnd() * 7))); if (level === 'steady') return y
  return mul(about('x', STEP * 2 * (1 + Math.floor(rnd() * 3))), y)
}
/** Pieces that share a broken face: enough points of one lie on the other. `pts` are the broken faces' points where they belong. */
export function neighbours(pts: Float32Array[], cell: number, least = 8): boolean[][] {
  const n = pts.length, cells = new Map<string, Set<number>>(), out = pts.map(() => new Array<boolean>(n).fill(false)), count = pts.map(() => new Array<number>(n).fill(0))
  pts.forEach((p, f) => { for (let i = 0; i < p.length; i += 3) { const k = `${Math.round(p[i] / cell)},${Math.round(p[i + 1] / cell)},${Math.round(p[i + 2] / cell)}`; (cells.get(k) ?? cells.set(k, new Set()).get(k)!).add(f) } })
  for (const s of cells.values()) if (s.size > 1) for (const a of s) for (const b of s) if (a !== b) count[a][b]++
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) out[a][b] = count[a][b] >= least
  return out
}
export type Answer = 'joined' | 'far' | 'turned' | 'nothing'
export const answer = (level: Level, dist: number, turn: number, held: boolean): Answer => (dist > CLOSE[level] ? 'far' : !held ? 'nothing' : turn > ANGLE ? 'turned' : 'joined')
