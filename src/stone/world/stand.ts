/** How large the stand under a work is, and the floor it takes. Pure maths, so the picture, the visitor's body and the tests agree. */

/** The patch a work rests on, in its stand's own frame: the middle and half the size, along the stand and across it. */
export type Foot = [x: number, z: number, along: number, across: number]
type Place = { x: number; z: number; yaw: number; r: number }

/** Room left on a stand past the foot of a long work. */
const RIM = 0.1

/** Half the length and half the depth of a stand's top. It is square, unless the work would hang over its ends: then it is as long as the work and no deeper than it must be. */
export function standOf(s: Place, radius: number, foot: Foot | null): { along: number; across: number } {
  const side = Math.max(s.r, Math.min(radius * 1.12, s.r * 1.9)) / 1.09, long = foot ? Math.abs(foot[0]) + foot[2] + RIM : 0
  if (long <= side) return { along: side, across: side }
  return { along: long, across: Math.max(s.r / 1.09, Math.min(side, Math.abs(foot![1]) + foot![3] + RIM * 2)) }
}

/** The floor nobody can stand on: one circle under a square stand, a row of them under a long one. */
export function rounds(s: Place, { along, across }: { along: number; across: number }): { x: number; z: number; r: number }[] {
  const r = across * 1.09 * 1.15, reach = along - across; if (reach <= 0.01) return [{ x: s.x, z: s.z, r }]
  const n = Math.ceil(reach / (across * 0.6)), th = Math.PI - (s.yaw * Math.PI) / 180, c = Math.cos(th), sn = Math.sin(th)
  return Array.from({ length: 2 * n + 1 }, (_, i) => { const x = ((i - n) / n) * reach; return { x: s.x + x * c, z: s.z - x * sn, r } })
}
