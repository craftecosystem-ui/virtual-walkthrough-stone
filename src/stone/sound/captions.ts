/**
 * What can be heard, in words, for whoever cannot hear it or has the sound off. Only sounds the soundscape makes are named, and only when they
 * would be heard: a room's own as one comes in, rain where there is sky, and what the body does. Steps go unnamed. No sound and no React in here.
 */
import { setting } from '../sutradhar/settings'
import type { Moment } from '../engine/events'
import type { Hour } from '../engine/state'
import type { ZoneId } from '../world/plan'

export const HEARD = ['falls', 'threads', 'wind', 'birds', 'crickets', 'rain', 'thunder', 'flame', 'quiet', 'splash', 'swim', 'wade', 'under', 'land', 'wings', 'find', 'tool'] as const
export type Heard = (typeof HEARD)[number]
/** Rooms with the sky over them. */
const OPEN: readonly ZoneId[] = ['cleft', 'court', 'stepwell', 'rim', 'colossus', 'dawn', 'moon', 'quarry', 'lotus'], ROOM: Partial<Record<ZoneId, Heard>> = { stepwell: 'falls', court: 'threads', cleft: 'wind', rim: 'wind', colossus: 'wind', dawn: 'wind', moon: 'wind', quarry: 'wind', lotus: 'wind', cells: 'falls', sanctum: 'flame', ring: 'threads', upper: 'threads' }
const CHIRP: readonly ZoneId[] = ['cleft', 'court', 'stepwell', 'upper', 'dawn', 'moon', 'quarry', 'lotus']
/** Where the crickets of the night are heard: wherever there is sky, and in the two galleries and the Nave, which open on the Court. */
const CRICKETS: readonly ZoneId[] = [...OPEN, 'ring', 'upper', 'nave']
/** What a room sounds like as one comes in. */
export function ofRoom(zone: ZoneId, hour: Hour, rain: boolean): Heard[] {
  const open = OPEN.includes(zone), out: Heard[] = [ROOM[zone] ?? 'quiet']
  if (rain && open) out.push('rain'); else if (hour === 'night') { if (CRICKETS.includes(zone)) out.push('crickets') } else if (CHIRP.includes(zone)) out.push('birds')
  return out
}
/** What a moment sounds like, or null when it is not worth a line. */
export function ofMoment(m: Moment): Heard | null {
  switch (m.k) {
    case 'step': return m.depth > 0.12 ? 'wade' : null
    case 'land': return m.depth > 0.12 ? 'splash' : m.speed > 5 ? 'land' : null
    case 'splash': return m.out ? null : 'splash'
    case 'stroke': return m.under ? null : 'swim'
    case 'under': return m.on ? 'under' : null
    case 'flock': return 'wings'
    case 'mark': return 'find'
    default: return null
  }
}
export interface Line { what: Heard; until: number }
const MOST = 3
/** The lines with a new one: said again it stays longer, never twice; the oldest goes first. */
export const added = (lines: readonly Line[], what: Heard, now: number): Line[] => [...lines.filter((l) => l.what !== what && l.until > now), { what, until: now + 1000 * setting('sound', 'captionStay') }].slice(-MOST)
