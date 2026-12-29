/**
 * The guided tour on foot: where it stops, in walking order. A stop is a room, a work or a demonstration, by its id alone; where one stands
 * for it is worked out when the tour gets there, so the rooms can be planned anew without a change here. What is said at a stop is what
 * the museum already says of it: the room's description, the work's label.
 */
import { setting, touched } from '../sutradhar/lines'
import { arriveAt, chosen, closed, spokenRoom, spokenWork, stationShown } from '../sutradhar/shown'
import { beforeStation, beforeWork, type Pose, type Round } from '../world/before'
import type { Piece } from '../world/collection'
import { STATION_BY_ID, type ZoneId } from '../world/plan'
import { placesOf } from '../world/twins'
import type { Tongue } from '../i18n/core'
import { stopId, STOPS, type Stop } from './route'

export { STOPS, type Stop }
/** The stops of the tour, in the curators' order and without those they left out; the very same list when they set none. */
export const mainStops = (): readonly Stop[] => (touched() ? chosen(STOPS, setting('walks', 'main'), stopId) : STOPS)
/** What is set for a stop of the tour holds there, not where another walk of the curators comes by the same place. */
const ownStop = (p: Place) => (touched() && STOPS.includes(p.stop) ? stopId(p.stop) : null)
/** One stop as it is today: where to stand, and in which room. */
export interface Place { stop: Stop; zone: ZoneId; pose: Pose; /** what "More about this" opens */ piece?: string; station?: string }
/** Null for a work that a curator has put away, or a stop with nowhere to stand. */
export function placeOf(s: Stop, pieces: readonly Piece[], obs: Round): Place | null {
  if ('room' in s) return { stop: s, zone: s.room, pose: arriveAt(s.room, obs) }
  if ('station' in s) { const q = STATION_BY_ID[s.station], pose = q && beforeStation(obs, s.station); return pose ? { stop: s, zone: q.zone, pose, station: q.id } : null }
  const p = pieces.find((q) => q.id === s.work); if (!p || p.held) return null
  const all = placesOf(p, pieces), slot = all.find((q) => q.zone === s.in && !closed(q.zone)) ?? all.find((q) => !closed(q.zone)), pose = slot && beforeWork(obs, slot, p.height)
  return pose ? { stop: s, zone: slot.zone, pose, piece: p.id } : null
}
/** The stops of a walk, without rooms that are closed and what is not offered now. */
export const placesFor = (pieces: readonly Piece[], obs: Round, stops: readonly Stop[] = STOPS) => stops.map((s) => placeOf(s, pieces, obs)).filter((p) => !!p).filter((p) => !closed(p.zone) && (!p.station || stationShown(p.station)))
/** The curators' recording of what is told at a stop, or nothing. */
export function recordingAt(p: Place, lang: string): string {
  const id = ownStop(p), own = id && setting('walks', `voice.${id}`, { lang })
  return own || (p.piece ? spokenWork(p.piece, lang) : p.station ? '' : spokenRoom(p.zone, lang))
}

/** What is written and read aloud at a stop. */
export function wordsAt(p: Place, pieces: readonly Piece[], w: Tongue): { title: string; text: string } {
  if (p.piece) { const q = pieces.find((k) => k.id === p.piece); if (q) { const k = w.work(q); return { title: k.title, text: k.text } } return { title: '', text: '' } }
  if (p.station) { const s = w.station(p.station), id = ownStop(p); return { title: s.name, text: (id && setting('walks', `words.${id}`, { lang: w.lang })) || s.line } }
  const r = w.room(p.zone); return { title: r.name, text: r.about }
}
/** Seconds to stay: time to read it without hurry, and to look up from it. */
export const staying = (text: string) => Math.min(34, Math.max(9, 5 + text.length / 13))
/** The seconds the curators set for a stop; 0: none. */
export function stayAt(p: Place): number { const id = ownStop(p); return id ? setting('walks', `stay.${id}`) : 0 }
