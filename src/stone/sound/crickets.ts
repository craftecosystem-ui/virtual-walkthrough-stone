/**
 * The crickets of the night. They sit in the cracks of every place with the sky over it: one or two that can be told apart, chirp by chirp (synth.ts), and farther off the many that
 * run together (the recording). Each sings at a pace of its own, now louder and now almost still, so that nothing is heard as a loop; and here and there a single one answers from another side. One that is walked up to falls silent, and in the rain all of them do.
 * At dusk only the first few sing. No Web Audio in here: where they sit, and how loud each is at a moment.
 */
import { C1, CLEFT, cleftHalf, cleftX, groundY, RIM, type Vec3, type ZoneId } from '../world/plan'
import { AIR, hear, roomAt, type RoomId } from './rooms'

export interface Cricket { id: string; at: Vec3; room: ZoneId; /** loudness at one metre */ level: number; /** how fast it sings: no two in one place alike */ rate: number; /** it sings at dusk already */ first: boolean; /** one that is heard by itself, or the many */ loop: 'chirps' | 'crickets' }
const RATE = [0.94, 1.03, 0.985] as const
const sit = (room: ZoneId, level: number, ...spots: Vec3[]): Cricket[] => spots.map((at, k) => ({ id: `cricket-${room}-${k}`, at, room, level, rate: RATE[k % 3], first: k === 0, loop: k === 1 ? 'crickets' : 'chirps' }))
/** In the wall of the Cleft, on one side or the other. */
const crack = (z: number, side: number, up: number): Vec3 => { const x = cleftX(z) + side * cleftHalf(z) * 0.9; return [x, groundY(cleftX(z), z, CLEFT.y0) + up, z] }
/** As loud as each place needs, measured on the finished mix (scripts/sound/mix.mjs): under the wind where it is quiet, and just to be made out beside the falls. */
export const CRICKETS: readonly Cricket[] = [
  ...sit('cleft', 0.42, crack(112, 1, 1.6), crack(88, -1, 3), crack(62, 1, 2.4)),
  ...sit('court', 3.5, [15, 6, C1[1] + 34], [-26, 5, 18], [29, 4, -20]),
  ...sit('rim', 1.05, [RIM.x0 + 1, RIM.y + 0.5, RIM.z1 - 2], [RIM.x1 + 7, RIM.y + 1, RIM.z0 + 6], [RIM.x0 + 9, RIM.y + 1, RIM.z1 + 9]),
  ...sit('stepwell', 11, [18, 2, -121], [-24, 2.5, -124], [36, 4, -146]),
  ...sit('colossus', 0.72, [63, 2, -125], [92, 4, -101]),
  ...sit('dawn', 1, [30, 2, -56], [47, 3, -72], [30, 3, -119]),
  ...sit('moon', 1, [-30, 2, -56], [-47, 3, -72], [-30, 3, -119]),
  ...sit('quarry', 0.6, [60, 2, 33], [56, 3, 5], [80, 3, 38]),
  ...sit('lotus', 0.62, [-88, 2, 36], [-90, 3, 8]),
]
/** How much each hour has of them: at dusk only the first of each place. */
export const singing = (q: Cricket, hour: 'day' | 'gold' | 'night') => (hour === 'night' ? 1 : hour === 'gold' && q.first ? 0.8 : 0)
/** Now louder, now almost still: every one in its own time, seconds on the clock of the visit. From 0.1 to 1. */
export const swell = (k: number, t: number) => 0.55 + 0.27 * Math.sin((t * 6.2832) / (19 + 3.7 * (k % 7)) + k * 2.4) + 0.18 * Math.sin((t * 6.2832) / (47 + 5.3 * (k % 5)) + k * 1.1)
/** What is left of them while a work's story is read or told, or the film plays. */
export const BACK = 0.4
/** So near to a walking visitor, metres, one falls silent; and for how many seconds. */
export const SHY = 6, STILL = 7
/** How much of them a room lets in, besides what its walls and doorways keep out. */
const DEEP: Partial<Record<RoomId, number>> = { sanctum: 0.18, ante: 0.5, cells: 0.4, upper: 0.6, nave: 0.4 }
export const letIn = (room: RoomId) => DEEP[room] ?? 1
/** One heard near by in a place: as strong as those that live there, or 0 where there is no sky. */
export const single = (room: RoomId) => 0.6 * (CRICKETS.find((q) => q.room === room)?.level ?? 0)
/** How loud they are where somebody stands, decibels against one of level 1 at one metre, at the pitch they sing at: their mean, with the walls and doorways between. */
export function cricketsAt(me: Vec3, zone: ZoneId, hour: 'day' | 'gold' | 'night'): number {
  const room = roomAt(zone, me[0], me[2], me[1]); let e = 0
  for (const q of CRICKETS) { const s = singing(q, hour), h = s ? hear(me, room, q.at, q.room) : null; if (h) e += (q.level * s * 0.6 * letIn(room)) ** 2 * 10 ** (-(h.high + 4.34 * AIR[5] * h.dist) / 10) / Math.max(1, h.dist) ** 2 }
  return e ? 10 * Math.log10(e) : -Infinity
}
