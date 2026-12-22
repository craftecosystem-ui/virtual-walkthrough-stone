/**
 * What the bazaar opens with: the workshop's own pieces from the collection. Nobody has said what they cost, what they
 * are made of or whether they are for sale, so the listings say exactly that.
 */
import { PIECES } from '../world/collection'
import type { StonePiece } from '../content/types'
import { pieceRefusal } from './rules'
import type { Listing } from './types'

export const seedListings = (): Listing[] => PIECES.filter((p) => !pieceRefusal(p.id, p as StonePiece)).map((p): Listing => ({
  id: p.id, title: p.title, description: p.text, category: 'sculpture', piece: p.id, photos: [], material: '', size: '', confirmed: false, availability: 'ask', leadTime: '',
}))
