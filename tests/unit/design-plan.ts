/** The approved plan (scripts/architecture/design.mjs) written in the museum's own types: stars, rings, sectors, turned doors, stairs, four levels. The museum does not use it yet. */
// @ts-expect-error a plain script, without types
import * as Script from '../../scripts/architecture/design.mjs'
import type { Door, Layout, Room, Solid, Stair } from '../../src/stone/world/layout'
import type { Stood } from '../../src/stone/world/layout-check'
import { standUnder } from '../../src/stone/content/fit'
import { bundledContent } from '../../src/stone/content/seed'
import { rounds } from '../../src/stone/world/stand'
import { placesOf } from '../../src/stone/world/twins'
import { azimuth, block, box, disc, polar, type Pt, type Shape } from '../../src/stone/world/outline'
import * as P from '../../scripts/architecture/plan-before'

interface Void { id: string; was?: string; poly: Pt[]; h?: number }
interface Way { a: string; b: string; p: Pt; q: Pt; w: number; h: number }
interface Turn { id: string; c: Pt; r: number; y0: number; y1: number; to: [string, string] }
type Spot = { id: string; x: number; z: number; r: number; zone: string; y?: number; yaw?: number }
interface Design {
  C1: Pt; C2: Pt; CH: Pt; COURT: { R: number; turns: number }; MOAT: { in: number; out: number }; RING: { r0: number; r1: number; h: number; up: number; uh: number }; HALL: { r: number; h: number; crown: number }; WELL: { R: number; r1: number; run: number }
  MARBLE: { r0: number; r1: number; a0: number; a1: number; h: number }; DOME: { c: Pt; r: number }; STAR: { c: Pt; r: number }; COL: { base: number; zc: number; back: number }; BRIDGE: { w: number; y0: number; y1: number; ledge: number }; FALL: { z: number; half: number }; STUPA: { x: number; z: number; r: number }
  VOIDS: Void[]; DOORS: Way[]; STAIRS: Turn[]; COURT_FALLS: Pt[]; PILLARS: Pt[]; NAVE_COLS: Pt[]; WELL_COLS: Pt[]; PLACES: Spot[]; STATIONS: Spot[]; MORE: Spot[]
}
export const D = Script as unknown as Design
const { C1, C2 } = D, M = P.MONO, ring = { k: 'ring', c: C1, r0: D.RING.r0, r1: D.RING.r1 } as const
/** The voids that are a plain figure are written as one; the others keep the points they were drawn with. */
const FIGURE: Record<string, Shape> = {
  cleft: { k: 'cut', z0: 47, z1: P.CLEFT.z0, mid: P.cleftX, half: P.cleftHalf }, court: { k: 'star', c: C1, r: D.COURT.R, turns: D.COURT.turns }, ring, hall: { k: 'circle', c: D.CH, r: D.HALL.r },
  marble: { k: 'sector', c: C1, r0: D.MARBLE.r0, r1: D.MARBLE.r1, a0: D.MARBLE.a0, a1: D.MARBLE.a1 }, dome: { k: 'circle', ...D.DOME }, stepwell: { k: 'circle', c: C2, r: D.WELL.r1 }, star: { k: 'circle', ...D.STAR },
}
const zone = (id: string) => (id.startsWith('cell') ? 'cell' : D.VOIDS.find((v) => v.id === id)!.was ?? id), top = C2[1] + D.WELL.R, foot = top - D.WELL.run
const rooms: Room[] = [
  ...D.VOIDS.map((v): Room => ({ id: v.id, zone: zone(v.id), shape: FIGURE[v.id] ?? { k: 'poly', p: v.poly }, h: v.id === 'hall' ? D.HALL.crown : v.h, y: v.id === 'cleft' ? P.LAYOUT.rooms[0].y : 0 })),
  { id: 'sanctum', zone: 'sanctum', within: 'court', shape: block(C1[0], C1[1], M.cella), h: M.cellaH },
  { id: 'bridge', zone: 'court', within: 'court', shape: box(-M.bridge, C1[1] + M.half, M.bridge, C1[1] + D.MOAT.out + 1.5) },
  { id: 'flight', zone: 'stepwell', within: 'stepwell', shape: box(-P.WELL.stair, foot + 0.2, P.WELL.stair, top + 2), pad: 0.3, y: (_, z) => -P.WELL_STAIR.drop * Math.min(1, Math.max(0, (top - z) / D.WELL.run)) },
  { id: 'upper', zone: 'upper', level: 'upper', shape: ring, y: D.RING.up, h: D.RING.uh },
  { id: 'terrace', zone: 'upper', level: 'upper', within: 'court', shape: { k: 'frame', c: C1, r0: M.half, r1: D.BRIDGE.ledge }, y: D.BRIDGE.y1, pad: 0.3 },
  { id: 'ledge', zone: 'stepwell', level: 'ledge', within: 'stepwell', shape: box(-9, D.FALL.z, 9, D.FALL.z + P.FALL.ledge), y: P.FALL.ledgeY },
  { id: 'rim', zone: 'rim', level: 'rim', shape: box(P.RIM.x0, P.RIM.z0, P.RIM.x1, P.RIM.z1), y: P.RIM.y },
]
const doors: Door[] = [
  ...D.DOORS.map((d): Door => ({ ...d, pad: 0.35 })),
  { a: 'court', b: 'sanctum', p: [0, C1[1] + M.half], q: [0, C1[1] + M.cella], w: 2 * (M.doorW - 0.25), h: M.doorH, over: [2, 1] },
  // the bridge in the air falls a little towards the tower
  { a: 'upper', b: 'terrace', p: [0, C1[1] - D.RING.r0], q: [0, C1[1] - D.BRIDGE.ledge], w: D.BRIDGE.w, y: [D.BRIDGE.y0, D.BRIDGE.y1], pad: 0.35 },
]
/** Which way one enters and leaves each stair. */
const ENDS = (s: Turn): [number, number] => { const to = (p: Pt) => azimuth(s.c, p), away = azimuth(C1, s.c); return s.id.startsWith('up') ? [away, away] : s.id.startsWith('rim') ? [to(C1), to([21, 50])] : s.id === 'tower' ? [180, 0] : [to(C2), to([6, D.FALL.z + 1.6])] }
const stairs: Stair[] = D.STAIRS.map((s) => { const [f, h] = ENDS(s); return { id: s.id, a: s.to[0], b: s.to[1], c: s.c, r: s.r, y0: s.y0, y1: s.y1, foot: f, head: h } })
const post = (l: Pt[], r: number, where: string): Solid[] => l.map(([x, z]) => ({ in: where, shape: disc(x, z, r), gap: 0.35 }))
const solids: Solid[] = [
  { in: 'court', shape: { k: 'star', c: C1, r: D.MOAT.out, turns: 2 }, gap: 0.45, but: [[{ k: 'star', c: C1, r: D.MOAT.in, turns: 2 }, 0.3]] }, { in: 'court', shape: block(C1[0], C1[1], M.half), gap: 0.45 },
  { in: 'stepwell', shape: { k: 'star', c: C2, r: D.WELL.R, turns: 2 }, gap: 0.45 }, { in: 'colossus', shape: box(D.COL.base, D.COL.zc - 6.6, D.COL.back, D.COL.zc + 6.6), gap: 0.45 },
  ...post(D.COURT_FALLS, 2, 'court'), ...post(D.PILLARS, 1.05, 'hall'), ...post(D.NAVE_COLS, 0.62, 'nave'), ...post([[D.STUPA.x, D.STUPA.z]], D.STUPA.r, 'nave'), ...post(D.WELL_COLS, 0.6, 'stepwell'),
]
export const DESIGN: Layout = { rooms, doors, stairs, solids, meets: [['bridge', 'court'], ['flight', 'stepwell'], ['marble', 'dome']] }
/** What stands in each place today, on the stand it has today, turned as the new plan turns it. */
const shown = bundledContent().pieces, on = new Map(shown.flatMap((p) => placesOf(p, shown).map((s) => [s.id, standUnder(p, s)] as const)))
export const STANDS: Stood[] = [...D.PLACES, ...D.STATIONS, ...D.MORE].map((s) => ({ id: s.id, x: s.x, z: s.z, r: s.r, rounds: on.has(s.id) ? rounds({ ...s, yaw: s.yaw ?? 0 }, on.get(s.id)!, Infinity) : undefined, zone: s.id.startsWith('cloister') ? 'ring' : s.zone, y: s.zone === 'upper' ? D.RING.up : s.zone === 'rim' ? P.RIM.y : 0 }))
export const ENTRANCE = (([x, z]) => ({ x, y: P.MEANT.groundY(x, z), z }))(P.ZONES[0].arrive)
export const onC1 = (r: number, az: number) => polar(C1, r, az)
