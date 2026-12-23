/**
 * How the museum answered before its plan was written as rooms with outlines (stage 2 of docs/ARCHITECTURE.md): the five functions as they
 * stood on 23 December 2026, word for word, over the same numbers. stone-levels.test.ts holds the new ones against them. Goes when stage 3 moves the rooms.
 */
import { BLOCKS, CLEFT, CLOISTER, COLOSSUS, COURT, COURT_FALLS, FRIEZE, HALL, MARBLE, MONO, NAVE, NAVE_COLS, PILLARS, RIM, SIDE, STAR, STATIONS, STUPA, WELL, WELL_STAIR, cleftHalf, cleftX, mountainY, type Pool, type ZoneId } from '../../src/stone/world/plan'

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const onRim = (x: number, z: number) => x > RIM.x0 - 0.5 && x < RIM.x1 + 0.5 && z > RIM.z0 - 0.5 && z < RIM.z1 + 0.5

export function groundY(x: number, z: number): number {
  if (onRim(x, z)) return RIM.y
  if (z > CLEFT.z1) return CLEFT.y0 * smooth(CLEFT.z1 + 4, CLEFT.z0 - 6, z)
  if (Math.abs(x) <= WELL.stair + 0.1 && z < WELL_STAIR.z0 && z > WELL.zc - WELL.pit) return -WELL_STAIR.drop * Math.min(1, (WELL_STAIR.z0 - z) / (WELL_STAIR.z0 - WELL_STAIR.z1))
  return 0
}

type Rect = [number, number, number, number] // x0, z0, x1, z1
const R = (x0: number, z0: number, x1: number, z1: number): Rect => [Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]
const M = MONO
const PAD = 0.45

const FLOORS: Rect[] = [
  R(-COURT.x, -COURT.z, COURT.x, COURT.z),
  R(-HALL.x, HALL.z0, HALL.x, HALL.z1),
  R(-5, -COURT.z + 1, 5, HALL.z0 - 1), // court -> hall
  R(-3, HALL.z1 + 1, 3, WELL.zc + WELL.half - 1), // hall -> descent
  R(COURT.x - 1, NAVE.zc - 2, NAVE.x0 + 1, NAVE.zc + 2),
  R(NAVE.x0, NAVE.zc - NAVE.half, NAVE.x1, NAVE.zc + NAVE.half),
  R(-COURT.x + 1, MARBLE.zc - 3, MARBLE.x0 - 1, MARBLE.zc + 3),
  R(MARBLE.x0, MARBLE.zc - MARBLE.half, MARBLE.x1 - 1, MARBLE.zc + MARBLE.half),
  ...[-1, 1].flatMap((s) => [R(s * (COURT.x - 1), SIDE.zc - SIDE.door, s * (SIDE.x0 + 1), SIDE.zc + SIDE.door), R(s * SIDE.x0, SIDE.zc - SIDE.half, s * SIDE.x1, SIDE.zc + SIDE.half)]),
  R(-WELL.half, WELL.zc - WELL.half, WELL.half, WELL.zc + WELL.half),
  R(RIM.x0, RIM.z0, RIM.x1, RIM.z1),
  R(FRIEZE.x0, FRIEZE.zc - FRIEZE.half, FRIEZE.x1, FRIEZE.zc + FRIEZE.half),
  R(COLOSSUS.x0, COLOSSUS.zc - COLOSSUS.half, COLOSSUS.x1, COLOSSUS.zc + COLOSSUS.half),
]
const LATER: Rect[] = [
  R(WELL.half - 1, FRIEZE.zc - FRIEZE.door, FRIEZE.x0 + 1, FRIEZE.zc + FRIEZE.door),
  R(FRIEZE.x1 - 1, FRIEZE.zc - FRIEZE.gate, COLOSSUS.x0 + 1, FRIEZE.zc + FRIEZE.gate),
  R(-WELL.half + 1, STAR.zc - STAR.door, STAR.x + STAR.r - 1.2, STAR.zc + STAR.door),
]
FLOORS.push(...LATER)
const rectIn = (r: Rect, x: number, z: number, p: number) => x > r[0] + p && x < r[2] - p && z > r[1] + p && z < r[3] - p

const inOpenPassage = (r: Rect) => (x: number, z: number) => rectIn(r, x, z, 0)
const passages = [FLOORS[2], FLOORS[3], FLOORS[4], FLOORS[6], FLOORS[8], FLOORS[10], ...LATER].map(inOpenPassage)

export function walkable(x: number, z: number, obstacles: { x: number; z: number; r: number }[] = []): boolean {
  let ok = false
  if (z > CLEFT.z1 - 1.5 && z < CLEFT.z0 - 3) ok = Math.abs(x - cleftX(z)) < cleftHalf(z) - PAD
  if (!ok) ok = FLOORS.some((r) => rectIn(r, x, z, PAD)) || passages.some((f) => f(x, z) && FLOORS.some((r) => rectIn(r, x, z, 0)))
  if (!ok) ok = Math.hypot(x - MARBLE.domeX, z - MARBLE.zc) < MARBLE.domeR - PAD
  if (!ok) ok = Math.hypot(x - STAR.x, z - STAR.zc) < STAR.r - PAD
  if (!ok) return false
  if (x > COLOSSUS.base - PAD && Math.abs(z - COLOSSUS.zc) < COLOSSUS.baseHalf + PAD) return false
  for (const f of COURT_FALLS) if (Math.hypot(x - f.x, z - f.z) < f.r + 0.25 + PAD) return false
  if (onRim(x, z) && Math.hypot(x - (RIM.x1 - 4), z - (RIM.z1 - 4)) < 0.4) return false
  const dx = Math.abs(x), dz = Math.abs(z - M.z)
  // the monolith, its moat, the bridge and the cella
  if (dx < M.moatOut + PAD && dz < M.moatOut + PAD) {
    const bridge = dx < M.bridge - PAD && z > M.z
    const door = dx < M.doorW - 0.25 && z > M.z && z < M.z + M.half + 2
    const cella = dx < M.cella - PAD && dz < M.cella - PAD
    const apron = dx < M.moatIn - 0.3 && dz < M.moatIn - 0.3 && (dx > M.half + PAD || dz > M.half + PAD)
    if (!((bridge && z > M.z + M.half + PAD) || door || cella || apron)) return false
  }
  // the pit: only the main flight goes down
  const px = Math.abs(x), pz = Math.abs(z - WELL.zc)
  if (px < WELL.pit + PAD && pz < WELL.pit + PAD) {
    if (!(px < WELL.stair - 0.3 && z > WELL_STAIR.z1 + 0.5)) return false
  }
  // the great fall's basin on the terrace, and the piers of its ledge; the passage behind stays open
  if (z < WELL.zc - 23 && px < 10.6 + PAD && z > WELL.zc - WELL.half + 3.9 && !(px > 6.6 + PAD && px < 8.6 - PAD)) return false
  if (z < HALL.z0 && z > HALL.z1) for (const [a, b] of PILLARS) if (Math.abs(x - a) < 1.05 + PAD * 0.7 && Math.abs(z - b) < 1.05 + PAD * 0.7) return false
  if (x > NAVE.x0 && z > -14 && z < 6) {
    for (const [a, b] of NAVE_COLS) if (Math.hypot(x - a, z - b) < 0.62 + PAD * 0.7) return false
    if (Math.hypot(x - STUPA.x, z - STUPA.z) < STUPA.r + 0.5) return false
  }
  if (Math.abs(x) > COURT.x - 6.5 && Math.abs(x) < COURT.x) for (const [a, b] of CLOISTER) if (Math.abs(x - a) < 0.75 + PAD && Math.abs(z - b) < 0.75 + PAD) return false
  for (const b of BLOCKS) if (Math.hypot(x - b[0], z - b[1]) < Math.max(b[2], b[3]) + 0.45) return false
  for (const s of STATIONS) if (Math.hypot(x - s.x, z - s.z) < s.r + 0.3) return false
  for (const o of obstacles) if (Math.hypot(x - o.x, z - o.z) < o.r + 0.3) return false
  return true
}

export function zoneAt(x: number, z: number): ZoneId {
  if (onRim(x, z)) return 'rim'
  if (z > CLEFT.z1) return 'cleft'
  if (z < HALL.z1 - 1) return x > WELL.half + 1 ? (x > COLOSSUS.x0 - 1.5 ? 'colossus' : 'frieze') : x < -WELL.half - 1 ? 'star' : 'stepwell'
  if (z < -COURT.z - 1 && Math.abs(x) < HALL.x + 1) return 'hall'
  if (x > COURT.x + 1) return z > 7 ? 'workshop' : 'nave'
  if (x < -COURT.x - 1) return z > 7 ? 'bazaar' : 'marble'
  if (Math.abs(x) < M.cella + 0.2 && Math.abs(z - M.z) < M.half) return 'sanctum'
  return 'court'
}

type Old = Omit<Pool, 'shape'>
export const POOLS: Old[] = [
  { id: 'moat', y: MONO.water, bed: MONO.bed, x: 0, z: MONO.z, half: MONO.moatOut, inside: (x, z) => { const m = Math.max(Math.abs(x), Math.abs(z - MONO.z)); return m < MONO.moatOut && m > MONO.moatIn && !(Math.abs(x) < MONO.bridge && z > MONO.z) } },
  { id: 'pool', y: WELL.water, bed: WELL.bed, x: 0, z: WELL.zc, half: WELL.pit - (WELL.tiers - 1) * WELL.inset, inside: (x, z) => Math.max(Math.abs(x), Math.abs(z - WELL.zc)) < WELL.pit - (WELL.tiers - 1) * WELL.inset },
  ...COURT_FALLS.map((f, i) => ({ id: i ? 'bowl-e' : 'bowl-w', y: 0.6, bed: 0.22, x: f.x, z: f.z, half: f.r, inside: (x: number, z: number) => Math.hypot(x - f.x, z - f.z) < f.r - 0.12 }) as Old),
]
export const poolAt = (x: number, z: number): Old | null => { for (const p of POOLS) if (p.inside(x, z)) return p; return null }

export function zoneIn(x: number, y: number, z: number): ZoneId {
  const flat = zoneAt(x, z); if (y < 8 || flat === 'rim') return flat === 'rim' && y < RIM.y - 2 ? (z > CLEFT.z1 ? 'cleft' : 'court') : flat
  if (flat === 'cleft' && Math.abs(x - cleftX(z)) < cleftHalf(z) + 1 && y < mountainY(x, z) - 1.5) return 'cleft'
  if (z > CLEFT.z0 - 4 && flat === 'cleft') return 'cleft'
  if (Math.abs(x) < COURT.x && Math.abs(z) < COURT.z) return y < COURT.wall - 1 ? flat : 'rim'
  if (Math.abs(x) < WELL.half && Math.abs(z - WELL.zc) < WELL.half) return y < WELL.wall - 1 ? 'stepwell' : 'rim'
  if (flat === 'colossus' && x > COLOSSUS.x0 && x < COLOSSUS.x1 && Math.abs(z - COLOSSUS.zc) < COLOSSUS.half) return y < mountainY(x, z) - 1 ? 'colossus' : 'rim'
  return y > mountainY(x, z) - 1.5 ? 'rim' : flat
}
