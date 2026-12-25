/**
 * Into which parts of the round one looks: sixteen sectors of 22.5 degrees, a bit each, the first centred on north (−z), then sunwise. The table of rooms (sight.ts) says of each place which rooms show in each of them.
 * Whatever is unsure counts as looked into.
 */
export const SECTORS = 16, ALL = (1 << SECTORS) - 1
const TURN = 2 * Math.PI, WIDE = TURN / SECTORS, HAIR = 1e-4
/** The sectors from one heading to another, the short way round. */
function between(a: number, b: number) {
  let d = (b - a) % TURN; if (d > Math.PI) d -= TURN; if (d < -Math.PI) d += TURN
  if (Math.abs(d) > Math.PI - 0.01) return ALL // half a round: either way
  const from = Math.min(a, a + d) - HAIR, to = Math.max(a, a + d) + HAIR; let bits = 0
  for (let k = Math.floor(from / WIDE + 0.5); k <= Math.floor(to / WIDE + 0.5); k++) bits |= 1 << (((k % SECTORS) + SECTORS) % SECTORS)
  return bits
}
const heading = (x: number, z: number) => Math.atan2(x, -z)
/** The same and so many sectors more on each side. */
export function wider(bits: number, by = 1) { for (let k = 0; k < by; k++) bits |= ((bits << 1) | (bits >>> (SECTORS - 1)) | (bits >>> 1) | (bits << (SECTORS - 1))) & ALL; return bits & ALL }

/** The sectors that a picture touches at any height of it: from its lens and where it stands (three's `projectionMatrix.elements` and `matrixWorld.elements`). With straight up or straight down in the picture, or nearly, all of them. */
export function looksInto(P: ArrayLike<number>, M: ArrayLike<number>): number {
  const dir = (x: number, y: number) => { const a = (x + P[8]!) / P[0]!, b = (y + P[9]!) / P[5]!; return [0, 1, 2].map((k) => M[k]! * a + M[4 + k]! * b - M[8 + k]!) as [number, number, number] }
  for (const up of [1, -1]) { // where the pole itself stands in the picture, with a margin of a tenth of it
    const x = up * M[1]!, y = up * M[5]!, z = up * M[9]!; if (z >= -1e-3) continue
    if (Math.abs((P[0]! * x) / -z - P[8]!) < 1.1 && Math.abs((P[5]! * y) / -z - P[9]!) < 1.1) return ALL
  }
  // no pole within, so the headings of the whole picture are those of its rim; each side of the rim is straight, and turns one way only
  const rim = [dir(-1, -1), dir(1, -1), dir(1, 1), dir(-1, 1)]; let bits = 0
  for (let k = 0; k < 4; k++) { const p = rim[k]!, q = rim[(k + 1) % 4]!; if (Math.hypot(p[0], p[2]) < 1e-6 || Math.hypot(q[0], q[2]) < 1e-6) return ALL; bits |= between(heading(p[0], p[2]), heading(q[0], q[2])) }
  return bits
}
/** The sectors in which something lies that fills no more than this box, seen from here; from within or over it, all of them. */
export function liesIn(x: number, z: number, x0: number, z0: number, x1: number, z1: number): number {
  if (x > x0 - 0.05 && x < x1 + 0.05 && z > z0 - 0.05 && z < z1 + 0.05) return ALL
  const c = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([a, b]) => heading(a! - x, b! - z)); let bits = 0
  for (let k = 0; k < 4; k++) bits |= between(c[k]!, c[(k + 1) % 4]!)
  return bits
}
