/**
 * What the bazaar opens with: the workshop's own pieces from the collection. Nobody has said what they are made of or
 * whether they are for sale, so the listings say exactly that. The prices are the museum's own estimates and are marked
 * so: `guide` shows them as "About", and nothing can be charged on them until a curator confirms or changes them.
 */
import { PIECES } from '../world/collection'
import type { StonePiece } from '../content/types'
import { pieceRefusal } from './rules'
import type { Listing } from './types'

/** Rupees. From asking prices for hand-carved Indian pieces about 30 to 60 cm tall (₹12,000 to ₹50,000, December 2026), more for more figures and deeper undercutting. The real sizes are not known. */
export const GUIDES: Record<string, number> = { durga: 48000, 'radha-krishna': 42000, krishna: 28000, 'ganesha-reclining': 16000, 'ganesha-arch': 24000, shiva: 32000, 'ganesha-canopy': 26000, 'buddha-earth': 22000, 'ganesha-scribe': 18000, 'ganesha-red': 15000, 'buddha-meditation': 20000, 'ganesha-lotus': 16000, elephant: 14000, owl: 7500, peacock: 12000 }

export const seedListings = (): Listing[] => PIECES.filter((p) => !pieceRefusal(p.id, p as StonePiece)).map((p): Listing => ({
  id: p.id, title: p.title, description: p.text, category: 'sculpture', piece: p.id, photos: [], material: '', size: '', confirmed: false, availability: 'ask', leadTime: '', ...(GUIDES[p.id] ? { price: { minor: GUIDES[p.id] * 100, currency: 'INR' as const }, guide: true } : {}),
}))
