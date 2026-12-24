/** Works that rest on a bed carved with the room, a sill in a wall or one slab for two, get no stand of their own; the floor nobody can stand on is the bed's. */
import { SHARED } from './plan'

const OF = new Map(SHARED.flatMap((b) => b.ids.map((id) => [id, b] as const)))
export const bedOf = (slot: string) => OF.get(slot) ?? null
