/** Works that stand back to back on one block. */
interface Stands { x: number; z: number; y: number; /** which way it faces, degrees: 0 north, 90 east */ yaw: number }
const FACE = (s: Stands, x: number, z: number) => (x - s.x) * Math.sin((s.yaw * Math.PI) / 180) - (z - s.z) * Math.cos((s.yaw * Math.PI) / 180)
/** Two works closer than this, facing away from one another, share a block. */
export const BLOCK = 1.3
/** Whether the eye at x, z is at the back of `s` while another work of the same block turns its face to it: then that one is what one looks at. */
export const turnedAway = (s: Stands, all: Iterable<Stands>, x: number, z: number) => {
  if (FACE(s, x, z) >= 0) return false
  for (const o of all) if (o !== s && Math.abs(o.y - s.y) < 1.5 && Math.hypot(o.x - s.x, o.z - s.z) < BLOCK && Math.cos(((o.yaw - s.yaw) * Math.PI) / 180) < -0.8 && FACE(o, x, z) > 0) return true
  return false
}
