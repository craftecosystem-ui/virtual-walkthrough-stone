/**
 * The guided tour on foot: where it stops, in walking order. A stop is a room, a work or a demonstration, by its id alone; where one stands
 * for it is worked out when the tour gets there, so the rooms can be planned anew without a change here. What is said at a stop is what
 * the museum already says of it: the room's description, the work's label.
 */
import { arrival, beforeStation, beforeWork, type Pose, type Round } from '../world/before'
import type { Piece } from '../world/collection'
import { STATION_BY_ID, type ZoneId } from '../world/plan'
import { placesOf } from '../world/twins'
import type { Tongue } from '../i18n/core'

export type Stop = { room: ZoneId } | { work: string; /** which of its two stands, when it has two */ in?: ZoneId } | { station: string }
export const STOPS: Stop[] = [
  { room: 'cleft' },
  { room: 'court' }, { work: 'nandi' },
  { room: 'sanctum' }, { work: 'durga', in: 'sanctum' },
  { room: 'ring' }, { work: 'dancing-ganesha' },
  { room: 'workshop' }, { station: 'making-figure' }, { station: 'making-inlay' },
  { room: 'quarry' },
  { room: 'nave' }, { work: 'gandhara-buddha' }, { work: 'cosmic-buddha' },
  { room: 'marble' }, { work: 'protective-spirit' }, { work: 'opus-sectile' },
  { room: 'lotus' },
  { room: 'bazaar' }, { work: 'elephant', in: 'bazaar' },
  { room: 'hall' }, { work: 'temple-wall' }, { work: 'amaravati' },
  { room: 'moon' },
  { room: 'star' }, { work: 'sun-stone' },
  { room: 'stepwell' }, { work: 'high-cross' }, { room: 'cells' },
  { room: 'frieze' }, { room: 'ante' }, { room: 'colossus' }, { room: 'dawn' },
  { room: 'upper' }, { room: 'rim' },
]
/** One stop as it is today: where to stand, and in which room. */
export interface Place { stop: Stop; zone: ZoneId; pose: Pose; /** what "More about this" opens */ piece?: string; station?: string }
/** Null for a work that a curator has put away, or a stop with nowhere to stand. */
export function placeOf(s: Stop, pieces: readonly Piece[], obs: Round): Place | null {
  if ('room' in s) return { stop: s, zone: s.room, pose: arrival(s.room) }
  if ('station' in s) { const q = STATION_BY_ID[s.station], pose = q && beforeStation(obs, s.station); return pose ? { stop: s, zone: q.zone, pose, station: q.id } : null }
  const p = pieces.find((q) => q.id === s.work); if (!p || p.held) return null
  const all = placesOf(p, pieces), slot = all.find((q) => q.zone === s.in) ?? all[0], pose = slot && beforeWork(obs, slot, p.height)
  return pose ? { stop: s, zone: slot.zone, pose, piece: p.id } : null
}
export const placesFor = (pieces: readonly Piece[], obs: Round) => STOPS.map((s) => placeOf(s, pieces, obs)).filter((p) => !!p)

/** What is written and read aloud at a stop. */
export function wordsAt(p: Place, pieces: readonly Piece[], w: Tongue): { title: string; text: string } {
  if (p.piece) { const q = pieces.find((k) => k.id === p.piece); if (q) { const k = w.work(q); return { title: k.title, text: k.text } } return { title: '', text: '' } }
  if (p.station) { const s = w.station(p.station); return { title: s.name, text: s.line } }
  const r = w.room(p.zone); return { title: r.name, text: r.about }
}
/** Seconds to stay: time to read it without hurry, and to look up from it. */
export const staying = (text: string) => Math.min(34, Math.max(9, 5 + text.length / 13))
