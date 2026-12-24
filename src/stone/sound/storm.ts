/**
 * Rain and storm, place by place: what the drops fall on, where the gutters run, how the gusts lean on it all, and how a thunderclap comes to where one stands: after its flash by as long as
 * sound takes, near ones as a crack and far ones as a roll, and through rock only the low part. No Web Audio in here.
 */
import { C1, COLOSSUS, RING, type Vec3, type ZoneId } from '../world/plan'
import { C, type RoomId } from './rooms'

/** What the engine tells at the moment of a flash (engine/events.ts). away: metres; power: 0 to 1; yaw: radians, 0 north, clockwise. */
export interface Flash { k: 'flash'; away: number; power: number; yaw: number }
export const flashOf = (m: { k: string }): Flash | null => (m.k === 'flash' ? (m as Flash) : null)
/** Seconds from the flash to its thunder. */
export const after = (away: number) => Math.max(0, away) / C

/** Beside the drops on open stone, which every place has as far as it lies under the sky (index.ts, SKY): how much of the rain falls on water, how much on leaves, and how much is heard from within, through the rock and its openings. */
const FALLS: Record<RoomId, readonly [water: number, leaves: number, within: number]> = {
  cleft: [0, 0.5, 0], court: [0.4, 0, 0], ring: [0.08, 0, 0.35], upper: [0.08, 0, 0.35], stepwell: [0.8, 0.1, 0], colossus: [0.12, 0.3, 0], dawn: [0.7, 0.2, 0], moon: [0.7, 0.2, 0], quarry: [0, 0.2, 0], lotus: [0.85, 0.5, 0], rim: [0, 0.2, 0],
  hall: [0, 0, 0.6], nave: [0, 0, 0.55], marble: [0, 0, 0.5], rotunda: [0, 0, 0.5], workshop: [0, 0, 0.6], bazaar: [0, 0, 0.7], frieze: [0, 0, 0.6], star: [0, 0, 0.35], cells: [0, 0, 0.3], ante: [0, 0, 0.2], sanctum: [0, 0, 0.12],
}
export const falls = (room: RoomId) => FALLS[room]

const on = (r: number, az: number): Vec3 => { const a = (az * Math.PI) / 180; return [C1[0] + r * Math.sin(a), 0.5, C1[1] - r * Math.cos(a)] }
/** Where the water of the roofs and terraces comes down the walls in the wet. level: loudness at one metre. */
export interface Gutter { id: string; at: Vec3; room: ZoneId; level: number; rate: number }
const PACE = [1, 0.93, 1.07, 0.97] as const
const run = (room: ZoneId, level: number, ...spots: Vec3[]): Gutter[] => spots.map((at, k) => ({ id: `gutter-${room}-${k}`, at, room, level, rate: PACE[k % 4] }))
export const GUTTERS: readonly Gutter[] = [
  ...run('court', 2, on(RING.r0 - 4.5, 42), on(RING.r0 - 4.5, 138), on(RING.r0 - 4.5, 222), on(RING.r0 - 4.5, 318)),
  ...run('stepwell', 3, [26, 0.5, -126], [-26, 0.5, -126]), ...run('colossus', 1.6, [63, 0.5, COLOSSUS.zc - 10], [90, 0.5, COLOSSUS.zc + 11]),
  ...run('dawn', 1.6, [47, 0.5, -70]), ...run('moon', 1.6, [-47, 0.5, -70]), ...run('quarry', 1.5, [58, 0.5, 8]), ...run('lotus', 1.5, [-90, 0.5, 10]),
]
/** A gutter fills when it has rained a while, and runs on when the rain is over. `now` is how full it is, 0 to 1. */
export const filled = (now: number, rain: number, storm: number, dt: number) => { const to = Math.min(1, rain) * (0.55 + 0.45 * storm); return now + (to - now) * (1 - Math.exp(-dt / (to > now ? 7 : 16))) }

/** How loud the rain is as the gusts drive it, and the wind that drives it: both 1 without a storm. */
export const driven = (storm: number, gust: number) => 1 + storm * (0.1 + 0.45 * gust)
/** Rain fills the ear without shutting it: thunder, steps and falling water have to be heard through it (measured with scripts/sound/storm.mjs). */
export const RAIN = 0.36
/** How far the rain steps back for the ear while a clap is at its loudest: `on` seconds after it has begun. */
export const aside = (on: number, loud: number) => (on < 0 ? 1 : 1 - Math.min(0.6, 0.5 * loud) * Math.exp(-Math.max(0, on - 0.8) / 2.2))
export const blown = (storm: number, gust: number) => 1 + storm * (0.6 + 1.9 * gust)
/** What is left of rain and thunder while a work's story is read, or the film plays. A speaking voice lowers everything besides (duck). */
export const HUSH = 0.55

/** How a clap reaches a room: how much of it, and up to what pitch. Under the sky nothing is held back; through the rock the low part alone, the less the deeper one stands. Between the Cleft's walls it comes back from both sides, and on the Rim nothing stands before it. */
const THROUGH: Partial<Record<RoomId, readonly [gain: number, hertz: number]>> = { ring: [0.74, 1700], upper: [0.8, 2800], hall: [0.6, 460], nave: [0.6, 460], marble: [0.56, 400], rotunda: [0.56, 400], workshop: [0.6, 520], bazaar: [0.62, 560], frieze: [0.58, 460], star: [0.5, 320], cells: [0.85, 420], ante: [0.24, 300], sanctum: [0.62, 270], cleft: [1.25, 16000], rim: [1.2, 16000] }
export const through = (room: RoomId) => THROUGH[room] ?? [1, 16000]
/** How loud a clap is at the ear under the open sky; its own loudest third of a second is always equally strong (synth.ts): a distant one is soft, and never gone. */
export const clap = (away: number, power: number) => 1.65 * (0.55 + 0.45 * Math.min(1, Math.max(0, power))) * Math.min(1, (340 / Math.max(60, away)) ** 0.3)
