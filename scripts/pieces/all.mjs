/** Every piece of both lists, once each, whether or not collection.ts has already taken the second list in. */
import { PIECES } from '../../src/stone/world/collection.ts'
import { PIECES_2 } from '../../src/stone/world/collection-2.ts'
export const ALL = [...new Map([...PIECES, ...PIECES_2].map((p) => [p.id, p])).values()]
