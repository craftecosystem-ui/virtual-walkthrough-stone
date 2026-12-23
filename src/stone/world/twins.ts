/**
 * The workshop's own pieces stand twice: on their stand in the Bazaar, where they are for sale, and in a gallery among the
 * other works. A piece's own place (`slot`) can be changed in the studio; this is the other one. If a curator puts something
 * else on the second place, that wins and the piece simply stands once.
 */
import { SLOT_BY_ID, type Slot } from './plan'

export const TWIN: Record<string, string> = {
  durga: 'bazaar-c3',
  'radha-krishna': 'hall-e5', krishna: 'hall-e6', shiva: 'hall-w6', 'ganesha-arch': 'hall-w8', 'ganesha-canopy': 'hall-e8',
  'ganesha-reclining': 'workshop-n1', 'ganesha-scribe': 'workshop-n2', 'ganesha-red': 'workshop-n3', 'ganesha-lotus': 'workshop-s1', 'buddha-earth': 'workshop-s2', 'buddha-meditation': 'workshop-s3',
  elephant: 'rim-1', peacock: 'rim-2', owl: 'rim-3',
}
interface Stood { id: string; slot: string; held?: boolean }
/** Everywhere a piece stands: the gallery first, then the Bazaar. `all` tells which places are taken. */
export function placesOf(p: Stood, all: readonly Stood[]): Slot[] {
  const own = SLOT_BY_ID[p.slot], two = SLOT_BY_ID[TWIN[p.id]]; if (!own) return []
  if (!two || two === own || all.some((o) => o.slot === two.id && !o.held)) return [own]
  return own.zone === 'bazaar' ? [two, own] : [own, two]
}
/** The second stand is the same piece to everybody but the renderer, which marks it so. */
export const twinId = (id: string) => `${id}~`
export const plainId = (id: string) => id.replace(/~$/, '')
