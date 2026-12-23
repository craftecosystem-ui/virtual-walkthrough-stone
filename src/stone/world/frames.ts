/**
 * Views worth a photograph: a place to stand, the light it is best in, and how wide the lens is. A place is a room's own beginning, a work, or
 * one of the museum's moments, by id; only the way one looks up or down and the lens are chosen here. No three.js in here.
 */
import type { Hour } from '../engine/state'
import { arrival, beforeWork, type Pose, type Round } from './before'
import type { Piece } from './collection'
import { MOMENTS, type MomentId } from './moments'
import type { ZoneId } from './plan'
import { placesOf } from './twins'

export interface Frame { id: string; from: { room: ZoneId } | { work: string; in?: ZoneId } | { moment: MomentId }; /** degrees up, instead of the place's own */ up?: number; /** the camera's upright angle, degrees */ lens: number; hour: Hour; rain?: boolean; lamp?: boolean }
export const FRAMES: readonly Frame[] = [
  { id: 'cleft', from: { room: 'cleft' }, up: 12, lens: 66, hour: 'day' },
  { id: 'tower', from: { room: 'court' }, up: 17, lens: 68, hour: 'gold' },
  { id: 'rain', from: { room: 'court' }, up: 9, lens: 60, hour: 'day', rain: true },
  { id: 'flame', from: { work: 'durga', in: 'sanctum' }, lens: 52, hour: 'night' },
  { id: 'ring', from: { room: 'ring' }, up: 2, lens: 64, hour: 'day' },
  { id: 'upper', from: { room: 'upper' }, up: 2, lens: 66, hour: 'gold' },
  { id: 'nave', from: { moment: 'nave' }, lens: 58, hour: 'gold' },
  { id: 'white', from: { room: 'marble' }, up: 5, lens: 60, hour: 'day' },
  { id: 'pillars', from: { room: 'hall' }, up: 6, lens: 62, hour: 'day' },
  { id: 'lamp', from: { work: 'ravana-kailasa' }, lens: 50, hour: 'night', lamp: true },
  { id: 'fall', from: { room: 'stepwell' }, up: 3, lens: 62, hour: 'day' },
  { id: 'dome', from: { room: 'star' }, up: 38, lens: 74, hour: 'day' },
  { id: 'morning', from: { room: 'dawn' }, up: 3, lens: 68, hour: 'day' },
  { id: 'evening', from: { room: 'moon' }, up: 4, lens: 68, hour: 'gold' },
  { id: 'quarry', from: { room: 'quarry' }, up: 4, lens: 66, hour: 'day' },
  { id: 'lotus', from: { room: 'lotus' }, up: -4, lens: 66, hour: 'day' },
  { id: 'colossus', from: { room: 'colossus' }, up: 20, lens: 62, hour: 'gold' },
  { id: 'rim', from: { moment: 'rim' }, up: -12, lens: 66, hour: 'gold' },
]
/** Where to stand for it today, or null when the work it is of is put away. */
export function standFor(f: Frame, pieces: readonly Piece[], obs: Round): Pose | null {
  const room = (id: ZoneId) => arrival(id, f.up), s = f.from, tilt = (at: Readonly<Pose>): Pose => [at[0], at[1], at[2], f.up ?? at[3], at[4]]
  if ('room' in s) return room(s.room)
  if ('moment' in s) { const m = MOMENTS.find((q) => q.id === s.moment); return m?.at ? tilt(m.at) : room(s.moment === 'rim' ? 'rim' : 'cleft') }
  const p = pieces.find((q) => q.id === s.work); if (!p || p.held) return null
  const all = placesOf(p, pieces), slot = all.find((q) => q.zone === s.in) ?? all[0], at = slot && beforeWork(obs, slot, p.height); return at ? tilt(at) : null
}
/** A tall window shows less to the sides, so the lens opens as far as that asks, to keep what is in the frame. */
export const lensFor = (lens: number, aspect: number) => (aspect >= 1.6 ? lens : Math.min(92, (2 * Math.atan((Math.tan((lens * Math.PI) / 360) * 1.6) / aspect) * 180) / Math.PI))
