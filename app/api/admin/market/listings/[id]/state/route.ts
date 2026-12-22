// Thin Route Handler wrapper — logic lives in src/server/handlers/market.ts
import { setListingState } from '@/server/handlers/market'

export const runtime = 'nodejs'

export const POST = setListingState
