/** The plan as drawings, from the same outlines the visitor walks in (LAYOUT in world/plan.ts). Units are metres; north is up. */
import { arcOf, placeNames, stepAside, survey, type Box, type Wanted } from './planNames'
import type { Door, Ground, Layout, Room } from '../world/layout'
import { longer } from '../world/layout'
import { outline } from '../world/outline'
import { LAYOUT, MUSEUM, TIERS, ZONES, type ZoneId } from '../world/plan'

export interface Drawn<Z extends string = ZoneId> { id: Z; /** its rooms, and the doors that are drawn with it */ d: string; /** the drawing it is on: 'ground', or a level that lies over other rooms */ sheet: string; /** what its first room takes up */ box: Box; room: Room<Z> }
export const GROUND = 'ground'
/** A level gets a drawing of its own only when it lies over something: the terrace of today does not. */
function sheets<Z extends string>(l: Layout<Z>): Map<string, string> {
  const low = l.rooms.filter((r) => !r.level || r.level === GROUND).map((r) => outline(r.shape)), of = new Map([[GROUND, GROUND]])
  for (const r of l.rooms) if (r.level && r.level !== GROUND && of.get(r.level) !== r.level) {
    const o = outline(r.shape), { x0, x1, z0, z1 } = o.box; let over = false
    for (let i = 1; i < 40 && !over; i++) for (let j = 1; j < 40 && !over; j++) { const x = x0 + ((x1 - x0) * i) / 40, z = z0 + ((z1 - z0) * j) / 40; over = o.holds(x, z) && low.some((q) => q.holds(x, z)) }
    of.set(r.level, over ? r.level : GROUND)
  }
  return of
}
const doorway = (d: Door) => { const s = d.seen || {}; return outline(longer(d.p, d.q, s.w ?? d.w, s.over ?? [0, 0])).d() }
/** Every zone of a plan, in the order of its rooms. A room within another is not drawn unless it says as what. */
export function drawPlan<Z extends string>(l: Layout<Z>): Drawn<Z>[] {
  const of = sheets(l), out: Drawn<Z>[] = [], at = (z: Z, sheet: string) => out.find((q) => q.id === z && q.sheet === sheet)
  for (const r of l.rooms) {
    if (r.within && !r.drawn) continue
    const o = outline(r.drawn ?? r.shape), sheet = of.get(r.level ?? GROUND)!, was = at(r.zone, sheet)
    if (was) was.d += o.d(); else out.push({ id: r.zone, d: o.d(), sheet, box: o.box, room: r })
  }
  for (const d of l.doors) if (d.seen !== false) { const r = l.rooms.find((q) => q.id === (d.seen && d.seen.by === 'a' ? d.a : d.b))!, z = at(r.zone, of.get(r.level ?? GROUND)!); if (z) z.d += doorway(d) }
  return out
}
/** Which drawing a place is on, by the floor it is on: what stands downstairs is not shown among the rooms upstairs, nor the other way round. */
export function sheetFinder(g: Ground): (x: number, z: number, y: number) => string {
  const of = sheets(g.layout), up = g.spaces.filter((s) => s.kind !== 'stair' && s.raised && (of.get(s.level) ?? GROUND) !== GROUND)
  return (x, z, y) => { let sheet = GROUND, at = -Infinity; for (const s of up) if (s.out.holds(x, z)) for (const f of s.floors(x, z)) if (y > f - 1 && y < f + s.h && f > at) { at = f; sheet = of.get(s.level)! } return sheet }
}
const ALL = drawPlan(LAYOUT)
const lowest = (sheet: string) => (sheet === GROUND ? -Infinity : Math.min(...ZONES.filter((z) => ALL.some((r) => r.sheet === sheet && r.id === z.id)).map((z) => z.floor)))
/** The rooms of the drawing everybody sees, and of the one for a level above it. */
export const ROOMS = ALL.filter((r) => r.sheet === GROUND)
export const roomsOver = (sheet: string) => (sheet === GROUND ? [] : ALL.filter((r) => r.sheet === sheet))
/** Every drawing, from the ground up: the ground's first, then each level that lies over it. */
export const FLOORS = [...new Set(ALL.map((r) => r.sheet))].sort((a, b) => lowest(a) - lowest(b))
export const sheetOf = (id: ZoneId) => ALL.find((r) => r.id === id)?.sheet ?? GROUND
export const sheetAt = sheetFinder(MUSEUM)
/** The stepwell's terraces, drawn inside its room. */
export const TERRACES = TIERS.map((t) => outline(t).d()).join('')
/** What the drawing covers: x, z, width, height. It grows with the rooms. */
const edge = (f: (b: Box) => number, by: (...n: number[]) => number) => by(...LAYOUT.rooms.map((r) => f(outline(r.drawn ?? r.shape).box)))
const WEST = Math.floor(edge((b) => b.x0, Math.min) - 7), EAST = Math.ceil(edge((b) => b.x1, Math.max) + 13), NORTH = Math.floor(edge((b) => b.z0, Math.min) - 8), SOUTH = Math.ceil(edge((b) => b.z1, Math.max) + 4)
export const VIEW = `${WEST} ${NORTH} ${EAST - WEST} ${SOUTH - NORTH}`
/** Where a name is written by hand, for rooms with something standing in the middle. The others are placed by planNames.ts. */
const AT: Partial<Record<ZoneId, [number, number]>> = { cleft: [22, 98], court: [0, -28], sanctum: [0, -4], hall: [0, -83], dawn: [44, -90], moon: [-44, -90], cells: [-46, -184], ante: [46, -124], nave: [80, -20], workshop: [58, 36.7], bazaar: [-58, 36.7], stepwell: [0, -154], rim: [21, 49.4] }
/** The names on one drawing. In a round gallery the name follows the wall. */
const wanted = (name: (id: ZoneId) => string, sheet: string): Wanted[] => ZONES.flatMap((z) => { const r = sheet === sheetOf(z.id) ? ALL.find((q) => q.id === z.id && q.sheet === sheet) : undefined /* a storey of a room, such as the ledge over the Descent, does not carry its name again */, at = sheet === sheetOf(z.id) ? AT[z.id] : undefined; return r ? [{ id: z.id, name: name(z.id), at, box: at ? undefined : r.box, arc: at ? undefined : arcOf(r.room.shape) }] : [] })
const FRAME: Box = { x0: WEST, x1: EAST, z0: NORTH, z1: SOUTH }
/** Every room and every drawn doorway of a drawing, each with the zone it belongs to. */
export const wallsOn = (sheet: string) => { const of = sheets(LAYOUT), here = LAYOUT.rooms.filter((r) => (!r.within || r.drawn) && of.get(r.level ?? GROUND) === sheet)
  return [...here.map((r) => ({ id: r.zone, out: outline(r.drawn ?? r.shape) })), ...LAYOUT.doors.flatMap((d) => { const s = d.seen || {}, r = d.seen === false ? undefined : here.find((q) => q.id === (d.seen && d.seen.by === 'a' ? d.a : d.b)); return r ? [{ id: r.zone, out: outline(longer(d.p, d.q, s.w ?? d.w, s.over ?? [0, 0])) }] : [] })] }
const SURVEYS = new Map<string, ReturnType<typeof survey>>()
export const surveyed = (sheet: string) => { if (!SURVEYS.has(sheet)) SURVEYS.set(sheet, survey(FRAME, wallsOn(sheet))); return SURVEYS.get(sheet)! }
/** Where the arrow to the north stands, with the word under it. */
export const ARROW: Box = { x0: WEST + 1, x1: WEST + 25, z0: NORTH + 5, z1: NORTH + 31 }
export const namesOn = (size: number, name: (id: ZoneId) => string, sheet = GROUND) => placeNames(wanted(name, sheet), size, FRAME)
/** The names of the small map: some step aside, and one without a place stays out until the map is opened large. */
export const fewNamesOn = (size: number, name: (id: ZoneId) => string, sheet = GROUND) => stepAside(wanted(name, sheet), size, FRAME, surveyed(sheet), [ARROW])
