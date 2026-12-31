/**
 * Which room's files come next. Every room comes in three steps: all it needs to stand complete (its stone, its light); its works as they look from
 * afar, which show only within SIGHT of the eye; and, after these of all rooms, what only shows from close by (the finest points of the light, the works'
 * near copies). Pure, so that scripts/look/lead.mjs can walk through the plan against a slow line.
 */
import type { ZoneId } from '../world/plan'
import type { Sight } from './sight'

/** Metres from the eye beyond which no work is drawn. */
export const SIGHT = 95
/** Metres within which a work has to stand before a picture may be shown; those from there to SIGHT come in later, out of nothing within FADE milliseconds. */
export const DUE = 45, FADE = 700
/** Whether a work's far copy may be on the graphics chip at all: `rooms` whose works are wanted here, none for all of them. */
export const allowed = (zone: string, metres: number, rooms?: ReadonlySet<string>) => !rooms || (rooms.has(zone) && metres < SIGHT + 25)
/** Whether the picture waits for it. Whatever is waited for must be allowed, or the dark never ends. */
export const due = (zone: string, metres: number, sees: readonly string[], rooms?: ReadonlySet<string>) => metres < DUE && sees.includes(zone) && allowed(zone, metres, rooms)
/** Whether a stand in sight is empty because its work could not be had. It goes by the work alone, also when it was asked for a moment ago: that nothing is waited for any more does not mean that all is there. */
export const bereft = (works: Iterable<{ zone: string; metres: number; here: boolean; lost: boolean }>, sees: readonly string[], rooms?: ReadonlySet<string>) => { for (const w of works) if (!w.here && w.lost && due(w.zone, w.metres, sees, rooms)) return true; return false }
/** Whether somebody who goes to a room waits for a work before they are set down: in that room for all that can be seen, or the figure at the far end of a long one is an empty stand at first. */
export const expected = (zone: string, metres: number, to: string) => metres < (zone === to ? SIGHT : DUE)
/** Metres from the eye beyond which no demonstration, game's table or counter is drawn. */
export const TABLES = 42
/** Those of them that show from a place, so that nobody is set down there before they stand: they came in seconds after the room, and its platforms were empty until then. */
export const laid = <T extends { zone: string; x: number; z: number }>(tables: readonly T[], to: { zone: string; x: number; z: number }, sees: readonly string[]): T[] => tables.filter((s) => { const d = Math.hypot(s.x - to.x, s.z - to.z); return sees.includes(s.zone) && d < TABLES && expected(s.zone, d, to.zone) })
/** What the doors wait for, in the order it is fetched: the room one comes in by; those that show from where one is set down who skips the flight; those the flight looks down on. What shows from the way in only through a hair of a joint follows, while one flies or walks. */
export const entrance = (first: ZoneId, landing: readonly ZoneId[], flight: readonly ZoneId[]): ZoneId[] => [...new Set([first, ...landing, ...flight])]
/** The rooms somebody comes past on a way, those of its first steps first, beyond those in `had`. */
export const pastBy = <T>(way: readonly T[], sees: (at: T) => readonly ZoneId[], had: readonly ZoneId[]): ZoneId[] => [...new Set(way.flatMap(sees))].filter((z) => !had.includes(z))
/** Millions of bytes that still hold the doors for somebody who will not wait: the first room's own; before it is known what those are, what usually comes until then. */
export const FIRSTROOM = 33
export const owed = (own: number | null, had: number) => own ?? Math.max(1, FIRSTROOM - had)
/** Whether a copy of a work may be begun. `here`: its file is on this device. Those whose files are still on their way never hold up those that are here: on a slow line two large ones kept rooms that had been seen before dark for a minute. */
export const begins = (here: boolean, making: number, coming: number, most: number) => (here ? making < most : coming < most)
/** So many milliseconds the works of a room that was looked at stay where they are, for somebody who jumps back. */
export const LATELY = { low: 0, medium: 120000, high: 360000 }
/** The names of a room's first and second step. */
export const stands = (id: ZoneId) => `${id}:`
export const works = (id: ZoneId) => `${id}~`
/** How soon each room will be seen: 0 the visitor's own, 1 what shows from within a few steps, 2 from within a short walk, 3 the rest; what shows only as a crumb comes half a ring later. */
export type Ring = (z: ZoneId) => number
/** By the table worked out from the stone; without one, by the plan's list. */
export function rings(sight: Sight | undefined, x: number, y: number, here: ZoneId, sees: Record<ZoneId, ZoneId[]>): Ring {
  const l = [[8, true], [8, false], [25, true], [25, false]].map(([m, plain]) => sight?.around(x, y, m as number, plain as boolean))
  if (l[1]) return (z) => { const k = l.findIndex((s) => s?.has(z)); return z === here ? 0 : k < 0 ? 3 : 1 + k / 2 }
  return (z) => (z === here ? 0 : sees[here].includes(z) ? 1 : sees[here].some((q) => q !== 'rim' && sees[q].includes(z)) ? 2 : 3)
}
/** The rooms that show from about a place where one arrives; `metres`: how far one may have gone from it. */
export const shown = (sight: Sight | undefined, zone: { id: ZoneId; arrive: readonly number[] }, metres: number, sees: Record<ZoneId, ZoneId[]>): ZoneId[] => { const s = sight?.around(zone.arrive[0], zone.arrive[1], metres); return s ? (Object.keys(sees) as ZoneId[]).filter((z) => z === zone.id || s.has(z)) : sees[zone.id] }
/** The rooms a picture waits for: those that show from about here. More than a crumb: what shows through a hair of a joint is waited for by nobody. Where the table knows nothing, or there is none, the plan's neighbours: everything that is here is drawn all the same, but nobody stands in the dark for the whole museum. `y`: the floor one stands on, or what shows from the tower's top is waited for at its foot. */
export const awaited = (sight: Sight | undefined, x: number, z: number, here: ZoneId, sees: Record<ZoneId, ZoneId[]>, y?: number): ZoneId[] => { const s = sight?.around(x, z, 4, true, y) ?? sight?.around(x, z, 8, true, y) ?? sight?.around(x, z, 4, true) ?? sight?.around(x, z, 8, true); return s ? (Object.keys(sees) as ZoneId[]).filter((q) => q === here || s.has(q)) : sees[here] }
/** Whether somebody at `eye`, looking along `look`, is on the way to a room: one of its doors is near and before them. */
export const bound = (eye: { x: number; z: number }, look: { x: number; z: number }, zone: ZoneId, doors: readonly { a: string; b: string; p: readonly number[]; q: readonly number[] }[], metres = 45) => doors.some((d) => { if (d.a !== zone && d.b !== zone) return false; const at = d.a === zone ? d.q : d.p, x = at[0] - eye.x, z = at[1] - eye.z, m = Math.hypot(x, z), l = Math.hypot(look.x, look.z) || 1; return m < 6 || (m < metres && (x * look.x + z * look.z) / (m * l) > 0.5) })
/** Metres about the arrival within which what shows is there before one may enter, and those from the Court for which the doors wait on a slow line. */
export const OUTSET = 12, ONWARD = 20
/**
 * The smaller, the sooner: by the ring, then by the metres to it. A first or second step comes before every third one; works too far to show wait for the
 * stone of all that may be seen. `left`: millions of bytes a step has still to come. What has much to come is begun sooner than what is as near and light.
 */
export function ahead(id: string, rings: Ring, metres: (z: ZoneId, step: string) => number, left: (step: string) => number = () => 0, place?: ReadonlyMap<string, number>): number {
  const step = id.at(-1)!, early = step === ':' || step === '~', z = (early ? id.slice(0, -1) : id) as ZoneId, m = metres(z, id)
  let ring = rings(z)
  if (step === '~' && m > SIGHT + 30) ring = Math.max(ring, 2.5)
  const l = early && ring > 2 ? place?.get(id) : undefined; if (l !== undefined) return (2.5 + l / 1e4) / 1e3 - 1 // farther off nobody knows where one goes next: the order that serves every jump
  const k = ring && ring + Math.min(9999, Math.max(0, 200 + m - 3 * left(id))) / 1e5; return early ? k / 1e3 - 1 : k
}

/**
 * The first and second steps of all rooms in the order that keeps the longest wait of a jump shortest, wherever it goes: always something for the room that misses most, and of that what others wait for as well.
 * `needs`: what each place needs to be shown whole; `mb`: what a step still weighs.
 */
export function levelled(needs: ReadonlyMap<string, readonly string[]>, mb: (step: string) => number): string[] {
  const w = new Map<string, number>(); for (const l of needs.values()) for (const s of l) if (!w.has(s)) w.set(s, mb(s))
  const out: string[] = [], miss = () => [...needs.values()].map((l) => [l.reduce((n, s) => n + (w.get(s) ?? 0), 0), l] as const)
  for (;;) { const m = miss(), most = Math.max(0, ...m.map(([n]) => n)), left = [...w.keys()]; if (!left.length) return out
    if (most <= 0) return [...out, ...left]
    const worst = m.find(([n]) => n === most)![1], count = (s: string) => m.reduce((n, [k, l]) => n + (k > most * 0.8 && l.includes(s) ? 1 : 0), 0), s = worst.filter((q) => w.has(q)).sort((a, b) => count(b) - count(a) || w.get(b)! - w.get(a)!)[0]; out.push(s); w.delete(s) }
}
/** Milliseconds a jump may stay in the dark for what makes the place finer still, and at the very most. */
export const BLINK = 450, DARK = 1700
/** Milliseconds without a byte after which the visitor is told that the line is gone. */
export const LINE = 20000
/** A room's file without a byte for so many milliseconds is asked for again, and after the second time given up for now, so that nobody waits for it for good; on a line of less than a million bytes a second it may only be waiting its turn, and is given longer. */
export const HANGS = 2, stuck = (speed: number) => (speed >= 1 ? LINE : 45000)
/** Metres walked before the ways are reckoned anew; and how many metres sooner a step is begun for every million of bytes it has still to come, up to so many millions. A room one walks away from is not needed soon:
 * for every metre it lies farther off than it once did, it stands so many metres farther back in the queue, up to so many; and a room's works are begun so many metres before they would show. */
const PACE = 3, SOONER = 2, MOST = 30, AWAY = 3, BACK = 200, WORKS = 20
/** How far one walks from where one is until each room shows (sight.ts), kept for a few steps. */
export class Onward {
  private at: [x: number, z: number, y: number] = [1e9, 1e9, 0]
  private far: ReadonlyMap<string, number> = new Map()
  private least = new Map<string, number>()
  from(sight: Sight | undefined, x: number, z: number, y: number): ReadonlyMap<string, number> {
    if (sight && (Math.hypot(x - this.at[0], z - this.at[1]) > PACE || Math.abs(y - this.at[2]) > 2)) {
      this.at = [x, z, y]; this.far = new Map([...sight.soon(x, z, y)].map(([id, m]) => { const least = Math.min(this.least.get(id) ?? 1e9, m); this.least.set(id, least); return [id, m + Math.min(BACK, AWAY * (m - least))] }))
    }
    return this.far
  }
  /** Another table came. */
  anew() { this.at = [1e9, 1e9, 0]; this.far = new Map(); this.least.clear() }
}
/**
 * The place in the queue of a room's first or second step by how far one walks until it is missed: the soonest missed comes first, wherever one turns, and what is heavy a little sooner. `soon`: of `Onward`;
 * `metres`: from here to its nearest work, which is not missed before it is within DUE; `left`: millions of bytes still to come. These stand before every other step; undefined for what the table cannot tell: that goes by `ahead`.
 */
export function missed(id: string, here: ZoneId, soon: ReadonlyMap<string, number>, metres: (z: ZoneId, step: string) => number, left: (step: string) => number = () => 0): number | undefined {
  const step = id.at(-1)!, z = id.slice(0, -1) as ZoneId; if ((step !== ':' && step !== '~') || !soon.size) return undefined
  const m = z === here ? 0 : soon.get(z); if (m === undefined) return undefined
  return (100 + Math.min(800, (step === ':' ? m : Math.max(m, metres(z, id) - DUE) - WORKS) - SOONER * Math.min(MOST, left(id)))) / 1e6 - 1
}

/** Millions of bytes that come before the first rooms stand, as they were counted: only the bar goes by them. */
export const FIRST = { low: 30, medium: 42, high: 60 }
/** Seconds the doors stay shut for the rooms beyond the first ones, at the very most and on any line, and millions of bytes a second (some 25 Mbit/s) from which they do not wait at all: only whoever runs there at once needs those rooms, and for them the picture is held until the room is whole. */
export const LONGEST = 5, FAST = 2.9
/** Seconds the fastest runner needs from the cleft to where the other rooms begin to show. */
const RUNNING = 12
/** Seconds the doors wait after the first rooms stand. `left`: millions of bytes still to come of the stone, light and works that show from the Court; `speed`: millions a second, 0 where nobody can tell. */
export const held = (left: number, speed: number) => (left <= 0 || speed >= FAST ? 0 : speed <= 0 ? LONGEST : Math.max(0, Math.min(left / speed - RUNNING, LONGEST)))
/** How far the bar goes in a second where the guess was too short, as a share of what is left of it. */
const CREEP = 0.006
/** How far the bar stands: the seconds that have passed as a share of these and of those still to come by what is known now. It never goes back and never stands still. */
export class Bar {
  at = 0
  private last = 0
  step(passed: number, rest: number) { const on = Math.max(0, passed - this.last); this.last = passed; return (this.at = Math.min(0.99, Math.max(passed / Math.max(0.001, passed + rest), this.at + on * CREEP * (1 - this.at)))) }
}
