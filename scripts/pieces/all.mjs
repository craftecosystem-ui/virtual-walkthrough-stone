/** Every piece of the three lists, once each, whether or not collection.ts has already taken the later ones in. */
import { PIECES } from '../../src/stone/world/collection.ts'
import { PIECES_2 } from '../../src/stone/world/collection-2.ts'
import { PIECES_3 } from '../../src/stone/world/collection-3.ts'
export const ALL = [...new Map([...PIECES, ...PIECES_2, ...PIECES_3].map((p) => [p.id, p])).values()]
