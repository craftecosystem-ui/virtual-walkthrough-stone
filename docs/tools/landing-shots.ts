/**
 * Where the landing page's pictures are taken from. The rooms' come from the plan and from photo mode's own views (frames.ts), so that a room that moves
 * takes its camera along; tests/unit/landing-shots.test.ts looks that every one stands on a floor of its own room.
 */
import { arrival, type Pose } from '../../src/stone/world/before'
import { FRAMES } from '../../src/stone/world/frames'
import { EYE, ZONES, type ZoneId } from '../../src/stone/world/plan'

export type Spot = [number, number, number]
export interface Shot { name: string; hour: 'day' | 'gold' | 'night'; eye: Spot; look: Spot; /** the camera's upright angle; the walk's own if not said */ lens?: number; air?: 'rain' | 'torch'; w: number; h: number }
const from = ([x, z, yaw, pitch, y]: Readonly<Pose>): { eye: Spot; look: Spot } => { const a = (yaw * Math.PI) / 180, b = (pitch * Math.PI) / 180, e: Spot = [x, y + EYE, z]; return { eye: e, look: [x + Math.sin(a) * Math.cos(b) * 10, e[1] + Math.sin(b) * 10, z - Math.cos(a) * Math.cos(b) * 10] } }
/** Rooms with no view in photo mode: how far one looks up, the lens and the hour. */
const REST: Partial<Record<ZoneId, [up: number, lens: number, hour: Shot['hour']]>> = { workshop: [3, 64, 'day'], bazaar: [3, 64, 'day'], frieze: [4, 64, 'day'], cells: [2, 64, 'day'], ante: [2, 64, 'night'], sanctum: [2, 58, 'day'] }
export const ROOM_SHOTS: readonly Shot[] = ZONES.map((z) => {
  const f = FRAMES.find((q) => 'room' in q.from && q.from.room === z.id && !q.rain) ?? FRAMES.find((q) => 'moment' in q.from && q.from.moment === z.id), [up, lens, hour] = f ? [f.up, f.lens, f.hour] as const : REST[z.id] ?? [3, 64, 'day']
  return { name: z.id, hour, lens, ...from(arrival(z.id, up)), w: 1600, h: 900 }
})
const HERO = { eye: [-15, 2.0, 35] as Spot, look: [4, 12.5, -6] as Spot }, TALL = { eye: [-9, 2.0, 37] as Spot, look: [1, 14.5, -5] as Spot }
export const SHOTS: readonly Shot[] = [
  ...(['day', 'gold', 'night'] as const).flatMap((hour): Shot[] => [{ name: `hero-${hour}`, hour, ...HERO, w: 1920, h: 1080 }, { name: `hero-${hour}-tall`, hour, ...TALL, w: 900, h: 1400 }]),
  ...ROOM_SHOTS,
  { name: 'f-rain', hour: 'day', lens: 60, ...from(arrival('court', 9)), air: 'rain', w: 1600, h: 1000 }, { name: 'f-lamp', hour: 'night', eye: [5, 1.7, -72], look: [12, 2.4, -76], air: 'torch', w: 1600, h: 1000 },
  { name: 'f-india', hour: 'day', eye: [-14.5, 1.7, 29], look: [-15.6, 3.6, 40], w: 1600, h: 1000 }, { name: 'f-photo', hour: 'gold', eye: [-7, 0.6, 24.5], look: [6, 9, -10], w: 1600, h: 1000 },
]
