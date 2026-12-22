// Thin Route Handler wrapper — logic lives in src/server/handlers/market.ts
import { deleteEnquiry, patchEnquiry } from '@/server/handlers/market'

export const runtime = 'nodejs'

export const PATCH = patchEnquiry
export const DELETE = deleteEnquiry
