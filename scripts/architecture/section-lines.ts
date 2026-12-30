/** Where the side views of the museum are cut: read by live-sections.ts, which draws them, and by live.ts, which marks them on the floor plan. All places are the plan's own. */
import { outline, polar, type Pt } from '../../src/stone/world/outline'
import * as P from '../../src/stone/world/plan'
import type { Leg } from './section-stone'

const N: Pt = [0, -1], WEST: Pt = [-1, 0], EDGE = 122
/** Cuts from west to east, looking north: from one x to the next at one z. */
const across = (...l: (readonly [to: number, z: number])[]): Leg[] => l.map(([to, z], i) => ({ h0: i ? l[i - 1]![0] : -EDGE, h1: to, at: (h) => [h, z], d: N }))
const cell = polar(P.C2, (P.CELL.r0 + P.CELL.r1) / 2, P.CELLS[0]!)
export const CUTS: Record<'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G', { legs: Leg[] }> = {
  /** Along the axis; in the Cleft along its winding middle. */
  A: { legs: [{ h0: -139, h1: 214, at: (h) => [-h > P.CLEFT.end ? P.cleftX(Math.min(-h, P.CLEFT.z0)) * Math.min(1, (-h - P.CLEFT.end) / 4) : 0, -h], d: WEST }] },
  B: { legs: across([(P.RING.r1 + P.NAVE.x0) / 2, P.C1[1]], [EDGE, P.NAVE.zc]) },
  C: { legs: across([-P.WELL.r1 + 1, cell[1]], [(P.FRIEZE.r1 + P.COLOSSUS.x0) / 2, P.C2[1]], [EDGE, P.COLOSSUS.zc]) },
  D: { legs: across([EDGE, P.CH[1]]) },
  E: { legs: across([37, P.STAR.zc], [EDGE, P.ANTE.c[1]]) },
  /** Along the middle of the Ambulatory's southern side, under the Rim. */
  F: { legs: across([EDGE, P.C1[1] + (P.RING.r0 + P.RING.r1) / 2]) },
  G: { legs: across([EDGE, P.LOTUS.c[1]]) },
}
/** From where to where an open room reaches along a cut, measured on its outline. */
export const reach = (id: string, z: number): [number, number] => { const o = outline(P.LAYOUT.rooms.find((r) => r.id === id)!.shape); let a = Infinity, b = -Infinity; for (let x = o.box.x0; x <= o.box.x1; x += 0.05) if (o.holds(x, z)) { a = Math.min(a, x); b = Math.max(b, x) } return [Math.round(a * 10) / 10, Math.round(b * 10) / 10] }
