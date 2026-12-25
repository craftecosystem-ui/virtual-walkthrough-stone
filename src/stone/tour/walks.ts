/** Walks the curators have put together, beside the museum's own. Each is offered once it has a name and at least one stop. */
import { setting } from '../sutradhar/lines'
import { STATION_BY_ID, ZONES } from '../world/plan'
import type { Stop } from './stops'

export interface Walk { id: 'first' | 'second' | 'third'; name: string; stops: readonly Stop[] }
/** A line is the id of a room, of something to do or of a work; what is none of these is a work that is put away, and is passed over. */
export const stopOf = (id: string): Stop => { const room = ZONES.find((z) => z.id === id); return room ? { room: room.id } : STATION_BY_ID[id] ? { station: id } : { work: id } }
const walk = (id: Walk['id'], name: string, lines: readonly string[]): Walk[] => { const stops = lines.map((l) => l.trim()).filter(Boolean).map(stopOf); return name.trim() && stops.length ? [{ id, name: name.trim(), stops }] : [] }
export const walksOffered = (lang: string): Walk[] => [
  ...walk('first', setting('walks', 'firstName', { lang }), setting('walks', 'first')),
  ...walk('second', setting('walks', 'secondName', { lang }), setting('walks', 'second')),
  ...walk('third', setting('walks', 'thirdName', { lang }), setting('walks', 'third')),
]
