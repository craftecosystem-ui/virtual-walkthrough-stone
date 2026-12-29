/** Where the guided tour goes, by ids alone. Without anything of the plan or the collection, so that the list of settings can read it too. */
import type { ZoneId } from '../world/base'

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
export const stopId = (s: Stop): string => ('room' in s ? s.room : 'work' in s ? s.work : s.station)
