import 'server-only'
import { cache } from 'react'
import { services } from '../../src/server/services'
import { publicListings } from '../../src/server/handlers/market'
import type { PublicListing } from '../../src/stone/market/types'

/**
 * What is on the shelves now, once per request. Null when the server's store cannot be read: unlike the museum's other
 * pages there is no bundled copy to fall back on, because it could offer a piece that has since been held or sold.
 */
export const shelves = cache(async (): Promise<PublicListing[] | null> => {
  try { return await publicListings((await services()).db) } catch (e) { console.warn('[bazaar] the listings could not be read:', (e as Error).message); return null }
})
